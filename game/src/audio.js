/**
 * Offline WebAudio cozy sound effects synthesizer.
 */

export function createAudioEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) {
        try {
          ctx = new AudioCtor();
        } catch {
          ctx = null;
        }
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, endFreq, duration, type = 'triangle', gainPeak = 0.08) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playEvent(kind) {
    if (muted) return;
    if (kind === 'till') playTone(165, 92, 0.11, 'triangle', 0.09);
    else if (kind === 'water') playTone(420, 620, 0.16, 'sine', 0.06);
    else if (kind === 'plant') playTone(320, 440, 0.1, 'sine', 0.06);
    else if (kind === 'harvest') {
      playTone(523, 659, 0.14, 'triangle', 0.09);
      setTimeout(() => playTone(784, 987, 0.16, 'sine', 0.07), 55);
    } else if (kind === 'sell' || kind === 'upgrade') {
      playTone(659, 880, 0.12, 'triangle', 0.08);
      setTimeout(() => playTone(987, 1318, 0.18, 'sine', 0.08), 70);
    } else if (kind === 'newday') {
      playTone(392, 523, 0.24, 'sine', 0.07);
    } else if (kind === 'feed') {
      playTone(440, 587, 0.12, 'sine', 0.06);
    }
  }

  return {
    playEvent,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
