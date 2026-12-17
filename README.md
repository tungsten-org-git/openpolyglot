---
title: OpenPolyglot — Slovo
emoji: 🗣️
colorFrom: indigo
colorTo: red
sdk: static
pinned: false
license: mit
short_description: Offline-first Russian course A1–C2 with five skill trainers
---

# OpenPolyglot — Slovo

**Learn Russian from English, from the first Cyrillic letter (A1) to C2 nuance.** OpenPolyglot is a complete, offline-first course with six CEFR levels, 12 modules, 24 lessons, 308 vocabulary and phrase cards, 96 exercises, a 33-letter interactive alphabet, three visual grammar guides, a 12-question placement check, an SM-2-style spaced-repetition deck, **five skill-pillar trainers**, and a **520-entry multi-language comparative dictionary**.

The name of this repository is **OpenPolyglot**; the app inside keeps its original name **Slovo** (storage key `slovo.state.v1`). The root [`index.html`](index.html) is a small landing page for Hugging Face Spaces; the two full apps live in `version-a/` and `version-b/`.

| | Version A | Version B |
|---|---|---|
| Location | [`version-a/`](version-a) | [`version-b/index.html`](version-b/index.html) |
| Structure | Semantic HTML5, modular CSS3 with custom properties, vanilla ES6+ modules, JSON curriculum + dictionary + skills data | One self-contained HTML file: CSS, JS, SVG icons, curriculum and dictionary data inline |
| How to run | Any local web server (needed for ES modules, `fetch`, and the service worker) | Double-click the file; zero external dependencies, CDNs, or network requests |
| Offline | Service worker precaches the whole app shell (54 files, PWA) | Everything is already inside the file |
| Speech / audio | Web Speech API (TTS + optional STT) with offline self-check fallback; Web Audio API tones | Same, inline |

## Run it

### Version A — multi-file PWA

```bash
cd version-a
python3 -m http.server 8080
# open http://localhost:8080
```

Any static server works. The service worker installs on `localhost`, `127.0.0.1`, or HTTPS and caches the complete app shell (`slovo-shell-v1.2.1`), so later visits and route changes work offline. Opening `version-a/index.html` directly from the file system is blocked by browser module rules; the app detects this and points you to Version B instead.

### Version B — single file

Double-click [`version-b/index.html`](version-b/index.html). No server, install, CDN, or network connection is needed. It runs from `file://` in current browsers.

### Hugging Face Space

Push this repository to a **static** Space and [`index.html`](index.html) at the root becomes the landing page. Both apps are then reachable at `/version-b/index.html` and `/version-a/index.html`. Version A's service worker works on the Space's HTTPS origin, so the multi-file PWA is installable and offline-capable there too.

## File tree

