// Data adapter. Version A fetches JSON files; Version B reads embedded objects.
// The rest of the app only ever sees the normalized shape
// { meta, levels, modules, alphabet, grammar, placement, dictionary, skills }.
//
// Multiple courses share this one engine. data/courses.json lists them:
//   { "default": "ru", "courses": [{ "id": "ru", "label": "Russian", "path": "./", "courseFile": "course.json" }, …] }
// The active course comes from ?course=<id>, then localStorage, then the default.

export const COURSE_STORAGE_KEY = 'openpolyglot.course.v1';

function readStoredCourse() {
  try {
    return window.localStorage.getItem(COURSE_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

/** Save the chosen course id on this device. */
export function saveCourseId(courseId) {
  try {
    if (courseId) window.localStorage.setItem(COURSE_STORAGE_KEY, courseId);
  } catch {
    // Private mode: the URL parameter still selects the course for this visit.
  }
}

/** Active course id: URL parameter, then saved choice, then the index default. */
export function getCourseId(fallback = 'ru') {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('course');
    if (fromUrl) return fromUrl.toLowerCase();
  } catch {
    // location may be unavailable in tests.
  }
  return readStoredCourse() || fallback;
}


/** List the available courses for the Settings course selector. */
export async function listCourses() {
  if (window.__OPENPOLYGLOT_SINGLE_FILE__ && window.__OPENPOLYGLOT_COURSES__) {
    const bundle = window.__OPENPOLYGLOT_COURSES__;
    const index = window.__OPENPOLYGLOT_COURSES_INDEX__ || { courses: [] };
    return Object.keys(bundle).map((id) => {
      const entry = (index.courses || []).find((item) => item.id === id) || {};
      const meta = bundle[id].meta;
      return { id, label: entry.label || meta.targetLanguage.name, nativeName: entry.nativeName || meta.targetLanguage.nativeName };
    });
  }
  try {
    const base = new URL('./data/', document.baseURI);
    const response = await fetch(new URL('courses.json', base));
    if (!response.ok) throw new Error('courses index missing');
    const index = await response.json();
    return (index.courses || []).map((entry) => ({ id: entry.id, label: entry.label || entry.id, nativeName: entry.nativeName || '' }));
  } catch {
    return [];
  }
}

export async function loadCurriculum(courseId = getCourseId()) {
  if (window.__OPENPOLYGLOT_SINGLE_FILE__ && window.__OPENPOLYGLOT_DATA__) {
    if (window.__OPENPOLYGLOT_COURSES__) {
      const bundle = window.__OPENPOLYGLOT_COURSES__;
      const picked = bundle[courseId] || bundle.ru || Object.values(bundle)[0];
      if (picked) return picked;
    }
    return window.__OPENPOLYGLOT_DATA__;
  }

  // Resolve data relative to the page URL; this keeps the module bundler-friendly.
  const base = new URL('./data/', document.baseURI);
  const loadJsonAt = async (courseBase, path) => {
    const response = await fetch(new URL(path, courseBase));
    if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
    return response.json();
  };

  let index = null;
  try {
    index = await loadJsonAt(base, 'courses.json');
  } catch {
    index = null;
  }
  const courses = index?.courses || [];
  const entry = courses.find((item) => item.id === courseId) || courses.find((item) => item.id === index?.default) || courses[0]
    || { id: 'ru', path: './', courseFile: 'course.json' };
  const courseBase = new URL(entry.path || './', base);
  const course = await loadJsonAt(courseBase, entry.courseFile || 'course.json');
  const files = course.meta.contentFiles;
  const { alphabet, grammar, placement, levels } = files;
  const dictionaryFile = files.dictionary || 'dictionary.json';
  const skillsFile = files.skills || 'skills.json';
  const [alphabetData, grammarData, placementData, dictionaryData, skillsData, ...levelFiles] = await Promise.all([
    loadJsonAt(courseBase, alphabet),
    loadJsonAt(courseBase, grammar),
    loadJsonAt(courseBase, placement),
    loadJsonAt(courseBase, dictionaryFile),
    loadJsonAt(courseBase, skillsFile),
    ...levels.map((rel) => loadJsonAt(courseBase, rel))
  ]);

  // Attach modules to their level and keep one flat list for simple lookups.
  const modules = [];
  const populatedLevels = course.levels.map((level) => {
    const file = levelFiles.find((item) => item.levelId === level.id);
    const levelModules = (file?.modules || []).map((module) => ({ ...module, levelId: level.id }));
    levelModules.forEach((module) => modules.push(module));
    return { ...level, modules: levelModules };
  });

  let i18n = {};
  const baseCode = course.meta.targetLanguage?.code;
  if (baseCode) {
    try {
      i18n[baseCode] = await loadJsonAt(courseBase, `i18n/${baseCode}.json`);
    } catch {
      // Content overlays are optional; the course works with English explanatory text.
    }
  }

  return {
    meta: course.meta,
    levels: populatedLevels,
    modules,
    alphabet: alphabetData,
    grammar: grammarData,
    placement: placementData,
    dictionary: dictionaryData,
    skills: skillsData,
    i18n
  };
}
