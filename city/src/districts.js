// Builder only. The original valley origin and river are shared with old saves.
import { T, RIVER, riverD, height, step, isWater } from './land.js';
import { GRID, OFFSET, coords, districts } from './sim.js';

export const extent = GRID * T / 2;
export const colors = { home: '#7ce0a0', market: '#70ceff', work: '#ffb16d' };

// Roads, lots and the picking plane all meet at y=0. Continue the carved
// river bed across that plane, then ease into the existing mountain mesh.
export function valley(x, z) {
  const edge = Math.max(Math.abs(x), Math.abs(z));
  if (edge >= extent + 150) return height(x, z);
  const bed = -5.2 * (1 - step(RIVER - 5, RIVER + 6, riverD(x, z)));
  if (edge <= extent + 24) return bed;
  return bed + step(extent + 24, extent + 150, edge) * (height(x, z) - bed);
}

// Draw once when the map opens. No extra scene, rendering loop or asset.
export function drawDistricts(canvas, s) {
  const g = canvas.getContext('2d'), k = 5;
  canvas.width = canvas.height = GRID * k;
  g.scale(k, k);
  g.fillStyle = '#35654a'; g.fillRect(0, 0, GRID, GRID);
  g.fillStyle = '#377da9';
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    if (isWater(i - OFFSET, j - OFFSET)) g.fillRect(i, j, 1, 1);
  }
  for (const layer of [s.tiles, s.zones || {}]) for (const id in layer) {
    const [i, j] = coords(id), t = layer[id].t;
    g.fillStyle = colors[t] || (t === 'road' ? '#182b23' : '#fff0bf');
    g.fillRect(i + OFFSET, j + OFFSET, 1, 1);
  }
  for (const d of districts) {
    if (d.level <= s.level) continue;
    g.fillStyle = 'rgba(7,24,17,.68)';
    g.fillRect(d.x + OFFSET, d.z + OFFSET, d.endX - d.x, d.endZ - d.z);
  }
}
