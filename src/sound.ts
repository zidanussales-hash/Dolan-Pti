/* Efek suara sederhana memakai Web Audio (tanpa file audio). */

let enabled = true;
let ctx: AudioContext | null = null;

export function setSoundEnabled(v: boolean): void {
  enabled = v;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.15): void {
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function ready(): boolean {
  if (!enabled) return false;
  try {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return true;
  } catch {
    return false;
  }
}

export const sfx = {
  click: () => ready() && tone(660, 0, 0.08, "triangle"),
  play: () => {
    if (!ready()) return;
    tone(523, 0, 0.12, "triangle");
    tone(659, 0.1, 0.12, "triangle");
    tone(784, 0.2, 0.2, "triangle");
  },
  correct: () => {
    if (!ready()) return;
    tone(660, 0, 0.12, "triangle");
    tone(880, 0.1, 0.2, "triangle");
  },
  wrong: () => {
    if (!ready()) return;
    tone(220, 0, 0.25, "sawtooth", 0.1);
    tone(165, 0.15, 0.3, "sawtooth", 0.1);
  },
};