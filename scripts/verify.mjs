#!/usr/bin/env node
// Data and direction audit for OpenPolyglot. Runs with plain Node, no dependencies:
//   node scripts/verify.mjs
// Checks every course JSON file, lesson exercise, skill trainer and dictionary entry,
// and the direction/language resolver in version-a/js/core/i18n.js.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.join(root, 'version-a', 'data');
const { isReverseDirection, normalizeDirection, resolveDirection, createTranslator, languageName, localizeData } = await import(
  path.join(root, 'version-a', 'js', 'core', 'i18n.js')
);
const { PL } = await import(path.join(root, 'version-a', 'js', 'core', 'i18n-pl.js'));

const errors = [];
const warnings = [];
let checks = 0;
const err = (where, message) => errors.push(`${where}: ${message}`);
const warn = (where, message) => warnings.push(`${where}: ${message}`);
const ok = (condition, where, message) => {
  checks += 1;
  if (!condition) err(where, message);
  return condition;
};

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const stripStress = (value = '') => String(value ?? '').normalize('NFC').replace(/[\u0300\u0301]/g, '');
const norm = (value = '') => stripStress(value).toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const hasCyrillic = (value = '') => /[\u0400-\u04FF]/.test(value);
const hasLatin = (value = '') => /[A-Za-z]/.test(value);
const wordsOf = (value = '') => norm(value).split(' ').filter(Boolean);

const coursesIndex = readJson(path.join(dataDir, 'courses.json'));

function expectText(where, value, label) {
  ok(typeof value === 'string' && value.trim().length > 0, where, `${label} is missing or empty`);
}

function expectPairs(where, items, { targetScript, allowEmpty = false, kind }) {
  ok(Array.isArray(items), where, `${kind} must be an array`);
  if (!Array.isArray(items)) return;
  if (!allowEmpty) ok(items.length > 0, where, `${kind} is empty`);
  const targetSeen = new Map();
  const sourceSeen = new Map();
  items.forEach((item, index) => {
    const w = `${where}.${kind}[${index}]`;
    expectText(w, item?.target, 'target');
    expectText(w, item?.source, 'source');
    if (!item?.target || !item?.source) return;
    if (targetScript === 'cyrillic') {
      ok(norm(item.target) !== norm(item.source), w, `target and source are identical (${item.target})`);
      ok(hasCyrillic(item.target), w, `target should be Cyrillic: ${item.target}`);
      ok(hasLatin(item.source), w, `English source should be Latin: ${item.source}`);
      // The source gloss may cite a Russian form in brackets, e.g. "went (past of пойти)".
      ok(!hasCyrillic(item.source) || /\([^)]*[\u0400-\u04FF][^)]*\)/.test(item.source), w, `English source contains Cyrillic outside brackets: ${item.source}`);
    } else if (targetScript === 'latin') {
      ok(hasLatin(item.target), w, `target should be Latin: ${item.target}`);
      ok(!hasCyrillic(item.target), w, `target contains Cyrillic: ${item.target}`);
      ok(hasLatin(item.source), w, `English source should be Latin: ${item.source}`);
      // Polish has cognates that are spelled the same in English (plan, test, hotel).
      if (norm(item.target) === norm(item.source)) warn(w, `target and source are the same word: ${item.target}`);
    }
    const tKey = norm(item.target);
    const sKey = norm(item.source);
    if (targetSeen.has(tKey) && targetSeen.get(tKey) !== sKey) warn(w, `target "${item.target}" also maps to "${targetSeen.get(tKey)}" elsewhere`);
    else targetSeen.set(tKey, sKey);
    if (sourceSeen.has(sKey) && sourceSeen.get(sKey) !== tKey) warn(w, `source "${item.source}" also maps to "${sourceSeen.get(sKey)}" elsewhere`);
    else sourceSeen.set(sKey, tKey);
  });
}

function checkExamples(where, items, targetScript, kind) {
  (items || []).forEach((item, index) => {
    // Phrases may omit the example block; when one example field is present, all of them must be complete.
    if (!item.example && !item.exampleSource && !item.exampleTranslit) return;
    const w = `${where}.${kind}[${index}].example`;
    expectText(w, item.example, 'example');
    expectText(w, item.exampleSource, 'exampleSource');
    if (targetScript === 'cyrillic' && item.example) ok(hasCyrillic(item.example), w, `example should be Cyrillic: ${item.example}`);
    if (targetScript === 'cyrillic' && item.exampleSource) ok(!hasCyrillic(item.exampleSource), w, `exampleSource contains Cyrillic`);
    if (targetScript === 'latin' && item.exampleSource) ok(hasLatin(item.exampleSource), w, `exampleSource should be Latin`);
    // exampleTranslit is optional; Polish examples leave it out on purpose.
    if (item.exampleTranslit !== undefined) expectText(w, item.exampleTranslit, 'exampleTranslit');
  });
}

