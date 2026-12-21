// OpenPolyglot prelude for the shared build-single.mjs pipeline.
// Reads every course listed in data/courses.json and embeds each one as
// JavaScript so Version B needs no fetch() calls. Also sets the legacy
// window.__OPENPOLYGLOT_DATA__ to the default (Russian) course.
import fs from 'node:fs';
import path from 'node:path';

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function buildCourse(dataDir, entry) {
  const base = path.join(dataDir, entry.path || './');
  const course = readJson(path.join(base, entry.courseFile || 'course.json'));
  const files = course.meta.contentFiles;
  const load = (rel) => readJson(path.join(base, rel));
  const levelFiles = files.levels.map(load);
  const modules = [];
  const populatedLevels = course.levels.map((level) => {
    const file = levelFiles.find((item) => item.levelId === level.id);
    const levelModules = (file?.modules || []).map((module) => ({ ...module, levelId: level.id }));
    levelModules.forEach((module) => modules.push(module));
    return { ...level, modules: levelModules };
  });
  const i18n = {};
  const baseCode = course.meta.targetLanguage?.code;
  const overlayFile = baseCode ? path.join(base, 'i18n', `${baseCode}.json`) : null;
  if (overlayFile && fs.existsSync(overlayFile)) i18n[baseCode] = readJson(overlayFile);
  const data = {
    meta: course.meta,
    levels: populatedLevels,
    modules,
    alphabet: load(files.alphabet),
    grammar: load(files.grammar),
    placement: load(files.placement),
    dictionary: load(files.dictionary || 'dictionary.json'),
    skills: load(files.skills || 'skills.json'),
    i18n
  };
  const lessons = modules.reduce((sum, module) => sum + module.lessons.length, 0);
  return {
    data,
    stats: `${entry.label || entry.id}: ${data.levels.length} levels, ${modules.length} modules, ${lessons} lessons, ${data.dictionary.entries.length} dictionary entries, ${data.skills.reading.passages.length} reading passages`
  };
}

export async function prelude({ sourceDir, indent }) {
  const dataDir = path.join(sourceDir, 'data');
  const index = readJson(path.join(dataDir, 'courses.json'));
  const courses = {};
  const entries = index.courses || [];
  const stats = [];
  for (const entry of entries) {
    const built = buildCourse(dataDir, entry);
    courses[entry.id] = built.data;
    stats.push(built.stats);
  }
  const defaultId = index.default && courses[index.default] ? index.default : (entries[0]?.id || 'ru');
  const comment = (text) => `/* ${text.split('\n').join('\n   ')} */`;
  const script = `${comment(`OpenPolyglot embedded course data (Version B).
Courses: ${entries.map((entry) => entry.id).join(', ')}. Source: Version A data/courses.json.
Edit the JSON files in version-a/data/ and run "node scripts/build-single.mjs" to regenerate.`)}
window.__OPENPOLYGLOT_COURSES_INDEX__ = ${indent(JSON.stringify(index, null, 2), 0)};
window.__OPENPOLYGLOT_COURSES__ = {
${entries.map((entry) => `  ${JSON.stringify(entry.id)}: ${indent(JSON.stringify(courses[entry.id]), 2).trimStart()}`).join(',\n')}
};
window.__OPENPOLYGLOT_DATA__ = window.__OPENPOLYGLOT_COURSES__[${JSON.stringify(defaultId)}];`;
  return { scripts: [script], stats: `Embedded courses — ${stats.join(' | ')}` };
}
