// The film engine: WebGL setup, camera, the per-frame loop, and scroll, play, sound and notes handling.
// Ported from the prototype's <script> with the same numbers and logic. Everything that changes per
// frame lives in this closure and is written straight to the DOM; nothing here goes through React.

import { ACT_NAMES, UI, type TagKey } from '@/content/acts';
import { createDominoChain } from './dominoes';
import { buildGeometry, cl, gold, ss, GL, GROUND, GX, J0, JX, LSTEPS, NF, OX, RR, S0, type Vec3 } from './geometry';
import { createScore, type Score } from './score';
import { BACKGROUND, LINES, SOLIDS, type ShaderSource } from './shaders';

// ---- camera ----
const persp = (fy: number, a: number, n: number, f: number, sx: number, sy: number) => { const t = 1 / Math.tan(fy / 2), m = new Float32Array(16); m[8] = -sx; m[9] = -sy; m[0] = t / a; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m; };
const look = (e: number[], c: number[]) => { let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]], l = Math.hypot(...z); z = z.map((v) => v / l); let x = [z[2], 0, -z[0]]; l = Math.hypot(...x); x = x.map((v) => v / l); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1]); };
const mul = (a: Float32Array, b: Float32Array) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };

/** Camera positions along the film: [scroll position 0..1, camera position, look-at target]. */
const KEYS: readonly (readonly [number, Vec3, Vec3])[] = [
  [0, [-10, .2, 6.5], [-4, -.4, 0]], [.05, [-1.5, .4, 8], [0, -.2, 0]], [.12, [5.5, 1.6, 5], [0, 0, 0]], [.195, [7, 2.6, -2.5], [0, 0, 0]],
  [.225, [17.45, -2.42, .95], [18.4, -2.47, 0]], [.29, [22, -1.3, 14], [23.5, -.4, 0]], [.335, [37, -1.6, 13], [29, .6, 0]],
  [.365, [44, .3, 4.5], [47, 0, 0]], [.455, [61, 1.6, 9], [53.5, 0, 0]],
  [.49, [67.2, -1.9, 5.5], [71.5, -.6, 0]], [.555, [72, 1.4, 10], [75.5, .4, 0]], [.6, [84, -1.9, -6], [80.5, 1.4, 2]], [.64, [62, 3, 14], [77, .6, 0]],
  [.665, [93, -1.7, 7], [100, -2, 0]], [.705, [109.5, -2.2, 6.5], [104, 4, 0]], [.76, [104, 3, 25], [104, 3.8, 0]],
  [.79, [117, .8, 6], [122, 0, 0]], [.87, [137, 3, 11], [134, 0, 0]], [.92, [151.5, .8, 6], [156.5, 0, 0]], [.96, [158, 1.2, 8], [162, 0, 0]], [1, [170, 1.4, 9], [175, 0, 0]]
];
function camera(p: number): [number[], number[]] {
  let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = ss(a[0], b[0], p), L = (u: readonly number[], v: readonly number[]) => u.map((x, k) => x + (v[k] - x) * t);
  return [L(a[1], b[1]), L(a[2], b[2])];
}

// ---- timing ----
/** Each act's name shows in the top bar until the film reaches its threshold. Names are in content/acts.ts. */
const ACT_ENDS = [.05, .205, .345, .47, .65, .77, .905, 2];
const ACTS = ACT_ENDS.map((end, i) => [end, ACT_NAMES[i]] as const);
/** When each card is shown: (from, to), exclusive. Keys are element ids, in page order. */
const CARDS: Record<string, readonly [number, number]> = { title: [-1, .03], c1: [.06, .2], c2: [.237, .338], c3: [.368, .458], c4: [.493, .637], c5: [.668, .765], c6: [.795, .9], c7: [.915, .988], end: [.994, 2] };
/** When each thread label is shown. */
const WIN: Record<TagKey, readonly [number, number]> = { s: [.022, .047], split: [.08, .18], d0: [.212, .232], d5: [.25, .275], d9: [.285, .312], paul: [.475, .53], war: [.56, .64], plant: [.668, .69], fulfil: [.752, .775], gold: [.84, .9], siona: [.928, .985] };
/** Where "Watch this act" jumps to, per notes tab. */
const STARTS = [0, .06, .225, .36, .48, .655, .78, .915];
/** Film length in seconds when played. */
const RUN = 240;

