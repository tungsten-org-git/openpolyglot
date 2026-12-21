import { icon } from '../core/icons.js';
import { esc, ru, clamp, formatDuration, formatLongDate, wordOfDay, stripStress } from '../core/utils.js';
import { dueCards, nextDueAt } from '../core/srs.js';
import { recommendedLesson, levelStats, isLevelUnlocked, lessonProgress, overallStats } from '../core/progress.js';
import { allPillarStats, masteryLabel } from '../core/skills.js';

export function renderDashboard(app) {
  const { data, store, index, deck, view } = app;
  const state = store.state;
  const t = app.t;
  const locale = app.locale;
  const info = app.lang;
  const reverse = info.reverse;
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
  const learningInSentence = locale !== 'en' ? languageNameFor(info.learning, locale) : info.learning.name;
  const pillarCards = allPillarStats(state, data).map((pillar) => `<a class="pillar-card" href="#/${pillar.route}" style="--pillar-color:${pillar.color}" aria-label="${esc(t(pillar.title))}: ${pillar.stats.mastery}%">
      <span class="pillar-card__icon">${icon(pillar.icon)}</span>
      <span class="pillar-card__body"><strong>${esc(t(pillar.title))}</strong><span class="pillar-card__bar"><span style="width:${pillar.stats.mastery}%"></span></span><small>${pillar.stats.mastery}% · ${esc(t(masteryLabel(pillar.stats.mastery)))}</small></span>
    </a>`).join('');
  const placement = state.profile.placement;
  const placementLevel = placement ? data.levels.find((level) => level.id === placement.levelId) : null;

  let continueHref = next ? `#/lesson/${next.id}` : '#/flashcards';
  const continueLabel = !next ? t('Review cards') : nextProgress?.record && Object.keys(nextProgress.exercises).length > 0 ? t('Continue lesson') : t('Start lesson');
  const activeLessonCount = overall.totalLessons;
  const nextTitle = next ? (reverse ? next.nativeTitle : next.title) : '';
  const nextNative = next ? (reverse ? next.title : next.nativeTitle) : '';

  let reviewBody = '';
  if (due.length > 0) {
    reviewBody = `
      <div class="review-card__count">${due.length}</div>
      <p class="review-card__label">${esc(t(due.length === 1 ? 'card is ready' : 'cards are ready'))}</p>
      <p class="muted">${esc(t('Short reviews keep words in long-term memory.'))}</p>
      <a class="btn btn--primary btn--block" href="#/flashcards">${icon('cards')} ${esc(t('Review now'))}</a>`;
  } else if (introduced === 0) {
    reviewBody = `
      <div class="review-card__empty">${icon('cards', 'icon icon--lg')}</div>
      <p class="review-card__label">${esc(t('Your review deck is empty'))}</p>
      <p class="muted">${esc(t('Finish a lesson and its words and phrases will be added here automatically.'))}</p>
      <a class="btn btn--secondary btn--block" href="#/flashcards">${icon('cards')} ${esc(t('Open flashcards'))}</a>`;
  } else {
    const nextWhen = nextReview ? formatDuration(Math.max(1, Math.ceil((nextReview - now) / 86400000)), locale) : '';
    reviewBody = `
      <div class="review-card__empty">${icon('check', 'icon icon--lg')}</div>
      <p class="review-card__label">${esc(t('All caught up'))}</p>
      <p class="muted">${nextReview ? esc(t('Next review {when}.', { when: nextWhen })) : esc(t('No reviews are scheduled right now.'))} ${esc(t('You can still study new cards.'))}</p>
      <a class="btn btn--secondary btn--block" href="#/flashcards">${icon('cards')} ${esc(t('Study ahead'))}</a>`;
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

  const wordMain = reverse ? word.source : word.target;
  const wordSub = reverse ? word.target : word.source;
  const wordExampleMain = reverse ? (word.exampleSource || '') : word.example;
  const wordExampleSub = reverse ? word.example : (word.exampleSource || '');

  view.innerHTML = `
    <section class="hero">
      <div class="hero__pattern" aria-hidden="true"></div>
      <div class="hero__content">
        <p class="eyebrow eyebrow--light">${icon('sparkles')} ${esc(reverse ? stripStress(greeting.target) : greeting.source)} · ${esc(formatLongDate(now, locale))}</p>
        <h1 class="hero__greeting">${ru(greeting.target)}</h1>
        <p class="hero__lead">${next ? t('Your next step is ready: <strong>{title}</strong> in <strong>{level}</strong>.', { title: esc(nextTitle), level: esc(`${next.level.cefr} · ${next.level.title}`) }) : esc(t('Every lesson is complete. Keep your {language} fresh with reviews and practice.', { language: learningInSentence }))}</p>
        <div class="hero__actions">
          <a class="btn btn--light btn--lg" href="${continueHref}">${icon('play')} ${esc(continueLabel)}</a>
          <a class="btn btn--ghost-light btn--lg" href="#/placement">${icon('target')} ${esc(t(placement ? 'Retake placement' : 'Find your level'))}</a>
        </div>
      </div>
      <div class="hero__side">
        <div class="goal-ring" role="img" aria-label="${esc(t('{percent}% of today\'s {goal} XP goal complete', { percent: goalPercent, goal }))}">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle class="goal-ring__track" cx="50" cy="50" r="40"></circle>
            <circle class="goal-ring__value" cx="50" cy="50" r="40" stroke-dasharray="${ringCircumference.toFixed(2)}" stroke-dashoffset="${ringOffset.toFixed(2)}"></circle>
          </svg>
          <div class="goal-ring__center"><strong>${todayXp}</strong><span>/ ${goal} XP</span></div>
        </div>
        <p class="goal-ring__caption">${goalPercent >= 100 ? esc(t('Daily goal complete — {cheer}', { cheer: goalCheer })) : goalPercent > 0 ? esc(t('{percent}% of today\'s goal', { percent: goalPercent })) : esc(t("Today's goal"))}</p>
      </div>
      <div class="hero__mark" aria-hidden="true">${esc(data.meta.heroMark || 'Я')}</div>
    </section>

    <section class="stats-row" aria-label="${esc(t('Your learning snapshot'))}">
      <div class="stat-card"><span class="stat-card__icon stat-card__icon--flame">${icon('flame')}</span><div><strong>${state.streak.current}</strong><span>${esc(t('day streak'))}</span></div></div>
      <div class="stat-card"><span class="stat-card__icon stat-card__icon--gold">${icon('star')}</span><div><strong>${state.xp.total}</strong><span>${esc(t('total XP'))}</span></div></div>
      <div class="stat-card"><span class="stat-card__icon stat-card__icon--teal">${icon('book')}</span><div><strong>${overall.completed}<small>/${activeLessonCount}</small></strong><span>${esc(t('lessons complete'))}</span></div></div>
      <div class="stat-card"><span class="stat-card__icon stat-card__icon--primary">${icon('cards')}</span><div><strong>${due.length}</strong><span>${esc(t(due.length === 1 ? 'card due' : 'cards due'))}</span></div></div>
    </section>

    <section aria-label="${esc(t('Five skill pillars'))}" style="margin-bottom:1.1rem">
      <div class="card-head card-head--row" style="margin-bottom:0.55rem"><div><p class="eyebrow">${esc(t('Five skill pillars'))}</p><h2 style="font-size:1.15rem">${esc(t('Read · Write · Speak · Listen · Distinguish'))}</h2></div><a class="text-link" href="#/progress">${esc(t('Mastery overview'))} ${icon('arrow-right')}</a></div>
      <div class="pillar-strip">${pillarCards}</div>
    </section>

    <section class="dash-grid">
      <article class="card continue-card" style="--level-color:${next ? next.level.color : activeLevel.color}">
        ${next ? `
          <div class="continue-card__top">
            <span class="level-pill" style="--level-color:${next.level.color}">${esc(next.level.cefr)}</span>
            <span class="muted">${esc(next.module.title)}</span>
            ${isLevelUnlocked(state, data.levels, next.level.id) ? '' : `<span class="badge badge--soft">${icon('lock')} ${esc(t('Preview'))}</span>`}
          </div>
          <div class="continue-card__body">
            <div>
              <p class="eyebrow">${esc(t('Up next'))}</p>
              <h2>${esc(nextTitle)}</h2>
              <p class="native-title">${ru(nextNative)}</p>
              <p class="lead">${esc(next.subtitle)}</p>
            </div>
            <div class="continue-card__art" aria-hidden="true">${icon(next.module.icon || 'book', 'icon icon--xl')}</div>
          </div>
          <div class="continue-card__foot">
            <span class="inline-meta">${icon('clock')} ${next.minutes} ${esc(t('min'))}</span>
            <span class="inline-meta">${icon('cards')} ${esc(t('{count} cards', { count: next.vocab.length + next.phrases.length }))}</span>
            <span class="inline-meta">${icon('target')} ${esc(t('{count} tasks', { count: next.exercises.length }))}</span>
            <a class="btn btn--primary" href="${continueHref}">${esc(continueLabel)} ${icon('arrow-right')}</a>
          </div>` : `
          <div class="continue-card__empty"><span class="continue-card__art">${icon('trophy', 'icon icon--xl')}</span><h2>${esc(t('You have completed the whole course'))}</h2><p class="lead">${esc(t('Keep the language alive: review due cards, try mixed practice, or revisit any lesson.'))}</p><div class="hero__actions"><a class="btn btn--primary" href="#/flashcards">${esc(t('Review cards'))}</a><a class="btn btn--secondary" href="#/practice">${esc(t('Mixed practice'))}</a></div></div>`}
      </article>

      <aside class="card review-card">
        <div class="card-head"><p class="eyebrow">${esc(t('Spaced repetition'))}</p><h2>${esc(t('Review queue'))}</h2></div>
        ${reviewBody}
      </aside>
    </section>

    <section class="dash-lower">
      <article class="card word-card">
        <div class="card-head card-head--row"><div><p class="eyebrow">${esc(t('Word of the day'))}</p><h2>${esc(t('One word richer'))}</h2></div><button class="audio-btn" type="button" data-speak="${esc(wordMain)}" aria-label="${esc(t('Hear the word of the day'))}">${icon('volume')}</button></div>
        <p class="word-card__target">${ru(wordMain)}</p>
        <p class="translit">${esc(word.translit)}</p>
        <p class="word-card__source">${esc(wordSub)}</p>
        <div class="example"><p>${ru(wordExampleMain)}</p><p class="translit">${esc(word.exampleTranslit || '')}</p><p class="muted">${esc(wordExampleSub)}</p></div>
        <p class="word-card__from">${esc(word.lessonTitle)} · ${esc(data.levels.find((level) => level.id === word.levelId)?.cefr || '')}</p>
      </article>

      <article class="card course-map">
        <div class="card-head card-head--row"><div><p class="eyebrow">${esc(t('Your path'))}</p><h2>${esc(t('From first words to mastery'))}</h2></div><a class="text-link" href="#/learn/${activeLevel.id}">${esc(t('Open course'))} ${icon('arrow-right')}</a></div>
        <div class="level-list">${levelRows}</div>
        <p class="muted course-map__hint">${icon('info')} ${esc(t('Complete a level to unlock the next one on your path. Every level stays open if you want to explore ahead.'))}</p>
      </article>
    </section>

    <section class="callout">
      <div class="callout__icon">${icon('target')}</div>
      <div class="callout__body">
        <h3>${placement ? esc(t('Placement check: recommended level {level}', { level: placementLevel?.cefr || '' })) : esc(t('Not sure where to begin?'))}</h3>
        <p>${placement ? esc(t('You answered {score} of {total} questions. You can retake the check whenever you like, or change your level in Learn.', { score: placement.score, total: placement.total })) : esc(t('Take a six-minute placement check, or pick a level manually. You can change it at any time.'))}</p>
      </div>
      <a class="btn btn--secondary" href="#/placement">${esc(t(placement ? 'View placement' : 'Check my level'))} ${icon('arrow-right')}</a>
    </section>
  `;
}

function languageNameFor(lang, locale) {
  if (locale === 'ru') {
    const names = { en: 'английский', ru: 'русский', pl: 'польский' };
    return names[lang?.code] || lang?.name || '';
  }
  if (locale === 'pl') {
    const names = { en: 'angielski', ru: 'rosyjski', pl: 'polski' };
    return names[lang?.code] || lang?.name || '';
  }
  return lang?.name || '';
}
