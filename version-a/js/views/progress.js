import { icon } from '../core/icons.js';
import { esc, dayKey, shiftDayKey, prettyDate } from '../core/utils.js';
import { overallStats, levelStats, isLevelUnlocked } from '../core/progress.js';
import { dueCards, newCards } from '../core/srs.js';
import { allPillarStats, overallPillarMastery, masteryLabel } from '../core/skills.js';
import { exportBackupFile } from '../core/backup.js';
import { languageName } from '../core/i18n.js';

export function renderProgress(app) {
  const { data, store, index, deck, view } = app;
  const t = app.t;
  const locale = app.locale;
  const state = store.state;
  const now = Date.now();
  const today = dayKey(now);
  const overall = overallStats(state, index);
  const introduced = Object.values(state.srs.cards).filter((card) => card.introduced).length;
  const due = dueCards(deck, state.srs.cards, { now });
  const fresh = newCards(deck, state.srs.cards);
  const activeLevel = data.levels.find((level) => level.id === state.profile.activeLevel) || data.levels[0];
  const overallMastery = overallPillarMastery(state, data);
  const languageInSentence = locale !== 'en' ? languageName(app.lang.learning, locale, locale === 'pl' ? 'plain' : 'name') : app.lang.learning.name;
  const pillarRows = allPillarStats(state, data).map((pillar) => `<a class="pillar-mastery-row" href="#/${pillar.route}" style="--pillar-color:${pillar.color}">
      <span class="pillar-mastery-row__icon">${icon(pillar.icon)}</span>
      <span class="pillar-mastery-row__main">
        <span class="pillar-mastery-row__top"><strong>${esc(t(pillar.title))}</strong><span>${pillar.stats.attempts ? esc(t('{correct}/{attempts} correct · {accuracy}% accuracy · {label}', { correct: pillar.stats.correct, attempts: pillar.stats.attempts, accuracy: pillar.stats.accuracy, label: t(masteryLabel(pillar.stats.mastery)) })) : esc(t('No answers yet · open the trainer'))}</span></span>
        <span class="pillar-mastery-row__bar"><span style="width:${pillar.stats.mastery}%"></span></span>
      </span>
      <span class="pillar-mastery-row__score">${pillar.stats.mastery}%</span>
    </a>`).join('');

  const days = [];
  for (let offset = 27; offset >= 0; offset -= 1) {
    const key = shiftDayKey(today, -offset);
    const xp = state.xp.byDay[key] || 0;
    const level = xp >= 50 ? 4 : xp >= 20 ? 3 : xp > 0 ? 2 : 1;
    days.push({ key, xp, level, isToday: key === today });
  }
  const activeDays = days.filter((day) => day.xp > 0).length;

  const masteryRows = data.levels.map((level) => {
    const stats = levelStats(state, level);
    const unlocked = isLevelUnlocked(state, data.levels, level.id);
    const isActive = level.id === activeLevel.id;
    return `<div class="mastery-row ${isActive ? 'is-active' : ''}" style="--level-color:${level.color}">
      <span class="mastery-row__code">${esc(level.cefr)}</span>
      <div class="mastery-row__main">
        <div class="mastery-row__top"><strong>${esc(level.title)}</strong><span>${stats.completed}/${stats.total} ${esc(t('lessons complete'))}${isActive ? ` · ${esc(t('current level'))}` : ''}${!unlocked ? ` · ${esc(t('ahead'))}` : ''}</span></div>
        <div class="progress"><span style="width:${stats.percent}%"></span></div>
      </div>
      <span class="mastery-row__percent">${stats.percent}%</span>
    </div>`;
  }).join('');

  view.innerHTML = `
    <div class="page-head">
      <div><p class="eyebrow">${esc(t('Progress'))}</p><h1>${esc(t('Your {language}, in numbers', { language: languageInSentence }))}</h1><p class="lead">${esc(t('Everything here is stored only on this device. Watch your streak grow, see which level is strongest, and back up your progress whenever you like.'))}</p></div>
      <div class="page-head__actions"><button class="btn btn--secondary" type="button" data-open-settings>${icon('settings')} ${esc(t('Settings'))}</button><a class="btn btn--primary" href="#/learn/${activeLevel.id}">${icon('book')} ${esc(t('Continue {level}', { level: activeLevel.cefr }))}</a></div>
    </div>

    <section class="stats-row" aria-label="${esc(t('Progress totals'))}">
      <div class="stat-card"><span class="stat-card__icon stat-card__icon--gold">${icon('star')}</span><div><strong>${state.xp.total}</strong><span>${esc(t('total XP'))}</span></div></div>
      <div class="stat-card"><span class="stat-card__icon stat-card__icon--flame">${icon('flame')}</span><div><strong>${state.streak.current}</strong><span>${esc(t('day streak · best {best}', { best: state.streak.best }))}</span></div></div>
      <div class="stat-card"><span class="stat-card__icon stat-card__icon--teal">${icon('book')}</span><div><strong>${overall.completed}<small>/${overall.totalLessons}</small></strong><span>${esc(t('lessons complete'))}</span></div></div>
      <div class="stat-card"><span class="stat-card__icon stat-card__icon--primary">${icon('target')}</span><div><strong>${overall.solvedExercises ? `${overall.firstTryAccuracy}%` : '—'}</strong><span>${esc(t('first-try accuracy'))}</span></div></div>
    </section>

    <div class="progress-layout">
      <section class="card progress-card">
        <div class="card-head"><p class="eyebrow">${esc(t('Level mastery'))}</p><h2>${esc(t('Your path through the CEFR levels'))}</h2></div>
        <div class="mastery-list">${masteryRows}</div>
      </section>

      <aside class="card progress-card">
        <div class="card-head card-head--row"><div><p class="eyebrow">${esc(t('Review deck'))}</p><h2>${esc(t('Spaced repetition'))}</h2></div><a class="btn btn--secondary btn--sm" href="#/flashcards">${icon('cards')} ${esc(t('Open'))}</a></div>
        <div class="srs-overview srs-overview--compact">
          <div class="mini-stat"><span class="mini-stat__icon">${icon('clock')}</span><div><strong>${due.length}</strong><span>${esc(t('due now'))}</span></div></div>
          <div class="mini-stat"><span class="mini-stat__icon">${icon('cards')}</span><div><strong>${introduced}<small>/${deck.length}</small></strong><span>${esc(t('cards in deck'))}</span></div></div>
          <div class="mini-stat"><span class="mini-stat__icon">${icon('rotate')}</span><div><strong>${state.srs.reviewsTotal}</strong><span>${esc(t('reviews done'))}</span></div></div>
        </div>
        <p class="muted progress-card__note">${esc(t('{count} new cards are available to study ahead. Reviews count {reviews} in total.', { count: fresh.length, reviews: state.srs.reviewsTotal }))}</p>
      </aside>
    </div>

    <section class="card skills-card">
      <div class="card-head card-head--row">
        <div><p class="eyebrow">${esc(t('Skill pillars'))}</p><h2>${esc(t('Mastery across five competencies'))}</h2></div>
        <span class="badge badge--soft">${icon('sparkles')} ${esc(t('{percent}% overall · {label}', { percent: overallMastery, label: t(masteryLabel(overallMastery)) }))}</span>
      </div>
      <div class="pillar-mastery-list">${pillarRows}</div>
      <p class="muted progress-card__note">${esc(t('Mastery combines accuracy with coverage: each pillar fills as you answer up to 12 trainer questions. Speaking includes speech-recognition attempts and saved offline self-checks. Progress and mastery are stored only on this device and travel with JSON backups.'))}</p>
    </section>

    <section class="card activity-card">
      <div class="card-head card-head--row">
        <div><p class="eyebrow">${esc(t('Consistency'))}</p><h2>${esc(t('Last 28 days'))}</h2></div>
        <div class="activity-summary"><span>${icon('flame')} ${esc(t('{count} active days', { count: activeDays }))}</span><span class="muted">${esc(t(state.streak.lastStudyDate === today ? 'You practised today. Keep it going!' : 'One exercise today keeps your streak alive.'))}</span></div>
      </div>
      <div class="heatmap-wrap">
        <div class="heatmap" role="img" aria-label="${esc(t('Activity over the last 28 days: {days} active days', { days: activeDays }))}">
          ${days.map((day) => `<span class="heat-cell heat-cell--${day.level} ${day.isToday ? 'is-today' : ''}" title="${esc(prettyDate(day.key, locale))} · ${day.xp} XP" aria-label="${esc(prettyDate(day.key, locale))}: ${day.xp} XP"></span>`).join('')}
        </div>
        <div class="heatmap-legend"><span>${esc(t('Each column is a week'))}</span><span class="heatmap-legend__scale">${esc(t('Less'))} <i class="heat-cell heat-cell--1"></i><i class="heat-cell heat-cell--2"></i><i class="heat-cell heat-cell--3"></i><i class="heat-cell heat-cell--4"></i> ${esc(t('More'))}</span></div>
      </div>
    </section>

    <section class="card backup-card">
      <div class="backup-card__copy">
        <p class="eyebrow">${esc(t('Backup & restore'))}</p>
        <h2>${esc(t('Your data stays yours'))}</h2>
        <p class="muted">${esc(t("Progress lives in this browser's local storage. Export a JSON backup before changing device or clearing browser data. Importing a backup replaces the progress on this device."))}</p>
      </div>
      <div class="backup-card__actions">
        <button class="btn btn--primary" type="button" data-export>${icon('download')} ${esc(t('Export progress'))}</button>
        <button class="btn btn--secondary" type="button" data-import>${icon('upload')} ${esc(t('Import backup'))}</button>
        <button class="btn btn--ghost btn--danger-text" type="button" data-reset>${icon('rotate')} ${esc(t('Reset all progress'))}</button>
        <input type="file" id="import-file" accept=".json,application/json" hidden>
      </div>
    </section>
  `;

  view.querySelector('[data-open-settings]')?.addEventListener('click', () => app.openSettings());

  view.querySelector('[data-export]')?.addEventListener('click', () => {
    try {
      exportBackupFile('openpolyglot', store.state);
      app.showToast(t('Progress backup downloaded ({date}).', { date: today }));
    } catch {
      app.showToast(t('Could not create the backup file in this browser.'));
    }
  });

  const fileInput = view.querySelector('#import-file');
  view.querySelector('[data-import]')?.addEventListener('click', () => fileInput.click());
  fileInput?.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      store.importBackup(text);
      app.refreshChrome();
      app.showToast(t('Backup imported. Your progress has been restored.'));
      renderProgress(app);
    } catch (error) {
      app.showToast(error?.message || t('Could not import that backup.'));
      fileInput.value = '';
    }
  });

  view.querySelector('[data-reset]')?.addEventListener('click', () => {
    app.openModal({
      title: t('Reset all progress?'),
      html: `<p class="modal-lead">${esc(t('This permanently erases your XP, streak, lesson answers, review schedule, and settings on this device. Export a backup first if you might want them back.'))}</p>
        <div class="modal-actions"><button type="button" class="btn btn--secondary" data-cancel>${esc(t('Keep my progress'))}</button><button type="button" class="btn btn--danger" data-confirm>${esc(t('Reset everything'))}</button></div>`,
      onMount(modal, close) {
        modal.querySelector('[data-cancel]').addEventListener('click', close);
        modal.querySelector('[data-confirm]').addEventListener('click', () => {
          store.resetAll();
          close();
          app.refreshChrome();
          app.showToast(t('All progress was reset.'));
          app.navigate('#/dashboard');
        });
      }
    });
  });
}
