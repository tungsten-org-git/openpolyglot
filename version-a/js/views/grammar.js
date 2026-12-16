import { icon } from '../core/icons.js';
import { esc, ru, stripStress } from '../core/utils.js';

let activeGuideId = 'gender';
let chosen = { cases: 'nom' };

const LAYOUT_ICONS = { columns: 'cards', explorer: 'layers', contrast: 'shuffle' };

function audioButton(text) {
  return `<button class="audio-btn" type="button" data-speak="${esc(text)}" aria-label="Hear: ${esc(stripStress(text))}" title="Hear pronunciation">${icon('volume')}</button>`;
}

function exampleRow(example) {
  return `<div class="grammar-example">
    <div class="grammar-example__text"><p class="example__target">${ru(example.target)}</p><p class="translit">${esc(example.translit || '')}</p><p class="example__source">${esc(example.source || '')}</p></div>
    ${audioButton(example.target)}
  </div>`;
}

function columnsMarkup(guide) {
  return `
    <div class="gender-grid">
      ${guide.columns.map((column) => `<article class="gender-col" style="--col-color:${column.color}">
        <div class="gender-col__head">
          <div><p class="eyebrow">${esc(column.title)}</p><h3 class="gender-pronoun">${ru(column.pronoun)}</h3><p class="translit">${esc(column.pronounTranslit || '')}</p></div>
          <span class="gender-col__ending">${esc(column.ending)}</span>
        </div>
        <div class="gender-col__examples">
          ${column.examples.map((example) => `<div class="gender-example"><div><p>${ru(example.target)}</p><p class="translit">${esc(example.translit)}</p><p class="example__source">${esc(example.source)}</p></div>${audioButton(example.target)}</div>`).join('')}
        </div>
      </article>`).join('')}
    </div>
    <div class="rules-grid">
      ${guide.rules.map((rule) => `<article class="rule-card"><h3>${icon('sparkles')} ${esc(rule.title)}</h3><p>${esc(rule.text)}</p>${rule.examples.map(exampleRow).join('')}</article>`).join('')}
    </div>
    <p class="tip tip--standalone">${icon('sparkles')} <span><strong>Remember:</strong> ${esc(guide.tip)}</span></p>`;
}

function renderExplorer(app, guide) {
  const active = guide.items.find((item) => item.id === chosen[guide.id]) || guide.items[0];
  chosen[guide.id] = active.id;
  return `
    <div class="explorer-layout">
      <div class="explorer-ring" role="group" aria-label="${esc(guide.label)} diagram">
        ${guide.items.map((item, index) => `<button type="button" class="explorer-node explorer-node--${index % 6} ${item.id === active.id ? 'is-active' : ''}" style="--node-color:${item.color}" data-case="${item.id}" aria-pressed="${item.id === active.id}">
          <strong>${ru(item.nativeName)}</strong><span>${esc(item.name)}</span><small>${ru(item.cue)}</small>
        </button>`).join('')}
        <div class="explorer-center"><span>${esc(guide.diagramCenter || '')}</span>${icon('layers')}</div>
      </div>

      <article class="explorer-detail card" style="--node-color:${active.color}">
        <div class="explorer-detail__head">
          <div><p class="eyebrow">${esc(guide.label)}</p><h2>${esc(active.name)}</h2><p class="explorer-detail__native">${ru(active.nativeName)}</p></div>
          <div class="cue-pill"><span>${ru(active.cue)}</span><small class="translit">${esc(active.cueTranslit || '')}</small></div>
        </div>
        <p class="lead">${esc(active.summary)}</p>
        <div class="explorer-detail__grid">
          <div>
            <h3 class="mini-heading">${icon('type')} Forms</h3>
            <div class="table-wrap"><table class="grammar-table">
              <thead><tr><th>Type</th><th>Ending / pattern</th><th>Example</th></tr></thead>
              <tbody>${active.forms.map((form) => `<tr><td>${esc(form.label)}</td><td>${ru(form.value)}</td><td>${ru(form.example)}</td></tr>`).join('')}</tbody>
            </table></div>
          </div>
          <div>
            <h3 class="mini-heading">${icon('target')} Use it when you see…</h3>
            <ul class="signal-list">${active.signals.map((signal) => `<li>${icon('check')} <span>${esc(signal)}</span></li>`).join('')}</ul>
            <div class="example explorer-detail__example">
              <p class="eyebrow">In context</p>
              <p class="example__target">${ru(active.example.target)}</p>
              <p class="translit">${esc(active.example.translit || '')}</p>
              <p class="example__source">${esc(active.example.source || '')}</p>
              ${audioButton(active.example.target)}
            </div>
          </div>
        </div>
        <p class="tip">${icon('sparkles')} <span><strong>Tip:</strong> ${esc(active.tip)}</span></p>
      </article>
    </div>
    <p class="tip tip--standalone">${icon('info')} <span>${esc(guide.tip)}</span></p>`;
}

