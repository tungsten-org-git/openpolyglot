import { icon } from '../core/icons.js';
import { esc, ru } from '../core/utils.js';
import { filterEntries, lookalikeLanguages } from '../core/dictionary.js';
import { speakSequence, stopSpeaking } from '../core/speech.js';

function optionList(options, selected) {
  return options.map(({ value, label }) => `<option value="${esc(value)}" ${value === selected ? 'selected' : ''}>${esc(label)}</option>`).join('');
}

export function renderDictionary(app) {
  const { data, store, view } = app;
  const dict = data.dictionary;
  if (!dict?.entries?.length) {
    view.innerHTML = `<div class="empty-state"><div class="empty-state__icon">${icon('dictionary', 'icon icon--lg')}</div><h1>The dictionary is empty</h1><p class="lead">Add entries to data/dictionary.json to populate this view.</p></div>`;
    return null;
  }
  const lang = data.meta.targetLanguage.speechLang;
  const filters = { query: '', level: 'all', pos: 'all', topic: 'all', similarLang: 'all' };
  const simLangs = lookalikeLanguages(dict);

  const levelOptions = [{ value: 'all', label: 'All levels' }, ...data.levels.map((level) => ({ value: level.id, label: `${level.cefr} · ${level.title}` }))];
  const posOptions = [{ value: 'all', label: 'All parts of speech' }, ...Object.entries(dict.partsOfSpeech || {}).map(([value, label]) => ({ value, label }))];
  const topicOptions = [{ value: 'all', label: 'All topics' }, ...Object.entries(dict.topics || {}).map(([value, label]) => ({ value, label }))];
  const langOptions = [{ value: 'all', label: 'All lookalike languages' }, ...simLangs.map((code) => ({ value: code, label: dict.languages[code]?.name || code }))];

  view.innerHTML = `
    <div class="page-head">
      <div>
        <p class="eyebrow">${icon('dictionary')} Comparative dictionary</p>
        <h1>${esc(dict.title || 'Dictionary')}</h1>
        <p class="lead">${esc(dict.intro || 'Search the dictionary and compare similar-sounding words across languages.')}</p>
      </div>
      <div class="page-head__actions"><span class="badge badge--soft" id="dict-count"></span></div>
    </div>

    <section class="card dict-toolbar" aria-label="Dictionary search and filters">
      <div class="dict-search">
        ${icon('search')}
        <input type="search" id="dict-query" placeholder="Search: молоко, milk, depend on, grammar, [slang]…" aria-label="Search the dictionary" autocomplete="off" spellcheck="false">
      </div>
      <div class="dict-filters">
        <label class="dict-filter"><span>Level</span><select class="select select--sm" id="dict-level">${optionList(levelOptions, filters.level)}</select></label>
        <label class="dict-filter"><span>Part of speech</span><select class="select select--sm" id="dict-pos">${optionList(posOptions, filters.pos)}</select></label>
        <label class="dict-filter"><span>Topic</span><select class="select select--sm" id="dict-topic">${optionList(topicOptions, filters.topic)}</select></label>
        <label class="dict-filter"><span>Has lookalike in</span><select class="select select--sm" id="dict-lang">${optionList(langOptions, filters.similarLang)}</select></label>
        <button class="btn btn--ghost btn--sm" type="button" data-dict-clear>${icon('rotate')} Clear filters</button>
      </div>
    </section>

    <section id="dict-results" aria-live="polite"></section>
  `;

  function renderResults() {
    const host = view.querySelector('#dict-results');
    const countEl = view.querySelector('#dict-count');
    if (!host) return;
    const list = filterEntries(dict, filters);
    if (countEl) countEl.textContent = `${list.length} of ${dict.entries.length} entries`;

    if (!list.length) {
      host.innerHTML = `<div class="empty-state dict-empty">
        <div class="empty-state__icon">${icon('search', 'icon icon--lg')}</div>
        <h2>No entries match those filters</h2>
        <p class="lead">Try a shorter search term, or clear the filters to see every entry.</p>
        <button class="btn btn--primary" type="button" data-dict-clear>${icon('rotate')} Clear all filters</button>
      </div>`;
      return;
    }

    host.innerHTML = list.map((entry) => {
      const level = data.levels.find((item) => item.id === entry.level);
      const posLabel = dict.partsOfSpeech[entry.pos] || entry.pos;
      const topicLabel = dict.topics[entry.topic] || entry.topic;
      const translations = (dict.translationOrder || []).map((code) => `<div class="dict-trans">
          <span class="dict-trans__lang">${esc(dict.languages[code]?.name || code)}</span>
          <span class="dict-trans__value">${esc(entry.translations?.[code] || '—')}</span>
        </div>`).join('');
      const definitions = (entry.definitions || []).map((definition) => `<li>${esc(definition)}</li>`).join('');
      const examples = (entry.examples || []).map((example) => `<div class="dict-example">
          <p class="dict-example__target">${ru(example.target)}</p>
          <p class="translit">${esc(example.translit)}</p>
          <p class="dict-example__source">${esc(example.source)}</p>
        </div>`).join('');
      const phrases = (entry.phrases || []).map((phrase) => `<div class="dict-phrase">
          <div class="dict-phrase__head">
            <p class="dict-example__target">${ru(phrase.target)}</p>
            <button class="audio-btn audio-btn--xs" type="button" data-speak="${esc(phrase.target)}" aria-label="Hear ${esc(phrase.target)}">${icon('volume')}</button>
          </div>
          <p class="translit">${esc(phrase.translit)}</p>
          <p class="dict-example__source">${esc(phrase.source)}</p>
          ${phrase.note ? `<p class="dict-phrase__note">${esc(phrase.note)}</p>` : ''}
        </div>`).join('');
      const grammar = [];
      if (entry.aspect) grammar.push(`<span class="dict-grammar__item"><strong>${esc(entry.aspect)}</strong>${entry.aspectPartner ? ` ↔ ${esc(entry.aspectPartner)}` : ' · no exact aspect pair'}</span>`);
      if (entry.gender) grammar.push(`<span class="dict-grammar__item">gender: <strong>${esc(entry.gender)}</strong></span>`);
      if (entry.genitive) grammar.push(`<span class="dict-grammar__item">gen. sg.: <strong>${esc(entry.genitive)}</strong></span>`);
      if (entry.plural) grammar.push(`<span class="dict-grammar__item">plural: <strong>${esc(entry.plural)}</strong></span>`);
      const tagBadges = (entry.tags || []).map((tag) => `<span class="badge badge--register">[${esc(tag)}]</span>`).join('');
      const lookalikes = (entry.similar || []).map((item) => {
        const langInfo = dict.languages[item.lang] || { name: item.lang, speechLang: '' };
        const code = langInfo.speechLang || 'ru-RU';
        return `<div class="similar-row">
          <div class="similar-row__top">
            <span class="lang-badge">${esc(langInfo.name)}</span>
            <button class="audio-btn audio-btn--xs" type="button" data-speak="${esc(item.word)}" data-lang="${esc(code)}" aria-label="Hear ${esc(item.word)} in ${esc(langInfo.name)}">${icon('volume')}</button>
            <strong class="similar-row__word" lang="${esc(item.lang)}">${ru(item.word)}</strong>
            <span class="similar-row__ipa">${esc(item.ipa)}</span>
            <span class="similar-row__meaning">${esc(item.meaning)}</span>
          </div>
          <p class="similar-row__note">${esc(item.note)}</p>
        </div>`;
      }).join('');

      return `<article class="card dict-card">
        <header class="dict-card__head">
          <div class="dict-card__main">
            <div class="dict-card__title-row">
              <h2 class="dict-card__word">${ru(entry.target)}</h2>
              <button class="audio-btn" type="button" data-speak="${esc(entry.target)}" aria-label="Hear ${esc(entry.target)}">${icon('volume')}</button>
            </div>
            <p class="dict-card__ipa">${esc(entry.ipa)} <span class="dict-card__translit">${esc(entry.translit)}</span></p>
            <div class="dict-card__badges">
              <span class="badge badge--soft">${esc(posLabel)}${entry.gender ? ` · ${esc(entry.gender)}` : ''}</span>
              <span class="level-pill" style="--level-color:${level?.color || 'var(--primary)'}">${esc(level?.cefr || entry.level)}</span>
              <span class="badge">${esc(topicLabel)}</span>
              ${tagBadges}
            </div>
          </div>
          <button class="btn btn--secondary btn--sm" type="button" data-compare="${esc(entry.id)}">${icon('volume')} Compare sounds</button>
        </header>
        ${grammar.length ? `<p class="dict-grammar">${grammar.join('')}</p>` : ''}
        <ol class="dict-definitions">${definitions}</ol>
        <div class="dict-translations">${translations}</div>
        ${examples}
        ${phrases ? `<div class="dict-phrases"><h3 class="dict-phrases__title">${icon('book')} Set phrases</h3>${phrases}</div>` : ''}
        ${entry.note ? `<p class="dict-note">${icon('info')} <span>${esc(entry.note)}</span></p>` : ''}
        ${lookalikes ? `<div class="dict-similar">
          <h3 class="dict-similar__title">${icon('globe')} Similar sounding words in other languages</h3>
          <div class="dict-similar__list">${lookalikes}</div>
        </div>` : ''}
      </article>`;
    }).join('');
  }

  function clearFilters() {
    Object.assign(filters, { query: '', level: 'all', pos: 'all', topic: 'all', similarLang: 'all' });
    const queryInput = view.querySelector('#dict-query');
    if (queryInput) queryInput.value = '';
    for (const [id, key] of [['#dict-level', 'level'], ['#dict-pos', 'pos'], ['#dict-topic', 'topic'], ['#dict-lang', 'similarLang']]) {
      const select = view.querySelector(id);
      if (select) select.value = filters[key];
    }
    renderResults();
  }

  function onInput(event) {
    if (event.target.id !== 'dict-query') return;
    filters.query = event.target.value;
    renderResults();
  }

  function onChange(event) {
    const map = { 'dict-level': 'level', 'dict-pos': 'pos', 'dict-topic': 'topic', 'dict-lang': 'similarLang' };
    const key = map[event.target.id];
    if (!key) return;
    filters[key] = event.target.value;
    renderResults();
  }

  function onClick(event) {
    if (event.target.closest('[data-dict-clear]')) {
      clearFilters();
      return;
    }
    const compare = event.target.closest('[data-compare]');
    if (compare) {
      const entry = dict.entries.find((item) => item.id === compare.dataset.compare);
      if (!entry) return;
      const settings = store.state.settings;
      const sequence = [{ text: entry.target, lang, pauseMs: 650 }];
      for (const item of entry.similar || []) {
        sequence.push({ text: item.word, lang: dict.languages[item.lang]?.speechLang || lang, pauseMs: 650 });
      }
      speakSequence(sequence, { rate: settings.rate, enabled: settings.sound });
      app.showToast('Playing the Russian word, then each lookalike in its own language.');
    }
  }

  view.addEventListener('input', onInput);
  view.addEventListener('change', onChange);
  view.addEventListener('click', onClick);
  renderResults();

  return () => {
    view.removeEventListener('input', onInput);
    view.removeEventListener('change', onChange);
    view.removeEventListener('click', onClick);
    stopSpeaking();
  };
}
