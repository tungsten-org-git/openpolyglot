import { icon } from '../core/icons.js';
import { esc, shuffle, stripStress } from '../core/utils.js';
import { mountExercise } from '../core/quiz.js';
import { exercisesForDirection } from '../core/reverse.js';

const MODES = {
  mixed: { title: 'Mixed challenge', icon: 'shuffle', description: 'A bit of everything: choose, fill the gap, and build sentences.', types: null },
  'word-order': { title: 'Sentence builder', icon: 'layers', description: 'Put words in order and practise Russian word order and punctuation.', types: ['word-order'] },
  'fill-blank': { title: 'Case & form drills', icon: 'type', description: 'Complete sentences with the right case, ending, or preposition.', types: ['fill-blank'] },
  'multiple-choice': { title: 'Comprehension quiz', icon: 'target', description: 'Read short texts and choose the best answer, with full explanations.', types: ['multiple-choice'] }
};

let scope = 'all';
let practice = null;

function poolFor(app, mode) {
  const modeDef = MODES[mode];
  const direction = app.store.state.settings.direction;
  const exercises = [];
  for (const lesson of app.index.lessonList) {
    if (scope !== 'all' && lesson.level.id !== scope) continue;
    for (const exercise of exercisesForDirection(lesson, direction)) {
      if (modeDef.types && !modeDef.types.includes(exercise.type)) continue;
      exercises.push({ ...exercise, _lesson: lesson });
    }
  }
  return exercises;
}

function startPractice(app, mode) {
  const pool = poolFor(app, mode);
  if (!pool.length) {
    app.showToast(app.t('No exercises match that choice. Pick another scope or mode.'));
    return;
  }
  practice = {
    mode,
    scope,
    direction: app.store.state.settings.direction,
    queue: shuffle(pool).slice(0, Math.min(6, pool.length)),
    index: 0,
    firstTryCorrect: 0,
    solved: 0,
    xp: 0,
    finished: false
  };
}

function setupMarkup(app) {
  const { data, store } = app;
  const t = app.t;
  const state = store.state;
  const scopeName = scope === 'all' ? t('all levels') : data.levels.find((level) => level.id === scope)?.cefr || '';
  const modeCards = Object.entries(MODES).map(([mode, def]) => {
    const count = poolFor(app, mode).length;
    return `<button class="mode-card mode-card--practice" type="button" data-mode="${mode}" ${count === 0 ? 'disabled' : ''}>
      <span class="mode-card__icon">${icon(def.icon)}</span>
      <span class="mode-card__body"><strong>${esc(t(def.title))}</strong><span>${esc(t(def.description))}</span><em>${esc(t('{count} exercises in {scope}', { count, scope: scopeName }))}</em></span>
      <span class="mode-card__go">${icon('arrow-right')}</span>
    </button>`;
  }).join('');

  return `
    <div class="page-head">
      <div><p class="eyebrow">${esc(t('Practice lab'))}</p><h1>${esc(t('Active practice, instant feedback'))}</h1><p class="lead">${esc(t('Six-question sessions drawn from the whole course. Every answer comes with a short explanation, so a mistake becomes a lesson.'))}</p></div>
      <a class="btn btn--secondary" href="#/flashcards">${icon('cards')} ${esc(t('Review flashcards'))}</a>
    </div>

    <section class="srs-controls card">
      <div class="field">
        <label for="practice-scope">${esc(t('Practice scope'))}</label>
        <select id="practice-scope" class="select">
          <option value="all" ${scope === 'all' ? 'selected' : ''}>${esc(t('All levels'))}</option>
          ${data.levels.map((level) => `<option value="${level.id}" ${scope === level.id ? 'selected' : ''}>${level.cefr} · ${esc(level.title)}</option>`).join('')}
        </select>
      </div>
      <div class="practice-history">
        <span class="mini-stat__icon">${icon('trophy')}</span>
        <div><strong>${state.practice.sessions}</strong><span>${esc(t(state.practice.sessions === 1 ? 'session completed' : 'sessions completed'))}${state.practice.sessions ? ` · ${esc(t('best {percent}%', { percent: state.practice.best }))}` : ''}</span></div>
      </div>
    </section>

    <section class="srs-modes srs-modes--practice" aria-label="${esc(t('Practice modes'))}">${modeCards}</section>

    <div class="callout callout--soft">
      <div class="callout__icon">${icon('sparkles')}</div>
      <div class="callout__body"><h3>${esc(t('How scoring works'))}</h3><p>${esc(t('You earn +2 XP for each exercise you get right on the first try, and +5 XP for finishing a session. You can retry a wrong answer until it is correct; the explanation stays visible so you can learn from it.'))}</p></div>
    </div>
  `;
}

