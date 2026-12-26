// Every picture, model and map has the hash of its content in the address: a changed file is fetched again, an unchanged one is kept for ever.
import H from './assets.gen.js';
export const used = new Set();
// how much this device can carry; lite: 0 everything, 1 and 2 after a start that the device did not survive
export const dev = { lite: 0, fell: 0 };
export const A = p => { const u = '/city/' + p + '?h=' + (H[p] || '0'); used.add(u); return u; };
// is this file part of the game?
export const has = p => p in H;
