import { loadCurriculum, getCourseId, listCourses, saveCourseId } from './data-loader.js';
import './install.js';
import { trackPageView } from './metrics.js';
import { createStore, storageKeyFor } from './core/store.js';
import { buildIndex, levelStats, recommendedLesson } from './core/progress.js';
import { buildDeck, DAY_MS } from './core/srs.js';
import { icon } from './core/icons.js';
import { $, $all, esc, stripStress } from './core/utils.js';
import { initSpeech, setSpeechNotifier, speak } from './core/speech.js';
import { initAudio, playTone } from './core/audio.js';
import { renderDashboard } from './views/dashboard.js';
import { renderLearn } from './views/learn.js';
import { renderLesson } from './views/lesson.js';
import { renderFlashcards } from './views/flashcards.js';
import { renderPractice } from './views/practice.js';
import { renderAlphabet } from './views/alphabet.js';
import { renderGrammar } from './views/grammar.js';
import { renderProgress } from './views/progress.js';
import { renderPlacement, cleanupPlacement } from './views/placement.js';
import { renderReading } from './views/reading.js';
import { renderWriting } from './views/writing.js';
import { renderSpeaking } from './views/speaking.js';
import { renderListening } from './views/listening.js';
import { renderDiscrimination } from './views/discrimination.js';
import { renderDictionary } from './views/dictionary.js';
import { renderSimple } from './views/simple.js';
import { createTranslator, resolveDirection, languageName, translateDom, localizeData } from './core/i18n.js';

const APP_VERSION = '1.2.4';
const TITLES = {
  dashboard: 'Dashboard',
  learn: 'Learn',
  lesson: 'Lesson',
  flashcards: 'Flashcards',
  practice: 'Practice',
  alphabet: 'Alphabet',
  grammar: 'Grammar',
  progress: 'Progress',
  placement: 'Placement',
  reading: 'Reading',
  writing: 'Writing',
  speaking: 'Speaking',
  listening: 'Listening',
  distinguish: 'Distinguish',
  dictionary: 'Dictionary',
  simple: 'Simple Mode'
};

const NAV_ITEMS = [
  { section: 'Learn' },
  { route: 'dashboard', label: 'Dashboard', icon: 'home', href: '#/dashboard' },
  { route: 'learn', label: 'Course', icon: 'book', href: '#/learn' },
  { route: 'flashcards', label: 'Flashcards', icon: 'cards', href: '#/flashcards' },
  { route: 'practice', label: 'Practice', icon: 'target', href: '#/practice' },
  { section: 'Skills' },
  { route: 'reading', label: 'Reading', icon: 'book', href: '#/reading' },
  { route: 'writing', label: 'Writing', icon: 'keyboard', href: '#/writing' },
  { route: 'speaking', label: 'Speaking', icon: 'mic', href: '#/speaking' },
  { route: 'listening', label: 'Listening', icon: 'headphones', href: '#/listening' },
  { route: 'distinguish', label: 'Distinguish', icon: 'globe', href: '#/distinguish' },
  { section: 'Reference' },
  { route: 'dictionary', label: 'Dictionary', icon: 'dictionary', href: '#/dictionary' },
  { route: 'simple', label: 'Simple Mode', icon: 'heart', href: '#/simple' },
  { route: 'alphabet', label: 'Alphabet', icon: 'type', href: '#/alphabet' },
  { route: 'grammar', label: 'Grammar', icon: 'layers', href: '#/grammar' },
  { route: 'placement', label: 'Placement', icon: 'flag', href: '#/placement' },
  { route: 'progress', label: 'Progress', icon: 'chart', href: '#/progress' }
];

const ROUTES = {
  dashboard: renderDashboard,
  learn: renderLearn,
  lesson: renderLesson,
  flashcards: renderFlashcards,
  practice: renderPractice,
  alphabet: renderAlphabet,
  grammar: renderGrammar,
  progress: renderProgress,
  placement: renderPlacement,
  reading: renderReading,
  writing: renderWriting,
  speaking: renderSpeaking,
  listening: renderListening,
  distinguish: renderDiscrimination,
  dictionary: renderDictionary,
  simple: renderSimple
};

let app = null;
let availableCourses = [];
let currentCleanup = null;
let lastRouteName = null;
let activeModalClose = null;
let modalReturnFocus = null;
let toastTimer = null;

