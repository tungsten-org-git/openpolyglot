// Local persistence and progress logic. The store is language-agnostic:
// it receives generic lesson objects from the active curriculum.
import { dayKey, shiftDayKey } from './utils.js';
import { lessonCardIds, newCardState, scheduleCard } from './srs.js';
import { progressKey } from './progress.js';
import { parseBackup, serializeBackup } from './backup.js';

export const STORAGE_KEY = 'openpolyglot.state.v1';
export const BACKUP_APP = 'tungsten-openpolyglot';
export const BACKUP_ALIASES = ['openpolyglot'];

/** Progress key per course. Russian keeps the original key for existing users. */
export function storageKeyFor(courseId) {
  return !courseId || courseId === 'ru' ? STORAGE_KEY : `openpolyglot.state.${courseId}.v1`;
}

export function defaultState() {
  return {
    version: 1,
    settings: {
      stress: true,
      translit: true,
      sound: true,
      tones: true,
      rate: 0.9,
      theme: 'light',
      dailyGoal: 50,
      flashcardDirection: 'en-ru',
      mode: 'study',
      direction: 'en-ru'
    },
    profile: {
      activeLevel: 'a1',
      unlockedLevelIndex: 0,
      placement: null
    },
    xp: { total: 0, byDay: {} },
    streak: { current: 0, best: 0, lastStudyDate: null },
    progress: { lessons: {} },
    srs: { cards: {}, reviewsTotal: 0, reviewsByDay: {} },
    practice: { sessions: 0, best: 0, correctFirstTry: 0 },
    skills: { pillars: {} }
  };
}

const PLAIN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const toNumber = (value, fallback = 0) => (Number.isFinite(Number(value)) ? Number(value) : fallback);

function mergeDefaults(base, incoming) {
  if (!isPlainObject(incoming)) return base;
  const out = { ...base };
  for (const key of Object.keys(base)) {
    if (PLAIN_KEYS.has(key) || !Object.prototype.hasOwnProperty.call(incoming, key)) continue;
    const baseValue = base[key];
    const incomingValue = incoming[key];
    if (isPlainObject(baseValue)) {
      // Merge nested settings objects key by key, keeping the defaults for missing fields.
      if (isPlainObject(incomingValue)) out[key] = mergeDefaults(baseValue, incomingValue);
    } else if (incomingValue !== undefined) {
      // Booleans, numbers and strings (including false and 0) must be copied, not skipped.
      out[key] = incomingValue;
    }
  }
  return out;
}

function normalizeState(raw, data) {
  const base = defaultState();
  const clean = isPlainObject(raw) ? raw : {};
  const state = mergeDefaults(base, clean);
  const levelIds = data.levels.map((level) => level.id);
  const now = Date.now();

  const s = state.settings;
  s.stress = s.stress !== false;
  s.translit = s.translit !== false;
  s.sound = s.sound !== false;
  s.tones = s.tones !== false;
  s.rate = Math.min(1.0, Math.max(0.5, toNumber(s.rate, 0.9)));
  s.theme = ['light', 'dark', 'auto'].includes(s.theme) ? s.theme : 'light';
  s.dailyGoal = [30, 50, 75, 100].includes(Number(s.dailyGoal)) ? Number(s.dailyGoal) : 50;
  s.flashcardDirection = ['en-ru', 'ru-en'].includes(s.flashcardDirection) ? s.flashcardDirection : 'en-ru';
  s.mode = ['study', 'simple'].includes(s.mode) ? s.mode : 'study';
  s.direction = ['en-ru', 'ru-en'].includes(s.direction) ? s.direction : 'en-ru';
  // Older builds kept a separate flashcard direction. One direction now drives the whole app.
  if (clean.settings && clean.settings.flashcardDirection && !Object.prototype.hasOwnProperty.call(clean.settings, 'direction')) {
    s.direction = ['en-ru', 'ru-en'].includes(clean.settings.flashcardDirection) ? clean.settings.flashcardDirection : s.direction;
  }
  s.flashcardDirection = s.direction;

  const p = state.profile;
  p.activeLevel = levelIds.includes(p.activeLevel) ? p.activeLevel : levelIds[0] || 'a1';
  p.unlockedLevelIndex = Math.min(Math.max(0, Math.floor(toNumber(p.unlockedLevelIndex, 0))), Math.max(0, levelIds.length - 1));
  if (!isPlainObject(p.placement) || !levelIds.includes(p.placement.levelId)) p.placement = null;

  state.xp.total = Math.max(0, toNumber(state.xp.total, 0));
  state.xp.byDay = {};
  for (const [key, value] of Object.entries(clean.xp?.byDay || {})) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(key) && Number.isFinite(Number(value))) state.xp.byDay[key] = Math.max(0, Number(value));
  }

  state.streak.current = Math.max(0, Math.floor(toNumber(state.streak.current, 0)));
  state.streak.best = Math.max(state.streak.current, Math.floor(toNumber(state.streak.best, 0)));
  const today = dayKey(now);
  const yesterday = shiftDayKey(today, -1);
  if (state.streak.lastStudyDate !== today && state.streak.lastStudyDate !== yesterday) state.streak.current = 0;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(state.streak.lastStudyDate || ''))) state.streak.lastStudyDate = null;

  state.progress.lessons = isPlainObject(clean.progress?.lessons) ? clean.progress.lessons : {};
  for (const lp of Object.values(state.progress.lessons)) {
    if (!isPlainObject(lp)) continue;
    if (!isPlainObject(lp.exercises)) lp.exercises = {};
    lp.completed = Boolean(lp.completed);
  }

  const cards = {};
  for (const [id, card] of Object.entries(clean.srs?.cards || {})) {
    if (!isPlainObject(card) || !card.introduced) continue;
    cards[id] = {
      ...newCardState(now),
      ...card,
      due: toNumber(card.due, now),
      interval: Math.max(0, toNumber(card.interval, 0)),
      ease: Math.min(2.8, Math.max(1.3, toNumber(card.ease, 2.5))),
      reps: Math.max(0, Math.floor(toNumber(card.reps, 0))),
      lapses: Math.max(0, Math.floor(toNumber(card.lapses, 0))),
      introduced: true
    };
  }
  state.srs.cards = cards;
  state.srs.reviewsTotal = Math.max(0, Math.floor(toNumber(state.srs.reviewsTotal, 0)));
  state.srs.reviewsByDay = isPlainObject(clean.srs?.reviewsByDay) ? clean.srs.reviewsByDay : {};
  state.practice.sessions = Math.max(0, Math.floor(toNumber(state.practice.sessions, 0)));
  state.practice.best = Math.max(0, Math.floor(toNumber(state.practice.best, 0)));
  state.practice.correctFirstTry = Math.max(0, Math.floor(toNumber(state.practice.correctFirstTry, 0)));

  // Skill-pillar mastery: { pillars: { read: { items: { itemId: { attempts, correct, lastAt } } } } }
  state.skills = { pillars: {} };
  const rawPillars = isPlainObject(clean.skills?.pillars) ? clean.skills.pillars : {};
  for (const [pillarId, pillar] of Object.entries(rawPillars)) {
    if (!isPlainObject(pillar) || !isPlainObject(pillar.items)) continue;
    const items = {};
    for (const [itemId, item] of Object.entries(pillar.items)) {
      if (!isPlainObject(item)) continue;
      const attempts = Math.max(0, Math.floor(toNumber(item.attempts, 0)));
      const correct = Math.min(attempts, Math.max(0, Math.floor(toNumber(item.correct, 0))));
      items[itemId] = { attempts, correct, lastAt: toNumber(item.lastAt, 0) };
    }
    state.skills.pillars[pillarId] = { items };
  }
  return state;
}

