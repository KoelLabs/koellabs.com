// SPDX-License-Identifier: Apache-2.0
// モデルが共有する計算。行列積がほとんどなので、使える環境では WebAssembly の SIMD で行う。
export const f16 = (dv, o, n) => { const r = new Float32Array(n); for (let i = 0; i < n; i++) { const x = dv.getUint16(o + i * 2, true), e = x >> 10 & 31, f = x & 1023; r[i] = (x >> 15 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * f / 1024); } return r; };
export const rn = (x, d) => { const o = new Float32Array(x.length); for (let i = 0; i < x.length; i += d) { let s = 0; for (let j = 0; j < d; j++) s += x[i + j] ** 2; s = 1 / Math.sqrt(s / d + 1.2e-7); for (let j = 0; j < d; j++) o[i + j] = x[i + j] * s; } return o; };
export const matmul = (a, n, k, b, m) => { const o = new Float32Array(n * m); for (let i = 0; i < n; i++) for (let j = 0, p = i * m; j < k; j++) { const x = a[i * k + j]; if (x) for (let l = 0, q = j * m; l < m; l++) o[p + l] += x * b[q + l]; } return o; };
// 4の倍数の行列だけを扱う小さな SIMD の部品 (wasm/matmul.wat)。使えない環境では上の matmul で計算する
const code = (() => { try { return new WebAssembly.Module(Uint8Array.from(atob('AGFzbQEAAAABCgFgBn9/f39/fwADAgEABQMBAAEHCgIBbQIAAm1tAAAK3gIB2wIEB38BewF/BHsgBUECdCEOAkADQCADRQ0BIAJBACAO/AsAIAEhCSAEIQYDQCAA/QAEACENIAkgDmohCiAKIA5qIQsgCyAOaiEMIA39UwRAIA0gDf0NAAECAwABAgMAAQIDAAECAyEPIA0gDf0NBAUGBwQFBgcEBQYHBAUGByEQIA0gDf0NCAkKCwgJCgsICQoLCAkKCyERIA0gDf0NDA0ODwwNDg8MDQ4PDA0ODyESIAIhCCAFIQcDQCAIIAj9AAQAIA8gCf0ABAD95gEgECAK/QAEAP3mAf3kASARIAv9AAQA/eYBIBIgDP0ABAD95gH95AH95AH95AH9CwQAIAhBEGohCCAJQRBqIQkgCkEQaiEKIAtBEGohCyAMQRBqIQwgB0EEayIHDQALBSAMIA5qIQwLIAwhCSAAQRBqIQAgBkEEayIGDQALIAIgDmohAiADQQFrIQMMAAsLCw=='), c => c.charCodeAt(0))); } catch { return null; } })();
const ROWS = 32, WIDE = 512;
/** 重み b [k, m] を掛ける関数 (a, n) → a × b を作る関数を返す。重みを置くメモリーは広げるだけなので、モデルごとに分け、モデルと一緒に解放されるようにする */
export function multiplier() {
  const plain = (b, k, m) => (a, n) => matmul(a, n, k, b, m);
  let simd; try { simd = new WebAssembly.Instance(code).exports; } catch { return plain; }
  let top = 0; const room = n => { const p = top, lack = (top += n * 4) - simd.m.buffer.byteLength; if (lack > 0) simd.m.grow(Math.ceil(lack / 65536)); return p; };
  const A = room(ROWS * WIDE), O = room(ROWS * WIDE), at = (p, n) => new Float32Array(simd.m.buffer, p, n);
  return (b, k, m) => {
    if (k % 4 || m % 4 || k > WIDE || m > WIDE) return plain(b, k, m);
    const B = room(k * m); at(B, k * m).set(b);
    return (a, n) => { const o = new Float32Array(n * m);
      for (let i = 0; i < n; i += ROWS) { const r = Math.min(ROWS, n - i); at(A, r * k).set(a.subarray(i * k, (i + r) * k)); simd.mm(A, B, O, r, k, m); o.set(at(O, r * m), i * m); }
      return o; };
  };
}
