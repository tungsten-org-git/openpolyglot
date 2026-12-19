# Voice licenses and attribution

The worker uses Piper (`piper-tts`), licensed GPL-3.0. GPL-3.0 allows
commercial use. The worker runs as a separate process; the web app does not
link to or bundle Piper.

Only voices whose full training chain permits commercial use are accepted by
`handler.py`. The upstream list is:
https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md

Many Piper voices were retrained in late 2026 to remove a non-commercial base
voice. The handler downloads the current files from
https://huggingface.co/rhasspy/piper-voices and stores each voice's
`MODEL_CARD` next to the model. Ship that `MODEL_CARD` with any redistributed
audio or model files.

## Allowed voices

| Voice | Language | License | Attribution |
| --- | --- | --- | --- |
| `ru_RU-denis-medium` | Russian | CC0 | None |
| `ru_RU-dmitri-medium` | Russian | CC0 | None |
| `ru_RU-natasha-medium` | Russian | CC BY 4.0 | Credit the dataset on its `MODEL_CARD` |
| `en_US-joe-medium` | English (US) | CC0 | None |
| `en_US-mike-medium` | English (US) | CC0 | None |
| `en_US-sam-medium` | English (US) | Apache 2.0 | Keep the license and notice |
| `en_US-kathleen-medium` | English (US) | CC0 | None |
| `pl_PL-darkman-medium` | Polish | CC0 | None |
| `pl_PL-gosia-medium` | Polish | CC0 | None |
| `uk_UA-ukrainian_tts-medium` | Ukrainian | CC0 | None |
| `uk_UA-lada-medium` | Ukrainian | Apache 2.0 | Keep the license and notice |

## Not allowed

Any voice not in the table above, including non-commercial or unknown-license
voices such as `ru_RU-ruslan-medium` (CC BY-NC-SA 4.0),
`ru_RU-irina-medium` (unknown dataset license), and voices based on the
non-commercial Lessac recordings. Facebook MMS-TTS (`facebook/mms-tts-*`) is
also not used: its license is non-commercial.

This is a summary, not legal advice.
