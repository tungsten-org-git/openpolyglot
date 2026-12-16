// Web Audio feedback tones. Synthetic sounds need no audio files and work offline.
// Every call fails safely when the API is missing or blocked.
let context = null;

function getContext() {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  if (!context) {
    try {
      context = new AudioCtor();
    } catch {
      return null;
    }
  }
  if (context.state === 'suspended') {
    try {
      context.resume();
    } catch {
      // Ignore: resume is best-effort until the next user gesture.
    }
  }
  return context;
}

/** Call once after the first user gesture so mobile browsers unlock audio. */
export function initAudio() {
  getContext();
}

const PATTERNS = {
  click: [{ freq: 660, start: 0, dur: 0.05, type: 'sine', gain: 0.035 }],
  correct: [
    { freq: 523.25, start: 0, dur: 0.12, type: 'sine', gain: 0.07 },
    { freq: 783.99, start: 0.09, dur: 0.18, type: 'sine', gain: 0.07 }
  ],
  wrong: [
    { freq: 196, start: 0, dur: 0.16, type: 'triangle', gain: 0.07 },
    { freq: 146.83, start: 0.12, dur: 0.22, type: 'triangle', gain: 0.06 }
  ],
  reveal: [{ freq: 440, start: 0, dur: 0.1, type: 'sine', gain: 0.045 }],
  success: [
    { freq: 523.25, start: 0, dur: 0.12, type: 'sine', gain: 0.065 },
    { freq: 659.25, start: 0.1, dur: 0.12, type: 'sine', gain: 0.065 },
    { freq: 783.99, start: 0.2, dur: 0.24, type: 'sine', gain: 0.07 }
  ]
};

/**
 * Play a short synthetic cue. Returns true when the tone was scheduled.
 * kind: 'click' | 'correct' | 'wrong' | 'reveal' | 'success'
 */
export function playTone(kind = 'click', enabled = true) {
  if (!enabled) return false;
  const audio = getContext();
  if (!audio) return false;
  const pattern = PATTERNS[kind] || PATTERNS.click;
  try {
    const now = audio.currentTime + 0.01;
    for (const note of pattern) {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = note.type;
      oscillator.frequency.setValueAtTime(note.freq, now + note.start);
      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(note.gain, now + note.start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start(now + note.start);
      oscillator.stop(now + note.start + note.dur + 0.03);
    }
    return true;
  } catch {
    return false;
  }
}

/** Shortcut used by skill trainers: pass the settings object from the store. */
export function feedbackTone(settings, kind) {
  return playTone(kind, Boolean(settings?.tones && settings?.sound));
}
