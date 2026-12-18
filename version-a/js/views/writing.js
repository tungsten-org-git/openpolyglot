import { icon } from '../core/icons.js';
import { esc, ru, normalizeAnswer, shuffle, stripStress } from '../core/utils.js';
import { createKeyboard } from '../core/keyboard.js';
import { feedbackTone } from '../core/audio.js';

const TABS = [
  { id: 'keyboard', label: 'On-screen keyboard', icon: 'keyboard' },
  { id: 'spelling', label: 'Spelling drills', icon: 'feather' },
  { id: 'sentences', label: 'Sentence building', icon: 'layers' }
];

export function renderWriting(app) {
  const { data, store, view } = app;
  const writing = data.skills?.writing;
  if (!writing?.spelling?.length || !writing?.keyboard?.rows?.length) {
    view.innerHTML = `<div class="empty-state"><div class="empty-state__icon">${icon('keyboard', 'icon icon--lg')}</div><h1>Writing trainer is empty</h1><p class="lead">Add keyboard rows and spelling items to writing in data/skills.json.</p></div>`;
    return null;
  }

  const local = {
    tab: 'keyboard',
    typed: '',
    kbIndex: 0,
    kbResult: null,
    spellIndex: 0,
    spellResult: null,
    spellHint: false,
    sentIndex: 0,
    sentPicked: [],
    sentBank: [],
    sentResult: null
  };

  let keyboard = null;

  function buildSentBank() {
    const item = writing.sentences[local.sentIndex];
    local.sentPicked = [];
    local.sentResult = null;
    if (!item) {
      local.sentBank = [];
      return;
    }
    local.sentBank = shuffle([...item.answer, ...(item.distractors || [])]);
  }

  function checkCurrent() {
    const settings = store.state.settings;
    if (local.tab === 'keyboard') {
      const item = writing.spelling[local.kbIndex];
      if (!item || !local.typed.trim() || local.kbResult) return;
      const correct = normalizeAnswer(local.typed) === normalizeAnswer(item.answer);
      const outcome = store.recordSkillAnswer('write', `kb-${item.id}`, correct);
      local.kbResult = { correct, xpGain: outcome.xpGain };
      feedbackTone(settings, correct ? 'correct' : 'wrong');
      renderStage();
      return;
    }
    if (local.tab === 'spelling') {
      const item = writing.spelling[local.spellIndex];
      if (!item || !local.typed.trim() || local.spellResult) return;
      const correct = normalizeAnswer(local.typed) === normalizeAnswer(item.answer);
      const outcome = store.recordSkillAnswer('write', `sp-${item.id}`, correct);
      local.spellResult = { correct, xpGain: outcome.xpGain };
      feedbackTone(settings, correct ? 'correct' : 'wrong');
      renderStage();
    }
  }

  function renderTabs() {
    const host = view.querySelector('#write-tabs');
    if (!host) return;
    host.innerHTML = TABS.map((tab) => {
      const label = tab.id === 'keyboard' ? (writing.keyboard.tabLabel || tab.label) : tab.label;
      return `<button type="button" class="segmented__btn ${local.tab === tab.id ? 'is-active' : ''}" data-wtab="${tab.id}" aria-pressed="${local.tab === tab.id}">${icon(tab.icon)} ${esc(label)}</button>`;
    }).join('');
  }

  function feedbackBlock(result, explanation, correctAnswer) {
    if (!result) return '';
    return `<div class="feedback ${result.correct ? 'feedback--ok' : 'feedback--error'}">
      <span class="feedback__icon">${icon(result.correct ? 'check' : 'x')}</span>
      <div>
        <strong>${result.correct ? `Correct${result.xpGain ? ` · +${result.xpGain} XP` : ''}` : 'Not quite yet'}</strong>
        <p>${esc(explanation)}</p>
        ${!result.correct && correctAnswer ? `<p class="feedback__answer">Answer: <strong>${ru(correctAnswer)}</strong></p>` : ''}
      </div>
    </div>`;
  }

  function stageKeyboard() {
    const item = writing.spelling[local.kbIndex];
    const stripped = stripStress(item.answer);
    const shown = local.typed || '';
    return `
      <article class="card write-card">
        <div class="write-card__head">
          <div>
            <p class="eyebrow">${icon('keyboard')} Virtual ${esc(data.meta.targetLanguage.name)} keyboard</p>
            <h2>Type: <span class="write-card__prompt">${esc(item.prompt)}</span></h2>
          </div>
          <div class="write-card__audio">
            <button class="audio-btn" type="button" data-speak="${esc(item.answer)}" aria-label="Hear the word">${icon('volume')}</button>
            <span class="badge badge--soft">${local.kbIndex + 1}/${writing.spelling.length}</span>
          </div>
        </div>
        <p class="muted">${esc(writing.keyboard.physicalHint || 'Use the on-screen keys or your physical keyboard. The small hint under each key shows the physical key that types it.')}</p>
        <div class="kb-output ${local.typed ? '' : 'is-empty'}" aria-live="polite" lang="${esc(data.meta.targetLanguage.code)}">
          ${local.typed ? esc(shown) : `<span class="kb-output__placeholder">${esc(stripped.length)} letters · start typing…</span>`}
        </div>
        <div class="write-card__actions">
          <button class="btn btn--primary" type="button" data-wcheck ${local.kbResult || !local.typed.trim() ? 'disabled' : ''}>${icon('check')} Check</button>
          <button class="btn btn--secondary" type="button" data-wclear ${local.typed ? '' : 'disabled'}>${icon('rotate')} Clear</button>
          <button class="btn btn--ghost" type="button" data-wnext>${icon('arrow-right')} Next word</button>
        </div>
        ${local.kbResult ? `<div class="exercise__feedback">${feedbackBlock(local.kbResult, item.explanation, item.answer)}</div>` : ''}
      </article>`;
  }

  function stageSpelling() {
    const item = writing.spelling[local.spellIndex];
    const stripped = stripStress(item.answer);
    return `
      <article class="card write-card">
        <div class="write-card__head">
          <div>
            <p class="eyebrow">${icon('feather')} Spelling drill</p>
            <h2>Write the word for “${esc(item.prompt)}”</h2>
          </div>
          <div class="write-card__audio">
            <button class="audio-btn" type="button" data-speak="${esc(item.audio)}" aria-label="Hear the word">${icon('volume')}</button>
            <span class="badge badge--soft">${local.spellIndex + 1}/${writing.spelling.length}</span>
          </div>
        </div>
        <div class="kb-output ${local.typed ? '' : 'is-empty'}" aria-live="polite" lang="${esc(data.meta.targetLanguage.code)}">
          ${local.typed ? esc(local.typed) : `<span class="kb-output__placeholder">${esc(stripped.length)} letters · type with the keyboard below…</span>`}
        </div>
        <div class="write-card__actions">
          <button class="btn btn--primary" type="button" data-wcheck ${local.spellResult || !local.typed.trim() ? 'disabled' : ''}>${icon('check')} Check</button>
          <button class="btn btn--secondary" type="button" data-wclear ${local.typed ? '' : 'disabled'}>${icon('rotate')} Clear</button>
          <button class="btn btn--secondary" type="button" data-whint aria-expanded="${local.spellHint}">${icon('info')} ${local.spellHint ? 'Hide hint' : 'Show hint'}</button>
          <button class="btn btn--ghost" type="button" data-wnext>${icon('arrow-right')} Next word</button>
        </div>
        ${local.spellHint ? `<p class="write-hint">${icon('sparkles')} ${esc(item.hint)}</p>` : ''}
        ${local.spellResult ? `<div class="exercise__feedback">${feedbackBlock(local.spellResult, item.explanation, item.answer)}</div>` : ''}
      </article>`;
  }

  function stageSentences() {
    const item = writing.sentences[local.sentIndex];
    if (!item) return '';
    if (!local.sentBank.length) buildSentBank();
    const pickedSet = new Set(local.sentPicked);
    const answerTiles = local.sentPicked.map((bankIndex, position) => `<button type="button" class="tile tile--picked" data-sent-remove="${position}" title="Remove word">${esc(local.sentBank[bankIndex])}</button>`).join('');
    const bankTiles = local.sentBank.map((token, index) => {
      const used = pickedSet.has(index);
      return `<button type="button" class="tile ${used ? 'tile--used' : ''}" data-sent-add="${index}" ${used || local.sentResult ? 'disabled' : ''}>${esc(token)}</button>`;
    }).join('');
    const wordCount = local.sentPicked.length;
    return `
      <article class="card write-card">
        <div class="write-card__head">
          <div>
            <p class="eyebrow">${icon('layers')} Sentence construction</p>
            <h2>Build the sentence</h2>
          </div>
          <span class="badge badge--soft">${local.sentIndex + 1}/${writing.sentences.length}</span>
        </div>
        <p class="write-card__clue">“${esc(item.prompt)}”</p>
        <p class="muted">Tap the words below in the correct order. Tap a word in your sentence to send it back.</p>
        <div class="tiles ${wordCount ? '' : 'is-empty'}" aria-label="Your sentence">${answerTiles}</div>
        <div class="tile-bank" aria-label="Available words">${bankTiles}</div>
        <div class="write-card__actions">
          <button class="btn btn--primary" type="button" data-scheck ${!wordCount || local.sentResult ? 'disabled' : ''}>${icon('check')} Check sentence</button>
          <button class="btn btn--secondary" type="button" data-sclear ${!wordCount || local.sentResult ? 'disabled' : ''}>${icon('rotate')} Start over</button>
          <button class="btn btn--ghost" type="button" data-snext>${icon('arrow-right')} Next sentence</button>
        </div>
        ${local.sentResult ? `<div class="exercise__feedback">${feedbackBlock(local.sentResult, item.explanation, item.answer.join(' '))}</div>` : ''}
      </article>`;
  }

  function renderStage() {
    const stage = view.querySelector('#write-stage');
    if (!stage) return;
    if (local.tab === 'keyboard') stage.innerHTML = stageKeyboard();
    else if (local.tab === 'spelling') stage.innerHTML = stageSpelling();
    else stage.innerHTML = stageSentences();
    const panel = view.querySelector('#write-kb-panel');
    if (panel) panel.hidden = local.tab === 'sentences';
    if (keyboard) keyboard.setEnabled(local.tab !== 'sentences');
  }

  function resetTyped() {
    local.typed = '';
  }

  view.innerHTML = `
    <div class="page-head">
      <div>
        <p class="eyebrow">${icon('keyboard')} Writing</p>
        <h1>Write in ${esc(data.meta.targetLanguage.name)}</h1>
        <p class="lead">${esc(writing.intro)}</p>
      </div>
      <div class="page-head__actions"><a class="btn btn--secondary" href="#/alphabet">${icon('type')} Review letters</a></div>
    </div>
    <div class="segmented skill-tabs" id="write-tabs" role="group" aria-label="Writing trainer modes"></div>
    <div id="write-stage" class="write-stage"></div>
    <section class="kb-panel" id="write-kb-panel" aria-label="On-screen keyboard">
      <div class="kb-panel__head">
        <p class="eyebrow">${icon('keyboard')} On-screen keyboard</p>
        <p class="muted">${esc(writing.keyboard.note || 'Physical key hints appear under each letter. Use Shift for capitals.')}</p>
      </div>
      <div id="write-kb"></div>
    </section>
  `;

  renderTabs();
  renderStage();

  keyboard = createKeyboard(view.querySelector('#write-kb'), writing.keyboard, {
    onInsert(char) {
      if (local.tab === 'sentences') return;
      local.typed += char;
      renderStage();
    },
    onBackspace() {
      if (local.tab === 'sentences' || !local.typed) return;
      local.typed = local.typed.slice(0, -1);
      renderStage();
    },
    onEnter() {
      checkCurrent();
    }
  });

  function nextWord() {
    if (local.tab === 'keyboard') {
      local.kbIndex = (local.kbIndex + 1) % writing.spelling.length;
      local.kbResult = null;
    } else {
      local.spellIndex = (local.spellIndex + 1) % writing.spelling.length;
      local.spellResult = null;
      local.spellHint = false;
    }
    resetTyped();
    renderStage();
  }

  function onClick(event) {
    const settings = store.state.settings;
    const tabButton = event.target.closest('[data-wtab]');
    if (tabButton) {
      local.tab = tabButton.dataset.wtab;
      local.typed = '';
      local.kbResult = null;
      local.spellResult = null;
      local.spellHint = false;
      renderTabs();
      renderStage();
      return;
    }
    if (event.target.closest('[data-wcheck]')) {
      checkCurrent();
      return;
    }
    if (event.target.closest('[data-wclear]')) {
      resetTyped();
      if (local.tab === 'keyboard') local.kbResult = null;
      else local.spellResult = null;
      renderStage();
      return;
    }
    if (event.target.closest('[data-whint]')) {
      local.spellHint = !local.spellHint;
      renderStage();
      return;
    }
    if (event.target.closest('[data-wnext]')) {
      nextWord();
      return;
    }
    const addTile = event.target.closest('[data-sent-add]');
    if (addTile) {
      const index = Number(addTile.dataset.sentAdd);
      if (local.sentResult || local.sentPicked.includes(index)) return;
      local.sentPicked.push(index);
      renderStage();
      return;
    }
    const removeTile = event.target.closest('[data-sent-remove]');
    if (removeTile) {
      if (local.sentResult) return;
      local.sentPicked.splice(Number(removeTile.dataset.sentRemove), 1);
      renderStage();
      return;
    }
    if (event.target.closest('[data-sclear]')) {
      local.sentPicked = [];
      local.sentResult = null;
      renderStage();
      return;
    }
    if (event.target.closest('[data-scheck]')) {
      const item = writing.sentences[local.sentIndex];
      if (!item || !local.sentPicked.length || local.sentResult) return;
      const attempt = local.sentPicked.map((index) => local.sentBank[index]).join(' ');
      const correct = normalizeAnswer(attempt) === normalizeAnswer(item.answer.join(' '));
      const outcome = store.recordSkillAnswer('write', `st-${item.id}`, correct);
      local.sentResult = { correct, xpGain: outcome.xpGain };
      feedbackTone(settings, correct ? 'correct' : 'wrong');
      renderStage();
      return;
    }
    if (event.target.closest('[data-snext]')) {
      local.sentIndex = (local.sentIndex + 1) % writing.sentences.length;
      buildSentBank();
      renderStage();
    }
  }

  view.addEventListener('click', onClick);
  return () => {
    view.removeEventListener('click', onClick);
    if (keyboard) keyboard.destroy();
  };
}
