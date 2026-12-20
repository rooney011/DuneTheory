// Geometry for all seven acts, ported from the prototype with the same numbers and the same order.
// Order matters: the threads are drawn blended, in buffer order.
//
// Each thread segment is tagged with a "kind" (which act reveals it) and a colour:
//   kind 0: I, the two Lorenz trajectories     kind 1: IV, the futures
//   kind 2: I, the lead-in thread              kind 3: always shown (ground, monolith bases)
//   kind 4: III, the binary tree               kind 5: V, the loop
//   kind 6: VI, dead ends and the gold thread  kind 7: VII, fraying and the written thread

export type Vec3 = [number, number, number];
/** A point. Loop points carry a fourth value: the time at which they are drawn. */
type Pt = readonly number[];

/** Smoothstep. */
export const ss = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Clamp to 0..1. */
export const cl = (x: number): number => Math.min(1, Math.max(0, x));
/** Seeded random numbers (mulberry32), so every run draws the same film. */
export const rng = (s: number) => (): number => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export const NF = 220, GROUND = -2.6, OX = 70, LEN = 12, JX = OX + LEN * .66;
export const S0: Vec3 = [.1, -.5, .1];
export const LSTEPS = 3600;
export const RR = 6.5;
export const J0: Vec3 = [104, GROUND + .2, 0];
export const GX = 120, GL = 36;

/** VI: the Golden Path. */
export const gold = (s: number): Vec3 => { const e = ss(0, .2, s) * (1 - ss(.75, 1, s)); return [GX + GL * s, Math.sin(s * 9) * .5 * e, Math.cos(s * 7 + 1) * .6 * e]; };

interface Thread { a: number; R: number; f1: number; f2: number; p1: number; p2: number }

// IV: futures that pass through one point
const fut = (th: Thread, s: number): Vec3 => {
  const fan = ss(0, .28, s), g = s <= .66 ? 1 - ss(.22, .66, s) : .1 * ss(.66, 1, s);
  return [OX + LEN * s, (Math.cos(th.a) * th.R + (Math.sin(th.f1 * s * 6 + th.p1) * .35 + Math.sin(th.f2 * s * 13 + th.p2) * .15) * 1.1) * fan * g, (Math.sin(th.a) * th.R + (Math.cos(th.f1 * s * 5 + th.p2) * .35 + Math.sin(th.f2 * s * 11 + th.p1) * .15) * 1.1) * fan * g];
};
const mk = (r: () => number): Thread => ({ a: r() * 6.283, R: .3 + 1.9 * Math.sqrt(r()), f1: 1 + r() * 2, f2: 1 + r() * 2, p1: r() * 6.28, p2: r() * 6.28 });

export interface Geometry {
  /** Thread vertices: 6 per segment, 12 floats each (p0 xyz, p1 xyz, corner xy, t0 t1, kind colour). */
  vb: Float32Array;
  /** Number of thread segments. */
  nseg: number;
  /** Solid vertices: 6 floats each (x y z, shade, hinge x, domino index or -1 for the monolith). */
  mesh: number[];
  /** The ten dominoes, left to right: [x, height]. */
  dom: [number, number][];
  /** I: distance between the two Lorenz trajectories at each step. */
  gaps: number[];
  /** V: the loop's points as [x, y, z, time]. */
  loopPts: number[][];
  /** VI: the time at which each dead end ends, sorted. */
  ends: number[];
}

