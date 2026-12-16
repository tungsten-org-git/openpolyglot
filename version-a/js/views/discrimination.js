import { icon } from '../core/icons.js';
import { esc, ru } from '../core/utils.js';
import { speak, speakSequence, stopSpeaking } from '../core/speech.js';
import { feedbackTone } from '../core/audio.js';

const TABS = [
  { id: 'text', label: 'Spot the language', icon: 'search' },
  { id: 'audio', label: 'Audio contrasts', icon: 'globe' }
];

function escapeRegExp(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Wrap highlighted spellings in <mark> without touching HTML entities twice. */
function highlightSnippet(snippet, highlights = []) {
  const keys = [...new Set(highlights.filter(Boolean))].sort((a, b) => String(b).length - String(a).length);
  const safe = esc(snippet);
  if (!keys.length) return safe;
  const pattern = new RegExp(`(${keys.map(escapeRegExp).join('|')})`, 'gi');
  return safe.replace(pattern, '<mark class="lang-mark">$1</mark>');
}

export function renderDiscrimination(app) {
  const { data, store, view } = app;
  const disc = data.skills?.discrimination;
  if (!disc?.text?.length || !disc?.audio?.length) {
    view.innerHTML = `<div class="empty-state"><div class="empty-state__icon">${icon('globe', 'icon icon--lg')}</div><h1>Discrimination trainer is empty</h1><p class="lead">Add languages, text items and audio groups to discrimination in data/skills.json.</p></div>`;
    return null;
  }
  const languages = disc.languages || {};
  const textLanguages = [...new Set(disc.text.map((item) => item.language))].filter((code) => languages[code]);

  const local = {
    tab: 'text',
    textIndex: 0,
    textAnswers: {},
    audioIndex: 0,
    blindWord: null,
    blindAnswer: null,
    blindResult: null
  };

  function renderTabs() {
    const host = view.querySelector('#disc-tabs');
    if (!host) return;
    host.innerHTML = TABS.map((tab) => `<button type="button" class="segmented__btn ${local.tab === tab.id ? 'is-active' : ''}" data-dtab="${tab.id}" aria-pressed="${local.tab === tab.id}">${icon(tab.icon)} ${esc(tab.label)}</button>`).join('');
  }

  function stageText() {
    const item = disc.text[local.textIndex];
    const answered = local.textAnswers[item.id];
    const isAnswered = answered !== undefined;
    const correct = isAnswered && answered === item.language;
    const answerLang = languages[item.language];
    const buttons = textLanguages.map((code) => {
      const lang = languages[code];
      let cls = 'lang-btn';
      if (isAnswered && code === item.language) cls += ' is-correct';
      else if (isAnswered && code === answered) cls += ' is-wrong';
      return `<button type="button" class="${cls}" data-guess="${esc(code)}" ${isAnswered ? 'disabled' : ''}>
        <strong>${esc(lang.name)}</strong><small>${esc(lang.nativeName)} · ${esc(lang.family)}</small>
      </button>`;
    }).join('');

    return `<article class="card disc-card">
      <div class="disc-card__head">
        <div><p class="eyebrow">${icon('search')} Spot the language</p><h2>Which language is this?</h2></div>
        <span class="badge badge--soft">${local.textIndex + 1}/${disc.text.length}</span>
      </div>
      <p class="disc-snippet" lang="${esc(item.language)}">${highlightSnippet(item.snippet, item.highlight)}</p>
      <p class="muted disc-hint">${isAnswered ? 'Listen again and compare the highlighted letters with the answer.' : 'Look at the highlighted letters first. Then choose the language.'}</p>
      <div class="lang-grid">${buttons}</div>
      ${isAnswered ? `<div class="exercise__feedback">
        <div class="feedback ${correct ? 'feedback--ok' : 'feedback--error'}">
          <span class="feedback__icon">${icon(correct ? 'check' : 'x')}</span>
          <div><strong>${correct ? `Correct · ${esc(answerLang.name)}` : `It is ${esc(answerLang.name)}, not ${esc(languages[answered]?.name || 'that language')}`}</strong>
          <p>“${esc(item.meaning)}”</p><p>${esc(item.explanation)}</p></div>
        </div>
      </div>
      <div class="disc-answer-meta">
        <span class="lang-badge">${esc(answerLang.name)}</span>
        <span class="muted">${esc(answerLang.note)}</span>
        <button class="audio-btn audio-btn--sm" type="button" data-disc-say="${esc(item.language)}" aria-label="Hear the snippet in ${esc(answerLang.name)}">${icon('volume')}</button>
      </div>` : ''}
      <div class="disc-nav">
        <button class="btn btn--secondary btn--sm" type="button" data-disc-prev ${local.textIndex === 0 ? 'disabled' : ''}>${icon('arrow-left')} Previous</button>
        <button class="btn btn--primary btn--sm" type="button" data-disc-next>${local.textIndex === disc.text.length - 1 ? 'Start again' : 'Next challenge'} ${icon('arrow-right')}</button>
      </div>
    </article>`;
  }

  function stageAudio() {
    const group = disc.audio[local.audioIndex];
    const chips = disc.audio.map((entry, index) => `<button type="button" class="filter-pill ${index === local.audioIndex ? 'is-active' : ''}" data-audio-idx="${index}" aria-pressed="${index === local.audioIndex}">${icon('volume')} ${esc(entry.concept)}</button>`).join('');
    const words = group.words.map((word) => {
      const lang = languages[word.lang] || { name: word.lang, speechLang: '' };
      return `<div class="contrast-word">
        <div class="contrast-word__top">
          <span class="lang-badge">${esc(lang.name)}</span>
          <strong class="contrast-word__spelling">${esc(word.word)}</strong>
          <span class="contrast-word__ipa">${esc(word.ipa)}</span>
          <button class="audio-btn audio-btn--sm" type="button" data-say-lang="${esc(word.lang)}" data-say-word="${esc(word.word)}" aria-label="Hear ${esc(word.word)} in ${esc(lang.name)}">${icon('volume')}</button>
        </div>
        <p class="contrast-word__meaning">${esc(word.meaning)}</p>
        <p class="contrast-word__note">${esc(word.note)}</p>
      </div>`;
    }).join('');
    const blindLangs = [...new Set(group.words.map((word) => word.lang))].filter((code) => languages[code]);
    const blindState = local.blindWord;
    const blindAnswered = local.blindAnswer !== null;
    const blindButtons = blindLangs.map((code) => {
      let cls = 'lang-btn lang-btn--sm';
      if (blindAnswered && code === blindState?.lang) cls += ' is-correct';
      else if (blindAnswered && code === local.blindAnswer && code !== blindState?.lang) cls += ' is-wrong';
      return `<button type="button" class="${cls}" data-blind-guess="${esc(code)}" ${blindAnswered ? 'disabled' : ''}><strong>${esc(languages[code].name)}</strong><small>${esc(languages[code].nativeName)}</small></button>`;
    }).join('');

    return `<div class="filter-pills">${chips}</div>
      <article class="card disc-card">
        <div class="disc-card__head">
          <div><p class="eyebrow">${icon('globe')} Audio discrimination · ${esc(data.levels.find((l) => l.id === group.level)?.cefr || group.level)}</p><h2>${esc(group.concept)}</h2></div>
          <button class="btn btn--primary btn--sm" type="button" data-play-all>${icon('play')} Play all</button>
        </div>
        <p class="lead disc-concept">${esc(group.explanation)}</p>
        <div class="contrast-words">${words}</div>
        <div class="callout disc-tip"><div class="callout__icon">${icon('sparkles')}</div><div class="callout__body"><h3>Listening tip</h3><p>${esc(group.tip)}</p></div></div>

        <section class="blind-lab" aria-label="Blind listening challenge">
          <div class="blind-lab__head"><div><p class="eyebrow">${icon('headphones')} Blind challenge</p><h3>Play a hidden word. Can you name the language?</h3></div>
          <button class="btn btn--secondary btn--sm" type="button" data-blind-play>${icon('shuffle')} Play a hidden word</button></div>
          ${blindState ? `<p class="muted">${blindAnswered ? `The hidden word was <strong>${esc(blindState.word)}</strong> ${esc(blindState.ipa)} — ${esc(languages[blindState.lang]?.name || blindState.lang)}, “${esc(blindState.meaning)}”.` : 'Listen, then choose the language you heard.'}</p>` : '<p class="muted">No word has been played yet. Hide the spelling and test your ear.</p>'}
          <div class="lang-grid lang-grid--compact">${blindButtons}</div>
          ${blindAnswered ? `<div class="exercise__feedback"><div class="feedback ${local.blindResult?.correct ? 'feedback--ok' : 'feedback--error'}"><span class="feedback__icon">${icon(local.blindResult?.correct ? 'check' : 'x')}</span><div><strong>${local.blindResult?.correct ? `Correct${local.blindResult?.xpGain ? ` · +${local.blindResult.xpGain} XP` : ''}` : 'Not quite'}</strong><p>${esc(blindState.note)}</p></div></div></div>` : ''}
        </section>
      </article>`;
  }

  function renderStage() {
    const stage = view.querySelector('#disc-stage');
    if (!stage) return;
    stage.innerHTML = local.tab === 'text' ? stageText() : stageAudio();
  }

  view.innerHTML = `
    <div class="page-head">
      <div>
        <p class="eyebrow">${icon('globe')} Distinguish</p>
        <h1>Spot the language by eye and ear</h1>
        <p class="lead">${esc(disc.intro)}</p>
      </div>
      <div class="page-head__actions"><span class="badge badge--soft">${icon('sparkles')} ${disc.text.length + disc.audio.length} challenges</span></div>
    </div>
    <div class="segmented skill-tabs" id="disc-tabs" role="group" aria-label="Discrimination trainer modes"></div>
    <div id="disc-stage"></div>
  `;

  renderTabs();
  renderStage();

  function playHiddenWord() {
    const settings = store.state.settings;
    const group = disc.audio[local.audioIndex];
    let pick = group.words[Math.floor(Math.random() * group.words.length)];
    if (group.words.length > 1 && local.blindWord && pick.word === local.blindWord.word) {
      const others = group.words.filter((word) => word.word !== local.blindWord.word);
      pick = others[Math.floor(Math.random() * others.length)];
    }
    local.blindWord = pick;
    local.blindAnswer = null;
    local.blindResult = null;
    const langInfo = languages[pick.lang];
    if (langInfo) speak(pick.word, { lang: langInfo.speechLang, rate: settings.rate, enabled: settings.sound });
    renderStage();
  }

  function onClick(event) {
    const settings = store.state.settings;
    const tabButton = event.target.closest('[data-dtab]');
    if (tabButton) {
      stopSpeaking();
      local.tab = tabButton.dataset.dtab;
      renderTabs();
      renderStage();
      return;
    }
    if (local.tab === 'text') {
      const item = disc.text[local.textIndex];
      const guess = event.target.closest('[data-guess]');
      if (guess) {
        if (local.textAnswers[item.id] !== undefined) return;
        const code = guess.dataset.guess;
        const correct = code === item.language;
        local.textAnswers[item.id] = code;
        store.recordSkillAnswer('distinguish', `dt-${item.id}`, correct);
        feedbackTone(settings, correct ? 'correct' : 'wrong');
        renderStage();
        return;
      }
      const say = event.target.closest('[data-disc-say]');
      if (say) {
        const langInfo = languages[say.dataset.discSay];
        if (langInfo) speak(item.snippet, { lang: langInfo.speechLang, rate: settings.rate, enabled: settings.sound });
        return;
      }
      if (event.target.closest('[data-disc-prev]')) {
        stopSpeaking();
        local.textIndex = Math.max(0, local.textIndex - 1);
        renderStage();
        return;
      }
      if (event.target.closest('[data-disc-next]')) {
        stopSpeaking();
        local.textIndex = (local.textIndex + 1) % disc.text.length;
        renderStage();
      }
      return;
    }
    const group = disc.audio[local.audioIndex];
    const chip = event.target.closest('[data-audio-idx]');
    if (chip) {
      stopSpeaking();
      local.audioIndex = Number(chip.dataset.audioIdx);
      local.blindWord = null;
      local.blindAnswer = null;
      local.blindResult = null;
      renderStage();
      return;
    }
    const sayWord = event.target.closest('[data-say-word]');
    if (sayWord) {
      const langInfo = languages[sayWord.dataset.sayLang];
      if (langInfo) speak(sayWord.dataset.sayWord, { lang: langInfo.speechLang, rate: settings.rate, enabled: settings.sound });
      return;
    }
    if (event.target.closest('[data-play-all]')) {
      const items = group.words.map((word) => ({ text: word.word, lang: languages[word.lang]?.speechLang || 'ru-RU', pauseMs: 650 }));
      speakSequence(items, { rate: settings.rate, enabled: settings.sound });
      return;
    }
    if (event.target.closest('[data-blind-play]')) {
      playHiddenWord();
      return;
    }
    const blindGuess = event.target.closest('[data-blind-guess]');
    if (blindGuess) {
      if (!local.blindWord || local.blindAnswer !== null) return;
      const code = blindGuess.dataset.blindGuess;
      const correct = code === local.blindWord.lang;
      local.blindAnswer = code;
      const outcome = store.recordSkillAnswer('distinguish', `da-${group.id}-blind`, correct);
      local.blindResult = { correct, xpGain: outcome.xpGain };
      feedbackTone(settings, correct ? 'correct' : 'wrong');
      renderStage();
    }
  }

  view.addEventListener('click', onClick);
  return () => {
    view.removeEventListener('click', onClick);
    stopSpeaking();
  };
}
