// Web Audio API Synthesizer — crisp, zero-dependency audio feedback for Barcode Gate & POS

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, startOffset: number, duration: number, type: OscillatorType = 'sine', volume = 0.2) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(volume, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration);
}

export function playSound(kind: 'success' | 'warning' | 'error' | 'click') {
  try {
    if (kind === 'success') {
      playTone(660, 0, 0.12, 'sine', 0.22);
      playTone(990, 0.11, 0.22, 'sine', 0.22);
    } else if (kind === 'warning') {
      playTone(540, 0, 0.14, 'triangle', 0.24);
      playTone(540, 0.18, 0.18, 'triangle', 0.24);
    } else if (kind === 'error') {
      playTone(220, 0, 0.22, 'sawtooth', 0.2);
      playTone(170, 0.22, 0.3, 'sawtooth', 0.22);
    } else if (kind === 'click') {
      playTone(880, 0, 0.05, 'sine', 0.1);
    }
  } catch {
    // Ignore audio playback errors
  }
}