export function buildGeometry(): Geometry {
  const segs: number[] = [];
  const seg = (a: Pt, b: Pt, t0: number, t1: number, kind: number, col: number) => segs.push(a[0], a[1], a[2], b[0], b[1], b[2], t0, t1, kind, col);

  // I: two Lorenz trajectories, and the thread that leads to them
  const gaps: number[] = [];
  {
    const A = [1, 1, 20], B = [1.001, 1, 20], f = (s: number[]) => { const dt = .005, dx = 10 * (s[1] - s[0]), dy = s[0] * (28 - s[2]) - s[1], dz = s[0] * s[1] - 8 / 3 * s[2]; s[0] += dx * dt; s[1] += dy * dt; s[2] += dz * dt; };
    const w = (s: number[]): Vec3 => [s[0] / 10, (s[2] - 25) / 10, s[1] / 10];
    let pa = w(A), pb = w(B);
    for (let i = 0; i < LSTEPS; i++) { f(A); f(A); f(B); f(B); const na = w(A), nb = w(B); seg(pa, na, i / LSTEPS, (i + 1) / LSTEPS, 0, 0); seg(pb, nb, i / LSTEPS, (i + 1) / LSTEPS, 0, 1); pa = na; pb = nb; gaps.push(Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2])); }
    for (let i = 0; i < 70; i++) seg([-42 + i * .6, S0[1], S0[2]], [-42 + (i + 1) * .6 + (i === 69 ? .1 : 0), S0[1], S0[2]], i / 70, (i + 1) / 70, 2, 0);
  }
  // III: a binary tree, seven choices deep
  {
    const grow = (p: Vec3, l: number): void => { if (l > 7) return; for (const sg of l ? [-1, 1] : [0]) { const m = 1.25 * Math.pow(.7, l - 1) * sg; let q = p; for (let k = 1; k <= 8; k++) { const u = k / 8, o = m * ss(0, 1, u), n: Vec3 = [p[0] + 1.5 * u, p[1] + (l % 2 ? o : 0), p[2] + (l % 2 ? 0 : o)]; seg(q, n, (l + (k - 1) / 8) / 8, (l + u) / 8, 4, 0); q = n; } grow(q, l + 1); } };
    grow([46, 0, 0], 0);
  }
  // IV: futures that pass through one point
  {
    const r = rng(4);
    for (let i = 0; i < NF; i++) { const th = mk(r); let p = fut(th, 0); for (let k = 0; k < 110; k++) { const s1 = (k + 1) / 110, q = fut(th, s1); seg(p, q, k / 110, s1, 1, s1 > .662 ? 1 : 0); p = q; } }
    seg([OX, GROUND, 0], [OX, GROUND + .18, 0], 0, 0, 3, 0); seg([OX, GROUND + .18, 0], [OX, 0, 0], 0, 0, 3, 2);
  }
  // V: a thread that returns to its own beginning
  const loopPts: number[][] = [];
  {
    for (let i = 0; i <= 30; i++) loopPts.push([88 + 16 * i / 30, J0[1], 0, .16 * i / 30]);
    [0, .5, -.5].forEach((yaw, k) => { for (let i = 1; i <= 160; i++) { const a = i / 160 * 6.2832; loopPts.push([J0[0] + RR * Math.sin(a) * Math.cos(yaw), J0[1] + RR * (1 - Math.cos(a)), RR * Math.sin(a) * Math.sin(yaw), .16 + .28 * (k + i / 160)]); } });
    for (let i = 1; i < loopPts.length; i++) seg(loopPts[i - 1], loopPts[i], loopPts[i - 1][3], loopPts[i][3], 5, 0);
    seg([J0[0], GROUND, 0], [J0[0], GROUND + .18, 0], 0, 0, 3, 0);
  }
  // VI and VII: one path through a field of dead ends, then nothing
  const ends: number[] = [];
  {
    const r = rng(9);
    for (let i = 0; i < 170; i++) { const th = mk(r), se = .1 + .5 * r(); th.R *= 1.25; ends.push(se);
      const P = (s: number): Vec3 => { const f = ss(0, .22, s); return [GX + GL * s, (Math.cos(th.a) * th.R + Math.sin(th.f1 * s * 9 + th.p1) * .4) * f, (Math.sin(th.a) * th.R + Math.cos(th.f2 * s * 8 + th.p2) * .4) * f]; };
      let p = P(0); const n = Math.ceil(se * 110); for (let k = 1; k <= n; k++) { const s1 = se * k / n, q = P(s1); seg(p, q, se * (k - 1) / n, s1, 6, 0); p = q; }
      seg([p[0], p[1] - .08, p[2]], [p[0], p[1] + .08, p[2]], se, se, 6, 0); }
    ends.sort((a, b) => a - b);
    let p = gold(0); for (let k = 1; k <= 240; k++) { const q = gold(k / 240); seg(p, q, (k - 1) / 240, k / 240, 6, 3); p = q; }
    seg([GX + GL, -.25, 0], [GX + GL, .25, 0], 1, 1, 6, 3);
  }
  // VII: the oracle's sight frays into nothing; one new thread is written
  {
    const r = rng(21), E: Vec3 = [GX + GL, 0, 0];
    for (let i = 0; i < 110; i++) { const a = r() * 6.283, R = .6 + 3.4 * Math.sqrt(r()), L = 5 + 6 * r(), f = 1 + r() * 3, ph = r() * 6.28; let p: Pt = E;
      for (let k = 1; k <= 24; k++) { const u = k / 24, q: Vec3 = [E[0] + L * u, (Math.cos(a) * R + Math.sin(f * u * 4 + ph) * .3) * ss(0, 1, u), (Math.sin(a) * R + Math.cos(f * u * 3 + ph) * .3) * ss(0, 1, u)]; seg(p, q, .5 * (k - 1) / 24, .5 * u, 7, 4); p = q; } }
    let p: Pt = E; for (let k = 1; k <= 200; k++) { const u = k / 200, q: Vec3 = [E[0] + 26 * u, Math.sin(u * 5) * .35 * ss(0, .3, u), Math.sin(u * 3.1 + 1) * .5 * ss(0, .3, u)]; seg(p, q, (k - 1) / 200, u, 7, 0); p = q; }
  }
  // ground
  for (let x = -14; x <= 158; x += 2) for (let z = -16; z < 16; z += 4) seg([x, GROUND, z], [x, GROUND, z + 4], 0, 0, 3, 2);
  for (let z = -16; z <= 16; z += 2) for (let x = -14; x < 158; x += 3) seg([x, GROUND, z], [Math.min(158, x + 3), GROUND, z], 0, 0, 3, 2);

  // Expand every segment into a quad (two triangles); the vertex shader widens it on screen.
  const NSEG = segs.length / 10, vb = new Float32Array(NSEG * 6 * 12), CN = [0, -1, 1, -1, 1, 1, 0, -1, 1, 1, 0, 1];
  for (let i = 0, o = 0; i < NSEG; i++) for (let c = 0; c < 6; c++) { const b = i * 10; vb[o++] = segs[b]; vb[o++] = segs[b + 1]; vb[o++] = segs[b + 2]; vb[o++] = segs[b + 3]; vb[o++] = segs[b + 4]; vb[o++] = segs[b + 5]; vb[o++] = CN[c * 2]; vb[o++] = CN[c * 2 + 1]; vb[o++] = segs[b + 6]; vb[o++] = segs[b + 7]; vb[o++] = segs[b + 8]; vb[o++] = segs[b + 9]; }

  // solids: the monolith, and II's ten dominoes, each 1.5 times the last
  const mesh: number[] = [], DOM: [number, number][] = [];
  {
    const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, hx: number, id: number) => { const q = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, sh: number) => { for (const v of [a, b, c, a, c, d]) mesh.push(v[0], v[1], v[2], sh, hx, id); };
      const P = (i: number): Vec3 => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0];
      q(P(0), P(2), P(6), P(4), .8); q(P(1), P(5), P(7), P(3), 1.25); q(P(0), P(4), P(5), P(1), .6); q(P(2), P(3), P(7), P(6), 1.5); q(P(0), P(1), P(3), P(2), 1); q(P(4), P(6), P(7), P(5), 1); };
    const a = .15, x0 = JX - .14, x1 = JX + .14;
    box(x0, GROUND, -2.2, x1, 15, -a, 0, -1); box(x0, GROUND, a, x1, 15, 2.2, 0, -1); box(x0, GROUND, -a, x1, -a, a, 0, -1); box(x0, a, -a, x1, 15, a, 0, -1);
    let x = 18; for (let i = 0; i < 10; i++) { const h = .2 * Math.pow(1.5, i), t = .12 * h; DOM.push([x, h]); box(x, GROUND, -.25 * h, x + t, GROUND + h, .25 * h, x + t, i); x += t + .5 * h; }
  }

  return { vb, nseg: NSEG, mesh, dom: DOM, gaps, loopPts, ends };
}
