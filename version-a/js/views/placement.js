import { icon } from '../core/icons.js';
import { esc, ru, stripStress } from '../core/utils.js';

let attempt = null;
let result = null;

function recommendLevel(score) {
  if (score <= 1) return 'a1';
  if (score <= 3) return 'a2';
  if (score <= 5) return 'b1';
  if (score <= 7) return 'b2';
  if (score <= 10) return 'c1';
  return 'c2';
}

function startAttempt(app) {
  attempt = { index: 0, answers: new Array(app.data.placement.questions.length).fill(null) };
  result = null;
  renderPlacement(app);
}

function manualLevelGrid(app, { compact = false } = {}) {
  const { data, store } = app;
  const activeId = store.state.profile.activeLevel;
  return `<div class="manual-levels ${compact ? 'manual-levels--compact' : ''}" role="group" aria-label="Choose your level manually">
    ${data.levels.map((level) => `<button type="button" class="manual-level ${level.id === activeId ? 'is-active' : ''}" style="--level-color:${level.color}" data-manual-level="${level.id}">
      <span class="manual-level__code">${esc(level.cefr)}</span>
      <span class="manual-level__body"><strong>${esc(level.title)}</strong><small>${esc(level.subtitle)}</small></span>
      ${level.id === activeId ? `<span class="manual-level__mark">${icon('check')}</span>` : ''}
    </button>`).join('')}
  </div>`;
}

function bindManualLevels(app) {
  app.view.querySelectorAll('[data-manual-level]').forEach((button) => {
    button.addEventListener('click', () => {
      const level = app.data.levels.find((item) => item.id === button.dataset.manualLevel);
      if (!level) return;
      app.store.setActiveLevel(level.id);
      app.refreshChrome();
      app.showToast(app.t('{level} is now your active level.', { level: `${level.cefr} · ${level.title}` }));
      app.navigate(`#/learn/${level.id}`);
    });
  });
}

function introMarkup(app) {
  const { data, store } = app;
  const placement = store.state.profile.placement;
  const placementLevel = placement ? data.levels.find((level) => level.id === placement.levelId) : null;
  return `
    <div class="page-head">
      <div><p class="eyebrow">Placement</p><h1>${esc(data.placement.title)}</h1><p class="lead">${esc(data.placement.intro)}</p></div>
    </div>

    <section class="placement-intro card">
      <div class="placement-intro__art" aria-hidden="true"><span>${esc(data.meta.heroMark || 'Б')}</span><span>1</span><span>?</span></div>
      <div class="placement-intro__body">
        <p class="eyebrow">${data.placement.questions.length} questions · about ${data.placement.minutes} minutes</p>
        <h2>One check, zero pressure</h2>
        <p class="lead">The questions move from greetings to C2 idiom. Answer what you can; there is no penalty for guessing or skipping ahead. You will get a recommended level, a full answer review, and the freedom to choose a different level.</p>
        <div class="placement-intro__points">
          <span>${icon('check')} Works offline</span>
          <span>${icon('check')} Instant recommendation</span>
          <span>${icon('check')} Every answer explained</span>
        </div>
        ${placement ? `<div class="notice">${icon('info')} <span><strong>Last result:</strong> ${placement.score}/${placement.total} correct · recommended ${esc(placementLevel?.cefr || '')} ${esc(placementLevel?.title || '')}.</span></div>` : ''}
        <button type="button" class="btn btn--primary btn--lg" data-start-placement>${icon('play')} ${placement ? 'Retake placement check' : 'Start placement check'}</button>
      </div>
    </section>

    <section class="placement-manual">
      <div class="section-head"><span class="section-num">02</span><div><h2>Or choose your level manually</h2><p>Know where you want to start? Pick a level. It becomes your active level and unlocks on your path immediately. You can change it at any time.</p></div></div>
      ${manualLevelGrid(app)}
    </section>
  `;
}

function questionMarkup(app, question) {
  const total = app.data.placement.questions.length;
  const index = attempt.index;
  const selected = attempt.answers[index];
  const percent = Math.round((index / total) * 100);
  const isLast = index === total - 1;
  return `
    <div class="study-top">
      <button type="button" class="back-link" data-exit-placement>${icon('arrow-left')} Exit check</button>
      <span class="study-top__count">Question ${index + 1} of ${total}</span>
      <span class="badge badge--soft">${icon('target')} Placement check</span>
    </div>
    <div class="progress progress--study"><span style="width:${percent}%"></span></div>
    <article class="placement-question card" aria-live="polite">
      <p class="eyebrow">Choose the best answer</p>
      <h2 class="placement-question__prompt">${ru(question.prompt)}</h2>
      ${question.target ? `<p class="placement-question__target">${ru(question.target)}</p>` : ''}
      <div class="options options--placement" role="group" aria-label="Answer options">
        ${question.options.map((option, optionIndex) => `<button type="button" class="option ${selected === optionIndex ? 'is-selected' : ''}" data-option="${optionIndex}" aria-pressed="${selected === optionIndex}">
          <span class="option__letter">${String.fromCharCode(65 + optionIndex)}</span><span class="option__text">${ru(option)}</span><span class="option__mark">${selected === optionIndex ? icon('check') : ''}</span>
        </button>`).join('')}
      </div>
      <div class="placement-question__actions">
        <button type="button" class="btn btn--ghost" data-exit-placement>Exit</button>
        <button type="button" class="btn btn--primary btn--lg" data-next-question ${selected === null ? 'disabled' : ''}>${isLast ? `See my result ${icon('trophy')}` : `Next question ${icon('arrow-right')}`}</button>
      </div>
    </article>
  `;
}

