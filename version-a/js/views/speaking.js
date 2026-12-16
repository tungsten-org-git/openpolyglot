import { icon } from '../core/icons.js';
import { esc, ru } from '../core/utils.js';
import { speak, stopSpeaking } from '../core/speech.js';
import { feedbackTone } from '../core/audio.js';
import { isRecognitionSupported, isOnline, startRecognition, speechSimilarity } from '../core/recognition.js';

const SELF_CHECKS = [
  { key: 'stress', label: 'Stress landed on the marked syllable' },
  { key: 'consonants', label: 'Hard and soft consonants matched the breakdown' },
  { key: 'vowels', label: 'Unstressed vowels were reduced, not fully pronounced' }
];

export function renderSpeaking(app) {
  const { data, store, view } = app;
  const speaking = data.skills?.speaking;
  if (!speaking?.items?.length) {
    view.innerHTML = `<div class="empty-state"><div class="empty-state__icon">${icon('mic', 'icon icon--lg')}</div><h1>Speaking trainer is empty</h1><p class="lead">Add pronunciation items to speaking.items in data/skills.json.</p></div>`;
    return null;
  }
  const lang = data.meta.targetLanguage.speechLang;

  const local = {
    index: 0,
    recState: 'idle',
    transcript: '',
    interim: '',
    score: null,
    recMessage: '',
    recPassed: false,
    recXp: 0,
    controller: null,
    self: { stress: false, consonants: false, vowels: false },
    selfResult: null
  };

  function activeItem() {
    return speaking.items[local.index] || speaking.items[0];
  }

  function resetRecognitionState() {
    if (local.controller) {
      local.controller.abort();
      local.controller = null;
    }
    local.recState = 'idle';
    local.transcript = '';
    local.interim = '';
    local.score = null;
    local.recMessage = '';
    local.recPassed = false;
    local.recXp = 0;
    local.self = { stress: false, consonants: false, vowels: false };
    local.selfResult = null;
  }

  function recognitionPanel() {
    const item = activeItem();
    const supported = isRecognitionSupported();
    const online = isOnline();
    let body = '';

    if (!supported) {
      body = `<div class="notice">${icon('info')}<span><strong>Speech recognition is not available in this browser.</strong> No problem: the offline phonetic self-check below is always available and gives you the same structured feedback.</span></div>`;
    } else if (!online && local.recState === 'idle') {
      body = `<div class="notice notice--offline">${icon('wifi-off')}<span><strong>You are offline.</strong> High-accuracy speech recognition needs a network connection in this browser, so it is paused. Use the offline phonetic self-check below — it works without a connection.</span></div>`;
    }

    if (local.recState === 'listening') {
      body += `<div class="rec-live" role="status"><span class="rec-pulse" aria-hidden="true">${icon('mic')}</span><div><strong>Listening…</strong><p class="rec-interim" id="spk-interim">${esc(local.interim || 'Say the word clearly.')}</p></div></div>
        <button class="btn btn--secondary" type="button" data-rec>${icon('x')} Stop listening</button>`;
    } else if (local.recState === 'done') {
      const good = local.recPassed;
      body += `<div class="rec-result">
          <div class="rec-result__head"><span class="badge ${good ? 'badge--success' : 'badge--warn'}">${icon(good ? 'check' : 'info')} ${local.score}% match</span><span class="muted">Browser heard: “${esc(local.transcript)}”</span></div>
          <div class="feedback ${good ? 'feedback--ok' : 'feedback--error'}"><span class="feedback__icon">${icon(good ? 'check' : 'x')}</span><div><strong>${good ? `Well pronounced${local.recXp ? ` · +${local.recXp} XP` : ''}` : 'Close — try once more'}</strong><p>${good ? 'Your rhythm and sounds are close enough for the browser to recognise the word.' : 'Listen to the slow playback, copy the syllable breakdown, then try again or use the self-check.'}</p></div></div>
        </div>
        <button class="btn btn--primary" type="button" data-rec>${icon('mic')} Try again</button>`;
    } else if (local.recState === 'error') {
      body += `<div class="notice">${icon('info')}<span>${esc(local.recMessage || 'Speech recognition could not finish. Try again or use the self-check.')}</span></div>`;
      if (supported && online) body += `<button class="btn btn--primary" type="button" data-rec>${icon('mic')} Try again</button>`;
    } else if (supported && online) {
      body += `<button class="btn btn--primary btn--lg" type="button" data-rec>${icon('mic')} Start speaking</button>
        <p class="muted rec-note">Say <strong>${ru(item.target)}</strong> clearly. The browser listens once, compares what it heard with the target, and gives you a match score. If no microphone is available, use the self-check below.</p>`;
    }

    return `<section class="card speak-panel" aria-label="Speech recognition">
      <div class="card-head card-head--row"><div><p class="eyebrow">${icon('mic')} Pronunciation practice · online bonus</p><h2>Speak and compare</h2></div><span class="badge badge--soft">${supported ? (online ? 'Speech recognition ready' : 'Offline') : 'Not supported'}</span></div>
      ${body}
    </section>`;
  }

  function selfCheckPanel() {
    const item = activeItem();
    const allChecked = SELF_CHECKS.every((check) => local.self[check.key]);
    const result = local.selfResult;
    return `<section class="card speak-panel" aria-label="Offline phonetic self-check">
      <div class="card-head"><p class="eyebrow">${icon('check')} Offline phonetic self-check</p><h2>Check your own pronunciation</h2></div>
      <p class="muted">Play the word at a slow speed, repeat it, then tick each point you heard in your own voice. This needs no microphone and no network.</p>
      <div class="self-checks">
        ${SELF_CHECKS.map((check) => `<label class="self-check ${local.self[check.key] ? 'is-checked' : ''}">
          <input type="checkbox" data-self="${check.key}" ${local.self[check.key] ? 'checked' : ''} ${result ? 'disabled' : ''}>
          <span class="self-check__box" aria-hidden="true">${icon('check')}</span>
          <span>${esc(check.label)}</span>
        </label>`).join('')}
      </div>
      ${result ? `<div class="exercise__feedback"><div class="feedback ${result.correct ? 'feedback--ok' : 'feedback--hint'}"><span class="feedback__icon">${icon(result.correct ? 'check' : 'info')}</span><div><strong>${result.correct ? `Self-check saved${result.xpGain ? ` · +${result.xpGain} XP` : ''}` : 'Marked for more practice'}</strong><p>${result.correct ? 'Great. Move on to the next word or try the microphone again.' : 'Listen once more to the slow model, focus on one syllable at a time, then come back.'}</p></div></div></div>` : ''}
      <div class="write-card__actions">
        <button class="btn btn--primary" type="button" data-self-pass ${!allChecked || result ? 'disabled' : ''}>${icon('check')} I said it clearly</button>
        <button class="btn btn--secondary" type="button" data-self-retry ${result ? 'disabled' : ''}>${icon('rotate')} Need more practice</button>
        <span class="muted self-check__hint">${allChecked ? 'All three points ticked — save your self-check.' : 'Tick all three points to save, or mark for more practice.'}</span>
      </div>
    </section>`;
  }

  function render() {
    const item = activeItem();
    const level = data.levels.find((entry) => entry.id === item.level);
    const settings = store.state.settings;
    const chips = speaking.items.map((entry, index) => `<button type="button" class="speak-chip ${index === local.index ? 'is-active' : ''}" data-speak-item="${index}" aria-pressed="${index === local.index}">
      <span class="speak-chip__level">${esc(data.levels.find((l) => l.id === entry.level)?.cefr || entry.level)}</span>
      <span class="speak-chip__word">${ru(entry.target)}</span>
    </button>`).join('');

    view.innerHTML = `
      <div class="page-head">
        <div>
          <p class="eyebrow">${icon('mic')} Speaking</p>
          <h1>Pronunciation studio</h1>
          <p class="lead">${esc(speaking.intro)}</p>
        </div>
        <div class="page-head__actions"><span class="badge badge--soft">${icon('headphones')} Playback 0.5×–1.0×</span></div>
      </div>

      <div class="speak-chips" role="group" aria-label="Choose a word to practise">${chips}</div>

      <div class="skill-layout">
        <div class="skill-main">
          <article class="card speak-card">
            <div class="speak-card__top">
              <span class="level-pill" style="--level-color:${level?.color || 'var(--primary)'}">${esc(level?.cefr || item.level)}</span>
              <span class="badge badge--soft">${icon('target')} ${esc(item.focus)}</span>
            </div>
            <p class="speak-card__word" lang="${esc(data.meta.targetLanguage.code)}">${ru(item.target)}</p>
            <p class="speak-card__ipa">${esc(item.ipa)}</p>
            <p class="translit speak-card__translit">${esc(item.translit)}</p>
            <p class="speak-card__meaning">${esc(item.en)}</p>
            <div class="speak-speed" role="group" aria-label="Playback speed">
              <button class="btn btn--primary" type="button" data-say="${esc(settings.rate)}">${icon('play')} Play ${Number(settings.rate).toFixed(2)}×</button>
              <button class="btn btn--secondary" type="button" data-say="0.5">${icon('headphones')} 0.5× slowest</button>
              <button class="btn btn--secondary" type="button" data-say="0.75">${icon('headphones')} 0.75×</button>
              <button class="btn btn--secondary" type="button" data-say="1">${icon('headphones')} 1.0× natural</button>
            </div>
            <div class="syllable-panel">
              <p class="eyebrow">${icon('layers')} Phonetic breakdown</p>
              <div class="syllables">
                ${item.syllables.map((syllable) => `<div class="syllable">
                  <strong class="syllable__text">${ru(syllable.text)}</strong>
                  <span class="syllable__ipa">${esc(syllable.ipa)}</span>
                  <span class="syllable__note">${esc(syllable.note)}</span>
                </div>`).join('')}
              </div>
            </div>
            <div class="callout speak-tip"><div class="callout__icon">${icon('sparkles')}</div><div class="callout__body"><h3>How to shape it</h3><p>${esc(item.tip)}</p></div></div>
          </article>
          ${selfCheckPanel()}
        </div>
        <aside class="skill-aside">
          ${recognitionPanel()}
          <article class="card tip-card">
            <p class="eyebrow">${icon('wifi-off')} Works offline</p>
            <p class="muted">Playback uses your device's built-in speech voices. The syllable breakdown and self-check need no network at all. Speech recognition is optional and only runs when your browser supports it and a connection is available.</p>
          </article>
        </aside>
      </div>
    `;
  }

  function finishRecognition(text) {
    const item = activeItem();
    if (local.recState !== 'listening') return;
    const settings = store.state.settings;
    const score = speechSimilarity(text, item.target);
    const passed = score >= 65;
    if (local.controller) {
      local.controller.stop();
      local.controller = null;
    }
    const outcome = store.recordSkillAnswer('speak', `spk-${item.id}-rec`, passed);
    local.recState = 'done';
    local.transcript = text;
    local.interim = '';
    local.score = score;
    local.recPassed = passed;
    local.recXp = outcome.xpGain;
    feedbackTone(settings, passed ? 'correct' : 'wrong');
    render();
  }

  function startOrStopRecognition() {
    if (local.recState === 'listening') {
      if (local.controller) local.controller.stop();
      local.recState = 'idle';
      local.controller = null;
      render();
      return;
    }
    const item = activeItem();
    local.recState = 'listening';
    local.transcript = '';
    local.interim = '';
    local.score = null;
    local.recMessage = '';
    render();
    const controller = startRecognition({
      lang,
      onInterim(text) {
        local.interim = text;
        const target = view.querySelector('#spk-interim');
        if (target) target.textContent = text || 'Say the word clearly.';
      },
      onResult(text) {
        finishRecognition(text);
      },
      onError(error) {
        if (error.code === 'aborted') return;
        local.recState = 'error';
        local.recMessage = error.message;
        local.controller = null;
        render();
      },
      onEnd() {
        if (local.recState === 'listening') {
          local.recState = 'idle';
          local.controller = null;
          render();
        }
      }
    });
    if (controller) local.controller = controller;
  }

  function onClick(event) {
    const settings = store.state.settings;
    const speakButton = event.target.closest('[data-say]');
    if (speakButton) {
      speak(activeItem().target, { lang, rate: Number(speakButton.dataset.say), enabled: settings.sound });
      return;
    }
    const chip = event.target.closest('[data-speak-item]');
    if (chip) {
      stopSpeaking();
      local.index = Number(chip.dataset.speakItem);
      resetRecognitionState();
      render();
      return;
    }
    if (event.target.closest('[data-rec]')) {
      startOrStopRecognition();
      return;
    }
    const selfInput = event.target.closest('[data-self]');
    if (selfInput) {
      local.self[selfInput.dataset.self] = selfInput.checked;
      render();
      return;
    }
    if (event.target.closest('[data-self-pass]')) {
      const item = activeItem();
      const outcome = store.recordSkillAnswer('speak', `spk-${item.id}-self`, true);
      local.selfResult = { correct: true, xpGain: outcome.xpGain };
      feedbackTone(settings, 'correct');
      render();
      return;
    }
    if (event.target.closest('[data-self-retry]')) {
      const item = activeItem();
      store.recordSkillAnswer('speak', `spk-${item.id}-self`, false);
      local.selfResult = { correct: false, xpGain: 0 };
      feedbackTone(settings, 'reveal');
      render();
    }
  }

  view.addEventListener('click', onClick);
  render();
  return () => {
    view.removeEventListener('click', onClick);
    if (local.controller) local.controller.abort();
    stopSpeaking();
  };
}
