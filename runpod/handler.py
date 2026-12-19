"""Runpod Serverless worker for OpenPolyglot speech synthesis.

This folder is an optional add-on. The web app in ``version-a/`` and
``version-b/`` stays static, offline-first, and unchanged: it never imports
or calls this worker. Deploy ``handler.py`` as a Runpod Serverless worker (or
run it locally) when you want to pre-generate spoken phrase audio.

Speech engine: Piper (https://github.com/OHF-Voice/piper1-gpl), GPL-3.0.
The engine license allows commercial use. Only voices whose full training
chain is licensed for commercial use are accepted here. See
``VOICE_LICENSES.md`` and the upstream commercial-use list:
https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md

Request format (job input):
    {"input": {"text": "молоко", "model": "ru_RU-denis-medium"}}

Response:
    {"model": ..., "text": ..., "format": "wav", "sampleRate": ..., "audioBase64": ...}

Environment variables:
    RUNPOD_API_KEY          Optional Runpod API key for local or client calls.
                            Runpod supplies credentials on the platform. Leave
                            it empty in ``.env.example``; never commit a key.
    OPENPOLYGLOT_TTS_MODEL  Piper voice id. Default: ``ru_RU-denis-medium``
                            (Russian, CC0). Aliases: ru, en, pl.
    OPENPOLYGLOT_TTS_DIR    Cache directory for voice files.
                            Default: ``runpod/voices``.
    OPENPOLYGLOT_TTS_CUDA   Set to ``1`` to run Piper on a CUDA GPU
                            (needs ``onnxruntime-gpu``). Default: CPU.
"""

from __future__ import annotations

import base64
import io
import os
import shutil
import urllib.request
import wave
from pathlib import Path

import runpod

RUNPOD_API_KEY = os.environ.get("RUNPOD_API_KEY", "").strip()
TTS_MODEL = os.environ.get("OPENPOLYGLOT_TTS_MODEL", "ru_RU-denis-medium").strip() or "ru_RU-denis-medium"
MAX_TEXT_LENGTH = 400
PIPER_VOICES_BASE = "https://huggingface.co/rhasspy/piper-voices/resolve/main"

# Only voices whose whole training chain permits commercial use are allowed.
# Source: OHF-Voice/piper1-gpl docs/COMMERCIAL_USE.md
VOICE_LICENSES = {
    "ru_RU-denis-medium": "CC0",
    "ru_RU-dmitri-medium": "CC0",
    "ru_RU-natasha-medium": "CC BY 4.0",
    "en_US-joe-medium": "CC0",
    "en_US-mike-medium": "CC0",
    "en_US-sam-medium": "Apache 2.0",
    "en_US-kathleen-medium": "CC0",
    "pl_PL-darkman-medium": "CC0",
    "pl_PL-gosia-medium": "CC0",
    "uk_UA-ukrainian_tts-medium": "CC0",
    "uk_UA-lada-medium": "Apache 2.0",
}

VOICE_ALIASES = {
    "ru": "ru_RU-denis-medium",
    "en": "en_US-joe-medium",
    "pl": "pl_PL-darkman-medium",
}

# Loaded voice cache: voice_name -> PiperVoice
_VOICES: dict[str, object] = {}


def resolve_voice(value: str) -> str:
    """Return a voice id from the commercial-use allowlist, or raise."""
    key = str(value).strip()
    key = VOICE_ALIASES.get(key.lower(), key)
    if key not in VOICE_LICENSES:
        allowed = ", ".join(sorted(VOICE_LICENSES))
        raise ValueError(
            f"Unsupported TTS voice {value!r}. Only commercially licensed "
            f"Piper voices are allowed: {allowed}"
        )
    return key


def _voice_parts(voice_name: str) -> tuple[str, str, str, str]:
    lang_code, voice, quality = voice_name.split("-", 2)
    lang_family = lang_code.split("_", 1)[0]
    return lang_family, lang_code, voice, quality


