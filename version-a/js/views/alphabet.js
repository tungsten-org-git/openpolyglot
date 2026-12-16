import { icon } from '../core/icons.js';
import { esc, ru } from '../core/utils.js';

let activeGroup = 'all';
let selectedUpper = 'А';

const GROUP_META = {
  all: { label: 'All letters', icon: 'grid' },
  vowel: { label: 'Vowels', icon: 'volume' },
  consonant: { label: 'Consonants', icon: 'type' },
  sign: { label: 'Signs', icon: 'info' }
};

const GROUP_COLOR = { vowel: '#d4513b', consonant: '#3b6fb0', sign: '#218773' };

function filteredLetters(alphabet) {
  return activeGroup === 'all' ? alphabet.letters : alphabet.letters.filter((letter) => letter.group === activeGroup);
}

export function renderAlphabet(app) {
  const { data, store, view } = app;
  const alphabet = data.alphabet;
  const letters = filteredLetters(alphabet);
  let selected = alphabet.letters.find((letter) => letter.upper === selectedUpper) || alphabet.letters[0];
  if (!letters.some((letter) => letter.upper === selected.upper)) {
    selected = letters[0] || alphabet.letters[0];
    selectedUpper = selected.upper;
  }
  const target = data.meta.targetLanguage;
  const groups = ['all', 'vowel', 'consonant', 'sign'];
  const counts = {
    all: alphabet.letters.length,
    vowel: alphabet.letters.filter((letter) => letter.group === 'vowel').length,
    consonant: alphabet.letters.filter((letter) => letter.group === 'consonant').length,
    sign: alphabet.letters.filter((letter) => letter.group === 'sign').length
  };

  view.innerHTML = `
    <div class="page-head">
      <div><p class="eyebrow">${esc(target.alphabetName)} · ${esc(target.name)}</p><h1>${esc(alphabet.title)}</h1><p class="lead">${esc(alphabet.intro)}</p></div>
      <button class="btn btn--primary" type="button" data-random-letter>${icon('shuffle')} Surprise me</button>
    </div>

    <section class="fact-strip" aria-label="Alphabet facts">
      ${alphabet.quickFacts.map((fact, index) => `<div class="fact"><span class="fact__num">${String(index + 1).padStart(2, '0')}</span><p>${esc(fact)}</p></div>`).join('')}
    </section>

    <div class="alphabet-layout">
      <aside class="alphabet-detail card" style="--letter-color:${GROUP_COLOR[selected.group]}" aria-live="polite">
        <div class="alphabet-detail__top">
          <p class="eyebrow">Letter</p>
          <span class="badge badge--soft">${esc(selected.group === 'sign' ? 'Sign · no sound' : selected.group === 'vowel' ? 'Vowel' : 'Consonant')}</span>
        </div>
        <div class="alphabet-detail__letter">
          <span class="detail-letter">${esc(selected.upper)}${esc(selected.lower)}</span>
          <button class="audio-btn audio-btn--lg" type="button" data-speak="${esc(selected.example.target)}" aria-label="Hear the example word">${icon('volume')}</button>
        </div>
        <dl class="detail-list">
          <div><dt>Name</dt><dd>${ru(selected.name)}</dd></div>
          <div><dt>Transliteration</dt><dd class="translit">${esc(selected.translit)}</dd></div>
          <div><dt>Sound</dt><dd>${esc(selected.sound)}</dd></div>
        </dl>
        <div class="example alphabet-detail__example">
          <p class="eyebrow">Example word</p>
          <p class="example__target">${ru(selected.example.target)}</p>
          <p class="translit">${esc(selected.example.translit)}</p>
          <p class="example__source">${esc(selected.example.source)}</p>
        </div>
        <div class="alphabet-detail__actions">
          <button class="btn btn--secondary btn--sm" type="button" data-speak="${esc(selected.name)}">${icon('volume')} Hear the letter name</button>
          <button class="btn btn--ghost btn--sm" type="button" data-speak="${esc(selected.lower)}">${icon('volume')} Hear the sound</button>
        </div>
      </aside>

      <div class="alphabet-main">
        <div class="alphabet-toolbar">
          <div class="filter-pills" role="group" aria-label="Filter letters">
            ${groups.map((group) => `<button type="button" class="filter-pill ${activeGroup === group ? 'is-active' : ''}" data-group="${group}" aria-pressed="${activeGroup === group}">${icon(GROUP_META[group].icon)} ${GROUP_META[group].label} <span>${counts[group]}</span></button>`).join('')}
          </div>
          <p class="muted alphabet-toolbar__hint">Tap any letter to open it. Turn transliteration or stress marks on and off from the top bar.</p>
        </div>
        <div class="letter-grid">
          ${letters.map((letter) => `<button type="button" class="letter-tile letter-tile--${letter.group} ${letter.upper === selected.upper ? 'is-active' : ''}" style="--letter-color:${GROUP_COLOR[letter.group]}" data-letter="${esc(letter.upper)}" aria-pressed="${letter.upper === selected.upper}" aria-label="Letter ${esc(letter.upper)}">
            <span class="letter-tile__pair"><span class="letter-tile__upper">${esc(letter.upper)}</span><span class="letter-tile__lower">${esc(letter.lower)}</span></span>
            <span class="translit letter-tile__translit">${esc(letter.translit)}</span>
            <span class="letter-tile__sound">${esc(letter.sound)}</span>
          </button>`).join('')}
        </div>

        <section class="alphabet-notes" aria-labelledby="alphabet-notes-heading">
          <h2 id="alphabet-notes-heading">Reading rules worth knowing</h2>
          <div class="notes-grid">
            ${alphabet.notes.map((note) => `<article class="note-card"><h3>${esc(note.title)}</h3><p>${esc(note.text)}</p></article>`).join('')}
          </div>
        </section>
      </div>
    </div>
  `;

  view.querySelectorAll('[data-group]').forEach((button) => {
    button.addEventListener('click', () => {
      activeGroup = button.dataset.group;
      renderAlphabet(app);
    });
  });
  view.querySelectorAll('[data-letter]').forEach((button) => {
    button.addEventListener('click', () => {
      selectedUpper = button.dataset.letter;
      renderAlphabet(app);
    });
  });
  view.querySelector('[data-random-letter]')?.addEventListener('click', () => {
    const pick = letters[Math.floor(Math.random() * letters.length)];
    if (pick) {
      selectedUpper = pick.upper;
      renderAlphabet(app);
    }
  });
  // Keep keyboard focus on the letter the learner just chose after the panel re-renders.
  const activeTile = view.querySelector('.letter-tile.is-active');
  if (activeTile && document.activeElement && document.activeElement.matches?.('[data-letter]')) activeTile.focus({ preventScroll: true });
  return undefined;
}
