// Every picture, model and map has the hash of its content in the address: a changed file is fetched again, an unchanged one is kept for ever.
import H from './assets.gen.js';
export const used = new Set();
export const A = p => { const u = '/city/' + p + '?h=' + (H[p] || '0'); used.add(u); return u; };
// is this file part of the game?
export const has = p => p in H;
