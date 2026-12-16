import { icon } from '../core/icons.js';
import { esc, ru } from '../core/utils.js';
import { levelStats, isLevelUnlocked, lessonStatus, recommendedLesson } from '../core/progress.js';

export function renderLearn(app, param) {
  const { data, store, index, view } = app;
  const state = store.state;
  const selectedLevel = data.levels.find((level) => level.id === param) || data.levels.find((level) => level.id === state.profile.activeLevel) || data.levels[0];
  const stats = levelStats(state, selectedLevel);
  const unlocked = isLevelUnlocked(state, data.levels, selectedLevel.id);
  const isActive = selectedLevel.id === state.profile.activeLevel;
  const recommended = recommendedLesson(state, data, index);
  const modules = index.modulesByLevel.get(selectedLevel.id) || [];
  const complete = stats.total > 0 && stats.completed === stats.total;

  const tabs = data.levels.map((level) => {
    const levelUnlocked = isLevelUnlocked(state, data.levels, level.id);
    const levelComplete = levelStats(state, level).completed === levelStats(state, level).total && levelStats(state, level).total > 0;
    return `<a class="level-tab ${level.id === selectedLevel.id ? 'is-active' : ''}" href="#/learn/${level.id}" style="--level-color:${level.color}" aria-current="${level.id === selectedLevel.id ? 'page' : 'false'}">
      <span class="level-tab__code">${esc(level.cefr)}</span>
      <span class="level-tab__name">${esc(level.title)}</span>
      <span class="level-tab__mark">${levelComplete ? icon('check') : !levelUnlocked ? icon('lock') : ''}</span>
    </a>`;
  }).join('');

  const moduleCards = modules.map((module) => {
    const moduleLessons = module.lessons.map((lesson) => index.lessonMap.get(lesson.id));
    const doneCount = moduleLessons.filter((lesson) => state.progress.lessons[lesson.id]?.completed).length;
    const moduleComplete = doneCount === moduleLessons.length && moduleLessons.length > 0;
    const lessonRows = moduleLessons.map((lesson) => {
      const status = lessonStatus(state, lesson);
      const isRecommended = recommended?.id === lesson.id;
      const progress = state.progress.lessons[lesson.id];
      const solved = Object.values(progress?.exercises || {}).filter((item) => item.solved).length;
      const buttonLabel = status === 'completed' ? 'Review' : status === 'in-progress' ? 'Continue' : isRecommended ? 'Start' : 'Open';
      return `<a class="lesson-row ${status === 'completed' ? 'is-complete' : ''} ${isRecommended ? 'is-recommended' : ''}" href="#/lesson/${lesson.id}">
        <span class="lesson-row__status">${status === 'completed' ? icon('check') : status === 'in-progress' ? icon('play') : icon('circle')}</span>
        <span class="lesson-row__main">
          <span class="lesson-row__title">${esc(lesson.title)} ${isRecommended ? '<span class="badge badge--primary">Recommended</span>' : ''}${status === 'in-progress' ? `<span class="badge badge--soft">${solved}/${lesson.exercises.length} solved</span>` : ''}</span>
          <span class="lesson-row__sub"><span class="native-inline">${ru(lesson.nativeTitle)}</span> · ${esc(lesson.subtitle)}</span>
        </span>
        <span class="lesson-row__meta"><span class="inline-meta">${icon('clock')} ${lesson.minutes} min</span><span class="lesson-row__cta">${buttonLabel} ${icon('arrow-right')}</span></span>
      </a>`;
    }).join('');

    return `<article class="module-card" style="--level-color:${selectedLevel.color}">
      <header class="module-card__head">
        <div class="module-card__icon">${icon(module.icon || 'book', 'icon icon--lg')}</div>
        <div class="module-card__title"><p class="eyebrow">Module · ${doneCount}/${moduleLessons.length} complete</p><h3>${esc(module.title)}</h3><p>${esc(module.description)}</p></div>
        <div class="module-card__state">${moduleComplete ? `<span class="badge badge--success">${icon('check')} Complete</span>` : `<span class="muted">${esc(module.subtitle)}</span>`}</div>
      </header>
      <div class="lesson-list">${lessonRows}</div>
    </article>`;
  }).join('');

  view.innerHTML = `
    <div class="page-head">
      <div><p class="eyebrow">Learn</p><h1>Your Russian course</h1><p class="lead">Six CEFR levels, two modules per level, four focused lessons each. Follow the recommended path, or explore any level freely.</p></div>
      <a class="btn btn--secondary" href="#/placement">${icon('target')} ${state.profile.placement ? 'Retake placement' : 'Placement check'}</a>
    </div>

    <nav class="level-tabs" aria-label="CEFR levels">${tabs}</nav>

    <section class="level-banner" style="--level-color:${selectedLevel.color}">
      <div class="level-banner__watermark" aria-hidden="true">${esc(selectedLevel.cefr)}</div>
      <div class="level-banner__main">
        <div class="level-banner__badges">
          <span class="level-pill level-pill--lg">${esc(selectedLevel.cefr)}</span>
          ${isActive ? `<span class="badge badge--on-dark">${icon('star')} Current level</span>` : ''}
          ${!unlocked ? `<span class="badge badge--on-dark">${icon('lock')} Ahead of your path · open to explore</span>` : (!isActive ? `<span class="badge badge--on-dark">${icon('check')} Unlocked</span>` : '')}
          ${complete ? `<span class="badge badge--on-dark">${icon('trophy')} Level complete</span>` : ''}
        </div>
        <h2>${esc(selectedLevel.title)}</h2>
        <p class="level-banner__subtitle">${esc(selectedLevel.subtitle)}</p>
        <p class="level-banner__desc">${esc(selectedLevel.description)}</p>
        <div class="chips">${selectedLevel.canDo.map((item) => `<span class="chip">${icon('check')} ${esc(item)}</span>`).join('')}</div>
      </div>
      <div class="level-banner__side">
        <div class="level-progress">
          <div class="level-progress__numbers"><strong>${stats.completed}<small>/${stats.total}</small></strong><span>lessons complete</span></div>
          <div class="progress"><span style="width:${stats.percent}%"></span></div>
          <p class="muted">${stats.total ? `${stats.percent}% of this level · ${stats.exercisesSolved}/${stats.exercisesTotal} exercises solved` : ''}</p>
        </div>
        ${!isActive ? `<button class="btn btn--light btn--block" type="button" data-set-level="${selectedLevel.id}">${unlocked ? 'Make this my level' : 'Unlock and study at this level'}</button>` : `<a class="btn btn--light btn--block" href="#/learn/${selectedLevel.id}">${icon('book')} You are studying here</a>`}
      </div>
    </section>

    ${!unlocked ? `<div class="notice">${icon('info')} <span><strong>Free exploration is on.</strong> This level unlocks on your path when you finish the level before it. You can still open any lesson now; making it your level unlocks it permanently.</span></div>` : ''}

    <div class="module-list">${moduleCards}</div>
  `;

  const setLevelButton = view.querySelector('[data-set-level]');
  if (setLevelButton) {
    setLevelButton.addEventListener('click', () => {
      const id = setLevelButton.dataset.setLevel;
      if (store.setActiveLevel(id)) {
        app.showToast(`${selectedLevel.cefr} · ${selectedLevel.title} is now your active level.`);
        renderLearn(app, id);
        app.refreshChrome();
      }
    });
  }
}