function renderContrast(app, guide) {
  const pairIndex = Math.min(Math.max(0, Number(chosen[guide.id]) || 0), guide.pairs.length - 1);
  chosen[guide.id] = pairIndex;
  const pair = guide.pairs[pairIndex];
  return `
    <div class="aspect-sides">
      ${guide.sides.map((side) => `<article class="aspect-side" style="--side-color:${side.color}">
        <div class="aspect-side__head"><div><p class="eyebrow">${esc(side.label)}</p><h3>${ru(side.nativeName)}</h3><p class="aspect-side__tagline">${esc(side.tagline)}</p></div><span class="aspect-side__lens">${icon(side.id === 'perfective' ? 'check' : 'rotate')}</span></div>
        <p>${esc(side.description)}</p>
        <div class="timeline" aria-label="${esc(side.label)} timeline">
          ${side.timeline.map((step, index) => `${index > 0 ? `<span class="timeline__arrow">${icon('arrow-right')}</span>` : ''}<span class="timeline__step">${ru(step)}</span>`).join('')}
        </div>
      </article>`).join('')}
    </div>

    <section class="pair-section">
      <h3 class="mini-heading">${icon('shuffle')} Compare an aspect pair</h3>
      <div class="pair-list" role="group" aria-label="Aspect pairs">
        ${guide.pairs.map((item, index) => `<button type="button" class="pair-chip ${index === pairIndex ? 'is-active' : ''}" data-pair="${index}" aria-pressed="${index === pairIndex}">
          <span>${ru(item.imperfective.target)}</span>${icon('arrow-right')}<span>${ru(item.perfective.target)}</span>
        </button>`).join('')}
      </div>
      <article class="pair-detail card">
        <div class="pair-detail__verbs">
          <div class="pair-verb"><p class="eyebrow">Imperfective · process</p><p class="pair-verb__target">${ru(pair.imperfective.target)}</p><p class="translit">${esc(pair.imperfective.translit)}</p></div>
          <span class="pair-detail__arrow">${icon('arrow-right')}</span>
          <div class="pair-verb"><p class="eyebrow">Perfective · result</p><p class="pair-verb__target">${ru(pair.perfective.target)}</p><p class="translit">${esc(pair.perfective.translit)}</p></div>
        </div>
        <p class="pair-detail__meaning">${esc(pair.meaning)}</p>
        <div class="example"><p class="example__target">${ru(pair.example.target)}</p><p class="translit">${esc(pair.example.translit || '')}</p><p class="example__source">${esc(pair.example.source || '')}</p></div>
        <p class="tip">${icon('sparkles')} <span>${esc(pair.contrast)}</span></p>
      </article>
    </section>

    <div class="rules-grid rules-grid--three">
      ${guide.rules.map((rule) => `<article class="rule-card"><h3>${icon('info')} ${esc(rule.title)}</h3><p>${esc(rule.text)}</p></article>`).join('')}
    </div>
    <p class="tip tip--standalone">${icon('sparkles')} <span><strong>Remember:</strong> ${esc(guide.tip)}</span></p>`;
}

export function renderGrammar(app) {
  const { data, view } = app;
  const grammar = data.grammar;
  const guides = grammar.guides;
  let guide = guides.find((item) => item.id === activeGuideId) || guides[0];
  activeGuideId = guide.id;

  view.innerHTML = `
    <div class="page-head">
      <div><p class="eyebrow">Grammar guide</p><h1>${esc(grammar.title)}</h1><p class="lead">${esc(grammar.intro)}</p></div>
      <a class="btn btn--secondary" href="#/learn/${app.store.state.profile.activeLevel}">${icon('book')} Apply it in a lesson</a>
    </div>

    <nav class="guide-tabs" aria-label="Grammar topics">
      ${guides.map((item) => `<button type="button" class="guide-tab ${item.id === guide.id ? 'is-active' : ''}" data-guide="${item.id}" aria-pressed="${item.id === guide.id}">
        <span class="guide-tab__icon">${icon(LAYOUT_ICONS[item.layout] || 'layers')}</span><span><strong>${esc(item.label)}</strong><small>${esc(item.title)}</small></span>
      </button>`).join('')}
    </nav>

    <section class="guide-panel" style="--guide-color:${guide.layout === 'explorer' ? (guide.items[0]?.color || '#3b6fb0') : guide.sides?.[0]?.color || '#3b6fb0'}">
      <header class="guide-panel__head">
        <p class="eyebrow">${esc(guide.label)}</p>
        <h2>${esc(guide.title)}</h2>
        <p class="lead">${esc(guide.intro)}</p>
      </header>
      ${guide.layout === 'columns' ? columnsMarkup(guide) : guide.layout === 'explorer' ? renderExplorer(app, guide) : renderContrast(app, guide)}
    </section>
  `;

  view.querySelectorAll('[data-guide]').forEach((button) => {
    button.addEventListener('click', () => {
      activeGuideId = button.dataset.guide;
      const nextGuide = guides.find((item) => item.id === activeGuideId);
      if (nextGuide?.layout === 'explorer' && !chosen[nextGuide.id]) chosen[nextGuide.id] = nextGuide.items[0].id;
      renderGrammar(app);
    });
  });
  view.querySelectorAll('[data-case]').forEach((button) => {
    button.addEventListener('click', () => {
      chosen[guide.id] = button.dataset.case;
      renderGrammar(app);
    });
  });
  view.querySelectorAll('[data-pair]').forEach((button) => {
    button.addEventListener('click', () => {
      chosen[guide.id] = Number(button.dataset.pair);
      renderGrammar(app);
    });
  });
  return undefined;
}
