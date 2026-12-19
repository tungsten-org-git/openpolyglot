# OpenPolyglot on Runpod (optional)

This folder is an optional speech add-on. It does not change the web app:
`version-a/` and `version-b/` stay static, offline-first, and need no
server, account, or key.

Use it if you want to generate spoken Russian, English or Polish phrase
audio for OpenPolyglot lessons.

## Engine and license

The worker uses [Piper](https://github.com/OHF-Voice/piper1-gpl) (`piper-tts`,
GPL-3.0). The license allows commercial use.

Only Piper voices whose full training chain permits commercial use are
accepted. See `VOICE_LICENSES.md` and the upstream list:
https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md

Facebook MMS-TTS (`facebook/mms-tts-*`) is **not** used. Its model license is
non-commercial.

## Files

| File | Purpose |
| --- | --- |
| `handler.py` | Runpod Serverless worker. Loads a commercially licensed Piper voice and returns 16-bit WAV audio as base64. |
| `launch.py` | Opt-in launcher for one Runpod GPU instance. Prints a plan by default; creates an instance only with `--launch`. |
| `requirements.txt` | Python dependencies (`runpod==2.5.0`, `piper-tts`). |
| `VOICE_LICENSES.md` | Allowed voices, their licenses and attribution. |
| `.env.example` | Placeholder variables. The key is empty by design. |

## Local check (no account, no key needed)

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r runpod/requirements.txt
.venv/bin/python runpod/launch.py --check
.venv/bin/python -c "import sys; sys.path.insert(0, 'runpod'); import handler; print(handler.TTS_MODEL)"
```

Local Serverless API mode (optional):

```bash
.venv/bin/python runpod/handler.py --rp_serve_api --rp_api_port 8000
```

Piper runs on CPU. A GPU is not required. For CUDA, install `onnxruntime-gpu`
and set `OPENPOLYGLOT_TTS_CUDA=1`.

Voice files (`.onnx`, `.onnx.json`, `MODEL_CARD`) are downloaded on first use
into `runpod/voices/` (git-ignored). Set `OPENPOLYGLOT_TTS_DIR` to change it.

## Environment

Copy `runpod/.env.example` to `.env` and fill in values there (`.env` is
git-ignored). The key is optional:

- `RUNPOD_API_KEY` — only needed for `runpod/launch.py --launch` or
  `--terminate`, and for local client calls. On the Runpod platform the
  worker gets credentials from the platform.
- `OPENPOLYGLOT_TTS_MODEL` — Piper voice id. Default `ru_RU-denis-medium`
  (Russian, CC0). Aliases: `ru`, `en`, `pl`. Any voice not on the
  commercial-use allowlist is rejected.
- `OPENPOLYGLOT_TTS_DIR` — optional voice cache directory.
- `OPENPOLYGLOT_TTS_CUDA` — set `1` to use CUDA with `onnxruntime-gpu`.

## When you choose to deploy

1. Create a Runpod account and an API key in the Runpod console.
2. Push `runpod/` to a Git repository connected to a Runpod Serverless
   endpoint, with `handler.py` as the handler and `requirements.txt` as the
   dependencies.
3. Or create one GPU instance from this machine:

   ```bash
   export RUNPOD_API_KEY=...
   .venv/bin/python runpod/launch.py --launch
   .venv/bin/python runpod/launch.py --terminate <instance-id>
   ```

Nothing in this repo uploads, deploys, or rents a GPU by itself.
