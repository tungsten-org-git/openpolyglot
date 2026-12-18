import { icon } from '../core/icons.js';
import { esc, ru, stripStress } from '../core/utils.js';
import { dueCards, newCards, buildQueue, newCardState, previewInterval, nextDueAt } from '../core/srs.js';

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
    app.showToast('No cards in that queue. Try another mode or filter.');
    return;
  }
  session = {
    mode,
    levelId: filterLevel,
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
  const state = store.state;
  const now = Date.now();
  if (filterLevel === null) filterLevel = state.profile.activeLevel;
  const due = dueCards(deck, state.srs.cards, { levelId: filterLevel, now });
  const fresh = newCards(deck, state.srs.cards, { levelId: filterLevel });
  const inDeck = deck.filter((card) => card.levelId === filterLevel && state.srs.cards[card.id]?.introduced).length;
  const totalInFilter = deck.filter((card) => filterLevel === 'all' || card.levelId === filterLevel).length;
  const direction = state.settings.flashcardDirection;
  const smartCount = Math.min(15, due.length + fresh.length);
  const dueCount = Math.min(15, due.length);
  const newCount = Math.min(12, fresh.length);
  const nextReview = nextDueAt(deck, state.srs.cards, { levelId: filterLevel });
  const filterName = filterLevel === 'all' ? 'all levels' : data.levels.find((level) => level.id === filterLevel)?.cefr || '';

  const modeCard = (mode, iconName, title, description, count, unit) => `
    <button class="mode-card mode-card--${mode}" type="button" data-start="${mode}" ${count === 0 ? 'disabled' : ''}>
      <span class="mode-card__icon">${icon(iconName)}</span>
      <span class="mode-card__body"><strong>${title}</strong><span>${description}</span></span>
      <span class="mode-card__count"><strong>${count}</strong><small>${unit}</small></span>
      <span class="mode-card__go">${icon('arrow-right')}</span>
    </button>`;

  return `
    <div class="page-head">
      <div><p class="eyebrow">Spaced repetition</p><h1>Flashcards that remember for you</h1><p class="lead">Each card is scheduled at the moment you are about to forget it. Rate your recall honestly: the algorithm adapts the next review to you.</p></div>
      <a class="btn btn--secondary" href="#/learn/${state.profile.activeLevel}">${icon('book')} Add cards from a lesson</a>
    </div>

    <section class="srs-overview" aria-label="Deck overview">
      <div class="mini-stat"><span class="mini-stat__icon">${icon('clock')}</span><div><strong>${due.length}</strong><span>due now</span></div></div>
      <div class="mini-stat"><span class="mini-stat__icon">${icon('sparkles')}</span><div><strong>${fresh.length}</strong><span>new available</span></div></div>
      <div class="mini-stat"><span class="mini-stat__icon">${icon('cards')}</span><div><strong>${inDeck}<small>/${totalInFilter}</small></strong><span>in your deck</span></div></div>
    </section>

    <section class="srs-controls card">
      <div class="field">
        <label for="deck-level">Deck scope</label>
        <select id="deck-level" class="select">
          <option value="all" ${filterLevel === 'all' ? 'selected' : ''}>All levels</option>
          ${data.levels.map((level) => `<option value="${level.id}" ${filterLevel === level.id ? 'selected' : ''}>${level.cefr} · ${esc(level.title)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <span class="field__label">Card direction</span>
        <div class="segmented" role="group" aria-label="Card direction">
          <button type="button" class="segmented__btn ${direction === 'en-ru' ? 'is-active' : ''}" data-direction="en-ru" aria-pressed="${direction === 'en-ru'}">${esc(data.meta.sourceLanguage.name)} → ${esc(data.meta.targetLanguage.name)}</button>
          <button type="button" class="segmented__btn ${direction === 'ru-en' ? 'is-active' : ''}" data-direction="ru-en" aria-pressed="${direction === 'ru-en'}">${esc(data.meta.targetLanguage.name)} → ${esc(data.meta.sourceLanguage.name)}</button>
        </div>
      </div>
      <p class="srs-controls__note">${icon('info')} <span>Reviewing <strong>${filterLevel === 'all' ? 'all levels' : filterName + ' · ' + esc(data.levels.find((level) => level.id === filterLevel)?.title || '')}</strong>. New cards appear from the first lesson in scope.${due.length === 0 && inDeck > 0 ? (nextReview ? ` Next scheduled review ${new Date(nextReview).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' })}.` : '') : ''}</span></p>
    </section>

    <section class="srs-modes" aria-label="Study modes">
      ${modeCard('smart', 'sparkles', 'Smart review', 'Due cards first, then new cards to fill the session.', smartCount, 'cards')}
      ${modeCard('due', 'clock', 'Due only', 'Review only cards whose interval has come round.', dueCount, 'due')}
      ${modeCard('new', 'cards', 'New cards', 'Meet fresh vocabulary before it is scheduled.', newCount, 'new')}
    </section>

    <p class="srs-hint">${icon('headphones')} <span>Cards are added automatically when you complete a lesson. You can also study new cards from any level at any time. Use <kbd>Space</kbd> to reveal and <kbd>1</kbd>–<kbd>4</kbd> to rate cards.</span></p>
  `;
}

function studyMarkup(app) {
  const { data, store } = app;
  const state = store.state;
  const settings = state.settings;
  const direction = settings.flashcardDirection;
  const target = data.meta.targetLanguage;
  const card = session.queue[session.index];
  const level = data.levels.find((item) => item.id === card.levelId);
  const total = session.queue.length;
  const percent = Math.round((session.index / total) * 100);
  const cardState = state.srs.cards[card.id] || newCardState();
  const audio = `<button class="audio-btn" type="button" data-speak="${esc(card.target)}" aria-label="Hear pronunciation" title="Hear pronunciation">${icon('volume')}</button>`;
  const exampleMarkup = `
    <div class="example flashcard__example">
      <p class="example__target">${ru(card.example || '')}</p>
      ${card.exampleTranslit ? `<p class="translit">${esc(card.exampleTranslit)}</p>` : ''}
      <p class="example__source">${esc(card.exampleSource || '')}</p>
    </div>`;

  const front = direction === 'en-ru'
    ? `<p class="flashcard__prompt">Translate into ${esc(target.name)}</p>
       <h2 class="flashcard__front">${esc(card.source)}</h2>
       <p class="flashcard__sub">${card.kind === 'phrase' ? 'Phrase' : 'Word'}${card.note ? ` · ${esc(card.note)}` : ''}</p>`
    : `<p class="flashcard__prompt">What does this mean?</p>
       <div class="flashcard__front-row"><h2 class="flashcard__front">${ru(card.target)}</h2>${audio}</div>
       <p class="flashcard__sub">${card.kind === 'phrase' ? 'Phrase' : 'Word'} · ${esc(level.cefr)}</p>`;

  const back = direction === 'en-ru'
    ? `<p class="eyebrow">Answer</p>
       <div class="flashcard__answer-head"><h3 class="flashcard__target">${ru(card.target)}</h3>${audio}</div>
       <p class="translit flashcard__translit">${esc(card.translit)}</p>
       ${exampleMarkup}`
    : `<p class="eyebrow">Meaning</p>
       <h3 class="flashcard__target flashcard__target--meaning">${esc(card.source)}</h3>
       <p class="translit flashcard__translit">${esc(card.translit)}</p>
       ${exampleMarkup}`;

  return `
    <div class="study-top">
      <button type="button" class="back-link" data-exit-session>${icon('arrow-left')} End session</button>
      <span class="study-top__count">Card ${session.index + 1} of ${total}</span>
      <span class="badge badge--soft">${esc(level.cefr)} · ${esc(level.title)}</span>
    </div>
    <div class="progress progress--study"><span style="width:${percent}%"></span></div>

    <div class="flashcard-stage">
      <article class="flashcard ${session.revealed ? 'is-revealed' : ''}" aria-live="polite">
        <header class="flashcard__head">
          <span class="flashcard__kind">${icon(card.kind === 'phrase' ? 'sparkles' : 'cards')} ${card.kind === 'phrase' ? 'Phrase' : 'Vocabulary'}</span>
          <span class="muted">${esc(card.lessonTitle)}</span>
        </header>
        <div class="flashcard__front-zone">${front}</div>
        ${session.revealed ? `<div class="flashcard__divider"><span>Answer</span></div><div class="flashcard__back-zone">${back}</div>` : ''}
      </article>

      ${session.revealed ? `
        <div class="ratings" role="group" aria-label="Rate how well you remembered">
          ${['again', 'hard', 'good', 'easy'].map((rating, index) => `<button type="button" class="rating rating--${rating}" data-rate="${rating}">
            <span class="rating__top"><kbd>${index + 1}</kbd> ${RATING_LABELS[rating]}</span>
            <small>${previewInterval(cardState, rating)}</small>
          </button>`).join('')}
        </div>
        <p class="study-hint">Rate how easy it was to recall the answer. <strong>Again</strong> brings the card back in 10 minutes.</p>
      ` : `
        <div class="reveal-row">
          <button type="button" class="btn btn--primary btn--lg" data-reveal>${icon('sparkles')} Show answer</button>
          <span class="muted">or press <kbd>Space</kbd></span>
        </div>
      `}
    </div>
  `;
}

function summaryMarkup(app) {
  const total = Object.values(session.stats).reduce((sum, count) => sum + count, 0);
  const remembered = session.stats.good + session.stats.easy;
  return `
    <div class="session-summary card">
      <div class="session-summary__icon">${icon('trophy', 'icon icon--xl')}</div>
      <p class="eyebrow">Session complete</p>
      <h1>${esc(app.data.meta.workPraise || 'Хоро́шая рабо́та!')} <span class="session-summary__en">Good work!</span></h1>
      <p class="lead">You reviewed ${total} ${total === 1 ? 'card' : 'cards'} and earned ${session.xpEarned} XP. ${remembered} ${remembered === 1 ? 'card felt' : 'cards felt'} solid; the rest will return sooner.</p>
      <div class="summary-grid">
        ${['again', 'hard', 'good', 'easy'].map((rating) => `<div class="summary-tile summary-tile--${rating}"><strong>${session.stats[rating]}</strong><span>${RATING_LABELS[rating]}</span></div>`).join('')}
      </div>
      <div class="session-summary__actions">
        <button type="button" class="btn btn--primary" data-exit-session>${icon('cards')} Back to deck</button>
        <a class="btn btn--secondary" href="#/practice">${icon('target')} Try mixed practice</a>
        <a class="btn btn--ghost" href="#/dashboard">${icon('home')} Dashboard</a>
      </div>
    </div>
  `;
}

export function renderFlashcards(app) {
  const { store, view } = app;
  const state = store.state;
  clearKeyHandler();

  if (!session) {
    view.innerHTML = setupMarkup(app);
    view.querySelector('#deck-level')?.addEventListener('change', (event) => {
      filterLevel = event.target.value;
      renderFlashcards(app);
    });
    view.querySelectorAll('[data-direction]').forEach((button) => {
      button.addEventListener('click', () => {
        store.updateSettings({ flashcardDirection: button.dataset.direction });
        app.refreshChrome();
        renderFlashcards(app);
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
