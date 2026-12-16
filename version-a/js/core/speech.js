// Web Speech API wrapper. It never throws if voices or the API are unavailable.
let notifier = () => {};
let voices = [];
let lastUnavailableNotice = 0;
let sequenceToken = 0;

export function setSpeechNotifier(fn) {
  notifier = typeof fn === 'function' ? fn : () => {};
}

function refreshVoices() {
  if (!('speechSynthesis' in window)) return [];
  try {
    voices = window.speechSynthesis.getVoices() || [];
  } catch {
    voices = [];
  }
  return voices;
}

export function initSpeech() {
  if (!('speechSynthesis' in window)) return;
  refreshVoices();
  try {
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
  } catch {
    // Older browsers only expose onvoiceschanged.
    window.speechSynthesis.onvoiceschanged = refreshVoices;
  }
}

export function findVoice(lang) {
  refreshVoices();
  const wanted = String(lang || '').toLowerCase().replace('_', '-');
  const base = wanted.split('-')[0];
  return (
    voices.find((voice) => String(voice.lang).toLowerCase().replace('_', '-') === wanted) ||
    voices.find((voice) => String(voice.lang).toLowerCase().replace('_', '-').startsWith(`${base}-`)) ||
    voices.find((voice) => String(voice.lang).toLowerCase().replace('_', '-') === base) ||
    null
  );
}

export function isSpeechSupported() {
  return 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

export function clampRate(rate, fallback = 0.9) {
  return Math.min(1.0, Math.max(0.5, Number.isFinite(Number(rate)) ? Number(rate) : fallback));
}

function cleanText(text) {
  return String(text || '').replace(/[\u0300\u0301]/g, '').trim();
}

/**
 * Speak one piece of text. Returns true when an utterance was queued.
 * The rate is clamped to 0.5x–1.0x as specified for the speaking trainer.
 * `lang` accepts any BCP-47 code (ru-RU, uk-UA, pl-PL, en-US, …).
 */
export function speak(text, { lang = 'ru-RU', rate = 0.9, enabled = true, cancel = true } = {}) {
  const clean = cleanText(text);
  if (!clean) return false;
  if (!enabled) {
    notifier('Sound is off. Turn it on in Settings to hear pronunciation.');
    return false;
  }
  if (!isSpeechSupported()) {
    notifier('Audio is not supported in this browser. Use the transliteration as a guide.');
    return false;
  }
  const voice = findVoice(lang);
  if (!voice) {
    const now = Date.now();
    if (now - lastUnavailableNotice > 15000) {
      lastUnavailableNotice = now;
      notifier('No offline speech voice was found for this language. Use the transliteration as a guide.');
    }
  }
  try {
    const synth = window.speechSynthesis;
    if (cancel) synth.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = lang;
    utterance.rate = clampRate(rate);
    utterance.pitch = 1;
    if (voice) utterance.voice = voice;
    utterance.onerror = () => {
      notifier('Audio could not play here. Use the transliteration as a guide.');
    };
    synth.speak(utterance);
    return true;
  } catch {
    notifier('Audio could not play here. Use the transliteration as a guide.');
    return false;
  }
}

/** Stop any queued or current speech. Safe to call on route changes. */
export function stopSpeaking() {
  sequenceToken += 1;
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Nothing to cancel.
  }
}

/**
 * Speak several items one after another, optionally pausing between them.
 * Each item: { text, lang?, rate?, pauseMs? }. Returns true when queued.
 * Used for dialogue playback and side-by-side lookalike comparison.
 */
export function speakSequence(items, { enabled = true, rate = 0.9, pauseMs = 450 } = {}) {
  if (!items?.length) return false;
  if (!enabled) {
    notifier('Sound is off. Turn it on in Settings to hear pronunciation.');
    return false;
  }
  if (!isSpeechSupported()) {
    notifier('Audio is not supported in this browser. Use the transliteration as a guide.');
    return false;
  }
  const synth = window.speechSynthesis;
  const token = (sequenceToken += 1);
  try {
    synth.cancel();
  } catch {
    // Ignore.
  }
  const queue = items.map((item) => ({
    text: cleanText(item.text),
    lang: item.lang || 'ru-RU',
    rate: clampRate(item.rate ?? rate),
    pauseMs: Number.isFinite(item.pauseMs) ? item.pauseMs : pauseMs
  })).filter((item) => item.text);
  if (!queue.length) return false;

  let index = 0;
  let missingVoiceWarned = false;
  const speakNext = () => {
    if (token !== sequenceToken || index >= queue.length) return;
    const item = queue[index];
    index += 1;
    let utterance;
    try {
      utterance = new SpeechSynthesisUtterance(item.text);
    } catch {
      notifier('Audio could not play here. Use the transliteration as a guide.');
      return;
    }
    const voice = findVoice(item.lang);
    if (!voice && !missingVoiceWarned) {
      missingVoiceWarned = true;
      notifier(`No offline speech voice was found for ${item.lang}. Other items still play.`);
    }
    utterance.lang = item.lang;
    utterance.rate = item.rate;
    utterance.pitch = 1;
    if (voice) utterance.voice = voice;
    utterance.onend = () => {
      if (token !== sequenceToken) return;
      window.setTimeout(speakNext, item.pauseMs);
    };
    utterance.onerror = () => {
      if (token !== sequenceToken) return;
      window.setTimeout(speakNext, item.pauseMs);
    };
    try {
      synth.speak(utterance);
    } catch {
      speakNext();
    }
  };
  speakNext();
  return true;
}
