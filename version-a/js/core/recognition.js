// Speech recognition wrapper with explicit capability checks and graceful failure.
// On browsers or networks where recognition is unavailable, callers fall back to
// the offline phonetic self-check shown in the Speaking trainer.
import { stripStress } from './utils.js';

export function getRecognitionCtor() {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isRecognitionSupported() {
  return Boolean(getRecognitionCtor());
}

export function isOnline() {
  return typeof navigator === 'undefined' ? true : navigator.onLine !== false;
}

/** Normalise text for comparison: no stress marks, case, ё/е or punctuation. */
export function normalizeSpeech(text = '') {
  return stripStress(String(text ?? ''))
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a, b) {
  const rows = a.length + 1;
  const cols = b.length + 1;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let previous = new Array(cols);
  let current = new Array(cols);
  for (let j = 0; j < cols; j += 1) previous[j] = j;
  for (let i = 1; i < rows; i += 1) {
    current[0] = i;
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
    }
    [previous, current] = [current, previous];
  }
  return previous[cols - 1];
}

/** 0–100 similarity between what the browser heard and the target text. */
export function speechSimilarity(transcript, target) {
  const heard = normalizeSpeech(transcript);
  const want = normalizeSpeech(target);
  if (!want || !heard) return 0;
  if (heard === want) return 100;
  const distance = levenshtein(heard, want);
  const longest = Math.max(heard.length, want.length);
  return Math.max(0, Math.min(100, Math.round((1 - distance / longest) * 100)));
}

const ERROR_MESSAGES = {
  'not-allowed': 'Microphone permission was denied. Allow the microphone in your browser, or use the offline self-check.',
  'service-not-allowed': 'Speech recognition is blocked on this page. Use the offline self-check instead.',
  'audio-capture': 'No microphone was found. You can still use the offline self-check.',
  'no-speech': 'No speech was detected. Tap the microphone and speak a little louder.',
  network: 'Speech recognition needs a network connection in this browser. Use the offline self-check below.',
  aborted: ''
};

/**
 * Start one recognition attempt. Returns a controller { stop, abort } or null
 * when recognition cannot start (the reason arrives through onError).
 */
export function startRecognition({ lang = 'ru-RU', onResult, onError, onEnd, onInterim } = {}) {
  const Ctor = getRecognitionCtor();
  if (!Ctor) {
    onError?.({ code: 'unsupported', message: 'This browser does not support speech recognition. The offline phonetic self-check works everywhere.' });
    return null;
  }
  if (!isOnline()) {
    onError?.({ code: 'offline', message: ERROR_MESSAGES.network });
    return null;
  }

  let recognition;
  try {
    recognition = new Ctor();
  } catch {
    onError?.({ code: 'unsupported', message: 'Speech recognition could not be created in this browser. Use the offline self-check.' });
    return null;
  }

  recognition.lang = lang;
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 3;

  let finished = false;
  let lastFinal = '';

  recognition.onresult = (event) => {
    let interim = '';
    let finalText = '';
    for (let i = 0; i < event.results.length; i += 1) {
      const result = event.results[i];
      const text = result[0]?.transcript || '';
      if (result.isFinal) finalText += `${text} `;
      else interim += text;
    }
    onInterim?.(interim.trim());
    const trimmed = finalText.trim();
    if (trimmed && trimmed !== lastFinal) {
      lastFinal = trimmed;
      onResult?.(trimmed, { interim: interim.trim() });
    }
  };

  recognition.onerror = (event) => {
    const raw = event.error || 'error';
    const code = ['not-allowed', 'service-not-allowed', 'audio-capture', 'no-speech', 'network', 'aborted'].includes(raw) ? raw : 'error';
    const message = ERROR_MESSAGES[raw] || 'Speech recognition could not finish. Try again or use the offline self-check.';
    if (message) onError?.({ code, message, raw });
  };

  recognition.onend = () => {
    if (finished) return;
    finished = true;
    onEnd?.();
  };

  try {
    recognition.start();
  } catch {
    onError?.({ code: 'error', message: 'Speech recognition could not start. Tap the microphone again.' });
    return null;
  }

  return {
    stop() {
      try {
        recognition.stop();
      } catch {
        // Already stopped.
      }
    },
    abort() {
      finished = true;
      try {
        recognition.abort();
      } catch {
        // Already stopped.
      }
    }
  };
}