def _voice_url(voice_name: str, extension: str) -> str:
    lang_family, lang_code, voice, quality = _voice_parts(voice_name)
    return (
        f"{PIPER_VOICES_BASE}/{lang_family}/{lang_code}/{voice}/{quality}/"
        f"{voice_name}{extension}"
    )


def _voice_card_url(voice_name: str) -> str:
    lang_family, lang_code, voice, quality = _voice_parts(voice_name)
    return (
        f"{PIPER_VOICES_BASE}/{lang_family}/{lang_code}/{voice}/{quality}/"
        "MODEL_CARD"
    )


def _download(url: str, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_name(dest.name + ".part")
    request = urllib.request.Request(url, headers={"User-Agent": "openpolyglot-runpod/1.0"})
    with urllib.request.urlopen(request) as response, open(tmp, "wb") as handle:
        shutil.copyfileobj(response, handle)
    tmp.replace(dest)


def _voice_dir() -> Path:
    configured = os.environ.get("OPENPOLYGLOT_TTS_DIR", "").strip()
    if configured:
        return Path(configured).expanduser()
    return Path(__file__).resolve().parent / "voices"


def _ensure_voice(voice_name: str) -> Path:
    """Download the voice model, config and license card if missing."""
    data_dir = _voice_dir()
    model_path = data_dir / f"{voice_name}.onnx"
    config_path = data_dir / f"{voice_name}.onnx.json"
    card_path = data_dir / f"{voice_name}.MODEL_CARD"
    if not model_path.is_file():
        _download(_voice_url(voice_name, ".onnx"), model_path)
    if not config_path.is_file():
        _download(_voice_url(voice_name, ".onnx.json"), config_path)
    if not card_path.is_file():
        try:
            _download(_voice_card_url(voice_name), card_path)
        except Exception:
            pass
    return model_path


def _load_voice(voice_name: str):
    """Load a Piper voice once per process."""
    try:
        from piper_tts import PiperVoice
    except ImportError as exc:
        raise RuntimeError(
            "Speech dependencies are missing. Install them on the worker: "
            "pip install piper-tts"
        ) from exc

    model_path = _ensure_voice(voice_name)
    use_cuda = os.environ.get("OPENPOLYGLOT_TTS_CUDA", "").strip() == "1"
    return PiperVoice.load(str(model_path), use_cuda=use_cuda)


def _synthesize(text: str, voice_name: str) -> tuple[bytes, int]:
    """Return 16-bit mono WAV bytes and the sample rate for ``text``."""
    voice = _VOICES.get(voice_name)
    if voice is None:
        voice = _load_voice(voice_name)
        _VOICES[voice_name] = voice

    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav_file:
        voice.synthesize_wav(text, wav_file)
    audio = buffer.getvalue()
    with wave.open(io.BytesIO(audio), "rb") as check:
        sample_rate = check.getframerate()
    return audio, sample_rate


def handler(job: dict) -> dict:
    """Handle one Runpod Serverless job."""
    job_input = job.get("input") or {}
    text = str(job_input.get("text", "")).strip()
    if not text:
        raise ValueError("input.text is required")
    if len(text) > MAX_TEXT_LENGTH:
        raise ValueError(
            f"input.text must be {MAX_TEXT_LENGTH} characters or shorter"
        )

    raw_voice = str(job_input.get("model", TTS_MODEL)).strip() or TTS_MODEL
    voice_name = resolve_voice(raw_voice)
    audio, sample_rate = _synthesize(text, voice_name)
    return {
        "model": voice_name,
        "text": text,
        "format": "wav",
        "sampleRate": sample_rate,
        "audioBase64": base64.b64encode(audio).decode("ascii"),
    }


if __name__ == "__main__":
    # Local API mode without a key: python runpod/handler.py --rp_serve_api
    runpod.serverless.start({"handler": handler})