```text
.
├── LICENSE                       # MIT License
├── README.md                     # this file (also the Space card)
├── index.html                    # landing page for the Space, links both versions
├── scripts/
│   └── build-single.mjs          # bundles Version A into version-b/index.html
├── version-a/
│   ├── index.html                # HTML5 shell
│   ├── manifest.json             # PWA metadata (icons + shortcuts)
│   ├── sw.js                     # service worker: precache 54 files, offline navigation fallback
│   ├── css/
│   │   ├── tokens.css            # colours, typography, spacing, themes as custom properties
│   │   ├── base.css              # reset, base elements, stress/transliteration visibility
│   │   ├── layout.css            # sidebar, topbar, responsive shell
│   │   ├── components.css        # buttons, cards, modals, quizzes, flashcards, toasts
│   │   ├── views.css             # per-view layouts (dashboard, learn, grammar, ...)
│   │   └── skills.css            # five skill trainers, dictionary, network pill, mastery widgets
│   ├── icons/
│   │   ├── favicon.svg
│   │   ├── icon-192.png
│   │   └── icon-512.png
│   ├── data/
│   │   ├── course.json           # meta, levels, content file index, _howToExtend
│   │   ├── alphabet.json         # 33 letters + reading rules
│   │   ├── grammar.json          # gender, cases, verb aspect guides
│   │   ├── placement.json        # 12 placement questions
│   │   ├── dictionary.json       # 520 comparative lemmas, 6 translation languages, lookalikes
│   │   ├── skills.json           # five pillars: passages, keyboard, drills, audio data
│   │   └── levels/
│   │       ├── a1.json           # 2 modules × 2 lessons
│   │       ├── a2.json
│   │       ├── b1.json
│   │       ├── b2.json
│   │       ├── c1.json
│   │       └── c2.json
│   └── js/
│       ├── main.js               # boot, router, nav, chrome, settings, network status, toasts
│       ├── data-loader.js        # adapter: JSON fetches (A) or window.__SLOVO_DATA__ (B)
│       ├── core/                 # language-agnostic engine
│       │   ├── utils.js          # DOM helpers, escaping, stress stripping, shuffling
│       │   ├── icons.js          # inline SVG icon set
│       │   ├── speech.js         # Web Speech TTS wrapper, multi-language speak, sequences, 0.5–1.0× clamp
│       │   ├── recognition.js    # SpeechRecognition wrapper, online checks, similarity scoring
│       │   ├── audio.js          # Web Audio synthetic feedback tones
│       │   ├── keyboard.js       # reusable ЙЦУКЕН virtual keyboard + physical-key mapping
│       │   ├── dictionary.js     # dictionary search and filter selectors
│       │   ├── skills.js         # skill-pillar mastery selectors
│       │   ├── srs.js            # deck building, scheduling, queues
│       │   ├── store.js          # localStorage persistence, XP, streaks, skills, backups
│       │   ├── quiz.js           # multiple-choice, fill-blank, word-order engine
│       │   └── progress.js       # lesson/level/overall progress selectors
│       └── views/
│           ├── dashboard.js      # includes the five-pillar mastery strip
│           ├── learn.js          # CEFR course map
│           ├── lesson.js
│           ├── flashcards.js
│           ├── practice.js
│           ├── alphabet.js
│           ├── grammar.js
│           ├── placement.js
│           ├── progress.js       # includes skill-pillar mastery + backup/restore
│           ├── reading.js        # graded passages, clickable glossary, questions
│           ├── writing.js        # virtual keyboard, spelling drills, sentence building
│           ├── speaking.js       # playback speeds, speech recognition, offline self-check
│           ├── listening.js      # dictation, dialogues, minimal pairs
│           ├── discrimination.js # Spot the Language + audio contrasts + blind challenge
│           └── dictionary.js     # searchable, filterable comparative dictionary
└── version-b/
    ├── index.html                # standalone build (all CSS, JS, icons, data inline; ~1.7 MB)
    └── README.md                 # Hugging Face Space card for the single-file build
```

## Features

### Simple Mode (senior-friendly translation)

- **Simple Mode** is available from the mode switcher or `?mode=simple`. It hides CEFR levels, grammar, IPA and quizzes, uses large print and oversized touch targets, and shows six phrasebook categories (health, everyday needs, emergency, family, shopping, directions). Tapping a phrase speaks it at 0.85× and opens a full-screen show card. A central microphone button provides voice lookup with fallback to category browsing.

### Five skill pillars (every CEFR level covered)

