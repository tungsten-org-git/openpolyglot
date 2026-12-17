#!/usr/bin/env node
// Build Version B: one self-contained HTML file with inline CSS, inline JS bundle, and embedded curriculum.
// Usage: node scripts/build-single.mjs   (requires network only the first time, to fetch the pinned esbuild via npx)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = path.join(root, 'version-a');
const outFile = path.join(root, 'version-b', 'index.html');
const read = (rel) => fs.readFileSync(path.join(sourceDir, rel), 'utf8');
const readJson = (rel) => JSON.parse(read(rel));

const indent = (text, spaces) => text.split('\n').map((line) => ' '.repeat(spaces) + line).join('\n');
const safeScript = (text) => text.replace(/<\/script/gi, '<\\/script');

// 1. Assemble the same normalized data shape that loadCurriculum() returns in Version A.
const course = readJson('data/course.json');
const levelFiles = course.meta.contentFiles.levels.map((rel) => readJson(`data/${rel}`));
const modules = [];
const levels = course.levels.map((level) => {
  const file = levelFiles.find((entry) => entry.levelId === level.id);
  const levelModules = (file?.modules || []).map((module) => ({ ...module, levelId: level.id }));
  modules.push(...levelModules);
  return { ...level, modules: levelModules };
});
const data = {
  meta: course.meta,
  levels,
  modules,
  alphabet: readJson(`data/${course.meta.contentFiles.alphabet}`),
  grammar: readJson(`data/${course.meta.contentFiles.grammar}`),
  placement: readJson(`data/${course.meta.contentFiles.placement}`),
  dictionary: readJson(`data/${course.meta.contentFiles.dictionary || 'dictionary.json'}`),
  skills: readJson(`data/${course.meta.contentFiles.skills || 'skills.json'}`)
};

const dataLiteral = `{
  /* Course settings: name, languages, speech code, direction, level order. */
  "meta": ${indent(JSON.stringify(data.meta, null, 2), 2)},

  /* CEFR level metadata. Each level also carries its modules below. */
  "levels": ${indent(JSON.stringify(data.levels, null, 2), 2)},

  /* Flat module list used by the engine. HOW TO ADD A MODULE: copy a module object
     (for example a1-m1), give it a new unique id and levelId, and add lessons.
     Each lesson needs: id, title, nativeTitle, subtitle, objective, minutes,
     vocab[], phrases[], grammar[], exercises[]. Exercise types: multiple-choice,
     fill-blank, word-order. Card IDs are derived from lesson id + item position,
     so append new words at the end of vocab/phrases rather than reordering them. */
  "modules": ${indent(JSON.stringify(data.modules, null, 2), 2)},

  /* Alphabet guide. Set "group" to vowel/consonant/sign and fill example fields. */
  "alphabet": ${indent(JSON.stringify(data.alphabet, null, 2), 2)},

  /* Visual grammar guides. layout "columns" renders gender columns, "explorer"
     renders a selectable diagram with items, "contrast" renders two sides + pairs. */
  "grammar": ${indent(JSON.stringify(data.grammar, null, 2), 2)},

  /* Placement check. Add multiple-choice questions and adjust recommend thresholds in js/views/placement.js. */
  "placement": ${indent(JSON.stringify(data.placement, null, 2), 2)},

  /* Comparative dictionary. HOW TO ADD AN ENTRY: append an object to "entries" with
     id, target (canonical stressed lemma), translit, ipa, pos, level, topic, definitions[]
     (1-4 senses), examples[] (target, translit, source), translations (keyed by
     translationOrder), similar[] (lang, word, ipa, meaning, note), plus gender/genitive/plural
     for nouns, aspect/aspectPartner for verbs, and optional tags. Fixed multi-word formulae
     go in phrases[] under their primary headword. See dictionary.json _howToExtend.
     HOW TO ADD A LANGUAGE: add it to "languages" with a BCP-47 speechLang and to "translationOrder". */
  "dictionary": ${indent(JSON.stringify(data.dictionary, null, 2), 2)},

  /* Five skill pillars: reading passages, writing keyboard/spelling/sentences, speaking
     items, listening dictation/dialogues/minimal pairs, and cross-linguistic discrimination.
     Every trainer reads this object; see the _howToExtend notes in data/skills.json. */
  "skills": ${indent(JSON.stringify(data.skills, null, 2), 2)}
}`;

