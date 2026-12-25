// Pictures for the rooms of /city/: carpets, fabrics, window views (made for AM Network), woods and stone (Poly Haven, CC0). usage: node inside-tex.mjs <folder with the originals> <city/tex/in>
import sharp from 'sharp'; import fs from 'fs'; import path from 'path';
const [, , SRC, OUT, ...only] = process.argv; fs.mkdirSync(OUT, { recursive: true }); const want = n => !only.length || only.includes(n), save = async (n, im, q) => { const f = path.join(OUT, n + '.webp'); await im.webp({ quality: q, alphaQuality: 80 }).toFile(f); console.log(n, (fs.statSync(f).size >> 10) + ' KB'); };
const open = f => sharp(path.join(SRC, f)), part = async (f, x0, y0, x1, y1) => { const m = await open(f).metadata(); return open(f).extract({ left: Math.round(m.width * x0), top: Math.round(m.height * y0), width: Math.round(m.width * (x1 - x0)), height: Math.round(m.height * (y1 - y0)) }); };
if (want('carpet')) await save('carpet', (await part('carpet.jpeg', .006, .008, .993, .992)).resize(1120, 840, { fit: 'fill' }), 62);
if (want('rug')) await save('rug', (await part('rug.jpeg', .014, .018, .986, .982)).resize(960, 720, { fit: 'fill' }), 60);
if (want('suzani')) await save('suzani', (await part('suzani.jpeg', .008, .01, .992, .99)).resize(800, 600, { fit: 'fill' }), 70);
if (want('velvet')) await save('velvet', open('velvet.jpeg').resize(512, 512), 70);
// the half of the pattern without round pairs, and its mirror: a square tile without seams
if (want('ikat')) { const a = await (await part('adras.jpeg', 0, .47, 1, 1)).resize(512, 256, { fit: 'fill' }).png().toBuffer(), b = await sharp(a).flip().png().toBuffer(); await save('ikat', sharp({ create: { width: 512, height: 512, channels: 3, background: '#a22' } }).composite([{ input: a, top: 0, left: 0 }, { input: b, top: 256, left: 0 }]), 72); }
if (want('cotton')) await save('cotton', open('cotton.jpeg').resize(448, 448), 74);
for (const v of ['tj', 'eu', 'hot', 'gar']) if (want('v_' + v)) await save('v_' + v, open('v_' + v + '.jpeg').resize(1024, 576, { fit: 'cover' }), 66);
if (want('wood')) await save('wood', open('ph_wood_table_001.jpg').resize(448, 448), 70); if (want('parq')) await save('parq', open('ph_herringbone_parquet.jpg').resize(640, 640), 66); if (want('lam')) await save('lam', open('ph_laminate_floor_02.jpg').resize(640, 640), 68);
if (want('stone')) await save('stone', (await part('ph_terrazzo_tiles.jpg', .14, .14, .37, .37)).resize(320, 320).modulate({ saturation: .18, brightness: 1.5 }).linear(1.05, 34), 62);
// bread: the green round it becomes transparent
const cut = async (im, f) => { const { data, info } = await im.ensureAlpha().raw().toBuffer({ resolveWithObject: true }); for (let i = 0; i < data.length; i += 4) f(data, i); return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }); };
if (want('non')) await save('non', (await cut((await part('non.png', .085, .085, .915, .955)), (d, i) => { const g = d[i + 1] - Math.max(d[i], d[i + 2]); if (g > 18) { d[i + 3] = Math.max(0, 255 - (g - 18) * 5); d[i + 1] = Math.max(d[i], d[i + 2]); } })).resize(384, 384, { fit: 'fill' }), 78);
// one wall panel of an airliner with its window; the glass is transparent
if (want('panel')) { const f = path.join(SRC, 'in_seat.png'); if (fs.existsSync(f)) { const m = await sharp(f).metadata(), k = m.width / 2212, im = sharp(f).extract({ left: Math.round(352 * k), top: Math.round(20 * k), width: Math.round(1500 * k), height: Math.round(1620 * k) }).resize(480, 518, { fit: 'fill' }); await save('panel', await cut(im, (d, i) => { const g = d[i + 1] - Math.max(d[i], d[i + 2]); if (g > 24) { d[i + 3] = Math.max(0, 255 - (g - 24) * 4); d[i + 1] = Math.max(d[i], d[i + 2]); } }), 80); } }
