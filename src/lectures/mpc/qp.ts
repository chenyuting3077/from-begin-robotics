/** A small QP solver: min ½ zᵀHz + fᵀz subject to Gz ≤ h, where each row of G touches two neighbouring unknowns. Usage: solve(H, f, rows) */

/** One row of G: a[0] z[i] + a[1] z[i + 1] ≤ b. */
export interface Row { i: number; a: [number, number]; b: number }

/** Cholesky factor of a symmetric positive definite matrix, in place below the diagonal. */
function factor(M: number[][]) {
  const n = M.length;
  for (let j = 0; j < n; j++) {
    let d = M[j][j];
    for (let k = 0; k < j; k++) d -= M[j][k] * M[j][k];
    M[j][j] = Math.sqrt(Math.max(d, 1e-14));
    for (let i = j + 1; i < n; i++) {
      let s = M[i][j];
      for (let k = 0; k < j; k++) s -= M[i][k] * M[j][k];
      M[i][j] = s / M[j][j];
    }
  }
}

function back(M: number[][], r: number[]) {
  const n = r.length, y = [...r];
  for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) y[i] -= M[i][k] * y[k]; y[i] /= M[i][i]; }
  for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) y[i] -= M[k][i] * y[k]; y[i] /= M[i][i]; }
  return y;
}

/** Primal-dual interior-point method with Mehrotra's corrector. The limits here can always be met, so it always returns a z. */
export function solve(H: number[][], f: number[], rows: Row[], start?: number[]): number[] {
  const m = rows.length, Gz = (z: number[]) => rows.map(({ i, a }) => a[0] * z[i] + a[1] * z[i + 1]);
  let z = start ?? (() => { const M = H.map(r => [...r]); factor(M); return back(M, f.map(v => -v)); })();
  let s = Gz(z).map((v, r) => Math.max(rows[r].b - v, 1e-2)), l = s.map(() => 1);
  for (let it = 0; it < 60; it++) {
    const gz = Gz(z), rd = H.map((row, i) => row.reduce((sum, v, j) => sum + v * z[j], f[i])), rp = gz.map((v, r) => v + s[r] - rows[r].b);
    rows.forEach(({ i, a }, r) => { rd[i] += a[0] * l[r]; rd[i + 1] += a[1] * l[r]; });
    const mu = m ? s.reduce((sum, v, r) => sum + v * l[r], 0) / m : 0;
    if (mu < 1e-10 && Math.max(...rd.map(Math.abs)) < 1e-9 && Math.max(0, ...rp.map(Math.abs)) < 1e-9) break;
    const M = H.map(r => [...r]);
    rows.forEach(({ i, a }, r) => { const w = l[r] / s[r]; M[i][i] += w * a[0] * a[0]; M[i][i + 1] += w * a[0] * a[1]; M[i + 1][i] += w * a[0] * a[1]; M[i + 1][i + 1] += w * a[1] * a[1]; });
    factor(M);
    const direction = (rc: number[]) => {
      const rhs = rd.map(v => -v);
      rows.forEach(({ i, a }, r) => { const v = (rc[r] + l[r] * rp[r]) / s[r]; rhs[i] -= a[0] * v; rhs[i + 1] -= a[1] * v; });
      const dz = back(M, rhs), gd = Gz(dz), ds = rp.map((v, r) => -v - gd[r]), dl = rc.map((v, r) => (v - l[r] * ds[r]) / s[r]);
      return { dz, ds, dl };
    };
    const most = (ds: number[], dl: number[]) => {
      let alpha = 1;
      ds.forEach((d, r) => { if (d < 0) alpha = Math.min(alpha, -s[r] / d); });
      dl.forEach((d, r) => { if (d < 0) alpha = Math.min(alpha, -l[r] / d); });
      return alpha;
    };
    const guess = direction(s.map((v, r) => -v * l[r])), ga = most(guess.ds, guess.dl);
    const muGuess = m ? s.reduce((sum, v, r) => sum + (v + ga * guess.ds[r]) * (l[r] + ga * guess.dl[r]), 0) / m : 0, sigma = mu > 0 ? (muGuess / mu) ** 3 : 0;
    const { dz, ds, dl } = direction(s.map((v, r) => -v * l[r] - guess.ds[r] * guess.dl[r] + sigma * mu)), alpha = Math.min(1, 0.99 * most(ds, dl));
    z = z.map((v, i) => v + alpha * dz[i]); s = s.map((v, r) => v + alpha * ds[r]); l = l.map((v, r) => v + alpha * dl[r]);
  }
  return z;
}