function checkExercises(where, exercises, { targetScript, seenIds }) {
  ok(Array.isArray(exercises) && exercises.length > 0, where, 'exercises missing');
  if (!Array.isArray(exercises)) return;
  exercises.forEach((exercise, index) => {
    const w = `${where}.exercises[${index}]`;
    expectText(w, exercise?.id, 'id');
    if (!exercise?.id) return;
    ok(!seenIds.has(exercise.id), w, `duplicate exercise id ${exercise.id}`);
    seenIds.add(exercise.id);
    expectText(w, exercise.prompt, 'prompt');
    ok(['multiple-choice', 'fill-blank', 'word-order'].includes(exercise.type), w, `unknown exercise type ${exercise.type}`);
    if (exercise.type === 'multiple-choice') {
      ok(Array.isArray(exercise.options) && exercise.options.length >= 2, w, 'needs at least two options');
      const opts = exercise.options || [];
      opts.forEach((opt, oi) => expectText(`${w}.options[${oi}]`, opt, 'option'));
      const unique = new Set(opts.map(norm));
      ok(unique.size === opts.length, w, `duplicate options: ${opts.join(' | ')}`);
      ok(Number.isInteger(exercise.answer) && exercise.answer >= 0 && exercise.answer < opts.length, w, `answer index ${exercise.answer} is out of range`);
      if (targetScript === 'cyrillic') {
        opts.forEach((opt, oi) => ok(!hasLatin(opt) || !hasCyrillic(opt), `${w}.options[${oi}]`, `option mixes scripts: ${opt}`));
      }
      expectText(w, exercise.explanation, 'explanation');
    } else if (exercise.type === 'fill-blank') {
      ok(typeof exercise.sentence === 'string' && exercise.sentence.includes('___'), w, 'sentence needs one ___ blank');
      ok(Array.isArray(exercise.answers) && exercise.answers.length > 0, w, 'answers missing');
      (exercise.answers || []).forEach((answer, ai) => {
        expectText(`${w}.answers[${ai}]`, answer, 'answer');
        if (targetScript === 'cyrillic') ok(hasCyrillic(answer), `${w}.answers[${ai}]`, `answer should be Cyrillic: ${answer}`);
      });
      if (targetScript === 'cyrillic') ok(hasCyrillic(exercise.sentence), w, `sentence should be Cyrillic: ${exercise.sentence}`);
      expectText(w, exercise.explanation, 'explanation');
    } else if (exercise.type === 'word-order') {
      ok(Array.isArray(exercise.answer) && exercise.answer.length > 0, w, 'answer tokens missing');
      const tokens = exercise.answer || [];
      tokens.forEach((token, ti) => expectText(`${w}.answer[${ti}]`, token, 'token'));
      const joined = tokens.join(' ');
      if (targetScript === 'cyrillic') ok(hasCyrillic(joined), w, `answer tokens should be Cyrillic: ${joined}`);
      const distractorSet = new Set((exercise.distractors || []).map(norm));
      tokens.forEach((token) => ok(!distractorSet.has(norm(token)), w, `distractor repeats answer token "${token}"`));
      expectText(w, exercise.explanation, 'explanation');
    }
  });
}

