import { icon } from '../core/icons.js';
import { esc, ru, stripStress } from '../core/utils.js';
import { mountExercise } from '../core/quiz.js';
import { lessonProgress, nextLesson } from '../core/progress.js';
import { exercisesForDirection } from '../core/reverse.js';
import { trackEvent } from '../metrics.js';

function audioButton(text, label, lang = '') {
  return `<button class="audio-btn" type="button" data-speak="${esc(text)}"${lang ? ` data-lang="${esc(lang)}"` : ''} aria-label="${esc(label || text)}" title="${esc(label || text)}">${icon('volume')}</button>`;
}

function vocabCard(item, kind, { reverse, t, learningLang }) {
  const mainText = reverse ? item.source : item.target;
  const subText = reverse ? item.target : item.source;
  const audioText = reverse ? item.source : item.target;
  const exampleMain = reverse ? (item.exampleSource || '') : item.example;
  const exampleSub = reverse ? item.example : (item.exampleSource || '');
  return `<article class="vocab-card">
    <div class="vocab-card__head">
      <div>
        <p class="vocab-card__kind">${esc(t(kind === 'phrase' ? 'Phrase' : 'Word'))}</p>
        <h3 class="vocab-card__target">${reverse ? esc(mainText) : ru(mainText)}</h3>
        ${reverse && item.translit ? `<p class="translit">${esc(item.translit)}</p>` : ''}
        ${!reverse ? `<p class="translit">${esc(item.translit || '')}</p>` : ''}
      </div>
      ${audioButton(audioText, t('Hear: {text}', { text: stripStress(audioText) }), reverse ? learningLang : '')}
    </div>
    <p class="vocab-card__source">${reverse ? ru(subText) : esc(subText)}</p>
    ${item.note ? `<p class="note">${icon('info')} <span>${esc(item.note)}</span></p>` : ''}
    ${item.example ? `<div class="example">
      <p class="example__target">${reverse ? esc(exampleMain) : ru(exampleMain)}</p>
      ${!reverse && item.exampleTranslit ? `<p class="translit">${esc(item.exampleTranslit)}</p>` : ''}
      <p class="example__source">${reverse ? ru(exampleSub) : esc(exampleSub)}</p>
    </div>` : ''}
  </article>`;
}

function grammarCard(grammar, app) {
  const { t } = app;
  const reverse = app.lang.reverse;
  const lang = reverse ? (app.lang.learning.speechLang || app.lang.learning.ttsLocale || 'en-US') : '';
  return `<article class="grammar-card">
    <div class="grammar-card__head">
      <span class="grammar-card__icon">${icon('layers')}</span>
      <div><h3>${esc(grammar.title)}</h3><p class="grammar-card__summary">${esc(grammar.summary)}</p></div>
    </div>
    <p class="grammar-pattern">${ru(grammar.pattern)}</p>
    <p class="grammar-card__explanation">${esc(grammar.explanation)}</p>
    <div class="grammar-examples">
      ${grammar.examples.map((example) => `<div class="grammar-example">
        <div class="grammar-example__text"><p class="example__target">${reverse ? esc(example.source || '') : ru(example.target)}</p>${!reverse ? `<p class="translit">${esc(example.translit || '')}</p>` : ''}<p class="example__source">${reverse ? ru(example.target) : esc(example.source || '')}</p></div>
        ${audioButton(reverse ? example.source : example.target, t('Hear: {text}', { text: stripStress(reverse ? example.source : example.target) }), lang)}
      </div>`).join('')}
    </div>
    <p class="tip">${icon('sparkles')} <span><strong>${esc(t('Tip:'))}</strong> ${esc(grammar.tip)}</span></p>
  </article>`;
}

