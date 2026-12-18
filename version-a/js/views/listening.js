import { icon } from '../core/icons.js';
import { esc, ru, normalizeAnswer, shuffle } from '../core/utils.js';
import { speak, speakSequence, stopSpeaking } from '../core/speech.js';
import { createKeyboard } from '../core/keyboard.js';
import { feedbackTone } from '../core/audio.js';

const TABS = [
  { id: 'dictation', label: 'Dictation', icon: 'feather' },
  { id: 'dialogues', label: 'Dialogues', icon: 'headphones' },
  { id: 'pairs', label: 'Minimal pairs', icon: 'target' }
];

export function renderListening(app) {
  const { data, store, view } = app;
  const listening = data.skills?.listening;
  if (!listening?.dictation?.length || !listening?.dialogues?.length || !listening?.minimalPairs?.length) {
    view.innerHTML = `<div class="empty-state"><div class="empty-state__icon">${icon('headphones', 'icon icon--lg')}</div><h1>Listening trainer is empty</h1><p class="lead">Add dictation, dialogues and minimal pairs to listening in data/skills.json.</p></div>`;
    return null;
  }
  const lang = data.meta.targetLanguage.speechLang;

  const local = {
    tab: 'dictation',
    typed: '',
    dicIndex: 0,
    dicResult: null,
    dicHint: false,
    dlgIndex: 0,
    dlgReveal: false,
    dlgAnswers: {},
    pairIndex: 0,
    pairPick: 0,
    pairAnswer: null,
    pairResult: null
  };
  let keyboard = null;

  function pickPair() {
    local.pairIndex = ((local.pairIndex % listening.minimalPairs.length) + listening.minimalPairs.length) % listening.minimalPairs.length;
    local.pairPick = Math.floor(Math.random() * 2);
    local.pairAnswer = null;
    local.pairResult = null;
  }

  function renderTabs() {
    const host = view.querySelector('#listen-tabs');
    if (!host) return;
    host.innerHTML = TABS.map((tab) => `<button type="button" class="segmented__btn ${local.tab === tab.id ? 'is-active' : ''}" data-ltab="${tab.id}" aria-pressed="${local.tab === tab.id}">${icon(tab.icon)} ${esc(tab.label)}</button>`).join('');
  }

  function stageDictation() {
    const item = listening.dictation[local.dicIndex];
    const stripped = item.target.replace(/[\u0300\u0301]/g, '');
    return `<article class="card listen-card">
      <div class="listen-card__head">
        <div><p class="eyebrow">${icon('feather')} Audio-first dictation</p><h2>Listen and type what you hear</h2></div>
        <span class="badge badge--soft">${local.dicIndex + 1}/${listening.dictation.length}</span>
      </div>
      <div class="listen-audio">
        <button class="btn btn--primary" type="button" data-dic-play>${icon('play')} Play audio</button>
        <button class="btn btn--secondary" type="button" data-dic-slow>${icon('headphones')} Play at 0.5×</button>
        <button class="btn btn--ghost btn--sm" type="button" data-dic-hint aria-expanded="${local.dicHint}">${icon('info')} ${local.dicHint ? 'Hide hint' : 'Show hint'}</button>
      </div>
      ${local.dicHint ? `<p class="write-hint">${icon('sparkles')} ${esc(item.hint)}</p>` : ''}
      <div class="kb-output ${local.typed ? '' : 'is-empty'}" aria-live="polite" lang="${esc(data.meta.targetLanguage.code)}">
        ${local.typed ? esc(local.typed) : `<span class="kb-output__placeholder">${stripped.length} letters · type what you hear…</span>`}
      </div>
      <div class="write-card__actions">
        <button class="btn btn--primary" type="button" data-dic-check ${local.dicResult || !local.typed.trim() ? 'disabled' : ''}>${icon('check')} Check dictation</button>
        <button class="btn btn--secondary" type="button" data-dic-clear ${local.typed ? '' : 'disabled'}>${icon('rotate')} Clear</button>
        <button class="btn btn--ghost" type="button" data-dic-next>${icon('arrow-right')} Next</button>
      </div>
      ${local.dicResult ? `<div class="exercise__feedback">
        <div class="feedback ${local.dicResult.correct ? 'feedback--ok' : 'feedback--error'}">
          <span class="feedback__icon">${icon(local.dicResult.correct ? 'check' : 'x')}</span>
          <div><strong>${local.dicResult.correct ? `Correct${local.dicResult.xpGain ? ` · +${local.dicResult.xpGain} XP` : ''}` : 'Not quite'}</strong>
          <p>The word was <strong>${ru(item.target)}</strong> · ${esc(item.translit)} · ${esc(item.source)}.</p>
          <p>${esc(item.focus)}</p></div>
        </div>
      </div>` : ''}
    </article>`;
  }

  function stageDialogues() {
    const dlg = listening.dialogues[local.dlgIndex];
    const chips = listening.dialogues.map((entry, index) => `<button type="button" class="filter-pill ${index === local.dlgIndex ? 'is-active' : ''}" data-dlg-idx="${index}" aria-pressed="${index === local.dlgIndex}">${icon('headphones')} ${esc(entry.titleTranslit || entry.title)}</button>`).join('');
    const lines = dlg.lines.map((line, index) => `<div class="dlg-line ${local.dlgReveal ? 'is-revealed' : ''}">
      <div class="dlg-line__side"><span class="dlg-speaker">${esc(line.speaker)}</span><button class="audio-btn audio-btn--sm" type="button" data-dlg-say="${index}" aria-label="Play line ${index + 1}">${icon('play')}</button></div>
      ${local.dlgReveal ? `<div class="dlg-line__text"><p class="dlg-line__target">${ru(line.target)}</p><p class="translit">${esc(line.translit)}</p><p class="dlg-line__source">${esc(line.source)}</p></div>` : `<p class="dlg-line__hidden">Tap ▶ to hear this line. Reveal the text after you have listened.</p>`}
    </div>`).join('');
    const questions = dlg.questions.map((question, qIndex) => {
      const key = `${dlg.id}-${qIndex}`;
      const chosen = local.dlgAnswers[key];
      const answered = chosen !== undefined;
      const correct = answered && chosen === question.answer;
      return `<div class="question-card ${answered ? 'is-answered' : ''}">
        <p class="question-card__prompt"><span class="question-card__num">Q${qIndex + 1}</span>${esc(question.prompt)}</p>
        <div class="options">${question.options.map((option, oIndex) => {
          let cls = 'option';
          if (answered && oIndex === question.answer) cls += ' is-correct';
          else if (answered && oIndex === chosen) cls += ' is-wrong';
          return `<button type="button" class="${cls}" data-dlg-q="${qIndex}" data-dlg-opt="${oIndex}" ${answered ? 'disabled' : ''}><span class="option__letter">${String.fromCharCode(65 + oIndex)}</span><span class="option__text">${esc(option)}</span></button>`;
        }).join('')}</div>
        ${answered ? `<div class="exercise__feedback"><div class="feedback ${correct ? 'feedback--ok' : 'feedback--error'}"><span class="feedback__icon">${icon(correct ? 'check' : 'x')}</span><div><strong>${correct ? 'Correct' : 'Not quite'}</strong><p>${esc(question.explanation)}</p></div></div></div>` : ''}
      </div>`;
    }).join('');

    return `<div class="filter-pills">${chips}</div>
      <article class="card listen-card">
        <div class="listen-card__head">
          <div><p class="eyebrow">${icon('headphones')} Spoken dialogue · ${esc(data.levels.find((l) => l.id === dlg.level)?.cefr || dlg.level)}</p><h2>${ru(dlg.title)}</h2><p class="translit">${esc(dlg.titleTranslit)} · ${esc(dlg.titleSource)}</p></div>
          <button class="btn btn--ghost btn--sm" type="button" data-dlg-reveal aria-expanded="${local.dlgReveal}">${icon(local.dlgReveal ? 'lock' : 'book')} ${local.dlgReveal ? 'Hide text' : 'Reveal text'}</button>
        </div>
        <p class="muted dlg-setting">${esc(dlg.setting)}</p>
        <div class="listen-audio">
          <button class="btn btn--primary" type="button" data-dlg-play>${icon('play')} Play whole dialogue</button>
          <button class="btn btn--secondary" type="button" data-dlg-stop>${icon('x')} Stop</button>
        </div>
        <div class="dlg-lines">${lines}</div>
        <div class="passage-questions dlg-questions"><div class="card-head"><p class="eyebrow">Comprehension</p><h2>What did you hear?</h2></div><div class="question-list">${questions}</div></div>
      </article>`;
  }

  function stagePairs() {
    const item = listening.minimalPairs[local.pairIndex];
    const answered = local.pairAnswer !== null;
    const played = item.options[local.pairPick];
    const options = item.options.map((option, index) => {
      let cls = 'pair-option';
      if (answered && index === local.pairPick) cls += ' is-correct';
      else if (answered && index === local.pairAnswer && index !== local.pairPick) cls += ' is-wrong';
      return `<button type="button" class="${cls}" data-pair-opt="${index}" ${answered ? 'disabled' : ''}>
        <span class="pair-option__target">${ru(option.target)}</span>
        <span class="pair-option__translit">${esc(option.translit)}</span>
        ${answered ? `<span class="pair-option__ipa">${esc(option.ipa)}</span><span class="pair-option__meaning">${esc(option.meaning)}</span><span class="pair-option__note">${esc(option.note)}</span>` : ''}
      </button>`;
    }).join('');

    return `<article class="card listen-card">
      <div class="listen-card__head">
        <div><p class="eyebrow">${icon('target')} Minimal-pair drill</p><h2>Which word do you hear?</h2></div>
        <span class="badge badge--soft">${local.pairIndex + 1}/${listening.minimalPairs.length}</span>
      </div>
      <p class="muted">Focus: <strong>${esc(item.focus)}</strong>. Play the hidden word, then choose the spelling you heard. The IPA and notes appear after you answer.</p>
      <div class="listen-audio">
        <button class="btn btn--primary btn--lg" type="button" data-pair-play>${icon('volume')} Play the word</button>
        <button class="btn btn--secondary" type="button" data-pair-again>${icon('rotate')} Play again</button>
      </div>
      <div class="pair-options">${options}</div>
      ${answered ? `<div class="exercise__feedback"><div class="feedback ${local.pairResult?.correct ? 'feedback--ok' : 'feedback--error'}"><span class="feedback__icon">${icon(local.pairResult?.correct ? 'check' : 'x')}</span><div><strong>${local.pairResult?.correct ? `Correct${local.pairResult?.xpGain ? ` · +${local.pairResult.xpGain} XP` : ''}` : 'Not quite'}</strong><p>You heard <strong>${ru(played.target)}</strong> ${esc(played.ipa)} — ${esc(played.meaning)}. ${esc(played.note)}</p></div></div></div>` : ''}
      <div class="write-card__actions">
        <button class="btn btn--ghost" type="button" data-pair-next>${icon('arrow-right')} Next pair</button>
      </div>
    </article>`;
  }

  function renderStage() {
    const stage = view.querySelector('#listen-stage');
    if (!stage) return;
    if (local.tab === 'dictation') stage.innerHTML = stageDictation();
    else if (local.tab === 'dialogues') stage.innerHTML = stageDialogues();
    else stage.innerHTML = stagePairs();
    const panel = view.querySelector('#listen-kb-panel');
    if (panel) panel.hidden = local.tab !== 'dictation';
    if (keyboard) keyboard.setEnabled(local.tab === 'dictation');
  }

  view.innerHTML = `
    <div class="page-head">
      <div>
        <p class="eyebrow">${icon('headphones')} Listening</p>
        <h1>Train your ear</h1>
        <p class="lead">${esc(listening.intro)}</p>
      </div>
      <div class="page-head__actions"><span class="badge badge--soft">${icon('wifi-off')} Works offline with device voices</span></div>
    </div>
    <div class="segmented skill-tabs" id="listen-tabs" role="group" aria-label="Listening trainer modes"></div>
    <div id="listen-stage" class="listen-stage"></div>
    <section class="kb-panel" id="listen-kb-panel" aria-label="On-screen keyboard for dictation">
      <div class="kb-panel__head">
        <p class="eyebrow">${icon('keyboard')} On-screen keyboard</p>
        <p class="muted">Type the dictation with the on-screen keys or your physical keyboard. The small hint shows the physical key that types each letter.</p>
      </div>
      <div id="listen-kb"></div>
    </section>
  `;

  pickPair();
  renderTabs();
  renderStage();
  keyboard = createKeyboard(view.querySelector('#listen-kb'), data.skills.writing.keyboard, {
    onInsert(char) {
      if (local.tab !== 'dictation') return;
      local.typed += char;
      renderStage();
    },
    onBackspace() {
      if (local.tab !== 'dictation' || !local.typed) return;
      local.typed = local.typed.slice(0, -1);
      renderStage();
    },
    onEnter() {
      if (local.tab !== 'dictation') return;
      checkDictation();
    }
  });

  function checkDictation() {
    const item = listening.dictation[local.dicIndex];
    if (!item || !local.typed.trim() || local.dicResult) return;
    const correct = normalizeAnswer(local.typed) === normalizeAnswer(item.target);
    const outcome = store.recordSkillAnswer('listen', `dic-${item.id}`, correct);
    local.dicResult = { correct, xpGain: outcome.xpGain };
    feedbackTone(store.state.settings, correct ? 'correct' : 'wrong');
    renderStage();
  }

  function onClick(event) {
    const settings = store.state.settings;
    const tabButton = event.target.closest('[data-ltab]');
    if (tabButton) {
      stopSpeaking();
      local.tab = tabButton.dataset.ltab;
      if (local.tab === 'dictation') {
        local.typed = '';
        local.dicResult = null;
        local.dicHint = false;
      }
      renderTabs();
      renderStage();
      return;
    }
    if (local.tab === 'dictation') {
      const item = listening.dictation[local.dicIndex];
      if (event.target.closest('[data-dic-play]')) {
        speak(item.target, { lang, rate: settings.rate, enabled: settings.sound });
      } else if (event.target.closest('[data-dic-slow]')) {
        speak(item.target, { lang, rate: 0.5, enabled: settings.sound });
      } else if (event.target.closest('[data-dic-hint]')) {
        local.dicHint = !local.dicHint;
        renderStage();
      } else if (event.target.closest('[data-dic-clear]')) {
        local.typed = '';
        local.dicResult = null;
        renderStage();
      } else if (event.target.closest('[data-dic-check]')) {
        checkDictation();
      } else if (event.target.closest('[data-dic-next]')) {
        stopSpeaking();
        local.dicIndex = (local.dicIndex + 1) % listening.dictation.length;
        local.typed = '';
        local.dicResult = null;
        local.dicHint = false;
        renderStage();
      }
      return;
    }
    if (local.tab === 'dialogues') {
      const dlg = listening.dialogues[local.dlgIndex];
      const idxButton = event.target.closest('[data-dlg-idx]');
      if (idxButton) {
        stopSpeaking();
        local.dlgIndex = Number(idxButton.dataset.dlgIdx);
        local.dlgReveal = false;
        renderStage();
        return;
      }
      if (event.target.closest('[data-dlg-reveal]')) {
        local.dlgReveal = !local.dlgReveal;
        renderStage();
        return;
      }
      if (event.target.closest('[data-dlg-play]')) {
        speakSequence(dlg.lines.map((line) => ({ text: line.target, lang, pauseMs: 600 })), { rate: settings.rate, enabled: settings.sound });
        return;
      }
      if (event.target.closest('[data-dlg-stop]')) {
        stopSpeaking();
        return;
      }
      const say = event.target.closest('[data-dlg-say]');
      if (say) {
        const line = dlg.lines[Number(say.dataset.dlgSay)];
        if (line) speak(line.target, { lang, rate: settings.rate, enabled: settings.sound });
        return;
      }
      const qButton = event.target.closest('[data-dlg-q]');
      if (qButton) {
        const qIndex = Number(qButton.dataset.dlgQ);
        const optIndex = Number(qButton.dataset.dlgOpt);
        const key = `${dlg.id}-${qIndex}`;
        if (local.dlgAnswers[key] !== undefined) return;
        const question = dlg.questions[qIndex];
        const correct = optIndex === question.answer;
        local.dlgAnswers[key] = optIndex;
        store.recordSkillAnswer('listen', `dlg-${dlg.id}-q${qIndex + 1}`, correct);
        feedbackTone(settings, correct ? 'correct' : 'wrong');
        renderStage();
      }
      return;
    }
    if (local.tab === 'pairs') {
      const item = listening.minimalPairs[local.pairIndex];
      if (event.target.closest('[data-pair-play]') || event.target.closest('[data-pair-again]')) {
        speak(item.options[local.pairPick].target, { lang, rate: settings.rate, enabled: settings.sound });
        return;
      }
      const option = event.target.closest('[data-pair-opt]');
      if (option) {
        if (local.pairAnswer !== null) return;
        const chosen = Number(option.dataset.pairOpt);
        const correct = chosen === local.pairPick;
        local.pairAnswer = chosen;
        const outcome = store.recordSkillAnswer('listen', `mp-${item.id}`, correct);
        local.pairResult = { correct, xpGain: outcome.xpGain };
        feedbackTone(settings, correct ? 'correct' : 'wrong');
        renderStage();
        return;
      }
      if (event.target.closest('[data-pair-next]')) {
        stopSpeaking();
        local.pairIndex = (local.pairIndex + 1) % listening.minimalPairs.length;
        pickPair();
        renderStage();
      }
    }
  }

  view.addEventListener('click', onClick);
  return () => {
    view.removeEventListener('click', onClick);
    if (keyboard) keyboard.destroy();
    stopSpeaking();
  };
}
