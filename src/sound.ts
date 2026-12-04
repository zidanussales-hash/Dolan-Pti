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
  quizStart: () => {
    if (!ready()) return;
    tone(523, 0, 0.13, "sine", 0.12);
    tone(659, 0.1, 0.13, "triangle", 0.13);
    tone(784, 0.2, 0.18, "triangle", 0.14);
    tone(1047, 0.33, 0.24, "sine", 0.12);
  },
  play: () => {
    if (!ready()) return;
    tone(523, 0, 0.12, "triangle");
    tone(659, 0.1, 0.12, "triangle");
    tone(784, 0.2, 0.2, "triangle");
  },
  correct: () => {
    if (!ready()) return;
    tone(784, 0, 0.12, "sine", 0.14);
    tone(988, 0.09, 0.14, "triangle", 0.14);
    tone(1175, 0.19, 0.22, "sine", 0.12);
  },
  wrong: () => {
    if (!ready()) return;
    tone(330, 0, 0.14, "triangle", 0.09);
    tone(247, 0.12, 0.2, "sine", 0.08);
  },
  quizComplete: () => {
    if (!ready()) return;
    tone(659, 0, 0.15, "triangle", 0.12);
    tone(784, 0.12, 0.15, "triangle", 0.13);
    tone(988, 0.24, 0.15, "triangle", 0.14);
    tone(1319, 0.36, 0.34, "sine", 0.13);
  },
};
