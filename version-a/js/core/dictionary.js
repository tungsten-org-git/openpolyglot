// Language-agnostic dictionary query helpers. Columns and languages come from
// data/dictionary.json, so adding a language needs no change here.
import { stripStress } from './utils.js';

const norm = (value = '') => stripStress(String(value ?? '')).toLowerCase();

function searchText(entry, dict) {
  const parts = [
    entry.target, entry.translit, entry.ipa, entry.note || '',
    entry.gender || '', entry.genitive || '', entry.plural || '', entry.aspect || '', entry.aspectPartner || '',
    ...(entry.definitions || []), ...(entry.tags || [])
  ];
  for (const example of entry.examples || []) parts.push(example.target, example.translit, example.source);
  for (const phrase of entry.phrases || []) parts.push(phrase.target, phrase.translit, phrase.source, phrase.note || '');
  for (const code of dict.translationOrder || []) parts.push(entry.translations?.[code] || '');
  for (const similar of entry.similar || []) parts.push(similar.word, similar.meaning, similar.note, dict.languages?.[similar.lang]?.name || '');
  return norm(parts.join(' '));
}

/** Filter entries by free-text query, level, part of speech, topic and lookalike language. */
export function filterEntries(dict, filters = {}) {
  const entries = dict?.entries || [];
  const query = norm(filters.query).trim();
  const terms = query.split(/\s+/).filter(Boolean);
  return entries.filter((entry) => {
    if (filters.level && filters.level !== 'all' && entry.level !== filters.level) return false;
    if (filters.pos && filters.pos !== 'all' && entry.pos !== filters.pos) return false;
    if (filters.topic && filters.topic !== 'all' && entry.topic !== filters.topic) return false;
    if (filters.similarLang && filters.similarLang !== 'all') {
      if (!(entry.similar || []).some((item) => item.lang === filters.similarLang)) return false;
    }
    if (!terms.length) return true;
    const haystack = searchText(entry, dict);
    return terms.every((term) => haystack.includes(term));
  });
}

export function countByLevel(entries) {
  const counts = {};
  for (const entry of entries) counts[entry.level] = (counts[entry.level] || 0) + 1;
  return counts;
}

export function uniqueValues(entries, key) {
  return [...new Set(entries.map((entry) => entry[key]).filter(Boolean))];
}

/** Language codes that appear in at least one entry's similar list. */
export function lookalikeLanguages(dict) {
  const codes = new Set();
  for (const entry of dict?.entries || []) {
    for (const similar of entry.similar || []) codes.add(similar.lang);
  }
  return (dict?.translationOrder || []).filter((code) => codes.has(code));
}
