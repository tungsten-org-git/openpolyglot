// Data adapter. Version A fetches JSON files; Version B reads the embedded object.
// The rest of the app only ever sees the normalized shape
// { meta, levels, modules, alphabet, grammar, placement, dictionary, skills }.
export async function loadCurriculum() {
  if (window.__OPENPOLYGLOT_SINGLE_FILE__ && window.__OPENPOLYGLOT_DATA__) {
    return window.__OPENPOLYGLOT_DATA__;
  }

  // Resolve data relative to the page URL; this keeps the module bundler-friendly.
  const base = new URL('./data/', document.baseURI);
  const loadJson = async (path) => {
    const response = await fetch(new URL(path, base));
    if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
    return response.json();
  };

  const course = await loadJson('course.json');
  const files = course.meta.contentFiles;
  const { alphabet, grammar, placement, levels } = files;
  const dictionaryFile = files.dictionary || 'dictionary.json';
  const skillsFile = files.skills || 'skills.json';
  const [alphabetData, grammarData, placementData, dictionaryData, skillsData, ...levelFiles] = await Promise.all([
    loadJson(alphabet),
    loadJson(grammar),
    loadJson(placement),
    loadJson(dictionaryFile),
    loadJson(skillsFile),
    ...levels.map(loadJson)
  ]);

  // Attach modules to their level and keep one flat list for simple lookups.
  const modules = [];
  const populatedLevels = course.levels.map((level) => {
    const file = levelFiles.find((entry) => entry.levelId === level.id);
    const levelModules = (file?.modules || []).map((module) => ({ ...module, levelId: level.id }));
    levelModules.forEach((module) => modules.push(module));
    return { ...level, modules: levelModules };
  });

  return { meta: course.meta, levels: populatedLevels, modules, alphabet: alphabetData, grammar: grammarData, placement: placementData, dictionary: dictionaryData, skills: skillsData };
}