interface Program { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }

/** Starts the film on the canvas and wires up the page's controls. Returns a function that stops it. */
export function startFilm(cv: HTMLCanvasElement): () => void {
  const ctx = cv.getContext('webgl', { antialias: true, alpha: false });
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = <T extends Element = HTMLElement>(id: string): T => { const el = document.getElementById(id); if (!el) throw new Error('Film: missing #' + id); return el as unknown as T; };

  if (!ctx) {
    const msg = document.createElement('p');
    msg.setAttribute('style', 'position:fixed;top:50%;left:0;right:0;text-align:center;z-index:5');
    msg.textContent = UI.noWebGL;
    document.body.append(msg);
    return () => msg.remove();
  }
  const gl = ctx;

  const { vb, nseg: NSEG, mesh, dom: DOM, gaps, loopPts, ends } = buildGeometry();
  const { DEND, dAng, dominoes } = createDominoChain(DOM);
  const g5 = gold(.5);
  /** Where each thread label is pinned, in world space. */
  const AT: Record<TagKey, readonly number[]> = { s: [-3.2, S0[1], S0[2]], split: [1.2, 1.9, 0], d0: [18.02, GROUND + .2, 0], d5: [DOM[5][0], GROUND + DOM[5][1], 0], d9: [DOM[9][0], GROUND + DOM[9][1], 0], paul: [OX, GROUND + .18, 0], war: [JX, 6.5, 0], plant: [J0[0], J0[1], 0], fulfil: [J0[0], J0[1], 0], gold: g5, siona: [GX + GL, .25, 0] };

  // ---- WebGL setup ----
  const prog = ({ vs, fs, attrs }: ShaderSource): Program => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, 'precision highp float;' + fs]] as const) { const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(String(gl.getShaderInfoLog(sh))); gl.attachShader(p, sh); } attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); const u: Program['u'] = {}; for (let i = 0, c = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < c; i++) { const n = gl.getActiveUniform(p, i)!.name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const PL = prog(LINES), PM = prog(SOLIDS), PB = prog(BACKGROUND);
  const bufL = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufL); gl.bufferData(gl.ARRAY_BUFFER, vb, gl.STATIC_DRAW);
  const bufM = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufM); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh), gl.STATIC_DRAW);
  const bufQ = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  // ---- sound and play ----
  let A: Score | null = null, sndOn = false;
  function setSound(on: boolean) { if (on && !A) A = createScore(); if (!A) return; sndOn = on; if (on) A.ac.resume(); A.master.gain.setTargetAtTime(on ? .85 : 0, A.ac.currentTime, .4); $('snd').setAttribute('aria-pressed', String(on)); $('slab').textContent = on ? UI.soundOn : UI.soundOff; }
  let soundTouched = false, prevP = 0, playing = false, playPos = 0, lastTs = 0;
  function setPlay(on: boolean) { playing = on; $('play').setAttribute('aria-pressed', String(on)); $('plab').textContent = on ? UI.pause : UI.play; $<SVGPathElement>('pico').setAttribute('d', on ? 'M1 1H4.5V13H1ZM7.5 1H11V13H7.5Z' : 'M1 1L11 7L1 13Z'); }
  let W = 0, H = 0, D = 1, pS = -1, mx = 0, my = 0;
  const tags = Array.from(document.querySelectorAll<HTMLElement>('.tag'));
  const fade = (el: HTMLElement, on: boolean) => { el.style.opacity = on ? '1' : '0'; };
  const set = (id: string, v: string) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };

  // ---- the frame loop ----
  let raf = 0;
  function frame(ts: number) {
    raf = requestAnimationFrame(frame);
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (w !== W || h !== H) { W = w; H = h; D = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(w * D); cv.height = Math.round(h * D); }
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (playing) { playPos += max / RUN * Math.min(.1, (ts - lastTs) / 1000); if (playPos >= max) { playPos = max; setPlay(false); } window.scrollTo(0, playPos); }
    lastTs = ts;
    const p = max > 0 ? cl((playing ? playPos : window.scrollY) / max) : 0;
    pS = pS < 0 || reduce.matches ? p : pS + (p - pS) * .075;
    const [e, c] = camera(pS), sway = reduce.matches ? 0 : 1;
    e[1] += -my * .2 + Math.sin(ts / 4200) * .04 * sway; e[2] += mx * .4 + Math.cos(ts / 5300) * .05 * sway;
    const wide = W / H > 1.15, PV = mul(persp(.62, W / H, .05, 300, wide ? .3 : 0, wide ? 0 : .3), look(e, c));
    const rev = new Float32Array(8);
    rev[0] = cl((pS - .055) / .135); rev[1] = cl((pS - .48) / .125); rev[2] = cl(pS / .03); rev[3] = 2; rev[4] = cl((pS - .36) / .09); rev[5] = cl((pS - .652) / .1); rev[7] = cl((pS - .915) / .08);
    rev[6] = pS < .9 ? cl((pS - .78) / .12) * .72 : .72 + cl((pS - .9) / .05) * .28;
    const fallen = dominoes(cl((pS - .228) / .1) * DEND);

    gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.useProgram(PB.p); gl.bindBuffer(gl.ARRAY_BUFFER, bufQ); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i);
    const hp = [e[0] + (c[0] - e[0]) * 1e3, GROUND, e[2] + (c[2] - e[2]) * 1e3], hw = PV[3] * hp[0] + PV[7] * hp[1] + PV[11] * hp[2] + PV[15], hy = (PV[1] * hp[0] + PV[5] * hp[1] + PV[9] * hp[2] + PV[13]) / hw;
    gl.uniform2f(PB.u.res, W, H); gl.uniform1f(PB.u.tm, reduce.matches ? 0 : ts % 1000); gl.uniform1f(PB.u.hz, hy * .5 + .5);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthMask(true);
    gl.useProgram(PM.p); gl.bindBuffer(gl.ARRAY_BUFFER, bufM); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
    gl.uniformMatrix4fv(PM.u.PV, false, PV); gl.uniform1f(PM.u.show, pS > .2 && pS < .35 ? 1 : 0); gl.uniform1fv(PM.u['ang[0]'], dAng);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 6);

    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.useProgram(PL.p); gl.bindBuffer(gl.ARRAY_BUFFER, bufL);
    [[3, 0], [3, 12], [2, 24], [2, 32], [2, 40]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); });
    gl.uniformMatrix4fv(PL.u.PV, false, PV); gl.uniform2f(PL.u.res, cv.width, cv.height); gl.uniform1f(PL.u.wd, 1.5 * D); gl.uniform1fv(PL.u['rev[0]'], rev);
    gl.drawArrays(gl.TRIANGLES, 0, NSEG * 6);

    let any = false; for (const k in CARDS) { const on = pS > CARDS[k][0] && pS < CARDS[k][1]; fade($(k), on); $(k).style.pointerEvents = on ? 'auto' : 'none'; if (on && k[0] === 'c') any = true; } fade($('scrim'), any);
    set('actname', ACTS.find((a) => pS < a[0])![1]);
    $('head').style.left = (pS * 100) + '%';
    const sec = Math.round(pS * RUN); set('tc', String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'));
    const gi = Math.min(LSTEPS - 1, Math.floor(rev[0] * (LSTEPS - 1))), g = rev[0] > 0 ? gaps[gi] : .001;
    set('d1t', (gi * .01).toFixed(2)); set('d1g', g < 10 ? g.toFixed(3) : g.toFixed(1));
    set('d2n', fallen + ' OF 10');
    const ch = Math.min(7, Math.floor(rev[4] * 8)); set('d3c', String(ch)); set('d3f', String(1 << ch));
    const s = rev[1], wd = 2 * 2.6 * ss(0, .28, s) * (s <= .66 ? 1 - ss(.22, .66, s) : .1 * ss(.66, 1, s));
    set('d4w', wd.toFixed(2)); set('d4p', (s >= .66 ? NF : 0) + ' OF ' + NF);
    let li = 0; while (li < loopPts.length - 1 && loopPts[li + 1][3] <= rev[5]) li++;
    const lp = loopPts[li]; set('d5d', Math.hypot(lp[0] - J0[0], lp[1] - J0[1], lp[2]).toFixed(2)); set('d5s', Math.max(0, Math.min(3, Math.floor((rev[5] - .16) / .28 + 1e-6))) + ' OF 3');
    set('d7w', (rev[7] * 26).toFixed(2));
    let en = 0; while (en < ends.length && ends[en] <= rev[6]) en++; set('d6e', String(en)); set('d6a', String(171 - en));
    if (A && sndOn) A.update({ ts, p: pS, gap: g, fallen, ch, s, en, sec, r5: rev[5], r7: rev[7], lh: (lp[1] - J0[1]) / (2 * RR), laps: Math.max(0, Math.min(3, Math.floor((rev[5] - .16) / .28 + 1e-6))), moving: Math.abs(pS - prevP) > 1e-5 });
    prevP = pS;
    for (const t of tags) {
      const at = t.dataset.at as TagKey, q = AT[at], wn = WIN[at], cw = PV[3] * q[0] + PV[7] * q[1] + PV[11] * q[2] + PV[15];
      const x = (PV[0] * q[0] + PV[4] * q[1] + PV[8] * q[2] + PV[12]) / cw, y = (PV[1] * q[0] + PV[5] * q[1] + PV[9] * q[2] + PV[13]) / cw;
      fade(t, cw > .1 && pS > wn[0] && pS < wn[1]);
      t.style.transform = 'translate(' + ((x * .5 + .5) * W).toFixed(1) + 'px,' + ((.5 - y * .5) * H).toFixed(1) + 'px) translateY(-100%)';
    }
  }

  // ---- controls ----
  const listeners = new AbortController(), opt = { signal: listeners.signal };
  window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = e.clientX / window.innerWidth - .5; my = e.clientY / window.innerHeight - .5; } }, opt);
  $('play').addEventListener('click', () => { const max = document.documentElement.scrollHeight - window.innerHeight; if (!playing) { playPos = window.scrollY >= max - 2 ? 0 : window.scrollY; lastTs = performance.now(); if (!soundTouched) { soundTouched = true; setSound(true); } } setPlay(!playing); }, opt);
  $('snd').addEventListener('click', () => { soundTouched = true; setSound(!sndOn); }, opt);
  for (const ev of ['wheel', 'touchstart']) window.addEventListener(ev, () => { if (playing) setPlay(false); }, { passive: true, signal: listeners.signal });
  window.addEventListener('keydown', (e) => { if (playing && /^(Arrow|Page|Home|End)/.test(e.key)) setPlay(false); }, opt);

  // ---- notes panel ----
  const notes = $('notes'); let nAct = 0;
  const showNotes = (k: number) => { nAct = k; for (const sec of notes.querySelectorAll<HTMLElement>('section')) sec.hidden = Number(sec.dataset.n) !== k; for (const b of notes.querySelectorAll<HTMLElement>('[data-tab]')) b.setAttribute('aria-pressed', String(Number(b.dataset.tab) === k)); $('ngo').hidden = k === 0; notes.hidden = false; notes.scrollTop = 0; if (playing) setPlay(false); };
  $('nopen').addEventListener('click', () => { if (!notes.hidden) { notes.hidden = true; return; } showNotes(Math.max(0, ACTS.findIndex((a) => pS < a[0]))); }, opt);
  // A card's "Read the notes" toggles: pressed again while its act's notes are showing, it closes them.
  for (const b of document.querySelectorAll<HTMLElement>('[data-open]')) b.addEventListener('click', () => { const k = Number(b.dataset.open); if (!notes.hidden && nAct === k) { notes.hidden = true; return; } showNotes(k); }, opt);
  for (const b of notes.querySelectorAll<HTMLElement>('[data-tab]')) b.addEventListener('click', () => showNotes(Number(b.dataset.tab)), opt);
  $('nclose').addEventListener('click', () => { notes.hidden = true; $('nopen').focus(); }, opt);
  notes.addEventListener('keydown', (e) => { if (e.key === 'Escape') { notes.hidden = true; $('nopen').focus(); } }, opt);
  $('ngo').addEventListener('click', () => { const max = document.documentElement.scrollHeight - window.innerHeight; notes.hidden = true; window.scrollTo(0, max * (STARTS[nAct] + .012)); }, opt);

  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    listeners.abort();
    if (A) A.ac.close().catch(() => {});
    for (const P of [PL, PM, PB]) { for (const sh of gl.getAttachedShaders(P.p) ?? []) gl.deleteShader(sh); gl.deleteProgram(P.p); }
    for (const b of [bufL, bufM, bufQ]) gl.deleteBuffer(b);
  };
}
