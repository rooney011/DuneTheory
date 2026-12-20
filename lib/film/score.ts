// The score: synthesised live with Web Audio, driven by the same numbers as the picture.
// Ported from the prototype's initAudio() unchanged.

import { cl } from './geometry';

/** What the engine feeds the score every frame. */
export interface ScoreFrame {
  /** Frame timestamp in ms. */
  ts: number;
  /** Smoothed film position, 0..1. */
  p: number;
  /** I: separation of the two Lorenz trajectories. */
  gap: number;
  /** II: dominoes fallen. */
  fallen: number;
  /** III: choices made. */
  ch: number;
  /** IV: reveal of the futures, 0..1. */
  s: number;
  /** VI: dead ends reached. */
  en: number;
  /** Timecode in whole seconds. */
  sec: number;
  /** V and VII reveals, 0..1. */
  r5: number;
  r7: number;
  /** V: height of the loop's drawing point, 0..1. */
  lh: number;
  /** V: completed loops, 0..3. */
  laps: number;
  /** Whether the film moved this frame. */
  moving: boolean;
}

export interface Score {
  ac: AudioContext;
  master: GainNode;
  update(v: ScoreFrame): void;
}

/** Builds the instruments, silent until master is raised. Returns null when Web Audio is unavailable. */
export function createScore(): Score | null {
  const AC = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!AC) return null;
  const ac = new AC(), now = () => ac.currentTime, G = (v: number, to: AudioNode) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
  const master = G(0, comp), dry = G(1, master), rv = ac.createConvolver(), wet = G(.45, master); rv.connect(wet);
  { const n = ac.sampleRate * 3.5, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); } rv.buffer = b; }
  const bus = G(1, dry); bus.connect(rv);
  const osc = (type: OscillatorType, f: number, to: AudioNode, det?: number) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.connect(to); o.start(); return o; };
  const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); { const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160; lp.Q.value = .7; const drone = G(.2, bus); lp.connect(drone);
  osc('sawtooth', 36.71, lp); osc('sawtooth', 73.42, lp, 7); osc('sawtooth', 73.42, lp, -8); const fifth = G(.3, lp); osc('sawtooth', 110, fifth, 4);
  const sub = G(.22, bus); osc('sine', 36.71, sub);
  const pad = G(.5, bus); for (const [f, r] of [[146.83, .05], [220, .08], [293.66, .033]]) { const g = G(.02, pad), l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = r; lg.gain.value = .016; l.connect(lg); lg.connect(g.gain); l.start(); osc('sine', f, g); }
  // I: a pair of tones that drift apart as the two trajectories separate (the first stays put)
  const pairG = G(0, bus); osc('sine', 293.66, pairG); const pB = osc('sine', 293.66, pairG);
  const parts = [2, 3, 4, 5, 6, 7, 8].map((h) => { const g = G(0, bus); osc('sine', 73.42 * h, g); return g; });
  const loopG = G(0, bus), loopO = osc('triangle', 146.83, loopG);
  const goldG = G(0, bus); osc('sine', 440, goldG); const g2 = G(.5, goldG); osc('sine', 659.25, g2);
  const selfG = G(0, bus); osc('sine', 293.66, selfG); const s2 = G(.35, selfG); osc('sine', 587.33, s2);
  const T = (param: AudioParam, v: number, tc?: number) => param.setTargetAtTime(v, now(), tc || .25);
  const click = (gain: number, f: number) => { const src = ac.createBufferSource(); src.buffer = nb; const fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = 4; const g = G(0, bus); src.connect(fl); fl.connect(g); g.gain.setValueAtTime(gain, now()); g.gain.exponentialRampToValueAtTime(.0001, now() + .07); src.start(now(), Math.random()); src.stop(now() + .1); };
  const thud = (i: number) => { const o = ac.createOscillator(), g = G(0, bus), t = now(), f = 95 - i * 5; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(28, t + .6 + i * .06); g.gain.setValueAtTime(.18 + i * .06, t); g.gain.exponentialRampToValueAtTime(.0001, t + .9 + i * .15); o.connect(g); o.start(t); o.stop(t + 2.6); click(.1 + i * .03, 180); };
  const braam = () => { const t = now(), f = ac.createBiquadFilter(), g = G(0, bus); f.type = 'lowpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(1500, t + .5); f.frequency.exponentialRampToValueAtTime(220, t + 4.5); f.connect(g);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + .08); g.gain.exponentialRampToValueAtTime(.0001, t + 5.5);
    for (const [fr, d] of [[73.42, 0], [73.42, 11], [73.42, -13], [55, 5], [146.83, -6]]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = d; o.connect(f); o.start(t); o.stop(t + 6); } };
  const bell = (f: number) => { const o = ac.createOscillator(), g = G(0, bus), t = now(); o.frequency.value = f; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.0001, t + 3); o.connect(g); o.start(t); o.stop(t + 3.2); };
  let last: ScoreFrame | null = null, nextPulse = 0;
  return { ac, master,
    update(v) {
      const act = v.p < .05 ? 0 : v.p < .205 ? 1 : v.p < .345 ? 2 : v.p < .47 ? 3 : v.p < .65 ? 4 : v.p < .77 ? 5 : v.p < .905 ? 6 : 7;
      const tense = act === 4 ? cl(v.s / .66) * (v.s < .66 ? 1 : .2) : act === 1 ? cl(Math.log10(v.gap / .001) / 4.5) * .6 : act === 6 ? .4 : .15;
      T(lp.frequency, 150 + 900 * tense, .4); T(drone.gain, act === 7 ? .2 - .16 * v.r7 : act === 0 ? .12 : .2, .6); T(sub.gain, act === 7 ? .05 : .22, .6); T(pad.gain, act === 7 ? .25 : .5 + .5 * tense, .8);
      T(pairG.gain, act === 1 ? .055 : 0, .5); T(pB.frequency, 293.66 * (1 + .06 * cl(Math.log10(Math.max(v.gap, .001) / .001) / 4.6)), .08);
      parts.forEach((g, k) => T(g.gain, act === 3 && v.ch > k ? .05 / (1 + k * .35) : 0, .35));
      T(loopG.gain, act === 5 && v.r5 > 0 && v.r5 < 1 ? .09 : 0, .3); T(loopO.frequency, 146.83 * Math.pow(2, cl(v.lh)), .06);
      T(goldG.gain, act === 6 ? .008 + .05 * v.en / 170 : act === 7 ? .05 * (1 - v.r7) * (1 - v.r7) : 0, .5);
      T(selfG.gain, act === 7 ? .075 * v.r7 : 0, .5);
      if (last) {
        if (v.fallen > last.fallen) thud(v.fallen - 1);
        if (v.s >= .66 && last.s < .66 && last.s > .5) braam();
        if (v.laps > last.laps && v.laps > 0) bell([293.66, 369.99, 440][v.laps - 1] || 440);
        if (v.en > last.en && v.ts > nextPulse) { click(.035, 2600); nextPulse = v.ts + 90; }
        if (v.ch > last.ch) click(.06, 1200);
        if (v.sec !== last.sec) click(.022, 5200);
      }
      if (act === 4 && v.s > .05 && v.s < .66 && v.moving && v.ts > nextPulse) { click(.09, 900); nextPulse = v.ts + 620 - 480 * cl(v.s / .66); }
      last = v;
    } };
}
