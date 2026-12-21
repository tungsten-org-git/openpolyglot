// Reusable exercise engine. Each exercise is data; no lesson or language details live here.
import { icon } from './icons.js';
import { esc, normalizeAnswer, ru, shuffle } from './utils.js';

const TYPE_LABELS = {
  'multiple-choice': 'Choose',
  'fill-blank': 'Fill the gap',
  'word-order': 'Build the sentence'
};

function feedbackMarkup(kind, text, explanation) {
  return `<div class="feedback feedback--${kind}">
    <span class="feedback__icon">${icon(kind === 'ok' ? 'check' : kind === 'hint' ? 'info' : 'x')}</span>
    <div><strong>${esc(text)}</strong>${explanation ? `<p>${esc(explanation)}</p>` : ''}</div>
  </div>`;
}

/**
 * Mount one exercise inside `container`.
 * options: { saved, number, total, t, onAttempt({correct, firstTry}), onSolved() }
 * Returns the exercise root element.
 */
export function mountExercise(exercise, { container, saved = null, number = 1, total = 1, t = (text) => text, onAttempt = () => {}, onSolved = () => {} } = {}) {
  const root = document.createElement('article');
  root.className = `exercise exercise--${exercise.type}`;
  root.dataset.exerciseId = exercise.id;

  let solved = Boolean(saved?.solved);
  let attempted = solved; // a previously solved exercise is already locked; no new attempts are recorded
  let picked = [];

  function report(correct) {
    const firstTry = !attempted;
    attempted = true;
    onAttempt({ correct, firstTry });
    return firstTry;
  }

  function finishSuccess(feedbackEl, explanation) {
    solved = true;
    root.classList.add('is-solved');
    feedbackEl.innerHTML = feedbackMarkup('ok', t('Correct.'), explanation || '');
    feedbackEl.hidden = false;
    onSolved();
  }

  function finishWrong(feedbackEl, explanation, message = t('Not quite.')) {
    feedbackEl.innerHTML = feedbackMarkup('error', message, explanation || '');
    feedbackEl.hidden = false;
  }

  function headerMarkup(kindLabel = t(TYPE_LABELS[exercise.type] || 'Practice')) {
    return `<header class="exercise__head">
      <div class="exercise__meta">
        <span class="exercise__num">${String(number).padStart(2, '0')}</span>
        <span class="exercise__kind">${esc(kindLabel)}</span>
        ${solved ? `<span class="exercise__done">${icon('check')} ${esc(t('Solved'))}</span>` : ''}
      </div>
      <span class="exercise__of">${number} / ${total}</span>
    </header>`;
  }

  function introMarkup() {
    return `
      <p class="exercise__prompt">${esc(exercise.prompt || '')}</p>
      ${exercise.passage ? `<blockquote class="exercise__passage">${ru(exercise.passage)}</blockquote>` : ''}
      ${exercise.target ? `<p class="exercise__target">${ru(exercise.target)}</p>` : ''}
    `;
  }

  // ---------- Multiple choice ----------
  if (exercise.type === 'multiple-choice') {
    root.innerHTML = `${headerMarkup()}${introMarkup()}<div class="options" role="group" aria-label="${esc(t('Answer options'))}"></div><div class="exercise__feedback" hidden aria-live="polite"></div>`;
    const optionsEl = root.querySelector('.options');
    const feedbackEl = root.querySelector('.exercise__feedback');
    const buttons = exercise.options.map((option, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'option';
      button.dataset.index = String(index);
      button.innerHTML = `<span class="option__letter">${String.fromCharCode(65 + index)}</span><span class="option__text">${ru(option)}</span><span class="option__mark"></span>`;
      optionsEl.appendChild(button);
      return button;
    });

    if (solved) {
      buttons.forEach((button, index) => {
        button.disabled = true;
        if (index === exercise.answer) {
          button.classList.add('is-correct');
          button.querySelector('.option__mark').innerHTML = icon('check');
        }
      });
      feedbackEl.innerHTML = feedbackMarkup('ok', t('Solved.'), exercise.explanation || '');
      feedbackEl.hidden = false;
    } else {
      optionsEl.addEventListener('click', (event) => {
        const button = event.target.closest('.option');
        if (!button || solved || button.classList.contains('is-wrong')) return;
        const index = Number(button.dataset.index);
        const correct = index === exercise.answer;
        report(correct);
        if (correct) {
          buttons.forEach((item, itemIndex) => {
            item.disabled = true;
            if (itemIndex === exercise.answer) {
              item.classList.add('is-correct');
              item.querySelector('.option__mark').innerHTML = icon('check');
            }
          });
          finishSuccess(feedbackEl, exercise.explanation);
        } else {
          button.classList.add('is-wrong');
          button.querySelector('.option__mark').innerHTML = icon('x');
          button.disabled = true;
          finishWrong(feedbackEl, exercise.explanation, t('Not quite. Try another option.'));
        }
      });
    }
    container.appendChild(root);
    return root;
  }

  // ---------- Fill in the blank ----------
  if (exercise.type === 'fill-blank') {
    const parts = String(exercise.sentence || '').split('___');
    const before = parts[0] || '';
    const after = parts.slice(1).join('___');
    const accepted = Array.isArray(exercise.answers) ? exercise.answers : [String(exercise.answers || '')];
    const normalizedAccepted = accepted.map(normalizeAnswer);
    const inputWidth = Math.max(7, Math.min(20, Math.max(...accepted.map((answer) => String(answer).length)) + 3));

    root.innerHTML = `${headerMarkup()}${introMarkup()}
      <form class="fill-form" novalidate>
        <div class="fill-sentence">
          <span>${ru(before)}</span>
          <span class="fill-slot" data-slot></span>
          <span>${ru(after)}</span>
        </div>
        <div class="exercise__actions">
          <button type="submit" class="btn btn--primary btn--sm">${icon('check')} ${esc(t('Check answer'))}</button>
        </div>
      </form>
      ${exercise.hint && !solved ? `<p class="exercise__hint">${icon('sparkles')} <span><strong>${esc(t('Hint:'))}</strong> ${esc(exercise.hint)}</span></p>` : ''}
      <div class="exercise__feedback" hidden aria-live="polite"></div>`;

    const form = root.querySelector('.fill-form');
    const slot = root.querySelector('[data-slot]');
    const feedbackEl = root.querySelector('.exercise__feedback');

    if (solved) {
      slot.innerHTML = `<strong class="fill-answer">${ru(accepted[0])}</strong>`;
      root.querySelector('.exercise__actions').remove();
      feedbackEl.innerHTML = feedbackMarkup('ok', t('Solved.'), exercise.explanation || '');
      feedbackEl.hidden = false;
    } else {
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'fill-input';
      input.autocomplete = 'off';
      input.autocapitalize = 'off';
      input.spellcheck = false;
      input.setAttribute('aria-label', t('Your answer'));
      input.placeholder = '…';
      input.style.width = `${inputWidth}ch`;
      slot.appendChild(input);
      if (exercise.hint) input.setAttribute('aria-describedby', 'hint');

      form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (solved) return;
        const raw = input.value.trim();
        if (!raw) {
          feedbackEl.hidden = false;
          feedbackEl.innerHTML = feedbackMarkup('hint', t('Type an answer first.'), '');
          input.focus();
          return;
        }
        const correct = normalizedAccepted.includes(normalizeAnswer(raw));
        report(correct);
        if (correct) {
          input.disabled = true;
          input.classList.remove('is-wrong');
          input.classList.add('is-correct');
          slot.innerHTML = `<strong class="fill-answer">${ru(raw)}</strong>`;
          root.querySelector('.exercise__actions').remove();
          finishSuccess(feedbackEl, exercise.explanation);
        } else {
          input.classList.add('is-wrong');
          finishWrong(feedbackEl, exercise.explanation, t('Not quite. Check the form and try again.'));
          input.focus();
          input.select();
        }
      });
    }
    container.appendChild(root);
    return root;
  }

  // ---------- Word order ----------
  if (exercise.type === 'word-order') {
    const answer = Array.isArray(exercise.answer) ? exercise.answer : [];
    const distractors = Array.isArray(exercise.distractors) ? exercise.distractors : [];
    const answerKey = normalizeAnswer(answer.join(' '));
    let bank = shuffle([...answer, ...distractors]).map((text, index) => ({ id: index, text }));

    // Make sure a plain sentence is never presented already solved.
    if (distractors.length === 0 && bank.length > 1 && normalizeAnswer(bank.map((token) => token.text).join(' ')) === answerKey) {
      bank = [...bank.slice(1), bank[0]];
    }

    root.innerHTML = `${headerMarkup()}${introMarkup()}
      <div class="tiles" data-answer-zone aria-label="${esc(t('Your sentence'))}"></div>
      <div class="tile-bank" data-bank aria-label="${esc(t('Word bank'))}"></div>
      <div class="exercise__actions">
        <button type="button" class="btn btn--ghost btn--sm" data-clear>${icon('rotate')} ${esc(t('Clear'))}</button>
        <button type="button" class="btn btn--primary btn--sm" data-check>${icon('check')} ${esc(t('Check sentence'))}</button>
      </div>
      <div class="exercise__feedback" hidden aria-live="polite"></div>`;

    const answerZone = root.querySelector('[data-answer-zone]');
    const bankEl = root.querySelector('[data-bank]');
    const actionsEl = root.querySelector('.exercise__actions');
    const checkBtn = root.querySelector('[data-check]');
    const clearBtn = root.querySelector('[data-clear]');
    const feedbackEl = root.querySelector('.exercise__feedback');

    function renderTiles() {
      const showTokens = (tokens, zone, used) => {
        zone.innerHTML = '';
        tokens.forEach((token) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = `tile ${used ? 'tile--used' : ''}`;
          button.dataset.tokenId = String(token.id);
          button.innerHTML = ru(token.text);
          button.disabled = solved;
          if (used) button.setAttribute('aria-label', t('Remove from sentence'));
          zone.appendChild(button);
        });
      };
      const placedIds = new Set(picked.map((token) => token.id));
      showTokens(picked, answerZone, false);
      showTokens(bank.filter((token) => !placedIds.has(token.id)), bankEl, true);
      answerZone.classList.toggle('is-empty', picked.length === 0);
      if (!solved) {
        checkBtn.disabled = picked.length === 0;
        clearBtn.disabled = picked.length === 0;
      }
    }

    if (solved) {
      picked = answer.map((text, index) => ({ id: -1 - index, text }));
      root.querySelector('.tile-bank').remove();
      actionsEl.remove();
      renderTiles();
      feedbackEl.innerHTML = feedbackMarkup('ok', t('Solved.'), exercise.explanation || '');
      feedbackEl.hidden = false;
    } else {
      answerZone.addEventListener('click', (event) => {
        const tile = event.target.closest('.tile');
        if (!tile || solved) return;
        const tokenId = Number(tile.dataset.tokenId);
        const index = picked.findIndex((token) => token.id === tokenId);
        if (index >= 0) {
          picked.splice(index, 1);
          renderTiles();
        }
      });
      bankEl.addEventListener('click', (event) => {
        const tile = event.target.closest('.tile');
        if (!tile || solved) return;
        const token = bank.find((item) => item.id === Number(tile.dataset.tokenId));
        if (!token) return;
        picked.push(token);
        renderTiles();
      });
      clearBtn.addEventListener('click', () => {
        if (solved) return;
        picked = [];
        renderTiles();
      });
      checkBtn.addEventListener('click', () => {
        if (solved || picked.length === 0) return;
        const correct = normalizeAnswer(picked.map((token) => token.text).join(' ')) === answerKey;
        report(correct);
        if (correct) {
          solved = true;
          root.classList.add('is-solved');
          root.querySelector('.tile-bank').remove();
          root.querySelector('.exercise__actions').remove();
          answerZone.innerHTML = '';
          picked.forEach((token) => {
            const span = document.createElement('span');
            span.className = 'tile tile--locked';
            span.innerHTML = ru(token.text);
            answerZone.appendChild(span);
          });
          feedbackEl.innerHTML = feedbackMarkup('ok', t('Correct.'), exercise.explanation || '');
          feedbackEl.hidden = false;
          onSolved();
        } else {
          finishWrong(feedbackEl, exercise.explanation, t('Not quite. Move a tile and try again.'));
          answerZone.classList.remove('shake');
          void answerZone.offsetWidth;
          answerZone.classList.add('shake');
        }
      });
      renderTiles();
    }
    container.appendChild(root);
    return root;
  }

  // Fallback for an unknown future exercise type: never crash the lesson.
  root.innerHTML = `${headerMarkup('Practice')}<p class="exercise__prompt">${esc(t('This exercise type is not supported yet.'))}</p>`;
  container.appendChild(root);
  return root;
}