function finishAttempt(app) {
  const { data, store } = app;
  const questions = data.placement.questions;
  const score = questions.reduce((sum, question, index) => sum + (attempt.answers[index] === question.answer ? 1 : 0), 0);
  const levelId = recommendLevel(score);
  const level = data.levels.find((item) => item.id === levelId) || data.levels[0];
  store.completePlacement(level.id, score, questions.length);
  app.refreshChrome();
  result = { score, total: questions.length, levelId: level.id, answers: [...attempt.answers] };
  attempt = null;
  renderPlacement(app);
}

function resultMarkup(app) {
  const { data } = app;
  const questions = data.placement.questions;
  const level = data.levels.find((item) => item.id === result.levelId) || data.levels[0];
  const percent = Math.round((result.score / result.total) * 100);
  return `
    <section class="placement-result card" style="--level-color:${level.color}">
      <div class="placement-result__top">
        <div>
          <p class="eyebrow">Placement complete</p>
          <h1>Your recommended level is <span class="result-level">${esc(level.cefr)} · ${esc(level.title)}</span></h1>
          <p class="lead">${esc(app.t('You answered {score} of {total} questions correctly ({percent}%). {description}', { score: result.score, total: result.total, percent, description: level.description }))}</p>
          <div class="hero__actions">
            <a class="btn btn--primary btn--lg" href="#/learn/${level.id}">${icon('book')} Start ${esc(level.cefr)} · ${esc(level.title)}</a>
            <button type="button" class="btn btn--secondary btn--lg" data-retake-placement>${icon('rotate')} Retake check</button>
          </div>
        </div>
        <div class="score-ring" role="img" aria-label="${result.score} out of ${result.total} correct">
          <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="goal-ring__track" cx="50" cy="50" r="40"/><circle class="goal-ring__value" cx="50" cy="50" r="40" stroke-dasharray="251.33" stroke-dashoffset="${(251.33 * (1 - result.score / result.total)).toFixed(2)}"/></svg>
          <div class="goal-ring__center"><strong>${result.score}</strong><span>/ ${result.total}</span></div>
        </div>
      </div>
                <p class="muted placement-result__note">${icon('info')} ${esc(app.t('The recommendation is a starting point, not a verdict. To study at another level, choose it below.'))} ${esc(app.t('Your level is set to {level} and unlocked on your path.', { level: level.cefr }))}</p>
    </section>

    <section class="placement-manual">
      <div class="section-head"><span class="section-num">02</span><div><h2>Prefer a different level?</h2><p>Pick any level to make it your active level. Every level and lesson stays open to explore regardless.</p></div></div>
      ${manualLevelGrid(app, { compact: true })}
    </section>

    <section class="placement-review" aria-labelledby="review-heading">
      <div class="section-head"><span class="section-num">03</span><div><h2 id="review-heading">Review every answer</h2><p>Read the explanation for each question. This is where the real placement learning happens.</p></div></div>
      <div class="review-list">
        ${questions.map((question, index) => {
          const given = result.answers[index];
          const correct = given === question.answer;
          return `<article class="review-item ${correct ? 'is-correct' : 'is-wrong'}">
            <div class="review-item__head"><span class="review-item__num">${String(index + 1).padStart(2, '0')}</span><span class="badge ${correct ? 'badge--success' : 'badge--danger'}">${correct ? `${icon('check')} Correct` : `${icon('x')} Not quite`}</span></div>
            <p class="review-item__prompt">${ru(question.prompt)}</p>
            ${question.target ? `<p class="review-item__target">${ru(question.target)}</p>` : ''}
            <p class="review-item__answer-line"><span class="review-label">Your answer:</span> ${given === null ? '<em>No answer</em>' : ru(question.options[given])}</p>
            ${correct ? '' : `<p class="review-item__answer-line"><span class="review-label">Correct answer:</span> ${ru(question.options[question.answer])}</p>`}
            <p class="review-item__explanation">${icon('info')} <span>${esc(question.explanation)}</span></p>
          </article>`;
        }).join('')}
      </div>
    </section>
  `;
}

export function renderPlacement(app) {
  const { view } = app;

  if (result) {
    view.innerHTML = resultMarkup(app);
    view.querySelector('[data-retake-placement]')?.addEventListener('click', () => startAttempt(app));
    bindManualLevels(app);
    return;
  }

  if (attempt) {
    const question = app.data.placement.questions[attempt.index];
    if (!question) {
      attempt = null;
      renderPlacement(app);
      return;
    }
    view.innerHTML = questionMarkup(app, question);
    view.querySelectorAll('[data-option]').forEach((button) => {
      button.addEventListener('click', () => {
        attempt.answers[attempt.index] = Number(button.dataset.option);
        renderPlacement(app);
      });
    });
    view.querySelectorAll('[data-exit-placement]').forEach((button) => {
      button.addEventListener('click', () => {
        attempt = null;
        renderPlacement(app);
      });
    });
    view.querySelector('[data-next-question]')?.addEventListener('click', () => {
      if (attempt.answers[attempt.index] === null) return;
      if (attempt.index + 1 >= app.data.placement.questions.length) finishAttempt(app);
      else {
        attempt.index += 1;
        renderPlacement(app);
      }
    });
    return;
  }

  view.innerHTML = introMarkup(app);
  view.querySelector('[data-start-placement]')?.addEventListener('click', () => startAttempt(app));
  bindManualLevels(app);
}

export function cleanupPlacement() {
  // Close callers (router) reset an unfinished check when leaving the page so a new visit starts clean.
  attempt = null;
}
