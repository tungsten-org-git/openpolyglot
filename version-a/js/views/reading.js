import { icon } from '../core/icons.js';
import { esc, ru, stripStress } from '../core/utils.js';
import { feedbackTone } from '../core/audio.js';

function normalizeWord(value = '') {
  return stripStress(String(value))
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
}

export function renderReading(app) {
  const { data, store, view } = app;
  const reading = data.skills?.reading;
  if (!reading?.passages?.length) {
    view.innerHTML = `<div class="empty-state"><div class="empty-state__icon">${icon('book', 'icon icon--lg')}</div><h1>Reading trainer is empty</h1><p class="lead">Add passages to reading.passages in data/skills.json.</p></div>`;
    return null;
  }

  const local = {
    activeId: reading.passages[0].id,
    selectedWord: null,
    showTranslation: false,
    answers: {}
  };

  function renderToken(token, glossMap) {
    const match = token.match(/^([^\p{L}\p{N}]*)([\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*)([^\p{L}\p{N}]*)$/u);
    if (!match) return esc(token);
    const [, before, word, after] = match;
    const gloss = glossMap.get(normalizeWord(word));
    if (!gloss) return esc(token);
    const active = local.selectedWord === gloss.word ? ' is-active' : '';
    return `${esc(before)}<button type="button" class="gloss-word${active}" data-gloss="${esc(gloss.word)}" title="Inspect word">${ru(word)}</button>${esc(after)}`;
  }

  function render() {
    const passage = reading.passages.find((item) => item.id === local.activeId) || reading.passages[0];
    const level = data.levels.find((item) => item.id === passage.level);
    const glossMap = new Map(passage.glossary.map((item) => [normalizeWord(item.word), item]));
    const selected = passage.glossary.find((item) => item.word === local.selectedWord) || null;
    const answeredCount = passage.questions.filter((_, index) => local.answers[`${passage.id}-${index}`] !== undefined).length;

    const tokens = passage.text
      .split(/(\s+)/)
      .map((token) => (/^\s+$/.test(token) ? esc(token) : renderToken(token, glossMap)))
      .join('');

    const passageTabs = reading.passages.map((item) => {
      const lvl = data.levels.find((entry) => entry.id === item.level);
      const isActive = item.id === passage.id;
      return `<button type="button" class="filter-pill ${isActive ? 'is-active' : ''}" data-passage="${esc(item.id)}" aria-pressed="${isActive}">
        <span class="filter-pill__code" style="--level-color:${lvl?.color || 'var(--primary)'}">${esc(lvl?.cefr || item.level)}</span>${esc(item.titleTranslit || item.title)}
      </button>`;
    }).join('');

    const glossaryChips = passage.glossary.map((item) => `<button type="button" class="gloss-chip ${selected?.word === item.word ? 'is-active' : ''}" data-gloss="${esc(item.word)}">${ru(stripStress(item.word))}</button>`).join('');

    const glossaryPanel = selected
      ? `<article class="card gloss-panel" aria-live="polite">
          <div class="gloss-panel__top">
            <div><p class="eyebrow">Word inspector</p><h3 class="gloss-panel__word">${ru(selected.word)}</h3></div>
            <button class="audio-btn" type="button" data-speak="${esc(selected.word)}" aria-label="Hear ${esc(selected.word)}">${icon('volume')}</button>
          </div>
          <p class="gloss-panel__source">${esc(selected.source)}</p>
          <dl class="gloss-panel__facts">
            <div><dt>Transliteration</dt><dd>${esc(selected.translit)}</dd></div>
            <div><dt>IPA</dt><dd>${esc(selected.ipa)}</dd></div>
          </dl>
          <p class="gloss-panel__note">${icon('info')} ${esc(selected.note)}</p>
        </article>`
      : `<article class="card gloss-panel gloss-panel--empty">
          <div class="gloss-panel__empty-icon">${icon('hand')}</div>
          <h3>Inspect a word</h3>
          <p class="muted">Tap any dotted word in the passage, or pick one below, to see its meaning, IPA and a short usage note.</p>
          <div class="gloss-chips">${glossaryChips}</div>
        </article>`;

    const questions = passage.questions.map((question, qIndex) => {
      const key = `${passage.id}-${qIndex}`;
      const chosen = local.answers[key];
      const answered = chosen !== undefined;
      const correct = answered && chosen === question.answer;
      const options = question.options.map((option, oIndex) => {
        let cls = 'option';
        if (answered && oIndex === question.answer) cls += ' is-correct';
        else if (answered && oIndex === chosen) cls += ' is-wrong';
        const mark = answered && oIndex === question.answer ? `<span class="option__mark">${icon('check')}</span>` : answered && oIndex === chosen ? `<span class="option__mark">${icon('x')}</span>` : '<span class="option__mark"></span>';
        return `<button type="button" class="${cls}" data-rq="${qIndex}" data-opt="${oIndex}" ${answered ? 'disabled' : ''}>
          <span class="option__letter">${String.fromCharCode(65 + oIndex)}</span><span class="option__text">${esc(option)}</span>${mark}
        </button>`;
      }).join('');
      const feedback = answered
        ? `<div class="feedback ${correct ? 'feedback--ok' : 'feedback--error'}"><span class="feedback__icon">${icon(correct ? 'check' : 'x')}</span><div><strong>${correct ? 'Correct' : 'Not quite'}</strong><p>${esc(question.explanation)}</p></div></div>`
        : '';
      return `<div class="question-card ${answered ? 'is-answered' : ''}">
        <p class="question-card__prompt"><span class="question-card__num">Q${qIndex + 1}</span>${esc(question.prompt)}</p>
        <div class="options">${options}</div>
        ${feedback ? `<div class="exercise__feedback">${feedback}</div>` : ''}
      </div>`;
    }).join('');

    view.innerHTML = `
      <div class="page-head">
        <div>
          <p class="eyebrow">${icon('book')} Reading · ${data.skills.pillars.find((p) => p.id === 'read')?.title || 'Read'}</p>
          <h1>Read in ${esc(data.meta.targetLanguage.name)}</h1>
          <p class="lead">${esc(reading.intro)}</p>
        </div>
        <div class="page-head__actions">
          <a class="btn btn--secondary" href="#/alphabet">${icon('type')} Alphabet guide</a>
        </div>
      </div>

      <div class="filter-pills passage-tabs" role="group" aria-label="Choose a reading passage">${passageTabs}</div>

      <div class="skill-layout">
        <div class="skill-main">
          <article class="card passage-card">
            <header class="passage-card__head">
              <div class="passage-card__meta">
                <span class="level-pill" style="--level-color:${level?.color || 'var(--primary)'}">${esc(level?.cefr || passage.level)}</span>
                <span class="inline-meta">${icon('clock')} ${passage.minutes} min</span>
                <span class="inline-meta">${icon('book')} ${esc(passage.topic)}</span>
                <span class="inline-meta">${icon('target')} ${answeredCount}/${passage.questions.length} questions</span>
              </div>
              <h2 class="passage-card__title">${ru(passage.title)}</h2>
              <p class="translit">${passage.titleTranslit ? `${esc(passage.titleTranslit)} · ` : ''}${esc(passage.titleSource)}</p>
            </header>
            <div class="passage-card__text" lang="${esc(data.meta.targetLanguage.code)}">${tokens}</div>
            ${passage.translit ? `<p class="translit passage-card__translit">${esc(passage.translit)}</p>` : ''}
            <div class="passage-card__actions">
              <button class="btn btn--secondary btn--sm" type="button" data-toggle-translation aria-expanded="${local.showTranslation}">${icon('layers')} ${local.showTranslation ? 'Hide translation' : 'Show translation'}</button>
              <button class="audio-btn" type="button" data-speak="${esc(passage.text)}" aria-label="Listen to the whole passage" title="Listen to the passage">${icon('volume')}</button>
              <span class="passage-card__hint">${icon('hand')} ${esc(passage.glossaryNote || 'Click an underlined word to inspect it.')}</span>
            </div>
            ${local.showTranslation ? `<div class="passage-translation"><p class="eyebrow">English translation</p><p>${esc(passage.translation)}</p></div>` : ''}
          </article>

          <section class="card passage-questions">
            <div class="card-head"><p class="eyebrow">Check understanding</p><h2>Questions on “${esc(passage.titleSource)}”</h2></div>
            <div class="question-list">${questions}</div>
          </section>
        </div>

        <aside class="skill-aside">
          ${glossaryPanel}
          <article class="card tip-card">
            <p class="eyebrow">${icon('sparkles')} Reading tip</p>
            <p class="muted">Read the passage once for gist before inspecting words. On a second pass, click the words you could not guess from context. Stress marks and transliteration can be toggled in the top bar.</p>
          </article>
        </aside>
      </div>
    `;
  }

  function onClick(event) {
    const passageButton = event.target.closest('[data-passage]');
    if (passageButton) {
      local.activeId = passageButton.dataset.passage;
      local.selectedWord = null;
      local.showTranslation = false;
      render();
      return;
    }
    const glossButton = event.target.closest('[data-gloss]');
    if (glossButton) {
      local.selectedWord = glossButton.dataset.gloss;
      render();
      return;
    }
    if (event.target.closest('[data-toggle-translation]')) {
      local.showTranslation = !local.showTranslation;
      render();
      return;
    }
    const option = event.target.closest('[data-rq]');
    if (option) {
      const passage = reading.passages.find((item) => item.id === local.activeId) || reading.passages[0];
      const qIndex = Number(option.dataset.rq);
      const optIndex = Number(option.dataset.opt);
      const key = `${passage.id}-${qIndex}`;
      if (local.answers[key] !== undefined) return;
      const question = passage.questions[qIndex];
      const correct = optIndex === question.answer;
      local.answers[key] = optIndex;
      const result = store.recordSkillAnswer('read', `rd-${passage.id}-q${qIndex + 1}`, correct);
      feedbackTone(store.state.settings, correct ? 'correct' : 'wrong');
      if (correct && result.xpGain) app.showToast(`+${result.xpGain} XP · reading mastery updated`);
      render();
    }
  }

  view.addEventListener('click', onClick);
  render();
  return () => view.removeEventListener('click', onClick);
}