const dataBootstrap = `/* ============================================================================
   SLOVO — SINGLE-FILE STANDALONE BUILD (Version B)

   This file is complete on its own. All CSS, JavaScript, SVG icons, and curriculum
   data are inline. It makes no network requests and runs when opened by double-click.

   HOW TO ADD A MODULE OR LESSON
   Scroll to window.__OPENPOLYGLOT_DATA__ below. In "modules", copy a module object, give it a
   new unique id and levelId, then edit its lessons. Keep exercise ids unique. Every
   vocabulary, phrase, grammar, and exercise field is plain JSON. Save the file and
   reload; progress is stored under localStorage key "slovo.state.v1".

   HOW TO ADAPT THE PLATFORM TO ANOTHER LANGUAGE PAIR
   1. In "meta", change targetLanguage (code, name, nativeName, speechLang, direction)
      and sourceLanguage. The engine never hard-codes Russian letters or Russian words.
   2. Replace "alphabet", "grammar", "placement", and the modules. Items use neutral
      keys: target (language being learned), source (learner's language), translit
      (optional romanisation), plus optional example fields. Use combining acute
      accents (U+0301) for stress; the Stress toggle hides them for display. For a
      right-to-left target set targetLanguage.direction to "rtl".
   3. Set targetLanguage.speechLang to the BCP-47 code for Web Speech (for example
      "fr-FR" or "ja-JP"). No other engine change is required unless you want a new
      presentation layout for a grammar guide or a new exercise type in js/core/quiz.js.
   4. Replace "dictionary" and "skills" as well. Their language lists
      (dictionary.languages, dictionary.translationOrder, discrimination.languages)
      drive the dictionary columns and audio comparison buttons, so no code changes
      are needed for a different language pair or additional comparison languages.

   The engine below was bundled from version-a/js/*. Edit those modules and run
   "node scripts/build-single.mjs" to regenerate this file. The data object is embedded
   as JavaScript (not fetched), so changes made directly here survive without a rebuild.
   ============================================================================ */
window.__OPENPOLYGLOT_SINGLE_FILE__ = true;
window.__OPENPOLYGLOT_DATA__ = ${dataLiteral};`;

// 2. Bundle the ES modules with a pinned esbuild. The output is an IIFE and needs no imports.
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'slovo-build-'));
const bundlePath = path.join(tempDir, 'bundle.js');
try {
  execFileSync('npx', ['--yes', 'esbuild@0.25.10', path.join(sourceDir, 'js/main.js'), '--bundle', '--format=iife', '--target=es2020', '--legal-comments=none', `--outfile=${bundlePath}`], { cwd: root, stdio: ['ignore', 'inherit', 'inherit'] });
  const bundle = fs.readFileSync(bundlePath, 'utf8');
  const engineBanner = `/* ============================================================================
   SLOVO ENGINE (language-agnostic UI, SRS, quiz, and progress modules)
   Bundled from version-a/js/main.js and its imports. No external dependencies.
   ============================================================================ */\n`;
  const engineScript = safeScript(engineBanner + bundle);

  // 3. Inline all stylesheets.
  const cssFiles = ['tokens.css', 'base.css', 'layout.css', 'components.css', 'views.css', 'skills.css'];
  const css = cssFiles.map((file) => `/* ===== css/${file} ===== */\n${read(`css/${file}`)}`).join('\n');
  if (/<\/style/i.test(css)) throw new Error('CSS unexpectedly contains a closing style tag');

  // 4. Turn Version A's HTML shell into a fully inline document.
  let html = read('index.html');
  html = html.replace(/\s*<link rel="manifest"[^>]*>/i, '');
  html = html.replace(/\s*<link rel="icon"[^>]*>/i, '');
  html = html.replace(/\s*<link rel="apple-touch-icon"[^>]*>/i, '');
  html = html.replace(/\s*<link rel="stylesheet"[^>]*>/gi, '');
  html = html.replace(/\s*<script type="module" src="js\/main\.js"><\/script>/i, '');

  const faviconSvg = read('icons/favicon.svg').replace(/\s+/g, ' ').trim();
  const faviconUri = `data:image/svg+xml,${encodeURIComponent(faviconSvg)}`;
  const headInjection = `  <link rel="icon" type="image/svg+xml" href="${faviconUri}">\n  <style>\n${css}\n  </style>`;
  if (!html.includes('</head>')) throw new Error('index.html has no closing head tag');
  html = html.replace('</head>', `${headInjection}\n</head>`);

  const scripts = `<script>\n${safeScript(dataBootstrap)}\n</script>\n<script>\n${engineScript}\n</script>\n`;
  html = html.replace('</body>', `${scripts}</body>`);

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, html, 'utf8');

  const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`Built ${path.relative(root, outFile)} (${sizeKb} KB)`);
  console.log(`Embedded ${data.levels.length} levels, ${data.modules.length} modules, ${data.modules.reduce((sum, module) => sum + module.lessons.length, 0)} lessons, ${data.dictionary.entries.length} dictionary entries, ${data.skills.reading.passages.length} reading passages.`);
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true });
}
