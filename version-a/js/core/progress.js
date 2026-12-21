// Pure helpers that turn curriculum + saved state into progress facts.
import { isReverseDirection } from './i18n.js';
export function buildIndex(data) {
  const lessonMap = new Map();
  const lessonList = [];
  const modulesByLevel = new Map();
  for (const level of data.levels) {
    for (const module of data.modules.filter((item) => item.levelId === level.id)) {
      if (!modulesByLevel.has(level.id)) modulesByLevel.set(level.id, []);
      modulesByLevel.get(level.id).push(module);
      for (const lesson of module.lessons) {
        const entry = { ...lesson, module, level };
        lessonMap.set(lesson.id, entry);
        lessonList.push(entry);
      }
    }
  }
  return { lessonMap, lessonList, modulesByLevel };
}

/** Progress key scoped to the active direction so reverse drills keep their own answers. */
export function progressKey(lessonId, state) {
  return isReverseDirection(state?.settings?.direction) ? `${lessonId}::rev` : lessonId;
}

export function lessonProgress(state, lessonId) {
  const record = state.progress.lessons[progressKey(lessonId, state)];
  const exercises = record?.exercises || {};
  return {
    record,
    exercises,
    completed: Boolean(record?.completed),
    solvedCount: Object.values(exercises).filter((item) => item?.solved).length
  };
}

export function lessonStatus(state, lesson) {
  const progress = lessonProgress(state, lesson.id);
  if (progress.completed) return 'completed';
  if (Object.keys(progress.exercises).length > 0) return 'in-progress';
  return 'new';
}

export function levelStats(state, level) {
  const lessons = (level.modules || []).flatMap((module) => module.lessons || []);
  const total = lessons.length;
  let completed = 0;
  let started = 0;
  let exercisesSolved = 0;
  let exercisesTotal = 0;
  for (const lesson of lessons) {
    const progress = lessonProgress(state, lesson.id);
    exercisesTotal += lesson.exercises.length;
    exercisesSolved += progress.solvedCount;
    if (progress.completed) completed += 1;
    if (progress.completed || Object.keys(progress.exercises).length > 0) started += 1;
  }
  return {
    total,
    completed,
    started,
    exercisesSolved,
    exercisesTotal,
    percent: total ? Math.round((completed / total) * 100) : 0
  };
}

export function isLevelUnlocked(state, levels, levelId) {
  const index = levels.findIndex((level) => level.id === levelId);
  return index >= 0 && index <= state.profile.unlockedLevelIndex;
}

export function recommendedLesson(state, data, index) {
  const activeId = state.profile.activeLevel;
  const activeLevel = data.levels.find((level) => level.id === activeId) || data.levels[0];
  const inLevel = (level) => index.lessonList.filter((lesson) => lesson.level.id === level.id);
  const nextInActive = inLevel(activeLevel).find((lesson) => !lessonProgress(state, lesson.id).completed);
  if (nextInActive) return nextInActive;
  // Current level is complete: recommend the next unlocked level in order.
  const activeIndex = data.levels.findIndex((level) => level.id === activeLevel.id);
  for (let i = activeIndex + 1; i < data.levels.length; i += 1) {
    if (i <= state.profile.unlockedLevelIndex) {
      const candidate = inLevel(data.levels[i]).find((lesson) => !lessonProgress(state, lesson.id).completed);
      if (candidate) return candidate;
    }
  }
  return index.lessonList.find((lesson) => !lessonProgress(state, lesson.id).completed) || null;
}

export function nextLesson(index, lessonId) {
  const position = index.lessonList.findIndex((lesson) => lesson.id === lessonId);
  if (position < 0 || position >= index.lessonList.length - 1) return null;
  return index.lessonList[position + 1];
}

export function overallStats(state, index) {
  const lessons = index.lessonList;
  const completed = lessons.filter((lesson) => lessonProgress(state, lesson.id).completed).length;
  let solved = 0;
  let firstTry = 0;
  let attempts = 0;
  for (const lesson of lessons) {
    const exercises = lessonProgress(state, lesson.id).exercises;
    for (const record of Object.values(exercises)) {
      if (!record?.solved) continue;
      solved += 1;
      if (record.firstTry) firstTry += 1;
      attempts += Number(record.attempts) || 1;
    }
  }
  return {
    completed,
    totalLessons: lessons.length,
    firstTryAccuracy: solved ? Math.round((firstTry / solved) * 100) : 0,
    solvedExercises: solved
  };
}
