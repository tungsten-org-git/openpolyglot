// Spaced-repetition engine. Pure functions, no DOM and no language-specific content.
export const DAY_MS = 86400000;
export const AGAIN_DELAY_MS = 10 * 60000;
export const RATINGS = ['again', 'hard', 'good', 'easy'];

export function newCardState(now = Date.now()) {
  return {
    due: now,
    interval: 0,
    ease: 2.5,
    reps: 0,
    lapses: 0,
    introduced: true,
    introducedAt: now,
    lastReviewed: null,
    lastRating: null
  };
}

/** SM-2 style scheduling with four answer buttons. Returns a new card object. */
export function scheduleCard(previous, rating, now = Date.now()) {
  const card = { ...newCardState(now), ...(previous || {}) };
  if (!RATINGS.includes(rating)) return card;

  if (rating === 'again') {
    card.lapses = (card.lapses || 0) + 1;
    card.reps = 0;
    card.interval = 0;
    card.ease = Math.max(1.3, (card.ease || 2.5) - 0.2);
    card.due = now + AGAIN_DELAY_MS;
  } else {
    card.reps = (card.reps || 0) + 1;
    if (card.reps === 1) {
      card.interval = rating === 'easy' ? 4 : 1;
    } else if (card.reps === 2) {
      card.interval = rating === 'hard' ? 3 : rating === 'easy' ? 7 : 3;
    } else {
      const modifier = rating === 'hard' ? 0.8 : rating === 'easy' ? 1.3 : 1;
      card.interval = Math.max(1, Math.round(Math.max(1, card.interval || 1) * (card.ease || 2.5) * modifier));
    }
    card.ease = Math.min(2.8, Math.max(1.3, (card.ease || 2.5) + (rating === 'hard' ? -0.15 : rating === 'easy' ? 0.15 : 0)));
    card.due = now + card.interval * DAY_MS;
  }
  card.introduced = true;
  card.introducedAt = card.introducedAt || now;
  card.lastReviewed = now;
  card.lastRating = rating;
  return card;
}

export function previewInterval(previous, rating, now = Date.now()) {
  const next = scheduleCard(previous, rating, now);
  if (rating === 'again') return '10 min';
  const days = Math.max(0, Math.round((next.due - now) / DAY_MS));
  if (days < 1) return '< 1 day';
  if (days === 1) return '1 day';
  if (days < 30) return `${days} days`;
  const months = Math.round(days / 30);
  return months <= 1 ? '1 month' : `${months} months`;
}

/**
 * Flatten curriculum vocabulary and phrases into one stable deck.
 * Card IDs depend on lesson ID and position, so keep item order stable when editing content.
 */
export function buildDeck(data) {
  const deck = [];
  for (const module of data.modules) {
    for (const lesson of module.lessons) {
      lesson.vocab.forEach((item, index) => {
        deck.push({
          id: `${lesson.id}-v${index + 1}`,
          kind: 'word',
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          moduleId: module.id,
          levelId: module.levelId,
          ...item
        });
      });
      lesson.phrases.forEach((item, index) => {
        deck.push({
          id: `${lesson.id}-p${index + 1}`,
          kind: 'phrase',
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          moduleId: module.id,
          levelId: module.levelId,
          ...item
        });
      });
    }
  }
  return deck;
}

export function lessonCardIds(lesson) {
  return [
    ...lesson.vocab.map((_, index) => `${lesson.id}-v${index + 1}`),
    ...lesson.phrases.map((_, index) => `${lesson.id}-p${index + 1}`)
  ];
}

export function dueCards(deck, cards, { levelId = 'all', now = Date.now() } = {}) {
  return deck
    .filter((card) => levelId === 'all' || card.levelId === levelId)
    .filter((card) => cards[card.id]?.introduced && cards[card.id].due <= now)
    .sort((a, b) => (cards[a.id]?.due || 0) - (cards[b.id]?.due || 0));
}

export function newCards(deck, cards, { levelId = 'all' } = {}) {
  return deck.filter((card) => (levelId === 'all' || card.levelId === levelId) && !cards[card.id]?.introduced);
}

export function buildQueue(deck, cards, { mode = 'smart', levelId = 'all', now = Date.now(), limit = 15 } = {}) {
  const isInScope = (card) => levelId === 'all' || card.levelId === levelId;
  const due = dueCards(deck, cards, { levelId, now });
  const fresh = newCards(deck, cards, { levelId });
  if (mode === 'due') return due.slice(0, limit);
  if (mode === 'new') return fresh.slice(0, Math.min(limit, 12));
  const duePart = due.slice(0, limit);
  const freshPart = fresh.slice(0, Math.max(0, limit - duePart.length));
  return [...duePart, ...freshPart];
}

export function nextDueAt(deck, cards, { levelId = 'all' } = {}) {
  const times = deck
    .filter((card) => levelId === 'all' || card.levelId === levelId)
    .map((card) => cards[card.id])
    .filter((card) => card?.introduced && card.due > Date.now())
    .map((card) => card.due);
  return times.length ? Math.min(...times) : null;
}