function completionMarkup(app, entry, next, exerciseCount) {
  const { store } = app;
  const t = app.t;
  const reverse = app.lang.reverse;
  const cardsCount = entry.vocab.length + entry.phrases.length;
  const level = entry.level;
  const title = reverse ? entry.nativeTitle : entry.title;
  const cheerText = reverse ? stripStress(app.data.meta.cheer || 'Отли́чно') : (app.data.meta.cheer || 'Отли́чно');
  return `<div class="lesson-complete">
    <div class="lesson-complete__icon">${icon('trophy')}</div>
    <div class="lesson-complete__body">
      <p class="eyebrow">${esc(t('Lesson complete'))}</p>
      <h3>${esc(t('{cheer}! You finished “{title}”.', { cheer: cheerText, title: stripStress(title) }))}</h3>
      <p>${esc(t('All {count} exercises are solved. {cards} cards from this lesson are now in your spaced-repetition deck.', { count: exerciseCount, cards: cardsCount }))}</p>
      <div class="lesson-complete__actions">
        <a class="btn btn--primary" href="#/flashcards">${icon('cards')} ${esc(t('Review cards'))}</a>
        ${next ? `<a class="btn btn--secondary" href="#/lesson/${next.id}">${esc(t('Next lesson: {title}', { title: stripStress(reverse ? next.nativeTitle : next.title) }))} ${icon('arrow-right')}</a>` : `<a class="btn btn--secondary" href="#/learn/${level.id}">${esc(t('Back to course'))}</a>`}
      </div>
    </div>
  </div>`;
}

