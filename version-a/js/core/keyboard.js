// Reusable virtual keyboard built from data (layout rows -> keys).
// It renders on-screen keys, shows the physical-key hint for each letter, and
// converts physical US-layout key presses into target-language characters.
const SPECIAL_HINTS = {
  BracketLeft: '[',
  BracketRight: ']',
  Backquote: '`',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/'
};

function hintFor(code = '') {
  if (!code) return '';
  if (SPECIAL_HINTS[code]) return SPECIAL_HINTS[code];
  return code.replace(/^Key/, '').replace(/^Digit/, '');
}

/**
 * @param {HTMLElement} container where the keyboard is rendered
 * @param {{label?:string, spaceLabel?:string, rows: Array<{keys: Array<{lower:string, upper:string, code?:string}>}>}} layout
 * @param {{onInsert?:(char:string)=>void, onBackspace?:()=>void, onEnter?:()=>void, enabled?:boolean}} handlers
 */
export function createKeyboard(container, layout, handlers = {}) {
  if (!container || !layout?.rows) {
    return { destroy() {}, setEnabled() {}, setShift() {}, get enabled() { return false; } };
  }
  let shift = false;
  let enabled = handlers.enabled !== false;

  const spaceLabel = layout.spaceLabel || 'Space';
  container.innerHTML = `<div class="kb" role="group" aria-label="${layout.label || 'On-screen keyboard'}">
    ${layout.rows.map((row) => `<div class="kb__row">
      ${row.keys.map((key) => `<button type="button" class="kb__key" data-kb-char="${key.lower}" data-kb-upper="${key.upper}" data-kb-lower="${key.lower}" data-kb-code="${key.code || ''}" aria-label="${key.lower}"><span class="kb__char">${key.lower}</span><small class="kb__hint" aria-hidden="true">${hintFor(key.code)}</small></button>`).join('')}
    </div>`).join('')}
    <div class="kb__row kb__row--special">
      <button type="button" class="kb__key kb__key--wide kb__key--shift" data-kb-action="shift" aria-pressed="false"><span class="kb__char">⇧ Shift</span></button>
      <button type="button" class="kb__key kb__key--space" data-kb-action="space"><span class="kb__char">${spaceLabel}</span></button>
      <button type="button" class="kb__key kb__key--wide" data-kb-action="backspace" aria-label="Backspace"><span class="kb__char">⌫</span></button>
    </div>
  </div>`;

  const kb = container.querySelector('.kb');

  function applyShift() {
    kb.querySelectorAll('[data-kb-char]').forEach((button) => {
      const glyph = shift ? button.dataset.kbUpper : button.dataset.kbLower;
      button.querySelector('.kb__char').textContent = glyph;
      button.setAttribute('aria-label', glyph);
    });
    const shiftButton = kb.querySelector('[data-kb-action="shift"]');
    if (shiftButton) {
      shiftButton.setAttribute('aria-pressed', String(shift));
      shiftButton.classList.toggle('is-active', shift);
    }
  }

  function flash(code) {
    const button = kb.querySelector(`[data-kb-code="${code}"]`);
    if (!button) return;
    button.classList.add('is-pressed');
    window.setTimeout(() => button.classList.remove('is-pressed'), 130);
  }

  function insertKey(key) {
    const char = shift ? key.upper : key.lower;
    handlers.onInsert?.(char);
  }

  function onContainerClick(event) {
    const button = event.target.closest('[data-kb-action], [data-kb-char]');
    if (!button || !enabled) return;
    const action = button.dataset.kbAction;
    if (action === 'shift') {
      shift = !shift;
      applyShift();
      return;
    }
    if (action === 'space') {
      handlers.onInsert?.(' ');
      return;
    }
    if (action === 'backspace') {
      handlers.onBackspace?.();
      return;
    }
    if (button.dataset.kbChar) {
      insertKey({ lower: button.dataset.kbLower, upper: button.dataset.kbUpper });
    }
  }

  function shouldIgnorePhysical(event) {
    if (!enabled) return true;
    if (event.ctrlKey || event.metaKey || event.altKey) return true;
    const target = event.target;
    if (!target || !(target instanceof Element)) return false;
    if (target.closest('input, textarea, select, [contenteditable="true"]')) return true;
    return false;
  }

  function onPhysicalKeydown(event) {
    if (shouldIgnorePhysical(event)) return;
    const code = event.code;
    if (code === 'Backspace') {
      event.preventDefault();
      handlers.onBackspace?.();
      return;
    }
    if (code === 'Enter') {
      event.preventDefault();
      handlers.onEnter?.();
      return;
    }
    if (code === 'Space' || event.key === ' ') {
      event.preventDefault();
      handlers.onInsert?.(' ');
      return;
    }
    // A letter that is not plain ASCII (Cyrillic, Polish ą/ć/ę/ł/ń/ó/ś/ź/ż, …)
    // comes from the user's own layout, so insert it as typed. Compare with
    // the layout's keys case-insensitively so Shift+caps still works.
    if (event.key && event.key.length === 1 && !/^[\x00-\x7f]$/.test(event.key)) {
      const allKeys = layout.rows.flatMap((row) => row.keys);
      const match = allKeys.find((item) => item.lower === event.key.toLowerCase() || item.upper === event.key);
      event.preventDefault();
      if (match?.code) flash(match.code);
      handlers.onInsert?.(event.key);
      return;
    }
    const key = layout.rows.flatMap((row) => row.keys).find((item) => item.code === code);
    if (!key) return;
    event.preventDefault();
    flash(code);
    insertKey(key);
  }

  kb.addEventListener('click', onContainerClick);
  document.addEventListener('keydown', onPhysicalKeydown);

  return {
    destroy() {
      kb.removeEventListener('click', onContainerClick);
      document.removeEventListener('keydown', onPhysicalKeydown);
    },
    setEnabled(next) {
      enabled = Boolean(next);
      kb.classList.toggle('is-disabled', !enabled);
    },
    setShift(next) {
      shift = Boolean(next);
      applyShift();
    },
    get enabled() {
      return enabled;
    }
  };
}