- **Reading** — graded passages for A1, A2, B1, B2, C1 and C2. Every passage has stress marks, transliteration, an English translation toggle, a clickable glossary (click any dotted word for meaning, IPA, transliteration and usage note), and three comprehension questions. The existing 33-letter alphabet and phonetics guide, toggleable stress marks and transliteration remain in the top bar and the Alphabet view.
- **Writing** — a virtual ЙЦУКЕН keyboard (all 33 letters) with physical US-layout key hints under every key (`Q → й`, `F → а`, …), Shift/Space/Backspace, and live case switching. Physical key presses are mapped to Russian letters, so a US keyboard works without changing OS settings. Includes 16 spelling drills with hints and explanations, and 10 sentence-construction exercises with distractors. On-screen key hints also work in the dictation trainer.
- **Speaking** — 14 pronunciation items with IPA, syllable-by-syllable phonetic breakdown and shaping tips. Playback uses `speechSynthesis` with `ru-RU` at **0.5×, 0.75×, 1.0×** (settings slider is clamped to 0.5–1.0). Pronunciation practice uses `SpeechRecognition` / `webkitSpeechRecognition` where supported; the transcript is compared to the target with an edit-distance similarity score (65% to pass). The **offline phonetic self-check** (stress, hard/soft consonants, vowel reduction) needs no microphone and no network and is always available.
- **Listening** — audio-first dictation (12 items, on-screen ЙЦУКЕН keyboard + hint + 0.5× replay), 4 spoken dialogues with line-by-line and full-dialogue playback, revealable transcripts and comprehension questions, and 12 minimal-pair drills (мат/мать, брат/брать, у́гол/у́голь, мел/мель, пыл/пыль, кров/кровь, лук/люк, рад/ряд, нос/нёс, ми́шка/мы́шка, быть/бить, за́мок/замо́к) with IPA and articulation notes revealed after answering.
- **Cross-linguistic discrimination** — **Spot the Language**: 20 textual challenges in Russian, Ukrainian, Belarusian, Polish, Bulgarian, Serbian, Czech, German and English, with distinctive characters highlighted inline (`ы`, `э`, `ъ`, `ё` vs `і`, `ї`, `є`, `ґ` vs `ў` vs `ł`, `ą`, `ę`, `ś`, `ż` vs `љ`, `њ`, `ћ`, `ј` …) and an explanation of the orthographic and phonetic clues. **Audio contrasts**: 10 groups comparing cognates and false friends across ru/uk/be/pl/bg/sr/cs/de/fr/es/en (akan'ye, final devoicing, г [ɡ] vs [ɦ], ы vs и, ч/ć/cz, false-friend families like магазин and машина, Polish nasal vowels, ‘to be’) with per-language IPA, meaning, notes, side-by-side playback in each language's own `speechLang`, and a blind "guess the language" challenge.

### Multi-language comparative dictionary

520 lemmas across A1–C2 and fifteen topics. Each entry includes:

- stressed canonical headword, IPA, transliteration, part of speech, CEFR level, topic, offline TTS trigger;
- controlled register tags only when marked: `[formal]`, `[colloquial]`, `[slang]`, `[vulgar]`, `[ironic]`, `[literary]`, `[dated]`;
- grammar at a glance: gender and genitive/plural forms for nouns, aspect and aspect partner for verbs, and masculine nominative singular for adjectives;
- **1–4 distinct senses** ranked by frequency, with no placeholders or filler;
- **1–2 natural examples** with stress marks, transliteration and English translation showing required prepositions and cases;
- translations in **English, Ukrainian, Polish, German, French and Spanish**;
- fixed formulae and idioms nested in `phrases[]` under their primary noun or verb, each with its own TTS button;
- a **“Similar Sounding Words in Other Languages”** list with language badge, word, IPA, meaning, explanation, its own TTS button (`ru-RU`, `uk-UA`, `pl-PL`, `de-DE`, `fr-FR`, `es-ES`, `en-US`) and a **Compare sounds** button that plays the Russian word followed by every lookalike in sequence (shown only when lookalikes exist).

Search covers headwords, transliteration, IPA, definitions, examples, nested phrases, grammar forms, tags, translations and lookalike text. Filters: CEFR level, part of speech, topic and “has lookalike in” language.

### Offline-first and graceful degradation

- **Online/offline detection** — a top-bar status pill (`navigator.onLine`) and an offline banner on every route. The app listens to `online`/`offline` events and updates immediately.
- **Offline behaviour** — Version A precaches all 53 shell files (JS, CSS, data, icons) in `sw.js`; navigation is network-first with cache fallback, static assets and data are cache-first. Version B embeds everything in one file. Lessons, flashcards, trainers, dictionary, and progress all work without a network.
- **Speech recognition degradation** — if the browser has no SpeechRecognition, permission is denied, no microphone exists, or the connection is offline, the Speaking trainer shows a clear notice and directs the learner to the offline phonetic self-check; it never throws or blocks. If recognition needs the network and fails mid-attempt, the same fallback is shown.
- **Speech synthesis degradation** — if `speechSynthesis` is missing, sound is off, the voice is unavailable, or playback fails, a toast explains it and transliteration/stress remain visible.
- **Web Audio tones** — correct/wrong/reveal/click cues are generated synthetically (no audio files) and can be switched off in Settings (`Interface tones`).
- **No dead ends** — If speech recognition is unavailable, the dictation and spelling trainers still accept typing through the on-screen keyboard, and the Speaking self-check still records mastery. No feature becomes unusable offline.

### Progress persistence and mastery

- Everything lives in `localStorage` under `slovo.state.v1`: settings (stress, translit, sound, tones, rate, theme, daily goal, flashcard direction), profile, XP, streak, lesson progress, SRS schedule, practice stats, and **skill-pillar mastery** (`skills.pillars.<pillar>.items.<item>` with attempts, correct count, last timestamp).
- **Mastery formula** (`js/core/skills.js`): each pillar shows accuracy × coverage, where coverage reaches 100% at 12 recorded answers. The dashboard shows a five-pillar strip; Progress shows per-pillar mastery, accuracy and counts. Speaking counts both speech-recognition attempts and saved self-checks.
- Skill answers award XP (5 XP for the first correct answer on an item, 2 XP after that) and keep the daily streak alive.
- **Backups** — Progress → Export progress downloads a JSON file `{ app: 'slovo', version: 1, state }`; Import validates and restores all progress, settings and skill mastery. Reset erases everything after confirmation.

### Existing course features

- All six CEFR tiers with adaptive progression, placement check, manual level selection, and unlock-on-completion.
- Cyrillic alphabet and phonetics guide (33 letters, filters, random letter, audio).
- Visual grammar guides (gender columns, six-case explorer, verb aspect contrast) plus 48 lesson grammar spotlights.
- SRS flashcards with SM-2-style intervals, Again/Hard/Good/Easy, interval previews, card direction and level/deck filters; keyboard shortcuts `Space` and `1`–`4`.
- Practice modes (mixed, word-order, fill-blank, multiple-choice) and four-six exercise sessions.
- Settings modal with stress marks, transliteration, theme, daily goal, audio, interface tones, and speech rate (0.5–1.0); light/dark/system themes; responsive down to 390 px.

## Language-agnostic engine

Nothing in `js/core/` or `js/main.js` mentions Russian letters, words, or grammar rules. The engine consumes one normalized shape:

```js
{ meta, levels, modules, alphabet, grammar, placement, dictionary, skills }
```

- `meta` names the source and target language, the speech code (`ru-RU`), and text direction.
- Content items use neutral keys: `target` (language being learned), `source` (learner's language), and optional `translit` and example fields.
- `data-loader.js` produces the normalized shape in both versions: Version A fetches the JSON files listed in `course.json` `meta.contentFiles`; Version B returns the embedded `window.__SLOVO_DATA__` object.
- The quiz engine, SRS scheduler, progress selectors, dictionary engine, keyboard, skill-mastery selectors, and store operate on generic lessons, cards, exercises, entries, and training items.
- The dictionary reads its columns from `dictionary.languages` + `dictionary.translationOrder`; the discrimination trainer reads available languages from `discrimination.languages`; the keyboard reads its rows from `skills.writing.keyboard`. Swapping language data needs no JavaScript changes.
- Card IDs are derived from lesson ID plus item position (`<lessonId>-v<n>` for vocabulary, `<lessonId>-p<n>` for phrases). Append new items at the end instead of reordering them so existing review schedules stay attached.

### Add a lesson or module

1. Open `version-a/data/levels/<level>.json`. Add a lesson object to a module's `lessons` array, or add a whole module object with a unique `id`, `levelId`, `title`, `subtitle`, `description`, `icon`, and `lessons`.
2. Required lesson fields: `id`, `title`, `nativeTitle`, `subtitle`, `objective`, `minutes`, `vocab`, `phrases`, `grammar`, `exercises`.
3. Exercise shapes:
   - `multiple-choice`: `prompt`, `options`, `answer` (zero-based index), `explanation`, optional `passage` or `target`.
   - `fill-blank`: `prompt`, `sentence` containing `___`, `answers` array, `explanation`, optional `hint`.
   - `word-order`: `prompt`, `answer` token array, optional `distractors`, `explanation`.
4. Add any new files to `sw.js` `APP_SHELL`, bump `CACHE_VERSION`, and rebuild Version B. `course.json` contains the same guidance in its `_howToExtend` field.

### Add dictionary entries, lookalikes, or languages

- Entry schema (`version-a/data/dictionary.json` → `_howToExtend`): `id`, `target` (canonical stressed lemma), `translit`, `ipa`, `pos`, `level`, `topic`, `definitions[]` (1–4 senses ranked by frequency), `examples[]` (1–2 objects with `target`, `translit`, `source`), `translations` (all codes in `translationOrder`), `similar[]` (`lang`, `word`, `ipa`, `meaning`, `note`), optional `tags[]`, `note`, and `phrases[]` (`target`, `translit`, `source`, optional `note`).
- Nouns add `gender` (`m.`, `f.`, `n.`, `pl.`, `m. indecl.`, `n. indecl.`, or `common`), `genitive` (gen. sg.) and `plural` (`nom.pl, gen.pl`) when the plural is irregular or the genitive is tricky or stress-shifting; pluralia tantum use `gender: "pl."` with the full pair in `plural`. Verbs add `aspect` (`impf.` or `pf.`) and `aspectPartner` (stressed partner or `null`). Adjectives are listed in the masculine nominative singular; the lexicalized short-form modal `до́лжен` carries a note, and the entry `ну́жный` documents its short predicative forms (ну́жен, нужна́, ну́жно, нужны́). Use the controlled tags `formal`, `colloquial`, `slang`, `vulgar`, `ironic`, `literary`, `dated` only for marked entries.
- Add a language: add `{ name, nativeName, speechLang }` to `dictionary.languages`, append its code to `translationOrder`, then add the translation to every entry's `translations`. The dictionary UI creates the column automatically. Add the language to `skills.discrimination.languages` too if you want it in the text/audio discrimination pools.
- Add a similar-sounding word: append `{ lang, word, ipa, meaning, note }` to the entry's `similar` array; badge, IPA, meaning, note and side-by-side audio appear automatically.

### Add skill-trainer content

`version-a/data/skills.json` contains inline `_howToExtend` notes for every section:

- `reading.passages[]`: `id`, `level`, `title`, `titleTranslit`, `titleSource`, `topic`, `minutes`, `text` (stress marks), `translit`, `translation`, `glossary[]` (`word`, `translit`, `ipa`, `source`, `note`), `glossaryNote`, `questions[]` (`prompt`, `options`, `answer` index, `explanation`). Glossary words are matched case-insensitively with stress removed, so write the headword in the form that appears in the passage.
- `writing.keyboard.rows[].keys[]`: `{ lower, upper, code }` where `code` is `KeyboardEvent.code`; `writing.spelling[]` and `writing.sentences[]` as in the file.
- `speaking.items[]`: `id`, `level`, `target`, `translit`, `ipa`, `en`, `focus`, `syllables[]` (`text`, `ipa`, `note`), `tip`.
- `listening.dictation[]`, `listening.dialogues[]` (lines + questions), `listening.minimalPairs[]` (two options each with IPA, meaning, note).
- `discrimination.languages`, `discrimination.text[]` (`snippet`, `language`, `highlight[]`, `meaning`, `explanation`), `discrimination.audio[]` (words with `lang`, `word`, `ipa`, `meaning`, `note`).

### Adapt to another language pair

1. Edit `meta` in `version-a/data/course.json`: source/target language names, `targetLanguage.code`, `targetLanguage.speechLang` (BCP-47 code for Web Speech), `targetLanguage.direction` (`ltr` or `rtl`), and the content file index.
2. Replace the content files. Keep the neutral schema; add combining acute accents to target strings where the language marks stress. For a new script, update `alphabet.json` and the keyboard rows in `skills.json`; for a different grammar topic, reuse the `columns`, `explorer`, or `contrast` guide layouts or add a layout in `views/grammar.js`.
3. Replace `dictionary.json` and `skills.json`. Their language lists drive the columns, language buttons, and `speechLang` codes used for audio comparison.
4. Adjust level metadata and placement questions, and update the recommendation thresholds in `js/views/placement.js` if scoring differs.
5. Run `node scripts/build-single.mjs` to regenerate Version B. The embedded data object lives directly in `version-b/index.html` with inline comments explaining where to edit modules, dictionary, skills, and language settings; edits made there work without a rebuild, while engine changes belong in `version-a/js/` followed by a rebuild.

## Rebuilding Version B

```bash
node scripts/build-single.mjs
```

The script uses the pinned bundler via `npx --yes esbuild@0.25.10` (the first run fetches it; later runs reuse the cache). It bundles `version-a/js/main.js`, inlines all six stylesheets, embeds the normalized `{ meta, levels, modules, alphabet, grammar, placement, dictionary, skills }` object, replaces the manifest and icon links with a data-URI favicon, and sets `window.__SLOVO_SINGLE_FILE__ = true` so data loading returns the embedded object and service-worker registration is skipped. Output is written to `version-b/index.html` (about 1.7 MB).

## Content counts

- 6 levels: A1, A2, B1, B2, C1, C2
- 12 modules, 24 lessons
- 236 vocabulary items + 72 phrases = 308 SRS cards
- 96 exercises: 48 multiple-choice, 24 fill-blank, 24 word-order
- 48 lesson grammar spotlights, plus 3 standalone visual grammar guides
- 33 alphabet letters and 4 reading-rule notes
- 12 placement questions with explanations and a full answer review
- Reading: 6 passages (one per CEFR level), 61 glossary entries, 18 comprehension questions
- Writing: 33-key ЙЦУКЕН layout, 16 spelling drills, 10 sentence-building exercises
- Speaking: 14 pronunciation items with syllable breakdowns
- Listening: 12 dictation items, 4 dialogues (18 lines, 8 questions), 12 minimal pairs (24 words)
- Distinguish: 11 comparison languages in the data file, 20 Spot-the-Language items, 10 audio contrast groups (35 word entries)
- Dictionary: 520 lemmas, 6 translation languages each, 562 lookalike/cognate/false-friend records with IPA and notes; tags used: formal 3, literary 7, dated 5, colloquial 5, slang 2

## Credits, third-party code, and license

- **Original work**: All application code (HTML, CSS, JavaScript modules, service worker, build script, and the landing page), all SVG icons, the Russian curriculum, dictionary entries, skill-trainer content, and phonetic explanations were written for this project. No code, icons, images, fonts, or audio files were copied from other people or projects, and no third-party libraries, frameworks, CDNs, or analytics are shipped in either version.
- **Build-time tool**: [`esbuild`](https://esbuild.github.io/) (MIT License) is invoked via `npx` only to bundle the project's own ES modules into the inline script for Version B. It is not a runtime dependency; the generated file contains no esbuild code.
- **Browser APIs**: Speech output uses `window.speechSynthesis`, speech recognition uses `SpeechRecognition`/`webkitSpeechRecognition`, feedback tones use the Web Audio API, and storage uses `localStorage`. Voices and recognition engines are provided by the user's browser/operating system, not by this project.
- **Hosting**: The Space preview/metadata is read by Hugging Face Spaces; the landing page itself makes no network requests.
- **License**: This project is released under the [MIT License](LICENSE). Copyright (c) 2026 OpenPolyglot contributors.

## Verification notes

Earlier builds passed full cloud-browser route and interaction checks, including all 14 Version A routes, reading, writing and keyboard flows, speaking self-check, listening, discrimination, progress backup/restore, offline reload and navigation with the service worker, single-file Version B boot, and horizontal-overflow checks at 390 px.

For app 1.2.1 (dictionary schema 2.0.0), the cloud browser confirmed against both builds:

- Version A: all 15 routes render without uncaught errors. The dictionary reports `520 of 520 entries`; sampled cards render definitions, grammar forms, six translations, examples and register badges. Search `нужен` resolves `ну́жный` through its short-form definition, search `свидание` returns the entry with the nested phrase `до свида́ния`, and tag/text searches update the count; the clear-filters button restores the full list. Simple Mode opens phrase cards and category tabs; the Study/Simple mode toggle switches routes and body state. Service worker `sw.js` is registered with cache `slovo-shell-v1.2.1` active; its precache list has 54 entries and includes `js/views/simple.js`.
- Version B: the rebuilt standalone file boots and reports `520 of 520 entries`; all 15 routes render without uncaught errors. Sampled cards render definitions, examples, six translations and tags, and search `slang` returns the two slang-tagged entries (`кру́то`, `та́чка`). The sidebar shows app version 1.2.1; only the document and the preview proxy's own beacon load over the network.
- Not re-tested in this revision: offline reload/navigation after the cache update, the 390 px mobile layout, real speech recognition with a microphone, real `file://` double-click of Version B (blocked by cloud-browser policy), and a real missing-voice condition for speech synthesis. The earlier build passed the corresponding checks listed above.