export function renderLesson(app, lessonId) {
  const { store, index, view, data } = app;
  const t = app.t;
  const reverse = app.lang.reverse;
  const learningLang = app.lang.learning.speechLang || app.lang.learning.ttsLocale || 'en-US';
  const entry = index.lessonMap.get(lessonId);
  if (!entry) {
    view.innerHTML = `<div class="empty-state"><div class="empty-state__icon">${icon('book', 'icon icon--lg')}</div><h1>${esc(t('Lesson not found'))}</h1><p class="lead">${esc(t('That lesson does not exist in this course. Choose another lesson from the course page.'))}</p><a class="btn btn--primary" href="#/learn">${esc(t('Back to Learn'))}</a></div>`;
    return;
  }
  // buildIndex stores the lesson fields at the top level of each entry, with module and level attached.
  const lesson = entry;
  const { module, level } = entry;
  const next = nextLesson(index, lesson.id);
  const exercises = exercisesForDirection(lesson, store.state.settings.direction);
  const lessonWithExercises = { ...lesson, exercises };
  const initialProgress = lessonProgress(store.state, lesson.id);
  const totalExercises = exercises.length;
  const title = reverse ? lesson.nativeTitle : lesson.title;
  const nativeTitle = reverse ? lesson.title : lesson.nativeTitle;

  view.innerHTML = `
    <div class="lesson-bar">
      <a class="back-link" href="#/learn/${level.id}">${icon('arrow-left')} ${esc(level.cefr)} · ${esc(level.title)}</a>
      <div class="lesson-bar__progress">
        <span data-progress-text>${esc(t('{done} of {total} exercises solved', { done: initialProgress.solvedCount, total: totalExercises }))}</span>
        <div class="progress progress--sm"><span data-progress-bar style="width:${totalExercises ? Math.round((initialProgress.solvedCount / totalExercises) * 100) : 0}%"></span></div>
      </div>
    </div>

    <header class="lesson-hero" style="--level-color:${level.color}">
      <div class="lesson-hero__main">
        <p class="eyebrow">${esc(level.cefr)} · ${esc(module.title)}</p>
        <h1>${esc(title)}</h1>
        <p class="lesson-hero__native">${ru(nativeTitle)}</p>
        <p class="lead">${esc(lesson.subtitle)}</p>
        <div class="lesson-hero__meta">
          <span class="inline-meta">${icon('clock')} ${lesson.minutes} ${esc(t('min'))}</span>
          <span class="inline-meta">${icon('cards')} ${esc(t('{words} words · {phrases} phrases', { words: lesson.vocab.length, phrases: lesson.phrases.length }))}</span>
          <span class="inline-meta">${icon('layers')} ${esc(t('{count} grammar spotlights', { count: lesson.grammar.length }))}</span>
        </div>
      </div>
      <div class="lesson-hero__side">
        <p class="lesson-goal__label">${icon('target')} ${esc(t('Your goal'))}</p>
        <p class="lesson-goal__text">${esc(lesson.objective)}</p>
        <button class="btn btn--primary" type="button" data-scroll="lesson-practice">${icon('play')} ${esc(t('Go to practice'))}</button>
      </div>
    </header>

    <section class="lesson-section" aria-labelledby="vocab-heading">
      <header class="section-head">
        <span class="section-num">01</span>
        <div><h2 id="vocab-heading">${esc(t('Words to keep'))}</h2><p>${esc(t('Tap the speaker on any card to hear it. Stress marks and transliteration can be switched from the top bar.'))}</p></div>
      </header>
      <div class="vocab-grid">${lesson.vocab.map((item) => vocabCard(item, 'word', { reverse, t, learningLang })).join('')}</div>
    </section>

    <section class="lesson-section" aria-labelledby="phrases-heading">
      <header class="section-head">
        <span class="section-num">02</span>
        <div><h2 id="phrases-heading">${esc(t('Phrases that stick'))}</h2><p>${esc(t('Whole phrases are easier to remember than single words. Use these as ready-made building blocks.'))}</p></div>
      </header>
      <div class="vocab-grid vocab-grid--phrases">${lesson.phrases.map((item) => vocabCard(item, 'phrase', { reverse, t, learningLang })).join('')}</div>
    </section>

    <section class="lesson-section" aria-labelledby="grammar-heading">
      <header class="section-head">
        <span class="section-num">03</span>
        <div><h2 id="grammar-heading">${esc(t('Grammar spotlight'))}</h2><p>${esc(t('Notice the pattern, read the examples, then try it yourself below.'))} <a class="text-link" href="#/grammar">${esc(t('Open the visual grammar guide'))} ${icon('arrow-right')}</a></p></div>
      </header>
      <div class="grammar-list">${lesson.grammar.map((item) => grammarCard(item, app)).join('')}</div>
    </section>

    <section class="lesson-section lesson-section--practice" id="lesson-practice" aria-labelledby="practice-heading">
      <header class="section-head">
        <span class="section-num">04</span>
        <div><h2 id="practice-heading">${esc(t('Practice'))}</h2><p>${esc(t('Answer each exercise to finish the lesson. Mistakes are fine: read the feedback and try again. The lesson is complete when every exercise shows a check.'))}</p></div>
      </header>
      <div class="exercise-list" id="exercise-list"></div>
      <div class="lesson-complete-slot" id="lesson-complete-slot"></div>
    </section>

    <footer class="lesson-footer">
      <a class="btn btn--ghost" href="#/learn/${level.id}">${icon('arrow-left')} ${esc(t('Back to {level} course', { level: level.cefr }))}</a>
      <a class="btn btn--ghost" href="#/grammar">${icon('layers')} ${esc(t('Grammar guide'))}</a>
    </footer>
  `;

  const progressText = view.querySelector('[data-progress-text]');
  const progressBar = view.querySelector('[data-progress-bar]');
  const completionSlot = view.querySelector('#lesson-complete-slot');
  const exerciseList = view.querySelector('#exercise-list');

  function syncProgress() {
    const progress = lessonProgress(store.state, lesson.id);
    progressText.textContent = t('{done} of {total} exercises solved', { done: progress.solvedCount, total: totalExercises });
    progressBar.style.width = `${totalExercises ? Math.round((progress.solvedCount / totalExercises) * 100) : 0}%`;
    return progress;
  }

  function showCompletion() {
    if (!completionSlot.querySelector('.lesson-complete')) {
      completionSlot.innerHTML = completionMarkup(app, entry, next, exercises.length);
    }
  }

  if (initialProgress.completed) showCompletion();

  view.querySelectorAll('[data-scroll]').forEach((button) => {
    button.addEventListener('click', () => {
      const target = view.querySelector(`#${button.dataset.scroll}`);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  exercises.forEach((exercise, position) => {
    const saved = lessonProgress(store.state, lesson.id).exercises[exercise.id] || null;
    mountExercise(exercise, {
      container: exerciseList,
      saved,
      number: position + 1,
      total: totalExercises,
      t,
      onAttempt({ correct }) {
        const result = store.recordAttempt(lessonWithExercises, exercise, correct);
        if (correct && result.newSolve) {
          syncProgress();
          app.refreshChrome();
          if (result.completedNow) {
            showCompletion();
            trackEvent('task_done');
            try { window.dispatchEvent(new Event('tungsten:task-done')); } catch (error) { /* install hint is optional */ }
            const unlocked = result.unlockedLevel ? data.levels.find((item) => item.id === result.unlockedLevel) : null;
            app.showToast(unlocked ? t('Lesson complete! +20 XP · {level} {title} unlocked on your path.', { level: unlocked.cefr, title: unlocked.title }) : t('Lesson complete! +20 XP bonus added.'));
            completionSlot.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      }
    });
  });

  syncProgress();
}
