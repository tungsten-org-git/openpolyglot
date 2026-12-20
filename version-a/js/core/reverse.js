// Reverse-direction exercise builder (target language -> English).
// Lesson content stores target = Russian/Polish and source = English, so the
// reversed drills use the target text as the prompt and the English source as the answer.
import { stripStress } from './utils.js';

const STOPWORDS = new Set([
  'a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'for', 'and', 'or', 'but', 'is', 'are', 'am',
  'was', 'were', 'be', 'i', 'you', 'it', 'we', 'they', 'he', 'she', 'my', 'your', 'his', 'her',
  'our', 'their', 'this', 'that', 'these', 'those', 'with', 'from', 'as', 'by', 'not', 'no',
  'yes', 'so', 'do', 'does', 'did', 'can', 'will', 'would', 'have', 'has', 'had'
]);

// Sources with brackets, slashes, semicolons or colons have several variants and make poor blanks.
const SIMPLE_SOURCE = /^[A-Za-z0-9][A-Za-z0-9 '’.,!?\-]*$/;
const WORD = /^[A-Za-z][A-Za-z'’-]*$/;

const cache = new WeakMap();

function norm(value = '') {
  return stripStress(String(value ?? '')).toLowerCase().trim();
}

function hash(text = '') {
  let value = 0;
  for (let index = 0; index < text.length; index += 1) {
    value = (value * 31 + text.charCodeAt(index)) >>> 0;
  }
  return value;
}

function cleanWord(token = '') {
  return String(token).replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '');
}

function eligibleItems(lesson) {
  return [...(lesson.vocab || []), ...(lesson.phrases || [])].filter((item) => item && item.target && item.source);
}

function buildMultipleChoice(lesson, items, seed, offset, id) {
  const item = items[(seed + offset * 3) % items.length];
  const seen = new Set([norm(item.source)]);
  const distractors = [];
  for (let step = 0; step < items.length && distractors.length < 3; step += 1) {
    const candidate = items[(seed + offset * 3 + step + 1) % items.length];
    const key = norm(candidate.source);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    distractors.push(candidate.source);
  }
  const options = [...distractors];
  const answer = (seed + offset) % (options.length + 1);
  options.splice(answer, 0, item.source);
  return {
    id,
    type: 'multiple-choice',
    prompt: 'Choose the English meaning.',
    target: item.target,
    options,
    answer,
    explanation: `“${stripStress(item.target)}” means “${item.source}”.`
  };
}

function buildFillBlank(items, seed, id) {
  const start = seed % items.length;
  for (let step = 0; step < items.length; step += 1) {
    const item = items[(start + step) % items.length];
    const source = String(item.source || '').trim();
    if (!SIMPLE_SOURCE.test(source)) continue;
    const tokens = source.split(/\s+/);
    if (tokens.length < 2 || tokens.length > 9) continue;
    const candidates = tokens
      .map((token, index) => {
        const word = cleanWord(token);
        const ok = WORD.test(word) && word.length >= 3 && !STOPWORDS.has(word.toLowerCase());
        return ok ? { index, word, length: word.length } : null;
      })
      .filter(Boolean)
      .sort((left, right) => right.length - left.length || left.index - right.index);
    if (!candidates.length) continue;
    const chosen = candidates[0];
    const sentence = tokens.map((token, index) => (index === chosen.index ? '___' : token)).join(' ');
    return {
      id,
      type: 'fill-blank',
      prompt: 'Complete the English translation.',
      target: item.target,
      sentence,
      answers: [chosen.word],
      hint: `The missing word has ${chosen.word.length} letters.`,
      explanation: `“${stripStress(item.target)}” translates as “${source}”.`
    };
  }
  const fallback = items[start] || items[0];
  const source = String(fallback.source || '').trim();
  return {
    id,
    type: 'fill-blank',
    prompt: 'Complete the English translation.',
    target: fallback.target,
    sentence: '___',
    answers: [source],
    hint: '',
    explanation: `“${stripStress(fallback.target)}” translates as “${source}”.`
  };
}

function buildWordOrder(items, seed, id) {
  const start = seed % items.length;
  for (let step = 0; step < items.length; step += 1) {
    const item = items[(start + step) % items.length];
    const source = String(item.source || '').trim();
    if (!SIMPLE_SOURCE.test(source)) continue;
    const tokens = source.split(/\s+/);
    if (tokens.length < 2 || tokens.length > 8) continue;
    const answerWords = new Set(tokens.map((token) => norm(cleanWord(token))));
    const distractors = [];
    const used = new Set();
    for (let next = 0; next < items.length && distractors.length < 2; next += 1) {
      const other = items[(start + step + next + 1) % items.length];
      const words = String(other.source || '').split(/\s+/).map(cleanWord).filter((word) => WORD.test(word));
      for (const word of words) {
        const key = norm(word);
        if (!key || answerWords.has(key) || used.has(key)) continue;
        used.add(key);
        distractors.push(word);
        if (distractors.length >= 2) break;
      }
    }
    return {
      id,
      type: 'word-order',
      prompt: 'Build the English sentence.',
      target: item.target,
      answer: tokens,
      distractors,
      explanation: `“${stripStress(item.target)}” = “${source}”.`
    };
  }
  const fallback = items[start] || items[0];
  const source = String(fallback.source || '').trim();
  const tokens = source.split(/\s+/).filter(Boolean);
  return {
    id,
    type: 'word-order',
    prompt: 'Build the English sentence.',
    target: fallback.target,
    answer: tokens.length ? tokens : ['___'],
    distractors: [],
    explanation: `“${stripStress(fallback.target)}” = “${source}”.`
  };
}

function buildReverseExercises(lesson) {
  const items = eligibleItems(lesson);
  if (!items.length) return lesson.exercises || [];
  const count = Math.max(1, (lesson.exercises || []).length || 4);
  const seed = hash(lesson.id || 'lesson');
  const exercises = [];
  for (let index = 0; index < count; index += 1) {
    const id = `${lesson.id}-r${index + 1}`;
    const slot = index % 4;
    if (slot === 2) exercises.push(buildFillBlank(items, seed + index, id));
    else if (slot === 3) exercises.push(buildWordOrder(items, seed + index, id));
    else exercises.push(buildMultipleChoice(lesson, items, seed, index, id));
  }
  return exercises;
}

/** Exercises for the active direction. Reverse builds once per lesson object and caches it. */
export function exercisesForDirection(lesson, direction = 'en-ru') {
  if (direction !== 'ru-en') return lesson.exercises || [];
  if (!cache.has(lesson)) cache.set(lesson, buildReverseExercises(lesson));
  return cache.get(lesson);
}
