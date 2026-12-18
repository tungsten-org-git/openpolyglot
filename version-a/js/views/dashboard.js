import { icon } from '../core/icons.js';
import { esc, ru, clamp, formatDuration, formatLongDate, wordOfDay, pluralize } from '../core/utils.js';
import { dueCards, nextDueAt } from '../core/srs.js';
import { recommendedLesson, levelStats, isLevelUnlocked, lessonProgress, overallStats } from '../core/progress.js';
import { allPillarStats, masteryLabel } from '../core/skills.js';

export function renderDashboard(app) {
  const { data, store, index, deck, view } = app;
  const state = store.state;
  const now = Date.now();
  const activeLevel = data.levels.find((level) => level.id === state.profile.activeLevel) || data.levels[0];
  const next = recommendedLesson(state, data, index);
  const nextProgress = next ? lessonProgress(state, next.id) : null;
  const activeStats = levelStats(state, activeLevel);
  const due = dueCards(deck, state.srs.cards, { now });
  const introduced = Object.values(state.srs.cards).filter((card) => card.introduced).length;
  const nextReview = nextDueAt(deck, state.srs.cards);
  const overall = overallStats(state, index);
  const todayXp = store.getXpToday(now);
  const goal = state.settings.dailyGoal;
  const goalPercent = clamp(Math.round((todayXp / goal) * 100), 0, 100);
  const ringCircumference = 2 * Math.PI * 40;
  const ringOffset = ringCircumference * (1 - goalPercent / 100);
  const hour = new Date().getHours();
  const greetings = data.meta.greetings || {};
  const greeting = hour < 12
    ? (greetings.morning || { target: 'До́брое у́тро', source: 'Good morning' })
    : hour < 18
      ? (greetings.afternoon || { target: 'До́брый день', source: 'Good afternoon' })
      : hour < 22
        ? (greetings.evening || { target: 'До́брый ве́чер', source: 'Good evening' })
        : (greetings.night || { target: 'До́брой но́чи', source: 'Good night' });
  const goalCheer = data.meta.goalCheer || 'отли́чно!';
  const word = wordOfDay(deck, now);
  const pillarCards = allPillarStats(state, data).map((pillar) => `<a class="pillar-card" href="#/${pillar.route}" style="--pillar-color:${pillar.color}" aria-label="${esc(pillar.title)} trainer: ${pillar.stats.mastery}% mastery">
      <span class="pillar-card__icon">${icon(pillar.icon)}</span>
      <span class="pillar-card__body"><strong>${esc(pillar.title)}</strong><span class="pillar-card__bar"><span style="width:${pillar.stats.mastery}%"></span></span><small>${pillar.stats.mastery}% · ${esc(masteryLabel(pillar.stats.mastery))}</small></span>
    </a>`).join('');
  const placement = state.profile.placement;
  const placementLevel = placement ? data.levels.find((level) => level.id === placement.levelId) : null;

  let continueHref = next ? `#/lesson/${next.id}` : '#/flashcards';
  const continueLabel = !next ? 'Review cards' : nextProgress?.record && Object.keys(nextProgress.exercises).length > 0 ? 'Continue lesson' : 'Start lesson';
  const activeLessonCount = overall.totalLessons;

  let reviewBody = '';
  if (due.length > 0) {
    reviewBody = `
      <div class="review-card__count">${due.length}</div>
      <p class="review-card__label">${due.length === 1 ? 'card is ready' : 'cards are ready'} for review</p>
      <p class="muted">Short reviews keep words in long-term memory.</p>
      <a class="btn btn--primary btn--block" href="#/flashcards">${icon('cards')} Review now</a>`;
  } else if (introduced === 0) {
    reviewBody = `
      <div class="review-card__empty">${icon('cards', 'icon icon--lg')}</div>
      <p class="review-card__label">Your review deck is empty</p>
      <p class="muted">Finish a lesson and its words and phrases will be added here automatically.</p>
      <a class="btn btn--secondary btn--block" href="#/flashcards">${icon('cards')} Open flashcards</a>`;
  } else {
    reviewBody = `
      <div class="review-card__empty">${icon('check', 'icon icon--lg')}</div>
      <p class="review-card__label">All caught up</p>
      <p class="muted">${nextReview ? `Next review ${formatDuration(Math.max(1, Math.ceil((nextReview - now) / 86400000)))}.` : 'No reviews are scheduled right now.'} You can still study new cards.</p>
      <a class="btn btn--secondary btn--block" href="#/flashcards">${icon('cards')} Study ahead</a>`;
  }

  const levelRows = data.levels.map((level) => {
    const stats = levelStats(state, level);
    const unlocked = isLevelUnlocked(state, data.levels, level.id);
    const isActive = level.id === activeLevel.id;
    const complete = stats.total > 0 && stats.completed === stats.total;
    return `<a class="level-row ${isActive ? 'is-active' : ''}" href="#/learn/${level.id}" style="--level-color:${level.color}">
      <span class="level-row__badge">${esc(level.cefr)}</span>
      <span class="level-row__main"><strong>${esc(level.title)}</strong><span class="level-row__bar"><span style="width:${stats.percent}%"></span></span></span>
      <span class="level-row__meta">${complete ? icon('check') : !unlocked ? icon('lock') : `${stats.completed}/${stats.total}`}</span>
    </a>`;
  }).join('');

  view.innerHTML = `
    <section class="hero">
      <div class="hero__pattern" aria-hidden="true"></div>
      <div class="hero__content">
        <p class="eyebrow eyebrow--light">${icon('sparkles')} ${esc(greeting.source)} · ${esc(formatLongDate(now))}</p>
        <h1 class="hero__greeting">${ru(greeting.target)}</h1>
        <p class="hero__lead">${next ? `Your next step is ready: <strong>${esc(next.title)}</strong> in <strong>${esc(next.level.cefr)} · ${esc(next.level.title)}</strong>.` : 'Every lesson is complete. Keep your Russian fresh with reviews and practice.'}</p>
        <div class="hero__actions">
          <a class="btn btn--light btn--lg" href="${continueHref}">${icon('play')} ${continueLabel}</a>
          <a class="btn btn--ghost-light btn--lg" href="#/placement">${icon('target')} ${placement ? 'Retake placement' : 'Find your level'}</a>
        </div>
      </div>
      <div class="hero__side">
        <div class="goal-ring" role="img" aria-label="${goalPercent}% of today's ${goal} XP goal complete">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle class="goal-ring__track" cx="50" cy="50" r="40"></circle>
            <circle class="goal-ring__value" cx="50" cy="50" r="40" stroke-dasharray="${ringCircumference.toFixed(2)}" stroke-dashoffset="${ringOffset.toFixed(2)}"></circle>
          </svg>
          <div class="goal-ring__center"><strong>${todayXp}</strong><span>/ ${goal} XP</span></div>
        </div>
        <p class="goal-ring__caption">${goalPercent >= 100 ? `Daily goal complete — ${esc(goalCheer)}` : goalPercent > 0 ? `${goalPercent}% of today's goal` : "Today's goal"}</p>
      </div>
      <div class="hero__mark" aria-hidden="true">${esc(data.meta.heroMark || 'Я')}</div>
    </section>

    <section class="stats-row" aria-label="Your learning snapshot">
      <div class="stat-card"><span class="stat-card__icon stat-card__icon--flame">${icon('flame')}</span><div><strong>${state.streak.current}</strong><span>day streak</span></div></div>
      <div class="stat-card"><span class="stat-card__icon stat-card__icon--gold">${icon('star')}</span><div><strong>${state.xp.total}</strong><span>total XP</span></div></div>
      <div class="stat-card"><span class="stat-card__icon stat-card__icon--teal">${icon('book')}</span><div><strong>${overall.completed}<small>/${activeLessonCount}</small></strong><span>lessons complete</span></div></div>
      <div class="stat-card"><span class="stat-card__icon stat-card__icon--primary">${icon('cards')}</span><div><strong>${due.length}</strong><span>${due.length === 1 ? 'card due' : 'cards due'}</span></div></div>
    </section>

    <section aria-label="Five skill pillars" style="margin-bottom:1.1rem">
      <div class="card-head card-head--row" style="margin-bottom:0.55rem"><div><p class="eyebrow">Five skill pillars</p><h2 style="font-size:1.15rem">Read · Write · Speak · Listen · Distinguish</h2></div><a class="text-link" href="#/progress">Mastery ${icon('arrow-right')}</a></div>
      <div class="pillar-strip">${pillarCards}</div>
    </section>

    <section class="dash-grid">
      <article class="card continue-card" style="--level-color:${next ? next.level.color : activeLevel.color}">
        ${next ? `
          <div class="continue-card__top">
            <span class="level-pill" style="--level-color:${next.level.color}">${esc(next.level.cefr)}</span>
            <span class="muted">${esc(next.module.title)}</span>
            ${isLevelUnlocked(state, data.levels, next.level.id) ? '' : `<span class="badge badge--soft">${icon('lock')} Preview</span>`}
          </div>
          <div class="continue-card__body">
            <div>
              <p class="eyebrow">Up next</p>
              <h2>${esc(next.title)}</h2>
              <p class="native-title">${ru(next.nativeTitle)}</p>
              <p class="lead">${esc(next.subtitle)}</p>
            </div>
            <div class="continue-card__art" aria-hidden="true">${icon(next.module.icon || 'book', 'icon icon--xl')}</div>
          </div>
          <div class="continue-card__foot">
            <span class="inline-meta">${icon('clock')} ${next.minutes} min</span>
            <span class="inline-meta">${icon('cards')} ${next.vocab.length + next.phrases.length} cards</span>
            <span class="inline-meta">${icon('target')} ${next.exercises.length} tasks</span>
            <a class="btn btn--primary" href="${continueHref}">${continueLabel} ${icon('arrow-right')}</a>
          </div>` : `
          <div class="continue-card__empty"><span class="continue-card__art">${icon('trophy', 'icon icon--xl')}</span><h2>You have completed the whole course</h2><p class="lead">Keep the language alive: review due cards, try mixed practice, or revisit any lesson.</p><div class="hero__actions"><a class="btn btn--primary" href="#/flashcards">Review cards</a><a class="btn btn--secondary" href="#/practice">Mixed practice</a></div></div>`}
      </article>

      <aside class="card review-card">
        <div class="card-head"><p class="eyebrow">Spaced repetition</p><h2>Review queue</h2></div>
        ${reviewBody}
      </aside>
    </section>

    <section class="dash-lower">
      <article class="card word-card">
        <div class="card-head card-head--row"><div><p class="eyebrow">Word of the day</p><h2>One word richer</h2></div><button class="audio-btn" type="button" data-speak="${esc(word.target)}" aria-label="Hear the word of the day">${icon('volume')}</button></div>
        <p class="word-card__target">${ru(word.target)}</p>
        <p class="translit">${esc(word.translit)}</p>
        <p class="word-card__source">${esc(word.source)}</p>
        <div class="example"><p>${ru(word.example)}</p><p class="translit">${esc(word.exampleTranslit || '')}</p><p class="muted">${esc(word.exampleSource || '')}</p></div>
        <p class="word-card__from">${esc(word.lessonTitle)} · ${esc(data.levels.find((level) => level.id === word.levelId)?.cefr || '')}</p>
      </article>

      <article class="card course-map">
        <div class="card-head card-head--row"><div><p class="eyebrow">Your path</p><h2>From first words to mastery</h2></div><a class="text-link" href="#/learn/${activeLevel.id}">Open course ${icon('arrow-right')}</a></div>
        <div class="level-list">${levelRows}</div>
        <p class="muted course-map__hint">${icon('info')} Complete a level to unlock the next one on your path. Every level stays open if you want to explore ahead.</p>
      </article>
    </section>

    <section class="callout">
      <div class="callout__icon">${icon('target')}</div>
      <div class="callout__body">
        <h3>${placement ? `Placement check: recommended level ${esc(placementLevel?.cefr || '')}` : 'Not sure where to begin?'}</h3>
        <p>${placement ? `You answered ${placement.score} of ${placement.total} questions. You can retake the check whenever you like, or change your level in Learn.` : 'Take a six-minute placement check, or pick a level manually. You can change it at any time.'}</p>
      </div>
      <a class="btn btn--secondary" href="#/placement">${placement ? 'View placement' : 'Check my level'} ${icon('arrow-right')}</a>
    </section>
  `;
}
