// Half-metre road and pavement heights for wheels and feet. Bodies of
// water use the separate land-use map and collision checks in roads.js.
import { along } from './lines.js';
export const UP = .075;
export class Level {
  constructor(r) { this.r = r; this.n = Math.ceil(r * 4); this.a = new Uint8Array(this.n * this.n); }
  put(x, z, v) { const i = Math.floor((x + this.r) * 2), j = Math.floor((z + this.r) * 2); if (i >= 0 && j >= 0 && i < this.n && j < this.n) this.a[j * this.n + i] = v; }
  at(x, z) { const i = Math.floor((x + this.r) * 2), j = Math.floor((z + this.r) * 2); return i >= 0 && j >= 0 && i < this.n && j < this.n ? this.a[j * this.n + i] : 0; }
  // a band beside a path: from a to b metres to the side g
  band(P, g, a, b, v) { along(P, .4, 0, (x, z, ux, uz) => { for (let o = a; o <= b; o += .4) this.put(x - uz * g * o, z + ux * g * o, v); }); }
  // metres above the asphalt
  h(x, z) { return this.at(x, z) === 1 ? UP : 0; }
}
