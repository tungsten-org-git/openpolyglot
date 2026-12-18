import { icon } from '../core/icons.js';
import { esc, ru } from '../core/utils.js';
import { speak } from '../core/speech.js';
import { getRecognitionCtor, isRecognitionSupported, isOnline, startRecognition, normalizeSpeech as normalizeRecognition } from '../core/recognition.js';

function speechLangs(app) {
  const meta = app.data.meta;
  return {
    target: meta.targetLanguage.speechLang || 'ru-RU',
    source: meta.sourceLanguage.ttsLocale || meta.sourceLanguage.speechLang || 'en-US'
  };
}

function phraseParts(app, phrase) {
  const direction = app.store.state.settings.direction === 'ru-en' ? 'ru-en' : 'en-ru';
  // target/source are the neutral keys; ru/en are the older Russian-only keys.
  const targetText = phrase.target ?? phrase.ru ?? '';
  const sourceText = phrase.source ?? phrase.en ?? '';
  const langs = speechLangs(app);
  if (direction === 'ru-en') {
    return { sourceText: targetText, targetText: sourceText, sourceLang: langs.target, targetLang: langs.source, translit: phrase.translit || '', sourceIsTarget: true };
  }
  return { sourceText, targetText, sourceLang: langs.source, targetLang: langs.target, translit: phrase.translit || '', sourceIsTarget: false };
}

function showCard(app, parts) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.innerHTML = `<div class="simple-show-card" role="dialog" aria-modal="true" aria-label="Show card">
    <button type="button" class="simple-show-card__close" data-simple-close aria-label="Close card">${icon('x')}</button>
    <div class="simple-show-card__text">${esc(parts.targetText)}</div>
    ${parts.translit ? `<div class="simple-show-card__translit">${esc(parts.translit)}</div>` : ''}
    <div class="simple-show-card__source">${esc(parts.sourceText)}</div>
  </div>`;
  document.body.classList.add('modal-open');
  root.querySelector('[data-simple-close]')?.addEventListener('click', () => {
    root.innerHTML = '';
    document.body.classList.remove('modal-open');
  });
}

export function renderSimple(app) {
  const { data, store, view } = app;
  const simple = data.skills?.simple;
  if (!simple?.categories?.length) {
    view.innerHTML = `<div class="empty-state"><div class="empty-state__icon">${icon('info', 'icon icon--lg')}</div><h1>Simple Mode is empty</h1><p class="lead">Add phrases to skills.json to populate it.</p></div>`;
    return null;
  }

  let selectedCategory = simple.categories[0].id;
  let recognitionController = null;
  let listening = false;

  function render() {
    const category = simple.categories.find((item) => item.id === selectedCategory) || simple.categories[0];
    const settings = store.state.settings;
    const rate = 0.85;
    const voiceAvailable = isRecognitionSupported() && isOnline();
    view.innerHTML = `
      <section class="simple-home">
        <div class="simple-home__head">
          <p class="eyebrow">${icon('heart')} Simple Mode</p>
          <h1>Tap to speak and show</h1>
          <p class="lead">Large phrases for everyday use. Tap any card to hear it and to show a full-screen card.</p>
        </div>

        <div class="simple-mic-card">
          <button type="button" class="simple-mic-btn ${listening ? 'is-listening' : ''}" id="simple-mic" aria-label="Voice lookup" ${voiceAvailable ? '' : 'disabled'}>
            ${icon('mic', 'icon icon--xl')}
          </button>
          <div class="simple-mic-status" id="simple-mic-status">
            ${voiceAvailable ? (listening ? 'Listening…' : 'Tap the microphone and say a phrase.') : 'Voice lookup needs a browser with speech recognition and a connection. Use the categories below.'}
          </div>
        </div>

        <div class="simple-categories" role="tablist" aria-label="Phrase categories">
          ${simple.categories.map((item) => `<button type="button" class="simple-category-btn ${item.id === selectedCategory ? 'is-active' : ''}" data-simple-category="${esc(item.id)}" role="tab" aria-selected="${item.id === selectedCategory}">${icon(item.icon)}<span>${esc(item.title)}</span></button>`).join('')}
        </div>

        <div class="simple-phrases">
          ${category.phrases.map((phrase) => {
            const parts = phraseParts(app, phrase);
            return `<button type="button" class="simple-phrase-card" data-simple-phrase="${esc(phrase.id)}" data-category="${esc(category.id)}">
              <span class="simple-phrase-card__source">${esc(parts.sourceText)}</span>
              <span class="simple-phrase-card__target">${esc(parts.targetText)}</span>
              ${parts.translit ? `<span class="simple-phrase-card__translit">${esc(parts.translit)}</span>` : ''}
            </button>`;
          }).join('')}
        </div>
      </section>
    `;

    view.querySelectorAll('[data-simple-category]').forEach((button) => {
      button.addEventListener('click', () => {
        selectedCategory = button.dataset.simpleCategory;
        render();
      });
    });

    view.querySelectorAll('[data-simple-phrase]').forEach((button) => {
      button.addEventListener('click', () => {
        const phrase = category.phrases.find((item) => item.id === button.dataset.simplePhrase);
        if (!phrase) return;
        const parts = phraseParts(app, phrase);
        speak(parts.targetText, { lang: parts.targetLang, rate, enabled: settings.sound });
        showCard(app, parts);
      });
    });

    const micButton = view.querySelector('#simple-mic');
    if (micButton && voiceAvailable) {
      micButton.addEventListener('click', () => {
        if (listening) {
          recognitionController?.stop?.();
          return;
        }
        listening = true;
        render();
        const langs = speechLangs(app);
        const sourceLang = app.store.state.settings.direction === 'ru-en' ? langs.target : langs.source;
        recognitionController = startRecognition({
          lang: sourceLang,
          onResult(transcript) {
            const heard = normalizeRecognition(transcript).toLowerCase();
            let best = null;
            for (const currentCategory of simple.categories) {
              for (const phrase of currentCategory.phrases) {
                const parts = phraseParts(app, phrase);
                const source = normalizeRecognition(parts.sourceText).toLowerCase();
                if (heard && (source.includes(heard) || heard.includes(source.split(' ')[0]))) {
                  best = { phrase, parts };
                  break;
                }
              }
              if (best) break;
            }
            if (best) {
              app.showToast('Found a matching phrase.');
              speak(best.parts.targetText, { lang: best.parts.targetLang, rate: 0.85, enabled: app.store.state.settings.sound });
              showCard(app, best.parts);
            } else {
              app.showToast('No matching phrase found. Try the categories below.');
            }
          },
          onError(error) {
            app.showToast(error.message || 'Voice lookup stopped.');
          },
          onEnd() {
            listening = false;
            recognitionController = null;
            render();
          }
        });
        if (!recognitionController) {
          listening = false;
          render();
        }
      });
    }
  }

  render();
  return () => {
    recognitionController?.abort?.();
  };
}