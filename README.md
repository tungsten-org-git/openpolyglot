---
title: OpenPolyglot — Slovo
emoji: 🗣️
colorFrom: indigo
colorTo: red
sdk: static
pinned: false
license: mit
short_description: Offline-first Russian and Polish courses A1–C2
---

# OpenPolyglot — Slovo

**Learn Russian or Polish from English, or learn English from Russian or Polish, from the first letter (A1) to C2 nuance.** OpenPolyglot is an offline-first, language-agnostic course engine with two complete courses inside: **Russian** (default) and **Polish**.

A1–C2 here means **structured courses and spaced-repetition drills**. Each level has lessons, exercises and skill trainers that support regular practice. The courses do not replace a teacher, a class or conversation with fluent speakers.

- **Live (Version A, PWA):** https://tungsten-org-openpolyglot.static.hf.space/
- **Suite site (same app):** https://tungsten-suite.tungsten-org.workers.dev/openpolyglot/
- **Single-file offline build (Version B):** [`version-b/index.html`](version-b/index.html) — open from `file://`, no network needed.
- **Guide:** [Russian A1–C2 course](https://tungsten-suite.tungsten-org.workers.dev/guides/russian-a1-c2-course)
- **Lite Space:** https://tungsten-org-openpolyglot-lite.static.hf.space/ (same single-file build)

## PWA vs Lite

| | Version A (PWA) | Version B / Lite |
| :--- | :--- | :--- |
| Files | Separate HTML, CSS, ES modules and JSON data | One self-contained HTML file |
| Hosting | Any static server or the Space URL | Open from disk (`file://`) or the Space URL |
| Offline | Works offline after the first visit is cached by the service worker | Works offline immediately, with no install |
| Install | Installable as an app (manifest + icons) | Not installable; just open the file |
| Content | Russian and Polish courses | Same content, same backup format |

## Courses

| Course | ID | Content |
| :--- | :--- | :--- |
| Russian | `ru` | 6 CEFR levels × 2 modules × 2 lessons = 24 lessons, 33-letter alphabet, 3 grammar guides, 12 placement questions, 520-entry comparative dictionary, five skill trainers |
| Polish | `pl` | 6 CEFR levels × 2 modules × 2 lessons = 24 lessons, 32-letter alphabet, 3 grammar guides (gender, 7 cases, aspect), 12 placement questions, 56 dictionary entries, 6 reading passages, 12 spelling, 10 sentences, 10 speaking, 10 dictation, 3 dialogues, 8 minimal pairs, 12 discrimination texts + 8 audio groups, 6 simple categories |

The engine is language-agnostic. A course is a folder under `version-a/data/<id>/` plus one entry in `version-a/data/courses.json`; the UI, SRS, skill trainers, dictionary and backup work without code changes.

Each course runs in two directions from Settings: English → Russian (or Polish), and Russian (or Polish) → English. The reverse direction teaches English from the course language, generates reverse exercises from the lesson vocabulary, and keeps separate progress. Supported language pairs are **English ↔ Russian** and **English ↔ Polish**. A Russian ↔ Polish pair is not offered because the courses have no Russian↔Polish curriculum or base-language content for each other.

When the base language is Russian or Polish, the interface switches to that language: shell, navigation, settings, dates and skill-trainer pages. Sources for this are the static interface dictionaries `js/core/i18n.js` (Russian) and `js/core/i18n-pl.js` (Polish). Course explanations are also shown in the base language through static content overlays embedded in the course data: `data/i18n/ru.json` for Russian and `data/pl/i18n/pl.json` for Polish. Overlays cover level, module and lesson descriptions, objectives, vocabulary notes, grammar guides, alphabet text, placement text, skill intros and dictionary notes. Target-language examples, words, sentences and answer keys are never changed by an overlay. The English UI and English explanations remain the default for the forward direction.

Some trainers apply to the course language itself: reading, writing, speaking, listening, language discrimination and placement. In the reverse direction (Russian → English or Polish → English) these trainers practise the base language, not English. They stay available and show a localized notice that points learners to Lessons, Practice, Flashcards and Simple Mode for English study.

## Features

- Six CEFR levels with lessons, exercises and progress tracking.
- **Five skill pillars:** Read, Write, Speak, Listen, Distinguish.
- Interactive alphabet, visual grammar guides, placement check.
- SM-2-style spaced-repetition flashcards.
- Multi-language comparative dictionary with lookalikes and native TTS.
- **Simple Mode** for quick phrase practice.
- Audio through the browser's Web Speech API; Web Audio feedback tones.
- Shared Tungsten backup contract: one JSON file for progress, XP, streak, settings and profile.
- Dark and light themes, keyboard support, installable PWA with service worker.
- Privacy: no account, no cookies, no ads. One anonymous page-open count (no IDs) goes to our suite counter when online; the single-file build sends nothing.
## How audio works

No audio recordings are downloaded or bundled. Pronunciation uses the browser's built-in speech voices through the Web Speech API (`speechSynthesis`). If the browser or operating system has a voice for the language, words, examples and dictation play in that voice. If no suitable voice exists, the app says so and the transliteration and IPA stay visible.

The Speak trainer uses browser speech recognition where it is available. That feature can need a network connection and is not supported in every browser. In that case the trainer falls back to an offline phonetic self-check. Listening, dictation and discrimination use the same speech voices; without a voice they still show the text and transliteration, so those drills become text-only.

## Backup contract

Progress → Export JSON writes the shared Tungsten envelope:

```json
{ "app": "tungsten-openpolyglot", "version": 1, "state": { "...": "..." } }
```

Legacy backups with `"app": "openpolyglot"` are accepted on import. Each course keeps its own local state: `openpolyglot.state.v1` for Russian, `openpolyglot.state.<id>.v1` for other courses.

## Run it

### Version A — multi-file PWA

```bash
cd version-a
python3 -m http.server 8080
# open http://localhost:8080
```

Any static server works. The service worker caches the complete app shell (including both courses), so later visits work offline.

### Version B — single file

Open [`version-b/index.html`](version-b/index.html) directly. No server, install, CDN or network connection is needed.

### Run the data and i18n checks

```bash
node scripts/verify.mjs
```

This checks both courses (lessons, exercises, answer keys, dictionary, alphabet, grammar, placement, skill trainers), the Russian and Polish interface dictionaries, the direction resolver and both base-language content overlays. It also checks that overlays never change target-language examples or answer keys.

### Build Version B

```bash
node scripts/build-single.mjs
```

The shared build script bundles `version-a/js/main.js` with esbuild, inlines all CSS, and runs `scripts/single-prelude.mjs` to embed every course JSON file. Set `ESBUILD_BIN` to use a local esbuild binary; otherwise it runs `npx esbuild@0.25.10`.

## Structure

```text
.
├── index.html                    landing page for the Space
├── build.config.json
├── scripts/
│   ├── build-single.mjs          shared esbuild single-file builder
│   └── single-prelude.mjs        embeds all course JSON into Version B
├── version-a/                    PWA source of truth
│   ├── index.html
│   ├── manifest.json
│   ├── sw.js
│   ├── css/                      tokens, base, layout, components, views, skills
│   ├── icons/
│   ├── data/
│   │   ├── courses.json          course index (default: ru)
│   │   ├── course.json, alphabet.json, grammar.json, placement.json,
│   │   │   dictionary.json, skills.json, levels/   Russian course
│   │   ├── i18n/ru.json          Russian base-language content overlay
│   │   └── pl/                   Polish course (same schema, with i18n/pl.json overlay)
│   └── js/
│       ├── main.js, data-loader.js
│       ├── core/                 language-agnostic engine + shared backup.js
│       └── views/
└── version-b/                    generated single-file build
```

## Design

Part of the Tungsten suite. Shared design tokens, 48px top bar, offline status pill, theme toggle and backup contract follow [`tungsten-shell`](https://huggingface.co/spaces/tungsten-org/tungsten-shell).

Built by **Tungsten Fern** — X: [@TungstenFern](https://x.com/TungstenFern) — contact: **contact.enforced387@passinbox.com**

MIT License.