function checkCourse(entry) {
  const courseDir = path.join(dataDir, entry.path || './');
  const courseFile = path.join(courseDir, entry.courseFile || 'course.json');
  const where = `course:${entry.id}`;
  const course = readJson(courseFile);
  const meta = course.meta || {};
  ok(meta.targetLanguage?.code === entry.id || (entry.id === 'ru' && meta.targetLanguage?.code === 'ru'), `${where}.meta`, `target code ${meta.targetLanguage?.code} does not match course id ${entry.id}`);
  ok(meta.sourceLanguage?.code === 'en', `${where}.meta`, 'this app teaches from English');
  expectText(`${where}.meta`, meta.contentVersion, 'contentVersion');
  const targetScript = meta.targetLanguage?.scriptType || 'cyrillic';

  const files = meta.contentFiles || {};
  for (const key of ['alphabet', 'grammar', 'placement', 'dictionary', 'skills']) expectText(`${where}.meta.contentFiles`, files[key], key);
  const alphabet = readJson(path.join(courseDir, files.alphabet));
  const grammar = readJson(path.join(courseDir, files.grammar));
  const placement = readJson(path.join(courseDir, files.placement));
  const dictionary = readJson(path.join(courseDir, files.dictionary || 'dictionary.json'));
  const skills = readJson(path.join(courseDir, files.skills || 'skills.json'));
  const levelFiles = (files.levels || []).map((rel) => readJson(path.join(courseDir, rel)));

  // Levels, modules and lessons
  ok(Array.isArray(course.levels) && course.levels.length === 6, `${where}.levels`, `expected 6 levels, got ${course.levels?.length}`);
  const levelIds = new Set();
  (course.levels || []).forEach((level, i) => {
    ok(!levelIds.has(level.id), `${where}.levels[${i}]`, `duplicate level ${level.id}`);
    levelIds.add(level.id);
    expectText(`${where}.level:${level.id}`, level.cefr, 'cefr');
    expectText(`${where}.level:${level.id}`, level.title, 'title');
    expectText(`${where}.level:${level.id}`, level.subtitle, 'subtitle');
    expectText(`${where}.level:${level.id}`, level.description, 'description');
    ok(Array.isArray(level.canDo) && level.canDo.length > 0, `${where}.level:${level.id}`, 'canDo missing');
  });

  const moduleIds = new Set();
  const lessonIds = new Set();
  const exerciseIds = new Set();
  let lessonCount = 0;
  let exerciseCount = 0;
  (course.levels || []).forEach((level) => {
    const file = levelFiles.find((item) => item.levelId === level.id);
    if (!ok(Boolean(file), `${where}.level:${level.id}`, 'no level file found')) return;
    const modules = file.modules || [];
    ok(modules.length >= 1, `${where}.level:${level.id}`, 'no modules');
    modules.forEach((module, mi) => {
      const mw = `${where}.level:${level.id}.module[${mi}]`;
      ok(!moduleIds.has(module.id), mw, `duplicate module id ${module.id}`);
      moduleIds.add(module.id);
      expectText(mw, module.title, 'title');
      expectText(mw, module.subtitle, 'subtitle');
      expectText(mw, module.description, 'description');
      ok(Array.isArray(module.lessons) && module.lessons.length > 0, mw, 'lessons missing');
      (module.lessons || []).forEach((lesson, li) => {
        const lw = `${where}.lesson:${lesson.id || `${level.id}-${mi}-${li}`}`;
        lessonCount += 1;
        expectText(lw, lesson.id, 'id');
        ok(!lessonIds.has(lesson.id), lw, `duplicate lesson id ${lesson.id}`);
        lessonIds.add(lesson.id);
        expectText(lw, lesson.title, 'title');
        expectText(lw, lesson.nativeTitle, 'nativeTitle');
        expectText(lw, lesson.subtitle, 'subtitle');
        expectText(lw, lesson.objective, 'objective');
        ok(Number.isFinite(lesson.minutes) && lesson.minutes > 0, lw, 'minutes must be positive');
        expectPairs(lw, lesson.vocab, { targetScript, kind: 'vocab' });
        expectPairs(lw, lesson.phrases, { targetScript, kind: 'phrases' });
        checkExamples(lw, lesson.vocab, targetScript, 'vocab');
        checkExamples(lw, lesson.phrases, targetScript, 'phrases');
        ok(Array.isArray(lesson.grammar) && lesson.grammar.length > 0, lw, 'grammar missing');
        (lesson.grammar || []).forEach((g, gi) => {
          const gw = `${lw}.grammar[${gi}]`;
          expectText(gw, g.title, 'title');
          expectText(gw, g.summary, 'summary');
          expectText(gw, g.pattern, 'pattern');
          expectText(gw, g.explanation, 'explanation');
          expectText(gw, g.tip, 'tip');
          ok(Array.isArray(g.examples) && g.examples.length > 0, gw, 'examples missing');
          (g.examples || []).forEach((ex, ei) => {
            expectText(`${gw}.examples[${ei}]`, ex.target, 'target');
            expectText(`${gw}.examples[${ei}]`, ex.source, 'source');
            if (targetScript === 'cyrillic' && ex.target) ok(hasCyrillic(ex.target), `${gw}.examples[${ei}]`, `example target should be Cyrillic: ${ex.target}`);
          });
        });
        checkExercises(lw, lesson.exercises, { targetScript, seenIds: exerciseIds });
        exerciseCount += (lesson.exercises || []).length;
      });
    });
  });

  // Alphabet
  {
    const w = `${where}.alphabet`;
    expectText(w, alphabet.title, 'title');
    expectText(w, alphabet.intro, 'intro');
    ok(Array.isArray(alphabet.letters) && alphabet.letters.length > 0, w, 'letters missing');
    const seen = new Set();
    (alphabet.letters || []).forEach((letter, i) => {
      const lw = `${w}.letter[${i}]`;
      expectText(lw, letter.upper, 'upper');
      expectText(lw, letter.lower, 'lower');
      expectText(lw, letter.name, 'name');
      expectText(lw, letter.translit, 'translit');
      expectText(lw, letter.sound, 'sound');
      expectText(lw, letter.example?.target, 'example.target');
      expectText(lw, letter.example?.source, 'example.source');
      ok(!seen.has(letter.upper), lw, `duplicate letter ${letter.upper}`);
      seen.add(letter.upper);
      if (targetScript === 'cyrillic' && letter.example?.target) ok(hasCyrillic(letter.example.target), lw, 'example target should be Cyrillic');
    });
    ok(Array.isArray(alphabet.notes) && alphabet.notes.length > 0, w, 'notes missing');
  }

  // Grammar guides
  {
    const w = `${where}.grammar`;
    expectText(w, grammar.title, 'title');
    expectText(w, grammar.intro, 'intro');
    ok(Array.isArray(grammar.guides) && grammar.guides.length > 0, w, 'guides missing');
    const guideIds = new Set();
    (grammar.guides || []).forEach((guide, i) => {
      const gw = `${w}.guide[${i}]`;
      ok(!guideIds.has(guide.id), gw, `duplicate guide id ${guide.id}`);
      guideIds.add(guide.id);
      expectText(gw, guide.label, 'label');
      expectText(gw, guide.title, 'title');
      expectText(gw, guide.intro, 'intro');
      expectText(gw, guide.tip, 'tip');
    });
  }

  // Placement
  {
    const w = `${where}.placement`;
    expectText(w, placement.title, 'title');
    expectText(w, placement.intro, 'intro');
    ok(Array.isArray(placement.questions) && placement.questions.length > 0, w, 'questions missing');
    const qIds = new Set();
    (placement.questions || []).forEach((question, i) => {
      const qw = `${w}.question[${i}]`;
      ok(!qIds.has(question.id), qw, `duplicate question id ${question.id}`);
      qIds.add(question.id);
      expectText(qw, question.prompt, 'prompt');
      ok(Array.isArray(question.options) && question.options.length >= 2, qw, 'options missing');
      const opts = question.options || [];
      ok(new Set(opts.map(norm)).size === opts.length, qw, 'duplicate options');
      ok(Number.isInteger(question.answer) && question.answer >= 0 && question.answer < opts.length, qw, `answer index ${question.answer} out of range`);
      expectText(qw, question.explanation, 'explanation');
    });
  }

  // Dictionary
  {
    const w = `${where}.dictionary`;
    expectText(w, dictionary.title, 'title');
    expectText(w, dictionary.intro, 'intro');
    ok(Array.isArray(dictionary.entries) && dictionary.entries.length > 0, w, 'entries missing');
    const order = dictionary.translationOrder || [];
    ok(order.length > 0, w, 'translationOrder missing');
    const langs = dictionary.languages || {};
    const ids = new Set();
    (dictionary.entries || []).forEach((entry, i) => {
      const ew = `${w}.entry[${i}:${entry?.id || '?'}]`;
      expectText(ew, entry?.id, 'id');
      ok(!ids.has(entry.id), ew, 'duplicate dictionary id');
      ids.add(entry.id);
      expectText(ew, entry.target, 'target');
      expectText(ew, entry.translit, 'translit');
      expectText(ew, entry.ipa, 'ipa');
      ok(Boolean(dictionary.partsOfSpeech?.[entry.pos]), ew, `unknown part of speech ${entry.pos}`);
      ok(levelIds.has(entry.level), ew, `unknown level ${entry.level}`);
      ok(Boolean(dictionary.topics?.[entry.topic]), ew, `unknown topic ${entry.topic}`);
      ok(Array.isArray(entry.definitions) && entry.definitions.length > 0, ew, 'definitions missing');
      if (targetScript === 'cyrillic') {
        ok(hasCyrillic(entry.target), ew, `target should be Cyrillic: ${entry.target}`);
        (entry.examples || []).forEach((ex, ei) => ok(hasCyrillic(ex.target), `${ew}.examples[${ei}]`, `example target should be Cyrillic`));
        (entry.similar || []).forEach((sim, si) => {
          ok(Boolean(langs[sim.lang]), `${ew}.similar[${si}]`, `unknown similar language ${sim.lang}`);
          expectText(`${ew}.similar[${si}]`, sim.word, 'word');
          expectText(`${ew}.similar[${si}]`, sim.ipa, 'ipa');
          expectText(`${ew}.similar[${si}]`, sim.meaning, 'meaning');
          expectText(`${ew}.similar[${si}]`, sim.note, 'note');
        });
      }
      (entry.translations ? order : []).forEach((code) => {
        expectText(`${ew}.translations.${code}`, entry.translations[code], `translation ${code}`);
      });
      (entry.examples || []).forEach((ex, ei) => {
        expectText(`${ew}.examples[${ei}]`, ex.target, 'target');
        expectText(`${ew}.examples[${ei}]`, ex.source, 'source');
        expectText(`${ew}.examples[${ei}]`, ex.translit, 'translit');
        ok(norm(ex.target) !== norm(ex.source), `${ew}.examples[${ei}]`, 'example target equals source');
      });
      if (entry.translations?.en && targetScript === 'cyrillic') {
        ok(hasLatin(entry.translations.en) && !hasCyrillic(entry.translations.en), ew, `English translation should be Latin: ${entry.translations.en}`);
      }
    });
  }

  // Skill trainers
  {
    const w = `${where}.skills`;
    const pillars = skills.pillars || [];
    ok(pillars.length >= 5, w, 'expected five skill pillars');
    pillars.forEach((pillar, i) => {
      expectText(`${w}.pillars[${i}]`, pillar.id, 'id');
      expectText(`${w}.pillars[${i}]`, pillar.title, 'title');
      expectText(`${w}.pillars[${i}]`, pillar.route, 'route');
    });
    const trainerKeys = ['reading', 'writing', 'speaking', 'listening', 'discrimination'];
    for (const key of trainerKeys) ok(Boolean(skills[key]), w, `trainer ${key} missing`);

    // Reading
    {
      const reading = skills.reading || {};
      expectText(`${w}.reading`, reading.intro, 'intro');
      const pIds = new Set();
      (reading.passages || []).forEach((passage, i) => {
        const pw = `${w}.reading.passage[${i}:${passage?.id || '?'}]`;
        ok(!pIds.has(passage.id), pw, 'duplicate passage id');
        pIds.add(passage.id);
        ok(levelIds.has(passage.level), pw, `unknown level ${passage.level}`);
        expectText(pw, passage.title, 'title');
        expectText(pw, passage.text, 'text');
        expectText(pw, passage.translation, 'translation');
        const passageWords = new Set(wordsOf(passage.text));
        (passage.glossary || []).forEach((gloss, gi) => {
          expectText(`${pw}.glossary[${gi}]`, gloss.word, 'word');
          expectText(`${pw}.glossary[${gi}]`, gloss.source, 'source');
          expectText(`${pw}.glossary[${gi}]`, gloss.note, 'note');
          ok(passageWords.has(norm(gloss.word).split(' ')[0] || ''), `${pw}.glossary[${gi}]`, `glossary word "${gloss.word}" does not occur in the passage`);
        });
        (passage.questions || []).forEach((q, qi) => {
          const qw = `${pw}.question[${qi}]`;
          expectText(qw, q.prompt, 'prompt');
          ok(Array.isArray(q.options) && q.options.length >= 2, qw, 'options missing');
          ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < (q.options || []).length, qw, `answer index ${q.answer} out of range`);
          expectText(qw, q.explanation, 'explanation');
        });
      });
    }

    // Writing
    {
      const writing = skills.writing || {};
      expectText(`${w}.writing`, writing.intro, 'intro');
      ok(Array.isArray(writing.keyboard?.rows) && writing.keyboard.rows.length > 0, `${w}.writing.keyboard`, 'rows missing');
      (writing.spelling || []).forEach((item, i) => {
        const iw = `${w}.writing.spelling[${i}:${item?.id || '?'}]`;
        expectText(iw, item.prompt, 'prompt');
        expectText(iw, item.answer, 'answer');
        expectText(iw, item.audio, 'audio');
        expectText(iw, item.hint, 'hint');
        expectText(iw, item.explanation, 'explanation');
        if (targetScript === 'cyrillic') ok(hasCyrillic(item.answer), iw, `answer should be Cyrillic: ${item.answer}`);
      });
      (writing.sentences || []).forEach((item, i) => {
        const iw = `${w}.writing.sentences[${i}:${item?.id || '?'}]`;
        expectText(iw, item.prompt, 'prompt');
        ok(Array.isArray(item.answer) && item.answer.length > 0, iw, 'answer tokens missing');
        expectText(iw, item.explanation, 'explanation');
        const answerSet = new Set((item.answer || []).map(norm));
        (item.distractors || []).forEach((token, ti) => ok(!answerSet.has(norm(token)), iw, `distractor "${token}" repeats answer token`));
      });
    }

    // Speaking
    {
      const speaking = skills.speaking || {};
      expectText(`${w}.speaking`, speaking.intro, 'intro');
      (speaking.items || []).forEach((item, i) => {
        const iw = `${w}.speaking.item[${i}:${item?.id || '?'}]`;
        expectText(iw, item.target, 'target');
        expectText(iw, item.en, 'English gloss (en)');
        expectText(iw, item.ipa, 'ipa');
        expectText(iw, item.translit, 'translit');
        ok(Array.isArray(item.syllables) && item.syllables.length > 0, iw, 'syllables missing');
        const compact = (value) => norm(value).replace(/\s+/g, '');
        const combined = compact((item.syllables || []).map((s) => s.text).join(''));
        // A phonetic breakdown may leave out silent letters (здра́вствуйте -> здра́-ствуй-те), so this is a warning.
        if (combined !== compact(item.target)) warn(iw, `syllables "${combined}" do not spell target "${compact(item.target)}"`);
        if (targetScript === 'cyrillic') ok(hasCyrillic(item.en) === false, iw, 'English gloss contains Cyrillic');
      });
    }

    // Listening
    {
      const listening = skills.listening || {};
      expectText(`${w}.listening`, listening.intro, 'intro');
      (listening.dictation || []).forEach((item, i) => {
        const iw = `${w}.listening.dictation[${i}:${item?.id || '?'}]`;
        expectText(iw, item.target, 'target');
        expectText(iw, item.translit, 'translit');
        expectText(iw, item.source, 'source');
        expectText(iw, item.hint, 'hint');
      });
      (listening.dialogues || []).forEach((dlg, i) => {
        const dw = `${w}.listening.dialogue[${i}:${dlg?.id || '?'}]`;
        ok(levelIds.has(dlg.level), dw, `unknown level ${dlg.level}`);
        (dlg.lines || []).forEach((line, li) => {
          expectText(`${dw}.line[${li}]`, line.target, 'target');
          expectText(`${dw}.line[${li}]`, line.source, 'source');
        });
        (dlg.questions || []).forEach((q, qi) => {
          ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < (q.options || []).length, `${dw}.question[${qi}]`, `answer index out of range`);
        });
      });
      (listening.minimalPairs || []).forEach((item, i) => {
        const iw = `${w}.listening.minimalPairs[${i}:${item?.id || '?'}]`;
        ok(Array.isArray(item.options) && item.options.length >= 2, iw, 'options missing');
        (item.options || []).forEach((opt, oi) => {
          expectText(`${iw}.options[${oi}]`, opt.target, 'target');
          expectText(`${iw}.options[${oi}]`, opt.meaning, 'meaning');
          expectText(`${iw}.options[${oi}]`, opt.note, 'note');
        });
      });
    }

    // Discrimination
    {
      const disc = skills.discrimination || {};
      expectText(`${w}.discrimination`, disc.intro, 'intro');
      const langs = disc.languages || {};
      (disc.text || []).forEach((item, i) => {
        const iw = `${w}.discrimination.text[${i}:${item?.id || '?'}]`;
        ok(Boolean(langs[item.language]), iw, `unknown language ${item.language}`);
        expectText(iw, item.snippet, 'snippet');
        expectText(iw, item.meaning, 'meaning');
        expectText(iw, item.explanation, 'explanation');
        (item.highlight || []).forEach((h) => ok(norm(item.snippet).includes(norm(h)), iw, `highlight "${h}" not in snippet`));
      });
      (disc.audio || []).forEach((group, i) => {
        const gw = `${w}.discrimination.audio[${i}:${group?.id || '?'}]`;
        expectText(gw, group.concept, 'concept');
        expectText(gw, group.explanation, 'explanation');
        expectText(gw, group.tip, 'tip');
        (group.words || []).forEach((word, wi) => {
          ok(Boolean(langs[word.lang]), `${gw}.words[${wi}]`, `unknown language ${word.lang}`);
          expectText(`${gw}.words[${wi}]`, word.word, 'word');
          expectText(`${gw}.words[${wi}]`, word.meaning, 'meaning');
          expectText(`${gw}.words[${wi}]`, word.note, 'note');
        });
      });
    }

    // Simple Mode
    {
      const simple = skills.simple || {};
      (simple.categories || []).forEach((category, i) => {
        const cw = `${w}.simple.category[${i}:${category?.id || '?'}]`;
        expectText(cw, category.title, 'title');
        (category.phrases || []).forEach((phrase, pi) => {
          const pw = `${cw}.phrase[${pi}:${phrase?.id || '?'}]`;
          const target = phrase.target ?? phrase.ru;
          const source = phrase.source ?? phrase.en;
          expectText(pw, target, 'target/ru');
          expectText(pw, source, 'source/en');
          ok(norm(target) !== norm(source), pw, 'target equals source');
          if (targetScript === 'cyrillic') {
            ok(hasCyrillic(target), pw, `target/ru should be Cyrillic: ${target}`);
            ok(hasLatin(source) && !hasCyrillic(source), pw, `source/en should be English: ${source}`);
          } else {
            ok(hasLatin(target) && !hasCyrillic(target), pw, `target should be Latin: ${target}`);
            ok(hasLatin(source) && !hasCyrillic(source), pw, `source should be Latin: ${source}`);
          }
        });
      });
    }
  }

  // Direction resolver checks
  {
    const source = meta.sourceLanguage;
    const target = meta.targetLanguage;
    const forward = `${source.code}-${target.code}`;
    const reverse = `${target.code}-${source.code}`;
    const w = `${where}.direction`;
    ok(normalizeDirection(forward, { meta }) === forward, w, `forward ${forward} should normalize to itself`);
    ok(normalizeDirection(reverse, { meta }) === reverse, w, `reverse ${reverse} should normalize to itself`);
    ok(normalizeDirection('en-ru', { meta: { sourceLanguage: { code: 'en' }, targetLanguage: { code: 'pl' } } }) === 'en-pl', w, 'legacy en-ru must map to forward');
    ok(normalizeDirection('ru-en', { meta: { sourceLanguage: { code: 'en' }, targetLanguage: { code: 'pl' } } }) === 'pl-en', w, 'legacy ru-en must map to reverse');
    ok(normalizeDirection('bogus', { meta }) === forward, w, 'unknown direction should fall back to forward');
    const fInfo = resolveDirection({ meta }, forward);
    ok(!fInfo.reverse && fInfo.base.code === 'en' && fInfo.learning.code === target.code, w, 'forward direction roles are wrong');
    ok(fInfo.locale === 'en', w, 'English base locale should be en');
    const rInfo = resolveDirection({ meta }, reverse);
    ok(rInfo.reverse && rInfo.base.code === target.code && rInfo.learning.code === 'en', w, 'reverse direction roles are wrong');
    ok(isReverseDirection(reverse) && !isReverseDirection(forward), w, 'reverse detection is wrong');
    ok(rInfo.locale === (target.code === 'ru' ? 'ru' : target.code === 'pl' ? 'pl' : 'en'), w, `reverse locale is wrong: ${rInfo.locale}`);
    ok(languageName(target, 'ru', 'label').length > 0, w, 'Russian language label missing');
    ok(languageName(target, 'pl', 'label').length > 0, w, 'Polish language label missing');
    const tRu = createTranslator('ru');
    ok(tRu('Settings') !== 'Settings', w, 'Russian translator does not translate Settings');
    const tPl = createTranslator('pl');
    ok(tPl('Settings') === 'Ustawienia', w, 'Polish translator does not translate Settings');
    const tEn = createTranslator('en');
    ok(tEn('Settings') === 'Settings', w, 'English translator should keep Settings');
    // Content overlays exist for the base languages and never change target-language examples.
    const baseDir = (where === 'course:pl' || where.startsWith('course:pl.')) ? path.join(dataDir, 'pl') : dataDir;
    const baseCode = target.code;
    const overlayPath = path.join(baseDir, 'i18n', `${baseCode}.json`);
    if (fs.existsSync(overlayPath)) {
      const overlay = readJson(overlayPath);
      const keys = Object.keys(overlay);
      ok(keys.length > 100, w, `content overlay is too small (${keys.length} entries)`);
      ok(keys.every((key) => typeof overlay[key] === 'string' && overlay[key].trim().length > 0 && !/ZXQ\d+QXZ|@@@/.test(overlay[key])), w, 'content overlay has an empty or broken value');
      const broken = Object.entries(overlay).filter(([key, value]) => /ZXQ\d+QXZ|@@@/.test(key) || /ZXQ\d+QXZ/.test(value));
      ok(broken.length === 0, w, `${broken.length} content overlay values contain translation markers`);
      const localized = localizeData({ ...courseDataForOverlay(where), i18n: { [baseCode]: overlay } }, baseCode);
      ok(localized.meta === courseDataForOverlay(where).meta || localized.meta, w, 'localized meta missing');
      const firstVocab = localized.levels[0]?.modules?.[0]?.lessons?.[0]?.vocab?.[0];
      const rawVocab = courseDataForOverlay(where).levels[0]?.modules?.[0]?.lessons?.[0]?.vocab?.[0];
      if (firstVocab && rawVocab) {
        ok(firstVocab.target === rawVocab.target, w, 'overlay changed a target-language word');
        ok(firstVocab.source === rawVocab.source, w, 'overlay changed an English example');
      }
      const rawAll = courseDataForOverlay(where);
      const localizedAll = localizeData({ ...rawAll, i18n: { [baseCode]: overlay } }, baseCode);
      const protectedKeys = new Set(['target', 'source', 'example', 'exampleSource', 'nativeTitle', 'options', 'answers', 'answer', 'translit']);
      const leaks = [];
      const compare = (a, b, trail) => {
        if (Array.isArray(a)) { a.forEach((item, idx) => compare(item, b?.[idx], `${trail}[${idx}]`)); return; }
        if (a && typeof a === 'object') {
          for (const [key, value] of Object.entries(a)) {
            if (protectedKeys.has(key)) {
              if (JSON.stringify(value) !== JSON.stringify(b?.[key])) leaks.push(`${trail}.${key}`);
            } else compare(value, b?.[key], `${trail}.${key}`);
          }
        }
      };
      compare(rawAll, localizedAll, where);
      ok(leaks.length === 0, w, `overlay changed protected target fields: ${leaks.slice(0, 5).join(', ')}`);
      ok(localized.levels[0]?.title !== courseDataForOverlay(where).levels[0]?.title, w, 'overlay did not translate the first level title');
    } else {
      err(w, `missing content overlay ${path.relative(root, overlayPath)}`);
    }
  }

  return { lessonCount, exerciseCount, dictionaryEntries: dictionary.entries?.length || 0 };
}

