// Language-neutral helpers. Nothing in this file knows which language is being taught.
export const $ = (selector, root = document) => root.querySelector(selector);
// Named $all rather than $$ so bundlers cannot collide with their own $$ helpers.
export const $all = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function esc(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

/** Remove combining acute/grave accents. Works for any language that marks stress this way. */
export function stripStress(value = '') {
  return String(value ?? '').normalize('NFC').replace(/[\u0300\u0301]/g, '');
}

/**
 * Render target-language text with a switchable stress-mark layer.
 * The display layer is toggled by CSS (html.stress-hidden), so no re-render is needed.
 */
export function ru(value = '') {
  const raw = String(value ?? '');
  const fmt = (text) => esc(text).replace(/\n/g, '<br>');
  return `<span class="ru"><span class="ru--stress">${fmt(raw)}</span><span class="ru--plain">${fmt(stripStress(raw))}</span></span>`;
}

/** Compare user input and accepted answers without case, stress marks, ё/е or end punctuation getting in the way. */
export function normalizeAnswer(value = '') {
  return stripStress(String(value ?? ''))
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?]+$/g, '');
}

export function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function clamp(number, min, max) {
  return Math.min(max, Math.max(min, number));
}

export function dayKey(timestamp = Date.now()) {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function shiftDayKey(key, amount) {
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  date.setDate(date.getDate() + amount);
  return dayKey(date.getTime());
}

function dateTag(locale) {
  if (locale === 'ru') return 'ru-RU';
  if (locale === 'pl') return 'pl-PL';
  if (locale === 'en') return 'en-US';
  return undefined;
}

export function prettyDate(key, locale) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12).toLocaleDateString(dateTag(locale), { month: 'short', day: 'numeric' });
}

export function formatLongDate(timestamp = Date.now(), locale) {
  return new Date(timestamp).toLocaleDateString(dateTag(locale), { weekday: 'long', month: 'long', day: 'numeric' });
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function formatDuration(days, locale) {
  if (locale === 'ru') {
    if (days < 1) return 'сегодня';
    if (days === 1) return 'завтра';
    if (days < 30) return `через ${days} дн.`;
    const months = Math.round(days / 30);
    return `через ${months} мес.`;
  }
  if (locale === 'pl') {
    if (days < 1) return 'dziś';
    if (days === 1) return 'jutro';
    if (days < 30) return `za ${days} dni`;
    const months = Math.round(days / 30);
    return `za ${months} mies.`;
  }
  if (days < 1) return 'today';
  if (days === 1) return 'tomorrow';
  if (days < 30) return `in ${days} days`;
  const months = Math.round(days / 30);
  return `in ${months} ${months === 1 ? 'month' : 'months'}`;
}

export function wordOfDay(items, timestamp = Date.now()) {
  if (!items.length) return null;
  const start = new Date(new Date(timestamp).getFullYear(), 0, 0, 12);
  const dayNumber = Math.floor((timestamp - start.getTime()) / 86400000);
  return items[Math.abs(dayNumber) % items.length];
}

export function nextPaint() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}