function sessionMarkup(app) {
  const { data } = app;
  const t = app.t;
  const modeDef = MODES[practice.mode];
  const exercise = practice.queue[practice.index];
  const total = practice.queue.length;
  const level = exercise._lesson.level;
  const scopeName = practice.scope === 'all' ? t('All levels') : data.levels.find((item) => item.id === practice.scope)?.cefr || '';
  const percent = Math.round((practice.index / total) * 100);
  const isLast = practice.index === total - 1;
  const lessonTitle = app.lang.reverse ? exercise._lesson.nativeTitle : exercise._lesson.title;
  return `
    <div class="study-top">
      <button type="button" class="back-link" data-exit-practice>${icon('arrow-left')} ${esc(t('End session'))}</button>
      <span class="study-top__count">${esc(t('Exercise {number} of {total}', { number: practice.index + 1, total }))}</span>
      <span class="badge badge--soft">${icon(modeDef.icon)} ${esc(t(modeDef.title))} · ${esc(scopeName)}</span>
    </div>
    <div class="progress progress--study"><span style="width:${percent}%"></span></div>
    <div class="practice-stage">
      <div class="practice-stage__context">
        <span class="level-pill" style="--level-color:${level.color}">${esc(level.cefr)}</span>
        <span class="muted">${esc(t('From “{title}”', { title: stripStress(lessonTitle) }))}</span>
        <span class="practice-stage__score">${icon('star')} ${esc(t('{count} first-try correct', { count: practice.firstTryCorrect }))}</span>
      </div>
      <div id="practice-exercise"></div>
      <div class="practice-continue" id="practice-continue" hidden>
        <button type="button" class="btn btn--primary btn--lg" data-continue>${isLast ? `${esc(t('See my results'))} ${icon('trophy')}` : `${esc(t('Continue'))} ${icon('arrow-right')}`}</button>
      </div>
    </div>
  `;
}

function summaryMarkup(app) {
  const t = app.t;
  const total = practice.queue.length;
  const percent = total ? Math.round((practice.firstTryCorrect / total) * 100) : 0;
  const modeDef = MODES[practice.mode];
  const meta = app.data.meta;
  const great = stripStress(meta.praiseGreat || 'Отлично');
  const good = stripStress(meta.praiseGood || 'Хорошо');
  const message = percent >= 80
    ? t('{praise}! You are ready for a harder round.', { praise: great })
    : percent >= 50
      ? t('{praise}! Review the explanations and try another round.', { praise: good })
      : t('Good effort. Read the feedback slowly, then try these ideas again.');
  return `
    <div class="session-summary card">
      <div class="session-summary__icon">${icon('trophy', 'icon icon--xl')}</div>
      <p class="eyebrow">${esc(t('Practice complete'))}</p>
      <h1>${esc(t('{percent}% first-try accuracy', { percent }))}</h1>
      <p class="lead">${esc(message)}</p>
      <div class="summary-grid summary-grid--three">
        <div class="summary-tile summary-tile--good"><strong>${practice.firstTryCorrect}</strong><span>${esc(t('first-try correct'))}</span></div>
        <div class="summary-tile summary-tile--hard"><strong>${practice.solved}</strong><span>${esc(t('of {total} solved', { total }))}</span></div>
        <div class="summary-tile summary-tile--easy"><strong>+${practice.xp}</strong><span>${esc(t('XP earned'))}</span></div>
      </div>
      <div class="session-summary__actions">
        <button type="button" class="btn btn--primary" data-retry-practice>${icon('rotate')} ${esc(t('Another {mode} round', { mode: t(modeDef.title).toLowerCase() }))}</button>
        <button type="button" class="btn btn--secondary" data-exit-practice>${icon('target')} ${esc(t('Choose another mode'))}</button>
        <a class="btn btn--ghost" href="#/dashboard">${icon('home')} ${esc(t('Dashboard'))}</a>
      </div>
    </div>
  `;
}

function finishPractice(app) {
  const bonus = app.store.completePractice(practice.firstTryCorrect, practice.queue.length);
  practice.xp += bonus;
  practice.finished = true;
  app.refreshChrome();
  renderPractice(app);
}

export function renderPractice(app) {
  const { store, view } = app;
  const t = app.t;

  // Switching direction starts a fresh pool in the new direction.
  if (practice && practice.direction !== store.state.settings.direction) practice = null;

  if (!practice) {
    view.innerHTML = setupMarkup(app);
    view.querySelector('#practice-scope')?.addEventListener('change', (event) => {
      scope = event.target.value;
      renderPractice(app);
    });
    view.querySelectorAll('[data-mode]').forEach((button) => {
      button.addEventListener('click', () => {
        startPractice(app, button.dataset.mode);
        if (practice) renderPractice(app);
      });
    });
    return;
  }

  if (practice.finished) {
    view.innerHTML = summaryMarkup(app);
    view.querySelector('[data-retry-practice]')?.addEventListener('click', () => {
      const mode = practice.mode;
      practice = null;
      startPractice(app, mode);
      if (practice) renderPractice(app);
    });
    view.querySelectorAll('[data-exit-practice]').forEach((button) => {
      button.addEventListener('click', () => {
        practice = null;
        renderPractice(app);
      });
    });
    return;
  }

  view.innerHTML = sessionMarkup(app);
  const exercise = practice.queue[practice.index];
  const continueWrap = view.querySelector('#practice-continue');
  const continueBtn = view.querySelector('[data-continue]');

  view.querySelector('[data-exit-practice]')?.addEventListener('click', () => {
    practice = null;
    renderPractice(app);
  });

  mountExercise(exercise, {
    container: view.querySelector('#practice-exercise'),
    saved: null,
    number: practice.index + 1,
    total: practice.queue.length,
    t,
    onAttempt({ correct, firstTry }) {
      if (correct && firstTry) {
        practice.firstTryCorrect += 1;
        practice.xp += 2;
        store.recordPracticeAnswer();
        app.refreshChrome();
        const score = view.querySelector('.practice-stage__score');
        if (score) score.innerHTML = `${icon('star')} ${esc(t('{count} first-try correct', { count: practice.firstTryCorrect }))}`;
      }
    },
    onSolved() {
      practice.solved += 1;
      continueWrap.hidden = false;
    }
  });

  continueBtn.addEventListener('click', () => {
    if (practice.index + 1 >= practice.queue.length) {
      finishPractice(app);
    } else {
      practice.index += 1;
      renderPractice(app);
    }
  });
}