// Interface dictionary and hardcoded-string checks
function checkI18n() {
  const i18nPath = path.join(root, 'version-a', 'js', 'core', 'i18n.js');
  const i18nSrc = fs.readFileSync(i18nPath, 'utf8');
  const start = i18nSrc.indexOf('const RU = {');
  const end = i18nSrc.indexOf('// Pattern-based UI strings');
  ok(start >= 0 && end > start, 'i18n', 'RU dictionary block not found');
  const block = i18nSrc.slice(start, end);
  const dict = new Map();
  const unescape = (value) => value.replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  for (const match of block.matchAll(/^\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"):\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/gm)) {
    const key = unescape(match[1] ?? match[2]);
    const value = unescape(match[3] ?? match[4]);
    if (dict.has(key)) {
      if (dict.get(key) !== value) err('i18n', `conflicting translations for "${key}"`);
      continue;
    }
    dict.set(key, value);
    ok(value.trim().length > 0, 'i18n', `empty Russian translation for "${key}"`);
    const keyVars = [...key.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
    const valueVars = [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
    ok(keyVars === valueVars, 'i18n', `placeholder mismatch for "${key}": {${keyVars}} vs {${valueVars}}`);
  }
  const jsFiles = [];
  (function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      const file = path.join(dir, name);
      if (fs.statSync(file).isDirectory()) walk(file);
      else if (name.endsWith('.js') && name !== 'i18n.js') jsFiles.push(file);
    }
  })(path.join(root, 'version-a', 'js'));
  const missing = new Set();
  const literalKeys = (src) => [...src.matchAll(/(?<![A-Za-z0-9_$.])(?:app\.)?t\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g)].map((m) => unescape(m[1] ?? m[2])).filter((key) => !key.includes('${'));
  for (const file of jsFiles) {
    const src = fs.readFileSync(file, 'utf8');
    for (const key of literalKeys(src)) {
      if (!dict.has(key)) missing.add(`${path.relative(root, file)} :: ${key}`);
    }
  }
  ok(missing.size === 0, 'i18n', `${missing.size} literal t() keys have no Russian translation: ${[...missing].slice(0, 8).join(' | ')}`);
  const missingPl = new Set();
  for (const file of jsFiles) {
    const src = fs.readFileSync(file, 'utf8');
    for (const key of literalKeys(src)) {
      if (!Object.prototype.hasOwnProperty.call(PL, key)) missingPl.add(`${path.relative(root, file)} :: ${key}`);
    }
  }
  ok(missingPl.size === 0, 'i18n', `${missingPl.size} literal t() keys have no Polish translation: ${[...missingPl].slice(0, 8).join(' | ')}`);
  const plSource = fs.readFileSync(path.join(root, 'version-a', 'js', 'core', 'i18n-pl.js'), 'utf8');
  const plBody = plSource.match(/export const PL = \{([\s\S]*?)\n\};/)?.[1] || '';
  const plKeysRaw = [...plBody.matchAll(/^\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'):/gm)].map((m) => unescape(m[1] ?? m[2]));
  const plDupes = [...new Set(plKeysRaw.filter((key, index) => plKeysRaw.indexOf(key) !== index))];
  ok(plDupes.length === 0, 'i18n', `duplicate Polish dictionary keys: ${plDupes.join(', ')}`);
  for (const [key, value] of Object.entries(PL)) {
    ok(typeof value === 'string' && value.trim().length > 0, 'i18n', `empty Polish translation for "${key}"`);
    const keyVars = [...key.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
    const valueVars = [...String(value).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
    ok(keyVars === valueVars, 'i18n', `Polish placeholder mismatch for "${key}": {${keyVars}} vs {${valueVars}}`);
  }
  const tRu = createTranslator('ru');
  ok(tRu('Prefer a different level?') !== 'Prefer a different level?', 'i18n', 'skill trainer UI key is not translated');
  const i18nBundle = fs.readFileSync(path.join(root, 'version-a', 'sw.js'), 'utf8');
  ok(i18nBundle.includes('./js/core/i18n.js'), 'sw.js', 'i18n.js is not in the service worker app shell');
  ok(i18nBundle.includes('./js/core/i18n-pl.js'), 'sw.js', 'i18n-pl.js is not in the service worker app shell');
  ok(i18nBundle.includes('./data/i18n/ru.json'), 'sw.js', 'Russian content overlay is not in the service worker app shell');
  ok(i18nBundle.includes('./data/pl/i18n/pl.json'), 'sw.js', 'Polish content overlay is not in the service worker app shell');
  const indexHtml = fs.readFileSync(path.join(root, 'version-a', 'index.html'), 'utf8');
  ok(indexHtml.includes('js/main.js'), 'index.html', 'main.js entry missing');
}

checkI18n();

function courseDataForOverlay(where) {
  const isPl = where === 'course:pl' || where.startsWith('course:pl.');
  const base = isPl ? path.join(dataDir, 'pl') : dataDir;
  const course = readJson(path.join(base, 'course.json'));
  const levels = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'].map((id) => readJson(path.join(base, 'levels', `${id}.json`)));
  return {
    meta: course.meta,
    levels: course.levels.map((level) => {
      const file = levels.find((item) => item.levelId === level.id);
      return { ...level, modules: file?.modules || [] };
    })
  };
}

let totalLessons = 0;
let totalExercises = 0;
let totalDict = 0;
for (const entry of coursesIndex.courses || []) {
  const stats = checkCourse(entry);
  totalLessons += stats.lessonCount;
  totalExercises += stats.exerciseCount;
  totalDict += stats.dictionaryEntries;
}

console.log(`Checked ${coursesIndex.courses.length} courses, ${totalLessons} lessons, ${totalExercises} exercises, ${totalDict} dictionary entries, ${checks} assertions.`);
if (warnings.length) {
  console.log(`\nWarnings (${warnings.length}):`);
  warnings.slice(0, 60).forEach((line) => console.log(`  - ${line}`));
  if (warnings.length > 60) console.log(`  ... and ${warnings.length - 60} more`);
}
if (errors.length) {
  console.log(`\nErrors (${errors.length}):`);
  errors.slice(0, 120).forEach((line) => console.log(`  - ${line}`));
  if (errors.length > 120) console.log(`  ... and ${errors.length - 120} more`);
  process.exit(1);
}
console.log('\nAll data checks passed.');