function showToast(message, duration = 3600) {
  const region = $('#toast-region');
  if (!region) return;
  region.innerHTML = `<div class="toast">${icon('info')}<span>${esc(message)}</span></div>`;
  region.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    region.classList.remove('is-visible');
  }, duration);
}

function closeModal() {
  const root = $('#modal-root');
  if (!root) return;
  root.innerHTML = '';
  document.body.classList.remove('modal-open');
  activeModalClose = null;
  if (modalReturnFocus && typeof modalReturnFocus.focus === 'function') {
    modalReturnFocus.focus({ preventScroll: true });
  }
  modalReturnFocus = null;
}

function openModal({ title, html, onMount }) {
  const root = $('#modal-root');
  modalReturnFocus = document.activeElement;
  root.innerHTML = `<div class="modal-backdrop" data-modal-backdrop>
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">
      <header class="modal__head"><h2 id="modal-title">${esc(title)}</h2><button type="button" class="icon-btn" data-modal-close aria-label="Close dialog">${icon('x')}</button></header>
      <div class="modal__body">${html}</div>
    </div>
  </div>`;
  document.body.classList.add('modal-open');
  const modal = root.querySelector('.modal');
  const close = closeModal;
  const closeButton = root.querySelector('[data-modal-close]');
  const backdrop = root.querySelector('[data-modal-backdrop]');
  closeButton.addEventListener('click', close);
  backdrop.addEventListener('mousedown', (event) => {
    if (event.target === backdrop) close();
  });
  activeModalClose = close;
  onMount?.(modal, close);
  modal.focus({ preventScroll: true });
  modal.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusable = $all('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal).filter((el) => !el.disabled && el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

function bindingToggle(key, title, description) {
  const checked = app.store.state.settings[key] ? 'checked' : '';
  const t = app.t;
  const label = t(title);
  return `<label class="setting-row">
    <span class="setting-row__copy"><strong>${esc(label)}</strong><small>${esc(t(description))}</small></span>
    <span class="switch"><input type="checkbox" data-setting="${key}" ${checked} aria-label="${esc(label)}"><span class="switch__track" aria-hidden="true"></span></span>
  </label>`;
}

function courseLabel(course) {
  if (app.locale === 'ru') {
    if (course.id === 'ru') return 'Русский';
    if (course.id === 'pl') return 'Польский';
  }
  if (app.locale === 'pl') {
    if (course.id === 'ru') return 'Rosyjski';
    if (course.id === 'pl') return 'Polski';
  }
  return course.label;
}

function openSettings() {
  const settings = app.store.state.settings;
  const data = app.data;
  const t = app.t;
  const info = resolveDirection(data, settings.direction);
  const sourceLabel = languageName(data.meta.sourceLanguage, app.locale, 'label');
  const targetLabel = languageName(data.meta.targetLanguage, app.locale, 'label');
  const baseLabel = languageName(info.base, app.locale, 'label');
  const learningLabel = languageName(info.learning, app.locale, 'label');
  const learningInSentence = app.locale === 'en' ? info.learning.name : languageName(info.learning, app.locale, 'name');
  const baseInSentence = app.locale === 'en' ? info.base.name : languageName(info.base, app.locale, 'genitive');
  const aboutHtml = t('You are learning <strong>{learning}</strong> from <strong>{base}</strong> with the <strong>{name}</strong> engine. Curriculum version {version} · App {app}.', {
    learning: esc(learningInSentence),
    base: esc(baseInSentence),
    name: esc(data.meta.name),
    version: esc(data.meta.contentVersion),
    app: APP_VERSION
  });
  const html = `
    <section class="settings-section">
      <h3>${icon('type')} ${esc(t('Display'))}</h3>
      ${bindingToggle('stress', 'Stress marks', 'Show acute accents on target-language words: молоко́ becomes молоко when off.')}
      ${bindingToggle('translit', 'Transliteration', 'Show the romanised reading under target-language text.')}
      <label class="setting-row">
        <span class="setting-row__copy"><strong>${esc(t('Theme'))}</strong><small>${esc(t('Switch between light, dark, or your system setting.'))}</small></span>
        <select class="select select--sm" data-setting="theme" aria-label="${esc(t('Theme'))}">
          <option value="light" ${settings.theme === 'light' ? 'selected' : ''}>${esc(t('Light'))}</option>
          <option value="dark" ${settings.theme === 'dark' ? 'selected' : ''}>${esc(t('Dark'))}</option>
          <option value="auto" ${settings.theme === 'auto' ? 'selected' : ''}>${esc(t('System'))}</option>
        </select>
      </label>
      <label class="setting-row">
        <span class="setting-row__copy"><strong>${esc(t('Daily XP goal'))}</strong><small>${esc(t('Used for the ring on your dashboard.'))}</small></span>
        <select class="select select--sm" data-setting="dailyGoal" aria-label="${esc(t('Daily XP goal'))}">
          ${[30, 50, 75, 100].map((goal) => `<option value="${goal}" ${settings.dailyGoal === goal ? 'selected' : ''}>${goal} XP</option>`).join('')}
        </select>
      </label>
    </section>

    <section class="settings-section">
      <h3>${icon('headphones')} ${esc(t('Audio'))}</h3>
      ${bindingToggle('sound', 'Pronunciation audio', 'Use your browser’s speech voices. If a suitable offline voice is missing, the app tells you and transliteration stays visible.')}
      ${bindingToggle('tones', 'Interface tones', 'Play short synthetic chimes for correct, incorrect and reveal feedback. Generated with the Web Audio API and works offline.')}
      <label class="setting-row">
        <span class="setting-row__copy"><strong>${esc(t('Speech rate'))}</strong><small>${esc(t('Playback speed for words, dictation and dialogues. From 0.5× (slowest) to 1.0× (natural).'))}</small></span>
        <span class="range-wrap"><input type="range" class="range" min="0.5" max="1.0" step="0.05" value="${settings.rate}" data-setting="rate" aria-label="${esc(t('Speech rate'))}"><output id="rate-output">${Number(settings.rate).toFixed(2)}×</output></span>
      </label>
    </section>

    <section class="settings-section">
      <h3>${icon('heart')} ${esc(t('Interface'))}</h3>
      <label class="setting-row">
        <span class="setting-row__copy"><strong>${esc(t('Mode'))}</strong><small>${esc(t('Study Mode shows the full course. Simple Mode shows large everyday phrases.'))}</small></span>
        <select class="select select--sm" data-setting="mode" aria-label="${esc(t('Mode'))}">
          <option value="study" ${settings.mode === 'study' ? 'selected' : ''}>${esc(t('Study'))}</option>
          <option value="simple" ${settings.mode === 'simple' ? 'selected' : ''}>${esc(t('Simple'))}</option>
        </select>
      </label>
      <label class="setting-row">
        <span class="setting-row__copy"><strong>${esc(t('Direction'))}</strong><small>${esc(t('{base} to {learning} or back.', { base: baseLabel, learning: learningLabel }))}</small></span>
        <select class="select select--sm" data-setting="direction" aria-label="${esc(t('Direction'))}">
          <option value="${esc(info.forwardValue)}" ${settings.direction === info.forwardValue ? 'selected' : ''}>${esc(sourceLabel)} → ${esc(targetLabel)}</option>
          <option value="${esc(info.reverseValue)}" ${settings.direction === info.reverseValue ? 'selected' : ''}>${esc(targetLabel)} → ${esc(sourceLabel)}</option>
        </select>
      </label>
    </section>

    <section class="settings-section">
      <h3>${icon('globe')} ${esc(t('Course'))}</h3>
      <label class="setting-row">
        <span class="setting-row__copy"><strong>${esc(t('Language course'))}</strong><small>${esc(t('Switch the target language. Each course keeps its own progress on this device.'))}</small></span>
        <select class="select select--sm" id="course-select" aria-label="${esc(t('Language course'))}">
          ${availableCourses.map((course) => `<option value="${esc(course.id)}" ${course.id === app.courseId ? 'selected' : ''}>${esc(courseLabel(course))}</option>`).join('')}
        </select>
      </label>
      <p class="settings-about">${aboutHtml}</p>
      <div class="modal-actions modal-actions--left">
        <button type="button" class="btn btn--secondary btn--sm" data-open-progress>${icon('download')} ${esc(t('Progress & backups'))}</button>
        <button type="button" class="btn btn--ghost btn--sm" data-open-alphabet>${icon('type')} ${esc(t('Open alphabet guide'))}</button>
      </div>
    </section>
    <p class="modal-note">${icon('info')} ${esc(t('Settings save automatically on this device.'))} ${window.__OPENPOLYGLOT_SINGLE_FILE__ ? esc(t('This standalone build works fully offline.')) : esc(t('The app works offline after the first visit.'))}</p>
  `;

  openModal({
    title: t('Settings'),
    html,
    onMount(modal, close) {
      modal.addEventListener('change', (event) => {
        const input = event.target.closest('[data-setting]');
        if (!input) return;
        const key = input.dataset.setting;
        let value = input.type === 'checkbox' ? input.checked : input.value;
        if (key === 'dailyGoal' || key === 'rate') value = Number(value);
        if (key === 'rate') {
          const output = modal.querySelector('#rate-output');
          if (output) output.textContent = `${Number(value).toFixed(2)}×`;
        }
        app.store.updateSettings({ [key]: value });
        if (key === 'tones' && value) {
          playTone('correct', Boolean(app.store.state.settings.sound));
        }
        if (key === 'sound' && value) {
          const learning = resolveDirection(data, app.store.state.settings.direction).learning;
          speak(learning.nativeName || 'Hello', { lang: learning.speechLang || learning.ttsLocale || 'en-US', rate: app.store.state.settings.rate, enabled: true });
        }
      });
      modal.querySelector('#course-select')?.addEventListener('change', (event) => {
        switchCourse(event.target.value);
      });
      modal.querySelector('[data-open-progress]')?.addEventListener('click', () => {
        close();
        app.navigate('#/progress');
      });
      modal.querySelector('[data-open-alphabet]')?.addEventListener('click', () => {
        close();
        app.navigate('#/alphabet');
      });
    }
  });
}

function switchCourse(courseId) {
  saveCourseId(courseId);
  const url = new URL(window.location.href);
  if (courseId === 'ru') url.searchParams.delete('course');
  else url.searchParams.set('course', courseId);
  window.location.assign(url.toString());
}

async function downloadOfflineCopy() {
  try {
    let html;
    if (window.__OPENPOLYGLOT_SINGLE_FILE__) {
      html = `<!DOCTYPE html>\n${document.documentElement.outerHTML}`;
    } else {
      const response = await fetch(new URL('../version-b/index.html', document.baseURI), { cache: 'no-store' });
      if (!response.ok) throw new Error('The offline file is not available here.');
      html = await response.text();
    }
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'openpolyglot.html';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast(app.t('Offline copy downloaded. Open the file any time, even without a network.'));
  } catch {
    showToast(app.t('Could not create the offline copy here. Open Version B from the repository instead.'));
  }
}

function taglineFor(data) {
  if (app.locale !== 'en') {
    const base = languageName(resolveDirection(data, app.store.state.settings.direction).base, app.locale, 'label');
    const learning = languageName(resolveDirection(data, app.store.state.settings.direction).learning, app.locale, 'label');
    return `${learning} ↔ ${base}, ${app.t('step by step')}`;
  }
  return app.data.meta.tagline;
}

function applySettingsToDocument() {
  const settings = app.store.state.settings;
  const root = document.documentElement;
  root.classList.toggle('stress-hidden', !settings.stress);
  root.classList.toggle('translit-hidden', !settings.translit);
  root.lang = app.locale;
  document.body.classList.toggle('simple-mode', settings.mode === 'simple');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = settings.theme === 'auto' ? (prefersDark ? 'dark' : 'light') : settings.theme;
}

function renderSidebar() {
  const sidebar = $('#sidebar');
  const t = app.t;
  sidebar.innerHTML = `
    <a class="brand" href="#/dashboard" aria-label="${esc(app.data.meta.name)} home">
      <span class="brand__mark" aria-hidden="true">${esc(app.data.meta.brandMark || 'С')}</span>
      <span class="brand__text"><strong>${esc(app.data.meta.name)}</strong><small>${esc(taglineFor(app.data))}</small></span>
    </a>
    <div id="sidebar-level"></div>
    <nav class="nav" aria-label="${esc(t('Main navigation'))}">
      ${NAV_ITEMS.map((item) => item.section ? `<p class="nav__label">${esc(t(item.section))}</p>` : `<a class="nav__link" href="${item.href}" data-nav="${item.route}">${icon(item.icon)}<span>${esc(t(item.label))}</span></a>`).join('')}
    </nav>
    <div class="sidebar__footer">
      <span class="offline-badge">${icon('check')} ${esc(t('Offline-ready'))}</span>
      <span class="sidebar__version">v${APP_VERSION} · ${esc(app.data.meta.contentVersion)}</span>
      <span><a href="https://x.com/TungstenFern" target="_blank" rel="noopener">@TungstenFern</a> · <a href="https://tungsten-suite.tungsten-org.workers.dev/" target="_blank" rel="noopener">Tungsten suite</a></span>
    </div>
  `;
  sidebar.querySelectorAll('.nav__link').forEach((link) => {
    link.addEventListener('click', closeSidebar);
  });
}

function refreshChrome() {
  if (!app) return;
  const { store, data } = app;
  const state = store.state;
  const settings = state.settings;
  const xpEl = $('#xp-val');
  if (!xpEl) return;
  const t = app.t;
  const info = resolveDirection(data, settings.direction);
  $('#streak-val').textContent = String(state.streak.current);
  xpEl.textContent = String(state.xp.total);
  const stressBtn = $('#stress-toggle');
  const translitBtn = $('#translit-toggle');
  stressBtn.setAttribute('aria-pressed', String(settings.stress));
  stressBtn.classList.toggle('is-on', settings.stress);
  translitBtn.setAttribute('aria-pressed', String(settings.translit));
  translitBtn.classList.toggle('is-on', settings.translit);

  const modeLabel = $('#mode-toggle-label');
  if (modeLabel) modeLabel.textContent = settings.mode === 'simple' ? t('Simple') : t('Study');
  const directionLabel = $('#direction-toggle-label');
  if (directionLabel) directionLabel.textContent = `${String(info.base.code).toUpperCase()}→${String(info.learning.code).toUpperCase()}`;

  const onlineLabel = document.querySelector('.net-pill__online-label');
  const offlineLabel = document.querySelector('.net-pill__offline-label');
  if (onlineLabel) onlineLabel.textContent = t('Online');
  if (offlineLabel) offlineLabel.textContent = t('Offline');
  const srStats = document.querySelectorAll('.stat-pill .sr-only');
  if (srStats[0]) srStats[0].textContent = t('day streak');
  if (srStats[1]) srStats[1].textContent = t('total XP');
  [
    ['#skip-link', 'Skip to main content', 'text'],
    ['#menu-btn', 'Open navigation', 'aria-label'],
    ['#sidebar-scrim', 'Close navigation', 'aria-label'],
    ['#settings-btn', 'Open settings', 'aria-label'],
    ['#mode-toggle', 'Switch between Study Mode and Simple Mode', 'title'],
    ['#direction-toggle', 'Switch learning and translation direction', 'title'],
    ['#stress-toggle', 'Show or hide stress marks across the course', 'title'],
    ['#translit-toggle', 'Show or hide transliteration across the course', 'title'],
    ['#offline-html-btn', 'Download this app as one HTML file that works offline', 'title']
  ].forEach(([selector, key, kind]) => {
    const el = document.querySelector(selector);
    if (!el) return;
    if (kind === 'text') el.textContent = t(key);
    else el.setAttribute(kind, t(key));
  });

  const level = data.levels.find((item) => item.id === state.profile.activeLevel) || data.levels[0];
  const stats = levelStats(state, level);
  const widget = $('#sidebar-level');
  if (widget) {
    widget.innerHTML = `<a class="sidebar-level" href="#/learn/${level.id}" style="--level-color:${level.color}">
      <div class="sidebar-level__top"><span class="level-pill">${esc(level.cefr)}</span><span class="sidebar-level__label">${esc(t('Current level'))}</span></div>
      <strong class="sidebar-level__title">${esc(level.title)}</strong>
      <div class="progress progress--sm"><span style="width:${stats.percent}%"></span></div>
      <span class="sidebar-level__meta">${stats.completed}/${stats.total} ${esc(t('lessons complete'))}</span>
    </a>`;
  }
}

function setNavActive(routeName) {
  const activeRoute = routeName === 'lesson' ? 'learn' : routeName;
  $all('.nav__link').forEach((link) => {
    const isActive = link.dataset.nav === activeRoute;
    link.classList.toggle('is-active', isActive);
    if (isActive) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function openSidebar() {
  document.body.classList.add('nav-open');
  const button = $('#menu-btn');
  if (button) button.setAttribute('aria-expanded', 'true');
  const scrim = $('#sidebar-scrim');
  if (scrim) scrim.hidden = false;
}

function closeSidebar() {
  document.body.classList.remove('nav-open');
  const button = $('#menu-btn');
  if (button) button.setAttribute('aria-expanded', 'false');
  const scrim = $('#sidebar-scrim');
  if (scrim) scrim.hidden = true;
}

function updateNetworkStatus(announce = false) {
  const online = navigator.onLine !== false;
  const t = app.t;
  const pill = $('#net-pill');
  if (pill) {
    pill.classList.toggle('is-offline', !online);
    pill.title = online ? t('Online: speech recognition can run where the browser supports it.') : t('Offline: local lessons, trainers, dictionary and progress still work.');
    const iconHost = pill.querySelector('[data-net-icon]');
    if (iconHost) iconHost.innerHTML = icon(online ? 'wifi' : 'wifi-off');
  }
  const view = $('#view');
  const existing = $('#net-banner');
  if (!online && view && !existing) {
    view.insertAdjacentHTML('afterbegin', `<div class="net-offline-banner" id="net-banner" role="status">${icon('wifi-off')}<span><strong>${esc(t('You are offline.'))}</strong> ${esc(t('Lessons, flashcards, trainers, the dictionary and progress keep working. Speech recognition pauses where it needs a network; the Speaking self-check stays available.'))}</span></div>`);
  } else if (online && existing) {
    existing.remove();
  }
  if (announce) {
    showToast(online ? t('Back online. Speech recognition is available again where your browser supports it.') : t('You are offline. Local features continue to work.'));
  }
}

function parseRoute() {
  const raw = (window.location.hash || '#/dashboard').replace(/^#\/?/, '');
  const [pathPart] = raw.split('?');
  const parts = pathPart.split('/').filter(Boolean);
  const name = parts[0] || 'dashboard';
  let param = null;
  if (parts[1]) {
    try {
      param = decodeURIComponent(parts[1]);
    } catch {
      param = parts[1];
    }
  }
  return { name: ROUTES[name] ? name : 'dashboard', param };
}

function renderRoute() {
  const route = parseRoute();
  const view = $('#view');
  if (lastRouteName === 'placement' && route.name !== 'placement') cleanupPlacement();
  if (typeof currentCleanup === 'function') {
    currentCleanup();
    currentCleanup = null;
  }
  closeSidebar();
  setNavActive(route.name);
  const routeTitle = app.t(TITLES[route.name] || 'Dashboard');
  $('#topbar-title').textContent = routeTitle;
  document.title = `${routeTitle} · ${app.data.meta.name} — ${taglineFor(app.data)}`;
  const result = ROUTES[route.name](app, route.param);
  currentCleanup = typeof result === 'function' ? result : null;
  lastRouteName = route.name;
  if (app.lang.reverse && ['reading', 'writing', 'speaking', 'listening', 'distinguish', 'placement'].includes(route.name)) {
    view.insertAdjacentHTML('afterbegin', `<div class="notice direction-notice" role="note">${icon('info')} <span>${esc(app.t('This trainer practises {language}, your base language in this direction. For your target language, use Lessons, Practice, Flashcards and Simple Mode.', { language: languageName(app.lang.base, app.locale, 'label') }))}</span></div>`);
  }
  if (app.locale !== 'en') translateDom(view, app.t);
  updateNetworkStatus(false);
  window.scrollTo(0, 0);
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    view.classList.remove('view-enter');
    void view.offsetWidth;
    view.classList.add('view-enter');
  }
}

function syncApplicationLanguage(application) {
  const info = resolveDirection(application.rawData, application.store.state.settings.direction);
  application.locale = info.locale;
  application.t = createTranslator(info.locale);
  application.lang = info;
  // Course explanations follow the base language; language examples stay in the target language.
  const localized = localizeData(application.rawData, info.locale);
  application.data = localized;
  application.index = buildIndex(localized);
  application.deck = buildDeck(localized);
}

function createApp(data, courseId) {
  const store = createStore(data, { storageKey: storageKeyFor(courseId) });
  const index = buildIndex(data);
  const deck = buildDeck(data);
  const application = {
    data,
    rawData: data,
    store,
    index,
    deck,
    courseId,
    view: $('#view'),
    version: APP_VERSION,
    locale: 'en',
    t: createTranslator('en'),
    lang: resolveDirection(data, store.state.settings.direction),
    showToast,
    openModal,
    closeModal,
    refreshChrome,
    navigate(hash) {
      if (window.location.hash === hash) renderRoute();
      else window.location.hash = hash;
    },
    openSettings
  };
  syncApplicationLanguage(application);
  return application;
}

function wireShell() {
  $all('[data-icon]').forEach((placeholder) => {
    placeholder.innerHTML = icon(placeholder.dataset.icon);
  });
  $('#skip-link')?.addEventListener('click', (event) => {
    event.preventDefault();
    const view = $('#view');
    if (view) {
      view.focus({ preventScroll: true });
      view.scrollIntoView({ block: 'start' });
    }
  });
  $('#menu-btn').addEventListener('click', () => {
    if (document.body.classList.contains('nav-open')) closeSidebar();
    else openSidebar();
  });
  $('#sidebar-scrim').addEventListener('click', closeSidebar);
  $('#settings-btn').addEventListener('click', openSettings);
  $('#offline-html-btn')?.addEventListener('click', downloadOfflineCopy);
  $('#stress-toggle').addEventListener('click', () => {
    const next = !app.store.state.settings.stress;
    app.store.updateSettings({ stress: next });
    showToast(app.t(next ? 'Stress marks shown.' : 'Stress marks hidden.'));
  });
  $('#translit-toggle').addEventListener('click', () => {
    const next = !app.store.state.settings.translit;
    app.store.updateSettings({ translit: next });
    showToast(app.t(next ? 'Transliteration shown.' : 'Transliteration hidden.'));
  });
  $('#mode-toggle')?.addEventListener('click', () => {
    const next = app.store.state.settings.mode === 'simple' ? 'study' : 'simple';
    app.store.updateSettings({ mode: next });
    showToast(app.t(next === 'simple' ? 'Simple Mode.' : 'Study Mode.'));
    app.navigate(next === 'simple' ? '#/simple' : '#/dashboard');
  });
  $('#direction-toggle')?.addEventListener('click', () => {
    const current = app.store.state.settings.direction;
    const info = resolveDirection(app.data, current);
    const next = current === info.reverseValue ? info.forwardValue : info.reverseValue;
    app.store.updateSettings({ direction: next });
    const nextInfo = resolveDirection(app.data, next);
    showToast(app.t('{from} to {to}.', {
      from: languageName(nextInfo.base, app.locale, 'label'),
      to: languageName(nextInfo.learning, app.locale, 'label')
    }));
  });
  document.addEventListener('click', (event) => {
    const speakButton = event.target.closest('[data-speak]');
    if (!speakButton) return;
    const settings = app.store.state.settings;
    const learning = resolveDirection(app.data, settings.direction).learning;
    speak(speakButton.dataset.speak, {
      lang: speakButton.dataset.lang || learning.speechLang || learning.ttsLocale || 'en-US',
      rate: settings.rate,
      enabled: settings.sound
    });
  });
  document.addEventListener('pointerdown', () => initAudio(), { once: true, passive: true });
  window.addEventListener('online', () => updateNetworkStatus(true));
  window.addEventListener('offline', () => updateNetworkStatus(true));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (activeModalClose) {
        activeModalClose();
        return;
      }
      if (document.body.classList.contains('nav-open')) closeSidebar();
    }
  });
  window.addEventListener('hashchange', renderRoute);
  if (window.matchMedia) {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      if (app && app.store.state.settings.theme === 'auto') applySettingsToDocument();
    };
    if (media.addEventListener) media.addEventListener('change', onChange);
    else if (media.addListener) media.addListener(onChange);
  }
}

function registerServiceWorker() {
  if (window.__OPENPOLYGLOT_SINGLE_FILE__) return;
  if (!('serviceWorker' in navigator)) return;
  const isLocalhost = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
  if (window.location.protocol !== 'https:' && !(window.location.protocol === 'http:' && isLocalhost)) return;
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloadingForUpdate = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // A new service worker took over from an old cached shell: load the new files once.
    if (!hadController || reloadingForUpdate) return;
    reloadingForUpdate = true;
    window.location.reload();
  });
  const register = () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // The app is still fully usable if registration is blocked.
    });
  };
  // boot() awaits curriculum fetches, so the load event may already have fired by now.
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

