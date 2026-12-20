// Domino chain: each one starts when the one before reaches it, falls under its own weight
// (bigger ones fall slower), and can never pass through the next: it leans on it instead.
// Ported from the prototype unchanged; only wrapped so each film instance owns its own state.

import { cl } from './geometry';

export interface DominoChain {
  /** The chain runs from tau 0 to DEND, when the last domino lands. */
  DEND: number;
  /** Lean of each domino in radians, written by dominoes() and sent to the solids shader as ang[10]. */
  dAng: Float32Array;
  /** Solves every domino's lean at time tau and returns how many have fallen (0 to 10). */
  dominoes(tau: number): number;
}

/** DOM: the dominoes from the geometry, left to right, as [x, height]. */
export function createDominoChain(DOM: readonly (readonly [number, number])[]): DominoChain {
  const DT = DOM.map((d) => .12 * d[1]), DH = DOM.map((d, i) => d[0] + DT[i]), DD = DOM.map((d, i) => Math.pow(1.5, i / 2)), DS = [0];
  for (let i = 1; i < 10; i++) DS.push(DS[i - 1] + DD[i - 1] * Math.sqrt(Math.asin(.5) / (Math.PI / 2)));
  const DEND = DS[9] + DD[9], dAng = new Float32Array(10);
  function dominoes(tau: number): number {
    for (let i = 9; i >= 0; i--) {
      const u = cl((tau - DS[i]) / DD[i]); let a = Math.PI / 2 * u * u;
      if (i < 9) { const tn = dAng[i + 1], c = Math.cos(tn), sn = Math.sin(tn), h = DOM[i][1], pen = (th: number) => (DH[i] + h * Math.sin(th) - DH[i + 1]) * c - h * Math.cos(th) * sn + DT[i + 1];
        if (pen(a) > 0) { let lo = 0, hi = a; for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if (pen(m) > 0) hi = m; else lo = m; } a = lo; } }
      dAng[i] = a;
    }
    let n = 0; for (let i = 1; i < 10; i++) if (tau >= DS[i]) n++; if (tau >= DEND) n++; return n;
  }
  return { DEND, dAng, dominoes };
}