function loadRaw(storageKey) {
  try {
    const stored = window.localStorage.getItem(storageKey);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

function allLessons(level) {
  return (level.modules || []).flatMap((module) => module.lessons || []);
}

export function createStore(data, { storageKey = STORAGE_KEY } = {}) {
  let state = normalizeState(loadRaw(storageKey), data);
  const listeners = new Set();

  function persist() {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Private mode or storage full: the app still works for this session.
    }
  }

  function emit() {
    listeners.forEach((listener) => {
      try {
        listener(state);
      } catch (error) {
        console.error('Store listener failed', error);
      }
    });
  }

  function commit(mutator) {
    const result = mutator(state);
    persist();
    emit();
    return result;
  }

  function addXpToState(target, amount, now = Date.now()) {
    if (!amount) return;
    target.xp.total += amount;
    const today = dayKey(now);
    target.xp.byDay[today] = (target.xp.byDay[today] || 0) + amount;
    if (target.streak.lastStudyDate !== today) {
      const yesterday = shiftDayKey(today, -1);
      target.streak.current = target.streak.lastStudyDate === yesterday ? target.streak.current + 1 : 1;
      target.streak.lastStudyDate = today;
      target.streak.best = Math.max(target.streak.best, target.streak.current);
    }
  }

  function ensureLesson(target, lessonId) {
    const key = progressKey(lessonId, target);
    if (!isPlainObject(target.progress.lessons[key])) target.progress.lessons[key] = { exercises: {}, completed: false, completedAt: null };
    const lp = target.progress.lessons[key];
    if (!isPlainObject(lp.exercises)) lp.exercises = {};
    return lp;
  }

  function recalcUnlocks(target) {
    let unlockedId = null;
    for (let i = 0; i < data.levels.length - 1; i += 1) {
      const lessons = allLessons(data.levels[i]);
      const done = lessons.length > 0 && lessons.every((lesson) => target.progress.lessons[progressKey(lesson.id, target)]?.completed);
      if (done && target.profile.unlockedLevelIndex < i + 1) {
        target.profile.unlockedLevelIndex = i + 1;
        unlockedId = data.levels[i + 1].id;
      } else if (!done && target.profile.unlockedLevelIndex > i + 1) {
        // If a manually unlocked level is still in progress, keep its higher unlock index.
      }
    }
    return unlockedId;
  }

  return {
    get state() {
      return state;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    updateSettings(patch) {
      return commit((s) => {
        Object.assign(s.settings, patch);
        const normalized = normalizeState(s, data);
        Object.assign(s, normalized);
        return s.settings;
      });
    },
    setActiveLevel(levelId) {
      const index = data.levels.findIndex((level) => level.id === levelId);
      if (index < 0) return false;
      commit((s) => {
        s.profile.activeLevel = levelId;
        s.profile.unlockedLevelIndex = Math.max(s.profile.unlockedLevelIndex, index);
      });
      return true;
    },
    getXpToday(now = Date.now()) {
      return state.xp.byDay[dayKey(now)] || 0;
    },
    recordAttempt(lesson, exercise, correct) {
      const now = Date.now();
      return commit((s) => {
        const lp = ensureLesson(s, lesson.id);
        let rec = lp.exercises[exercise.id];
        if (!isPlainObject(rec)) rec = lp.exercises[exercise.id] = { attempts: 0, solved: false, firstTry: false };
        rec.attempts = Math.max(0, Math.floor(toNumber(rec.attempts, 0))) + 1;

        let xpGain = 0;
        let newSolve = false;
        let firstTry = false;
        let completedNow = false;
        let unlockedLevel = null;

        if (correct && !rec.solved) {
          newSolve = true;
          rec.solved = true;
          firstTry = rec.attempts === 1;
          rec.firstTry = firstTry;
          xpGain += firstTry ? 10 : 5;
        }

        if (newSolve) {
          const allSolved = lesson.exercises.length > 0 && lesson.exercises.every((item) => lp.exercises[item.id]?.solved);
          if (allSolved && !lp.completed) {
            lp.completed = true;
            lp.completedAt = now;
            completedNow = true;
            xpGain += 20;
            for (const cardId of lessonCardIds(lesson)) {
              if (!s.srs.cards[cardId]) s.srs.cards[cardId] = newCardState(now);
            }
            unlockedLevel = recalcUnlocks(s);
          }
        }

        if (xpGain) addXpToState(s, xpGain, now);
        return { solved: Boolean(rec.solved), newSolve, xpGain, firstTry, completedNow, unlockedLevel };
      });
    },
    reviewCard(cardId, rating) {
      const now = Date.now();
      return commit((s) => {
        const previous = s.srs.cards[cardId] || newCardState(now);
        const next = scheduleCard(previous, rating, now);
        s.srs.cards[cardId] = next;
        s.srs.reviewsTotal += 1;
        const today = dayKey(now);
        s.srs.reviewsByDay[today] = (s.srs.reviewsByDay[today] || 0) + 1;
        addXpToState(s, 2, now);
        return next;
      });
    },
    recordPracticeAnswer() {
      const now = Date.now();
      commit((s) => {
        s.practice.correctFirstTry += 1;
        addXpToState(s, 2, now);
      });
    },
    completePractice(score, total) {
      const now = Date.now();
      return commit((s) => {
        s.practice.sessions += 1;
        s.practice.best = Math.max(s.practice.best, total > 0 ? Math.round((score / total) * 100) : 0);
        addXpToState(s, 5, now);
        return 5;
      });
    },
    recordSkillAnswer(pillarId, itemId, correct) {
      const now = Date.now();
      return commit((s) => {
        if (!isPlainObject(s.skills.pillars[pillarId])) s.skills.pillars[pillarId] = { items: {} };
        const pillar = s.skills.pillars[pillarId];
        if (!isPlainObject(pillar.items)) pillar.items = {};
        const previous = isPlainObject(pillar.items[itemId]) ? pillar.items[itemId] : { attempts: 0, correct: 0, lastAt: 0 };
        const next = {
          attempts: Math.max(0, Math.floor(toNumber(previous.attempts, 0))) + 1,
          correct: Math.max(0, Math.floor(toNumber(previous.correct, 0))) + (correct ? 1 : 0),
          lastAt: now
        };
        pillar.items[itemId] = next;
        const first = Boolean(correct) && next.correct === 1;
        const xpGain = correct ? (first ? 5 : 2) : 0;
        if (xpGain) addXpToState(s, xpGain, now);
        return { correct: Boolean(correct), xpGain, first, attempts: next.attempts };
      });
    },
    completePlacement(levelId, score, total) {
      const index = data.levels.findIndex((level) => level.id === levelId);
      if (index < 0) return null;
      const now = Date.now();
      return commit((s) => {
        const first = !s.profile.placement;
        s.profile.placement = { levelId, score, total, takenAt: now };
        s.profile.activeLevel = levelId;
        s.profile.unlockedLevelIndex = Math.max(s.profile.unlockedLevelIndex, index);
        if (first) addXpToState(s, 10, now);
        return { first };
      });
    },
    exportBackup() {
      // Shared Tungsten envelope: { app: "tungsten-openpolyglot", version: 1, state }.
      return serializeBackup('openpolyglot', state);
    },
    importBackup(text) {
      const rawState = parseBackup('openpolyglot', text, { label: 'Tungsten OpenPolyglot', aliases: BACKUP_ALIASES });
      const next = normalizeState(rawState, data);
      state = next;
      persist();
      emit();
      return state;
    },
    resetAll() {
      state = defaultState();
      persist();
      emit();
      return state;
    }
  };
}
