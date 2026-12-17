"""Runpod Serverless worker for OpenPolyglot GPU speech synthesis.

This folder is an optional GPU add-on. The web app in ``version-a/`` and
``version-b/`` stays static, offline-first, and unchanged: it never imports
or calls this worker. Deploy ``handler.py`` as a Runpod Serverless worker
when you want to pre-generate spoken phrase audio on a GPU.

Request format (job input):
    {"input": {"text": "молоко", "model": "facebook/mms-tts-rus"}}

Response:
    {"model": ..., "text": ..., "format": "wav", "sampleRate": ..., "audioBase64": ...}

Environment variables:
    RUNPOD_API_KEY          Optional Runpod API key for local or client calls.
                            Runpod supplies credentials on the platform. Leave
                            it empty in ``.env.example``; never commit a key.
    OPENPOLYGLOT_TTS_MODEL  Hugging Face text-to-speech model id.
                            Default: ``facebook/mms-tts-rus`` (Russian).
                            Use ``facebook/mms-tts-eng`` for English.
"""

from __future__ import annotations

import base64
import io
import os
import wave

import runpod

RUNPOD_API_KEY = os.environ.get("RUNPOD_API_KEY", "").strip()
TTS_MODEL = os.environ.get("OPENPOLYGLOT_TTS_MODEL", "facebook/mms-tts-rus").strip()
MAX_TEXT_LENGTH = 400

# Loaded model cache: model_id -> (model, tokenizer, device)
_MODELS: dict[str, tuple] = {}


def _load_model(model_id: str):
    """Load a VITS text-to-speech model and tokenizer once per process."""
    try:
        import torch
        from transformers import AutoTokenizer, VitsModel
    except ImportError as exc:
        raise RuntimeError(
            "GPU dependencies are missing. Install them on the worker: "
            "pip install torch transformers numpy"
        ) from exc

    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = VitsModel.from_pretrained(model_id).to(device)
    tokenizer = AutoTokenizer.from_pretrained(model_id)
    return model, tokenizer, device


def _synthesize(text: str, model_id: str) -> tuple[bytes, int]:
    """Return 16-bit mono WAV bytes and the sample rate for ``text``."""
    try:
        import numpy as np
        import torch
    except ImportError as exc:
        raise RuntimeError(
            "GPU dependencies are missing. Install them on the worker: "
            "pip install torch transformers numpy"
        ) from exc

    if model_id not in _MODELS:
        _MODELS[model_id] = _load_model(model_id)
    model, tokenizer, device = _MODELS[model_id]

    inputs = tokenizer(text, return_tensors="pt").to(device)
    with torch.no_grad():
        waveform = model(**inputs).waveform[0].cpu().numpy()

    sample_rate = int(model.config.sampling_rate)
    pcm = np.clip(waveform, -1.0, 1.0)
    pcm = (pcm * 32767.0).astype("<i2")

    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(sample_rate)
        wav.writeframes(pcm.tobytes())
    return buffer.getvalue(), sample_rate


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

    model_id = str(job_input.get("model", TTS_MODEL)).strip() or TTS_MODEL
    audio, sample_rate = _synthesize(text, model_id)
    return {
        "model": model_id,
        "text": text,
        "format": "wav",
        "sampleRate": sample_rate,
        "audioBase64": base64.b64encode(audio).decode("ascii"),
    }


if __name__ == "__main__":
    # Local API mode without a key: python runpod/handler.py --rp_serve_api
    runpod.serverless.start({"handler": handler})
