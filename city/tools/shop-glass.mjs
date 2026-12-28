// The glass of the shop fronts, drawn by hand instead of guessed from the brightness: clean edges, no "worms" on the stone.
// SHARP=<path of sharp> node tools/shop-glass.mjs     coordinates in a picture of 1000 x 250
import { createRequire } from 'node:module'; const sharp = createRequire(import.meta.url)(process.env.SHARP || 'sharp');
import { readFile, writeFile } from 'node:fs/promises';
const r = (x0, y0, x1, y1, a = 232) => `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="rgb(${a},${a},${a})"/>`, arch = (x0, y0, x1, y1, a = 232) => { const m = (x0 + x1) / 2, k = (x1 - x0) / 2; return `<path d="M${x0} ${y1}V${y0 + k * .62}A${k} ${k * .62} 0 0 1 ${x1} ${y0 + k * .62}V${y1}Z" fill="rgb(${a},${a},${a})"/>`; };
const M = {
  g_lobby: [[32, 230], [276, 478], [522, 724], [772, 976]].map(([a, b]) => r(a, 57, b, 239)).join(''),
  g_neo: [[214, 306], [372, 466], [532, 626], [694, 786]].map(([a, b]) => arch(a, 86, b, 207)).join(''),
  g_shopeu: [0, 249, 499, 749].map(o => r(o + 34, 91, o + 104, 195) + r(o + 156, 91, o + 219, 195) + r(o + 111, 116, o + 144, 194)).join(''),
  g_shopas: [[33, 230], [277, 474], [525, 723], [775, 972]].map(([a, b]) => r(a, 102, b, 244, 204)).join(''),
  g_entry: [[42, 87], [164, 211], [415, 461], [539, 586], [789, 836], [914, 961]].map(([a, b]) => r(a, 62, a + (b - a) * .47, 156, 214) + r(a + (b - a) * .53, 62, b, 156, 214)).join('') + r(291, 62, 334, 86, 214) + r(666, 62, 709, 86, 214),
};
for (const k in M) { if (process.argv[2] && process.argv[2] !== k) continue; const f = new URL('../tex/f/' + k + '.webp', import.meta.url), src = await readFile(f), m = await sharp(src).metadata(), rgb = await sharp(src).removeAlpha().raw().toBuffer(), a = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${m.width}" height="${m.height}" viewBox="0 0 1000 250" preserveAspectRatio="none"><rect width="1000" height="250" fill="rgb(128,128,128)"/>${M[k]}</svg>`)).resize(m.width, m.height, { fit: 'fill' }).greyscale().extractChannel(0).raw().toBuffer(), o = Buffer.alloc(m.width * m.height * 4); for (let i = 0; i < a.length; i++) { o[i * 4] = rgb[i * 3]; o[i * 4 + 1] = rgb[i * 3 + 1]; o[i * 4 + 2] = rgb[i * 3 + 2]; o[i * 4 + 3] = a[i]; } await writeFile(f, await sharp(o, { raw: { width: m.width, height: m.height, channels: 4 } }).webp({ quality: 86, alphaQuality: 92, effort: 5, exact: true }).toBuffer()); console.log(k, m.width, m.height); }
