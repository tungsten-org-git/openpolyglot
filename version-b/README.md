---
title: OpenPolyglot Lite
emoji: 🗣️
colorFrom: indigo
colorTo: red
sdk: static
pinned: false
license: mit
short_description: Single-file offline Russian course A1–C2
---

# OpenPolyglot Lite

**OpenPolyglot Lite** is the one-file build of OpenPolyglot. It contains the complete Russian course, five skill trainers, Simple Mode, spaced-repetition flashcards, and the 520-entry comparative dictionary inside a single `index.html` file.

- No server, account, key, CDN, or network connection is needed.
- Open `index.html` directly, or use the Hugging Face Space page.
- The modular PWA version lives at [`tungsten-org/openpolyglot`](https://huggingface.co/spaces/tungsten-org/openpolyglot).
- Source and rebuild instructions are in the main OpenPolyglot repository. Run `node scripts/build-single.mjs` from the repository root to regenerate `index.html` from Version A.

This Space uses the static SDK. The `sdk: static` entry in the front matter above is required by Hugging Face Spaces; `index.html` is served as the app entry point.

Licensed under the MIT License.
