// A 5 cm map of where you can walk, traced from every model between shin and head height.
export const CELL = 0.05, W = 300, D = 320, LOW = 0.16, HIGH = 1.75, BODY = 0.2;
export class WalkMap {
  constructor() { this.solid = new Uint8Array(W * D); }
  mark(x, z) { const i = Math.floor(x / CELL), j = Math.floor(z / CELL); if (i >= 0 && j >= 0 && i < W && j < D) this.solid[j * W + i] = 1; }
  add(geometry) {
    const p = geometry.attributes.position, a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0];
    for (let i = 0; i < p.count; i += 3) {
      [a, b, c].forEach((v, k) => { v[0] = p.getX(i + k); v[1] = p.getY(i + k); v[2] = p.getZ(i + k); });
      if (Math.max(a[1], b[1], c[1]) < LOW || Math.min(a[1], b[1], c[1]) > HIGH) continue;
      const span = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]));
      const n = Math.max(1, Math.ceil(span / (CELL * 0.8)));
      for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
        const s = u / n, t = v / n, r = 1 - s - t, y = a[1] * r + b[1] * s + c[1] * t;
        if (y >= LOW && y <= HIGH) this.mark(a[0] * r + b[0] * s + c[0] * t, a[2] * r + b[2] * s + c[2] * t);
      }
    }
  }
  free(x, z) {
    const r = Math.ceil(BODY / CELL), ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const dx = (ci + i + 0.5) * CELL - x, dz = (cj + j + 0.5) * CELL - z;
      if (dx * dx + dz * dz > BODY * BODY) continue;
      const a = ci + i, b = cj + j;
      if (a < 0 || b < 0 || a >= W || b >= D || this.solid[b * W + a]) return false;
    }
    return true;
  }
  // every spot you can reach on foot from one point
  reach(x, z) {
    const seen = new Uint8Array(W * D), todo = [[Math.floor(x / CELL), Math.floor(z / CELL)]];
    while (todo.length) {
      const [i, j] = todo.pop(), k = j * W + i;
      if (i < 0 || j < 0 || i >= W || j >= D || seen[k] || !this.free((i + 0.5) * CELL, (j + 0.5) * CELL)) continue;
      seen[k] = 1; todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
    return (px, pz) => !!seen[Math.floor(pz / CELL) * W + Math.floor(px / CELL)];
  }
}