function showFatal(error) {
  const view = $('#view');
  if (!view) return;
  const t = app?.t || createTranslator('en');
  const isFile = window.location.protocol === 'file:';
  view.innerHTML = `<div class="empty-state fatal-state">
    <div class="empty-state__icon">${icon('info', 'icon icon--lg')}</div>
    <h1>${esc(t('The course could not load'))}</h1>
    <p class="lead">${isFile ? esc(t('Version A loads its curriculum from separate JSON files, and browsers block that on a double-clicked file. Use Version B for a single-file experience, or serve this folder with a local web server.')) : esc(t('Check that the data files are present and reload the page.'))}</p>
    ${isFile ? '<p class="muted">Run <code>python3 -m http.server 8080</code> inside the Version A folder, then open <code>http://localhost:8080</code>. Or open <code>version-b/index.html</code> directly.</p>' : `<p class="muted">${esc(error?.message || t('Unknown loading error'))}</p>`}
  </div>`;
}

async function boot() {
  trackPageView();
  if (window.__OPENPOLYGLOT_SINGLE_FILE__ && !window.__OPENPOLYGLOT_LOADED__) {
    // In the standalone build the bootstrap is invoked after the embedded data script runs.
  }
  const courseId = getCourseId();
  let data;
  try {
    data = await loadCurriculum(courseId);
  } catch (error) {
    console.error(error);
    showFatal(error);
    return;
  }
  app = createApp(data, courseId);
  window.__openpolyglot = app;
  window.__OPENPOLYGLOT_COURSE__ = courseId;
  try {
    availableCourses = await listCourses();
  } catch {
    availableCourses = [];
  }
  if (!availableCourses.length) availableCourses = [{ id: courseId, label: data.meta.targetLanguage.name }];
  if (!availableCourses.some((course) => course.id === courseId)) availableCourses.push({ id: courseId, label: data.meta.targetLanguage.name });
  saveCourseId(courseId);
  renderSidebar();
  wireShell();

  const modeParam = new URLSearchParams(window.location.search).get('mode') || new URLSearchParams((window.location.hash.split('?')[1] || '')).get('mode');
  if (modeParam === 'simple' || modeParam === 'study') {
    app.store.updateSettings({ mode: modeParam });
    if (modeParam === 'simple') app.navigate('#/simple');
  }
  initSpeech();
  setSpeechNotifier((message) => showToast(message, 4200));
  let lastDirection = app.store.state.settings.direction;
  app.store.subscribe(() => {
    const direction = app.store.state.settings.direction;
    const directionChanged = direction !== lastDirection;
    if (directionChanged) {
      lastDirection = direction;
      syncApplicationLanguage(app);
      renderSidebar();
    }
    applySettingsToDocument();
    refreshChrome();
    if (directionChanged) {
      // Rebuild an open Settings dialog and the whole page in the new base language.
      if (document.querySelector('#modal-root .modal')) openSettings();
      renderRoute();
    }
  });
  applySettingsToDocument();
  refreshChrome();
  renderRoute();
  // Skill trainer views render in English; a small observer localizes their UI text for Russian base.
  const view = app.view;
  if (view && 'MutationObserver' in window) {
    const translateAdded = (node) => {
      if (app.locale === 'en' || !node) return;
      if (node.nodeType === 1 || node.nodeType === 3) translateDom(node, app.t);
    };
    new MutationObserver((mutations) => {
      if (app.locale === 'en') return;
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') mutation.addedNodes.forEach(translateAdded);
        else if (mutation.type === 'attributes' && mutation.target.nodeType === 1) translateDom(mutation.target, app.t);
      });
    }).observe(view, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-label', 'title', 'placeholder', 'alt'] });
  }
  updateNetworkStatus(false);
  registerServiceWorker();
}

boot();
