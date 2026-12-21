import { icon } from '../core/icons.js';
import { esc, ru, stripStress } from '../core/utils.js';
import { dueCards, newCards, buildQueue, newCardState, previewInterval, nextDueAt } from '../core/srs.js';
import { languageName } from '../core/i18n.js';

const RATING_KEYS = { 1: 'again', 2: 'hard', 3: 'good', 4: 'easy' };
const RATING_LABELS = { again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' };

let session = null;
let filterLevel = null;
let keyHandler = null;

function clearKeyHandler() {
  if (keyHandler) {
    window.removeEventListener('keydown', keyHandler);
    keyHandler = null;
  }
}

function bindKeyHandler(handler) {
  clearKeyHandler();
  keyHandler = handler;
  window.addEventListener('keydown', keyHandler);
}

function startSession(app, mode) {
  const { store, deck } = app;
  const queue = buildQueue(deck, store.state.srs.cards, { mode, levelId: filterLevel, now: Date.now(), limit: 15 });
  if (!queue.length) {
    app.showToast(app.t('No cards in that queue. Try another mode or filter.'));
    return;
  }
  session = {
    mode,
    levelId: filterLevel,
    direction: store.state.settings.direction,
    queue,
    index: 0,
    revealed: false,
    stats: { again: 0, hard: 0, good: 0, easy: 0 },
    xpEarned: 0,
    finished: false
  };
}

function setupMarkup(app) {
  const { data, store, deck } = app;
  const t = app.t;
  const locale = app.locale;
  const info = app.lang;
  const state = store.state;
  const now = Date.now();
  if (filterLevel === null) filterLevel = state.profile.activeLevel;
  const due = dueCards(deck, state.srs.cards, { levelId: filterLevel, now });
  const fresh = newCards(deck, state.srs.cards, { levelId: filterLevel });
  const inDeck = deck.filter((card) => card.levelId === filterLevel && state.srs.cards[card.id]?.introduced).length;
  const totalInFilter = deck.filter((card) => filterLevel === 'all' || card.levelId === filterLevel).length;
  const direction = state.settings.direction;
  const smartCount = Math.min(15, due.length + fresh.length);
  const dueCount = Math.min(15, due.length);
  const newCount = Math.min(12, fresh.length);
  const nextReview = nextDueAt(deck, state.srs.cards, { levelId: filterLevel });
  const filterName = filterLevel === 'all' ? t('all levels') : data.levels.find((level) => level.id === filterLevel)?.cefr || '';
  const sourceLabel = languageName(data.meta.sourceLanguage, locale, 'label');
  const targetLabel = languageName(data.meta.targetLanguage, locale, 'label');
  const nextWhen = nextReview ? new Date(nextReview).toLocaleString(locale === 'ru' ? 'ru-RU' : locale === 'pl' ? 'pl-PL' : undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : '';

  const modeCard = (mode, iconName, title, description, count, unit) => `
    <button class="mode-card mode-card--${mode}" type="button" data-start="${mode}" ${count === 0 ? 'disabled' : ''}>
      <span class="mode-card__icon">${icon(iconName)}</span>
      <span class="mode-card__body"><strong>${esc(t(title))}</strong><span>${esc(t(description))}</span></span>
      <span class="mode-card__count"><strong>${count}</strong><small>${esc(t(unit))}</small></span>
      <span class="mode-card__go">${icon('arrow-right')}</span>
    </button>`;

  return `
    <div class="page-head">
      <div><p class="eyebrow">${esc(t('Spaced repetition'))}</p><h1>${esc(t('Flashcards that remember for you'))}</h1><p class="lead">${esc(t('Each card is scheduled at the moment you are about to forget it. Rate your recall honestly: the algorithm adapts the next review to you.'))}</p></div>
      <a class="btn btn--secondary" href="#/learn/${state.profile.activeLevel}">${icon('book')} ${esc(t('Add cards from a lesson'))}</a>
    </div>

    <section class="srs-overview" aria-label="${esc(t('Deck overview'))}">
      <div class="mini-stat"><span class="mini-stat__icon">${icon('clock')}</span><div><strong>${due.length}</strong><span>${esc(t('due now'))}</span></div></div>
      <div class="mini-stat"><span class="mini-stat__icon">${icon('sparkles')}</span><div><strong>${fresh.length}</strong><span>${esc(t('new available'))}</span></div></div>
      <div class="mini-stat"><span class="mini-stat__icon">${icon('cards')}</span><div><strong>${inDeck}<small>/${totalInFilter}</small></strong><span>${esc(t('in your deck'))}</span></div></div>
    </section>

    <section class="srs-controls card">
      <div class="field">
        <label for="deck-level">${esc(t('Deck scope'))}</label>
        <select id="deck-level" class="select">
          <option value="all" ${filterLevel === 'all' ? 'selected' : ''}>${esc(t('All levels'))}</option>
          ${data.levels.map((level) => `<option value="${level.id}" ${filterLevel === level.id ? 'selected' : ''}>${level.cefr} · ${esc(level.title)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <span class="field__label">${esc(t('Card direction'))}</span>
        <div class="segmented" role="group" aria-label="${esc(t('Card direction'))}">
          <button type="button" class="segmented__btn ${direction === info.forwardValue ? 'is-active' : ''}" data-direction="${esc(info.forwardValue)}" aria-pressed="${direction === info.forwardValue}">${esc(sourceLabel)} → ${esc(targetLabel)}</button>
          <button type="button" class="segmented__btn ${direction === info.reverseValue ? 'is-active' : ''}" data-direction="${esc(info.reverseValue)}" aria-pressed="${direction === info.reverseValue}">${esc(targetLabel)} → ${esc(sourceLabel)}</button>
        </div>
      </div>
      <p class="srs-controls__note">${icon('info')} <span>${esc(t('Reviewing'))} <strong>${filterLevel === 'all' ? esc(t('all levels')) : `${esc(filterName)} · ${esc(data.levels.find((level) => level.id === filterLevel)?.title || '')}`}</strong>. ${esc(t('New cards appear from the first lesson in scope.'))}${due.length === 0 && inDeck > 0 && nextReview ? ` ${esc(t('Next scheduled review {when}.', { when: nextWhen }))}` : ''}</span></p>
    </section>

    <section class="srs-modes" aria-label="${esc(t('Study modes'))}">
      ${modeCard('smart', 'sparkles', 'Smart review', 'Due cards first, then new cards to fill the session.', smartCount, 'cards')}
      ${modeCard('due', 'clock', 'Due only', 'Review only cards whose interval has come round.', dueCount, 'due')}
      ${modeCard('new', 'cards', 'New cards', 'Meet fresh vocabulary before it is scheduled.', newCount, 'new')}
    </section>

    <p class="srs-hint">${icon('headphones')} <span>${t('Cards are added automatically when you complete a lesson. You can also study new cards from any level at any time. Use {reveal} to reveal and {rate} to rate cards.', { reveal: '<kbd>Space</kbd>', rate: '<kbd>1</kbd>–<kbd>4</kbd>' })}</span></p>
  `;
}

function studyMarkup(app) {
  const { data, store } = app;
  const t = app.t;
  const locale = app.locale;
  const info = app.lang;
  const reverse = info.reverse;
  const state = store.state;
  const settings = state.settings;
  const card = session.queue[session.index];
  const level = data.levels.find((item) => item.id === card.levelId);
  const total = session.queue.length;
  const percent = Math.round((session.index / total) * 100);
  const cardState = state.srs.cards[card.id] || newCardState();
  const learningInSentence = locale !== 'en' ? languageName(info.learning, locale, locale === 'pl' ? 'plain' : 'name') : info.learning.name;
  const audioText = reverse ? card.source : card.target;
  const audioLang = reverse ? (info.learning.speechLang || info.learning.ttsLocale || 'en-US') : '';
  const audio = `<button class="audio-btn" type="button" data-speak="${esc(audioText)}"${audioLang ? ` data-lang="${esc(audioLang)}"` : ''} aria-label="${esc(t('Hear pronunciation'))}" title="${esc(t('Hear pronunciation'))}">${icon('volume')}</button>`;
  const exampleMain = reverse ? (card.exampleSource || '') : (card.example || '');
  const exampleSub = reverse ? (card.example || '') : (card.exampleSource || '');
  const exampleMarkup = `
    <div class="example flashcard__example">
      <p class="example__target">${reverse ? esc(exampleMain) : ru(exampleMain)}</p>
      ${card.exampleTranslit ? `<p class="translit">${esc(card.exampleTranslit)}</p>` : ''}
      <p class="example__source">${reverse ? ru(exampleSub) : esc(exampleSub)}</p>
    </div>`;

  const kindLabel = t(card.kind === 'phrase' ? 'Phrase' : 'Word');
  const front = !reverse
    ? `<p class="flashcard__prompt">${esc(t('Translate into {language}', { language: learningInSentence }))}</p>
       <h2 class="flashcard__front">${esc(card.source)}</h2>
       <p class="flashcard__sub">${esc(kindLabel)}${card.note ? ` · ${esc(card.note)}` : ''}</p>`
    : `<p class="flashcard__prompt">${esc(t('Translate into {language}', { language: learningInSentence }))}</p>
       <div class="flashcard__front-row"><h2 class="flashcard__front">${ru(card.target)}</h2></div>
       <p class="flashcard__sub">${esc(kindLabel)} · ${esc(level.cefr)}</p>`;

  const back = !reverse
    ? `<p class="eyebrow">${esc(t('Answer'))}</p>
       <div class="flashcard__answer-head"><h3 class="flashcard__target">${ru(card.target)}</h3>${audio}</div>
       <p class="translit flashcard__translit">${esc(card.translit)}</p>
       ${exampleMarkup}`
    : `<p class="eyebrow">${esc(t('Answer'))}</p>
       <div class="flashcard__answer-head"><h3 class="flashcard__target">${esc(card.source)}</h3>${audio}</div>
       <p class="translit flashcard__translit">${esc(card.translit)}</p>
       ${exampleMarkup}`;

  return `
    <div class="study-top">
      <button type="button" class="back-link" data-exit-session>${icon('arrow-left')} ${esc(t('End session'))}</button>
      <span class="study-top__count">${esc(t('Card {number} of {total}', { number: session.index + 1, total }))}</span>
      <span class="badge badge--soft">${esc(level.cefr)} · ${esc(level.title)}</span>
    </div>
    <div class="progress progress--study"><span style="width:${percent}%"></span></div>

    <div class="flashcard-stage">
      <article class="flashcard ${session.revealed ? 'is-revealed' : ''}" aria-live="polite">
        <header class="flashcard__head">
          <span class="flashcard__kind">${icon(card.kind === 'phrase' ? 'sparkles' : 'cards')} ${esc(t(card.kind === 'phrase' ? 'Phrase' : 'Vocabulary'))}</span>
          <span class="muted">${esc(card.lessonTitle)}</span>
        </header>
        <div class="flashcard__front-zone">${front}</div>
        ${session.revealed ? `<div class="flashcard__divider"><span>${esc(t('Answer'))}</span></div><div class="flashcard__back-zone">${back}</div>` : ''}
      </article>

      ${session.revealed ? `
        <div class="ratings" role="group" aria-label="${esc(t('Rate how well you remembered'))}">
          ${['again', 'hard', 'good', 'easy'].map((rating, index) => `<button type="button" class="rating rating--${rating}" data-rate="${rating}">
            <span class="rating__top"><kbd>${index + 1}</kbd> ${esc(t(RATING_LABELS[rating]))}</span>
            <small>${previewInterval(cardState, rating)}</small>
          </button>`).join('')}
        </div>
        <p class="study-hint">${t('Rate how easy it was to recall the answer. <strong>Again</strong> brings the card back in 10 minutes.', { again: `<strong>${esc(t('Again'))}</strong>` })}</p>
      ` : `
        <div class="reveal-row">
          <button type="button" class="btn btn--primary btn--lg" data-reveal>${icon('sparkles')} ${esc(t('Show answer'))}</button>
          <span class="muted">${t('or press {key}', { key: '<kbd>Space</kbd>' })}</span>
        </div>
      `}
    </div>
  `;
}

function summaryMarkup(app) {
  const t = app.t;
  const total = Object.values(session.stats).reduce((sum, count) => sum + count, 0);
  const remembered = session.stats.good + session.stats.easy;
  return `
    <div class="session-summary card">
      <div class="session-summary__icon">${icon('trophy', 'icon icon--xl')}</div>
      <p class="eyebrow">${esc(t('Session complete'))}</p>
      <h1>${esc(stripStress(app.data.meta.workPraise || 'Хорошая работа!'))} <span class="session-summary__en">${esc(t('Good work!'))}</span></h1>
      <p class="lead">${esc(t('You reviewed {total} cards and earned {xp} XP. {remembered} felt solid; the rest will return sooner.', { total, xp: session.xpEarned, remembered }))}</p>
      <div class="summary-grid">
        ${['again', 'hard', 'good', 'easy'].map((rating) => `<div class="summary-tile summary-tile--${rating}"><strong>${session.stats[rating]}</strong><span>${esc(t(RATING_LABELS[rating]))}</span></div>`).join('')}
      </div>
      <div class="session-summary__actions">
        <button type="button" class="btn btn--primary" data-exit-session>${icon('cards')} ${esc(t('Back to deck'))}</button>
        <a class="btn btn--secondary" href="#/practice">${icon('target')} ${esc(t('Try mixed practice'))}</a>
        <a class="btn btn--ghost" href="#/dashboard">${icon('home')} ${esc(t('Dashboard'))}</a>
      </div>
    </div>
  `;
}

export function renderFlashcards(app) {
  const { store, view } = app;
  clearKeyHandler();

  if (session && session.direction !== store.state.settings.direction) session = null;

  if (!session) {
    view.innerHTML = setupMarkup(app);
    view.querySelector('#deck-level')?.addEventListener('change', (event) => {
      filterLevel = event.target.value;
      renderFlashcards(app);
    });
    view.querySelectorAll('[data-direction]').forEach((button) => {
      button.addEventListener('click', () => {
        store.updateSettings({ direction: button.dataset.direction });
      });
    });
    view.querySelectorAll('[data-start]').forEach((button) => {
      button.addEventListener('click', () => {
        startSession(app, button.dataset.start);
        if (session) renderFlashcards(app);
      });
    });
    return clearKeyHandler;
  }

  if (session.finished) {
    view.innerHTML = summaryMarkup(app);
    view.querySelectorAll('[data-exit-session]').forEach((button) => {
      button.addEventListener('click', () => {
        session = null;
        renderFlashcards(app);
      });
    });
    return clearKeyHandler;
  }

  view.innerHTML = studyMarkup(app);
  const card = session.queue[session.index];

  function rate(rating) {
    if (!session || session.finished || !session.revealed) return;
    store.reviewCard(card.id, rating);
    session.stats[rating] += 1;
    session.xpEarned += 2;
    session.index += 1;
    session.revealed = false;
    if (session.index >= session.queue.length) session.finished = true;
    app.refreshChrome();
    renderFlashcards(app);
  }

  view.querySelector('[data-exit-session]')?.addEventListener('click', () => {
    session = null;
    renderFlashcards(app);
  });
  view.querySelector('[data-reveal]')?.addEventListener('click', () => {
    session.revealed = true;
    renderFlashcards(app);
  });
  view.querySelectorAll('[data-rate]').forEach((button) => {
    button.addEventListener('click', () => rate(button.dataset.rate));
  });

  bindKeyHandler((event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (event.key === ' ' || event.code === 'Space') {
      if (!session.revealed) {
        event.preventDefault();
        session.revealed = true;
        renderFlashcards(app);
      }
      return;
    }
    if (session.revealed && RATING_KEYS[event.key]) {
      event.preventDefault();
      rate(RATING_KEYS[event.key]);
    }
  });

  return clearKeyHandler;
}
