# OpenPolyglot on Runpod (optional)

This folder is an optional GPU add-on. It does not change the web app:
`version-a/` and `version-b/` stay static, offline-first, and need no
server, account, or key.

Use it if you want to generate spoken Russian or English phrase audio on a
Runpod GPU for OpenPolyglot lessons.

## Files

| File | Purpose |
| --- | --- |
| `handler.py` | Runpod Serverless worker. Loads a Hugging Face text-to-speech model (VITS) and returns 16-bit WAV audio as base64. |
| `launch.py` | Opt-in launcher for one Runpod GPU instance. Prints a plan by default; creates an instance only with `--launch`. |
| `requirements.txt` | Python dependency (`runpod==2.5.0`). Install `torch`, `transformers`, and `numpy` on the GPU worker image. |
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

The worker handler needs `torch`, `transformers`, and `numpy`. Without
them the SDK still imports and the launch plan still prints; only a real
synthesis job reports the missing GPU dependencies.

## Environment

Copy `runpod/.env.example` to `.env` and fill in values there (`.env` is
git-ignored). The key is optional:

- `RUNPOD_API_KEY` — only needed for `runpod/launch.py --launch` or
  `--terminate`, and for local client calls. On the Runpod platform the
  worker gets credentials from the platform.
- `OPENPOLYGLOT_TTS_MODEL` — Hugging Face model id. Default
  `facebook/mms-tts-rus`. Use `facebook/mms-tts-eng` for English.

## When you choose to deploy

1. Create a Runpod account and an API key in the Runpod console.
2. Push `runpod/` to a Git repository connected to a Runpod Serverless
   endpoint, with `handler.py` as the handler and `requirements.txt` as the
   dependencies (add `torch`, `transformers`, `numpy` for the GPU image).
3. Or create one GPU instance from this machine:

   ```bash
   export RUNPOD_API_KEY=...
   .venv/bin/python runpod/launch.py --launch
   .venv/bin/python runpod/launch.py --terminate <instance-id>
   ```

Nothing in this repo uploads, deploys, or rents a GPU by itself.
