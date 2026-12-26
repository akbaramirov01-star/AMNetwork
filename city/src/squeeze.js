// Pictures take a quarter of the memory of the graphics chip: every 4 × 4 pixels become one block of 16 bytes, as in big games.
// The chip makes the blocks itself while the game loads (ETC2 on phones, BC3 on computers), so the files stay small webp pictures
// and no decoder is needed. Where a device knows neither format, everything stays as it was.
import * as THREE from 'three';
const { max, ceil, floor, log2, round } = Math;
const VS = '#version 300 es\nvoid main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }';
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uS; uniform ivec2 uSize, uOff; uniform int uLod, uFlip, uGam; out uvec4 o;
vec3 c[16]; float al[16];
uint sw(uint v) { return (v << 24) | ((v & 0xff00u) << 8) | ((v >> 8) & 0xff00u) | (v >> 24); }
void read(bool rows) { ivec2 b = (ivec2(gl_FragCoord.xy) - uOff) * 4; for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) { ivec2 p = min(b + ivec2(x, y), uSize - 1); if (uFlip > 0) p.y = uSize.y - 1 - p.y; vec4 t = texelFetch(uS, p, uLod); if (uGam > 0) t.rgb = mix(t.rgb * 12.92, 1.055 * pow(t.rgb, vec3(1. / 2.4)) - .055, step(.0031308, t.rgb)); t = floor(t * 255. + .5); int i = rows ? y * 4 + x : x * 4 + y; c[i] = t.rgb; al[i] = t.a; } }
`;
// ETC2 with its two old modes and the plane for soft gradients; EAC for the fourth channel
const ETC = HEAD + `
const float A[8] = float[8](2., 5., 9., 13., 18., 24., 33., 47.), B[8] = float[8](8., 17., 29., 42., 60., 80., 106., 183.);
const int M[48] = int[48](-3,-5,-7,-9,2,4,6,8, -2,-5,-7,-10,1,4,6,9, -1,-2,-3,-10,0,1,2,9, -3,-6,-9,-15,2,5,8,14, -4,-6,-8,-9,3,5,7,8, -2,-4,-8,-10,1,3,7,9); const int TN[6] = int[6](15, 11, 13, 0, 14, 10);
bool side(int i, int f) { return f == 0 ? i > 7 : (i & 3) > 1; }
float part(int f, bool k, vec3 q, out int tb) { float best = 1e12; tb = 0; for (int t = 0; t < 8; t++) { float e = 0., a = A[t], b = B[t], m = (a + b) * .5; for (int i = 0; i < 16; i++) if (side(i, f) == k) { vec3 d = c[i] - q; float g = (d.x + d.y + d.z) / 3., h = (abs(g) < m ? a : b) * (g < 0. ? -1. : 1.); d -= h; e += dot(d, d); } if (e < best) { best = e; tb = t; } } return best; }
uvec2 colour() {
  float best = 1e12; uvec2 r = uvec2(0u);
  for (int f = 0; f < 2; f++) {
    vec3 s0 = vec3(0.), s1 = vec3(0.); for (int i = 0; i < 16; i++) if (side(i, f)) s1 += c[i]; else s0 += c[i]; s0 /= 8.; s1 /= 8.;
    ivec3 a = ivec3(floor(s0 * 31. / 255. + .5)), b = ivec3(floor(s1 * 31. / 255. + .5)), d = b - a; bool df = all(greaterThanEqual(d, ivec3(-4))) && all(lessThanEqual(d, ivec3(3))); vec3 p, q; uint w;
    if (df) { p = vec3((a << 3) | (a >> 2)); q = vec3((b << 3) | (b >> 2)); uvec3 u = uvec3(a), v = uvec3(d & 7); w = (u.x << 27) | (v.x << 24) | (u.y << 19) | (v.y << 16) | (u.z << 11) | (v.z << 8) | 2u; }
    else { a = ivec3(floor(s0 / 17. + .5)); b = ivec3(floor(s1 / 17. + .5)); p = vec3(a * 17); q = vec3(b * 17); uvec3 u = uvec3(a), v = uvec3(b); w = (u.x << 28) | (v.x << 24) | (u.y << 20) | (v.y << 16) | (u.z << 12) | (v.z << 8); }
    int t0, t1; float e = part(f, false, p, t0) + part(f, true, q, t1); if (e >= best) continue; best = e; w |= (uint(t0) << 5) | (uint(t1) << 2) | uint(f); uint hi = 0u, lo = 0u;
    for (int i = 0; i < 16; i++) { bool k = side(i, f); int t = k ? t1 : t0; vec3 z = c[i] - (k ? q : p); float g = (z.x + z.y + z.z) / 3.; if (g < 0.) hi |= 1u << i; if (abs(g) >= (A[t] + B[t]) * .5) lo |= 1u << i; } r = uvec2(w, (hi << 16) | lo);
  }
  vec3 m = vec3(0.), sx = vec3(0.), sy = vec3(0.); for (int i = 0; i < 16; i++) { m += c[i]; sx += c[i] * (float(i >> 2) - 1.5); sy += c[i] * (float(i & 3) - 1.5); } m /= 16.; sx /= 20.; sy /= 20.;
  vec3 O = clamp(m - 1.5 * (sx + sy), 0., 255.), H = clamp(m + 2.5 * sx - 1.5 * sy, 0., 255.), V = clamp(m - 1.5 * sx + 2.5 * sy, 0., 255.), L = vec3(63., 127., 63.) / 255.; ivec3 qo = ivec3(floor(O * L + .5)), qh = ivec3(floor(H * L + .5)), qv = ivec3(floor(V * L + .5));
  #define EX(q) ivec3((q.x << 2) | (q.x >> 4), (q.y << 1) | (q.y >> 6), (q.z << 2) | (q.z >> 4))
  ivec3 eo = EX(qo), eh = EX(qh), ev = EX(qv); float e = 0.; for (int i = 0; i < 16; i++) { vec3 d = c[i] - vec3(clamp((i >> 2) * (eh - eo) + (i & 3) * (ev - eo) + 4 * eo + 2 >> 2, 0, 255)); e += dot(d, d); }
  if (e < best) {
    uvec3 a = uvec3(qo), h = uvec3(qh), v = uvec3(qv); uint w = (a.x << 25) | ((a.y >> 6) << 24) | ((a.y & 63u) << 17) | ((a.z >> 5) << 16) | (((a.z >> 3) & 3u) << 11) | ((a.z & 7u) << 7) | ((h.x >> 1) << 2) | 2u | (h.x & 1u);
    int dr = int((w >> 24) & 7u), dg = int((w >> 16) & 7u); if (dr > 3) dr -= 8; if (dg > 3) dg -= 8; if (int(a.x >> 2) + dr < 0) w |= 1u << 31; if (int((a.y & 63u) >> 2) + dg < 0) w |= 1u << 23; if (((a.z >> 3) & 3u) + ((a.z & 7u) >> 1) >= 4u) w |= 7u << 13; else w |= 1u << 10;
    r = uvec2(w, (h.y << 25) | (h.z << 19) | (v.x << 13) | (v.y << 6) | v.z);
  } return r;
}
uvec2 alpha() {
  float lo = 255., hi = 0.; for (int i = 0; i < 16; i++) { lo = min(lo, al[i]); hi = max(hi, al[i]); } int base = int(lo), mul = 1, tb = 2; if (hi - lo > .5) { float best = 1e12; for (int t = 0; t < 6; t++) { float a = float(M[t * 8 + 3]), b = float(M[t * 8 + 7]), k0 = (hi - lo) / (b - a); for (int j = 0; j < 2; j++) { float k = clamp(floor(k0) + float(j), 1., 15.), q = clamp(floor((lo + hi) * .5 - k * (a + b) * .5 + .5), 0., 255.), e = 0.; for (int i = 0; i < 16; i++) { float d = 1e9; for (int n = 0; n < 8; n++) d = min(d, abs(clamp(q + float(M[t * 8 + n]) * k, 0., 255.) - al[i])); e += d * d; } if (e < best) { best = e; base = int(q); mul = int(k); tb = t; } } } }
  uint h = 0u, l = 0u; for (int i = 0; i < 16; i++) { float d = 1e9; uint n = 4u; for (int k = 0; k < 8; k++) { float z = abs(clamp(float(base + M[tb * 8 + k] * mul), 0., 255.) - al[i]); if (z < d) { d = z; n = uint(k); } } int s = 45 - 3 * i; if (s >= 32) h |= n << (s - 32); else { l |= n << s; if (s > 29) h |= n >> (32 - s); } }
  return uvec2((uint(base) << 24) | (uint(mul) << 20) | (uint(TN[tb]) << 16) | h, l);
}
void main() { read(false); uvec2 a = alpha(), b = colour(); o = uvec4(sw(a.x), sw(a.y), sw(b.x), sw(b.y)); }`;
// BC3 (DXT5): two colours along the main direction of the block, corrected once
const BC3 = HEAD + `
uint p565(vec3 v) { uvec3 q = uvec3(floor(clamp(v, 0., 255.) * vec3(31., 63., 31.) / 255. + .5)); return (q.x << 11) | (q.y << 5) | q.z; } vec3 e565(uint v) { uvec3 q = uvec3(v >> 11, (v >> 5) & 63u, v & 31u); return vec3((q.x << 3) | (q.x >> 2), (q.y << 2) | (q.y >> 4), (q.z << 3) | (q.z >> 2)); }
uint pick(vec3 a, vec3 b, out float e) { vec3 P[4] = vec3[4](a, b, (a * 2. + b) / 3., (a + b * 2.) / 3.); uint r = 0u; e = 0.; for (int i = 0; i < 16; i++) { float d = 1e12; uint n = 0u; for (int k = 0; k < 4; k++) { vec3 z = c[i] - P[k]; float q = dot(z, z); if (q < d) { d = q; n = uint(k); } } e += d; r |= n << (2 * i); } return r; }
void main() {
  read(true); vec3 m = vec3(0.); for (int i = 0; i < 16; i++) m += c[i]; m /= 16.; vec3 x = vec3(0.), y = vec3(0.); for (int i = 0; i < 16; i++) { vec3 d = c[i] - m; x += d * d; y += vec3(d.x * d.y, d.x * d.z, d.y * d.z); } mat3 C = mat3(x.x, y.x, y.y, y.x, x.y, y.z, y.y, y.z, x.z); vec3 v = vec3(1., 1.01, .99); for (int i = 0; i < 5; i++) { v = C * v; float l = max(max(abs(v.x), abs(v.y)), abs(v.z)); if (l < 1e-4) { v = vec3(1.); break; } v /= l; } v = normalize(v); float lo = 1e9, hi = -1e9; for (int i = 0; i < 16; i++) { float d = dot(c[i] - m, v); lo = min(lo, d); hi = max(hi, d); }
  uint a = p565(m + v * hi), b = p565(m + v * lo); float e; uint id = pick(e565(a), e565(b), e); if (e > 0.) { float aa = 0., bb = 0., ab = 0.; vec3 ax = vec3(0.), bx = vec3(0.); for (int i = 0; i < 16; i++) { uint n = (id >> (2 * i)) & 3u; float w = n == 0u ? 1. : n == 1u ? 0. : n == 2u ? 2. / 3. : 1. / 3.; aa += w * w; bb += (1. - w) * (1. - w); ab += w * (1. - w); ax += c[i] * w; bx += c[i] * (1. - w); } float dt = aa * bb - ab * ab; if (abs(dt) > 1e-3) { uint a2 = p565((ax * bb - bx * ab) / dt), b2 = p565((bx * aa - ax * ab) / dt); float e2; uint i2 = pick(e565(a2), e565(b2), e2); if (e2 < e) { a = a2; b = b2; id = i2; } } }
  if (a < b) { uint t = a; a = b; b = t; id ^= 0x55555555u; } if (a == b) id = 0u;
  float l0 = 255., h0 = 0.; for (int i = 0; i < 16; i++) { l0 = min(l0, al[i]); h0 = max(h0, al[i]); } uint q0 = uint(h0), q1 = uint(l0), w0 = 0u, w1 = 0u; if (h0 - l0 > .5) for (int i = 0; i < 16; i++) { int s = int(floor((al[i] - l0) / (h0 - l0) * 7. + .5)); uint n = s == 7 ? 0u : s == 0 ? 1u : uint(8 - s); int p = 3 * i; if (p < 32) { w0 |= n << p; if (p > 29) w1 |= n >> (32 - p); } else w1 |= n << (p - 32); }
  o = uvec4(q0 | (q1 << 8) | (w0 << 16), (w0 >> 16) | (w1 << 16), a | (b << 16), id);
}`;
export class Squeezer {
  constructor(r) {
    this.r = r; const g = this.g = r.getContext(), e = g.getExtension('WEBGL_compressed_texture_etc'), s = g.getExtension('WEBGL_compressed_texture_s3tc'), q = g.getExtension('WEBGL_compressed_texture_s3tc_srgb'); this.f = e ? [e.COMPRESSED_RGBA8_ETC2_EAC, e.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC] : s && q ? [s.COMPRESSED_RGBA_S3TC_DXT5_EXT, q.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT] : null; this.etc = !!e; this.an = g.getExtension('EXT_texture_filter_anisotropic'); this.ok = false; if (!this.f || /[?&]sq=0/.test(location.search)) return;
    const P = g.createProgram(); for (const [t, c] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, e ? ETC : BC3]]) { const h = g.createShader(t); g.shaderSource(h, c); g.compileShader(h); g.attachShader(P, h); } g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) { console.warn('[squeeze]', g.getShaderInfoLog(g.getAttachedShaders(P)[1]) || g.getProgramInfoLog(P)); return; } this.p = P; this.u = Object.fromEntries(['uS', 'uSize', 'uOff', 'uLod', 'uFlip', 'uGam'].map(n => [n, g.getUniformLocation(P, n)])); this.fb = g.createFramebuffer(); this.vao = g.createVertexArray(); this.ok = true; try { this.ok = this.proof(); } catch (e) { this.ok = false; } if (!this.ok) console.warn('[squeeze] off'); r.resetState();
  }
  // a small picture there and back: a chip that makes mistakes here keeps the ordinary pictures
  proof() {
    const g = this.g, N = 64, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }), q = x.createLinearGradient(0, 0, N, N); q.addColorStop(0, '#203a6b'); q.addColorStop(.5, '#d8c08a'); q.addColorStop(1, '#5a1f14'); x.fillStyle = q; x.fillRect(0, 0, N, N); x.fillStyle = '#eef'; x.fillRect(10, 12, 13, 20); while (g.getError()); const t = this.make(N, N, 0, 0); t.fmt = this.f[0]; this.fill(t, N, N, c); if (g.getError()) return false; const P = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; uniform sampler2D uS; out vec4 o; void main() { o = texelFetch(uS, ivec2(gl_FragCoord.xy), 0); }']]) { const h = g.createShader(k); g.shaderSource(h, s); g.compileShader(h); g.attachShader(P, h); } g.linkProgram(P);
    const o = g.createTexture(), b = new Uint8Array(N * N * 4); g.bindTexture(g.TEXTURE_2D, o); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, N, N); g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, o, 0); g.useProgram(P); g.uniform1i(g.getUniformLocation(P, 'uS'), 0); g.bindTexture(g.TEXTURE_2D, t); g.viewport(0, 0, N, N); g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(0, 0, N, N, g.RGBA, g.UNSIGNED_BYTE, b); const d = x.getImageData(0, 0, N, N).data; let e = 0; for (let i = 0; i < d.length; i++) if (i % 4 < 3) e += (d[i] - b[i]) ** 2; const bad = g.getError(); g.deleteTexture(t); g.deleteTexture(o); g.deleteProgram(P); this.err = Math.sqrt(e / (N * N * 3)); return !bad && this.err < 12;
  }
  // may this picture be squeezed? computers want sizes that are powers of two, phones take every multiple of four
  fits(w, h) { return this.ok && w >= 64 && h >= 64 && !(w % 4) && !(h % 4) && (this.etc || !(w & w - 1) && !(h & h - 1)); }
  sizes(w, h) { const n = floor(log2(max(w, h))) + 1, L = []; let y = 0; for (let l = 0; l < n; l++) { const lw = max(1, w >> l), lh = max(1, h >> l), bw = ceil(lw / 4), bh = ceil(lh / 4); L.push({ lw, lh, bw, bh, x: l ? ceil(w / 4) : 0, y: l ? y : 0 }); if (l) y += bh; } return L; }
  // a new empty texture of the chip; n: how many layers (0: a plain picture)
  make(w, h, n, srgb, o = {}) { const g = this.g, T = n ? g.TEXTURE_2D_ARRAY : g.TEXTURE_2D, t = g.createTexture(), L = floor(log2(max(w, h))) + 1; g.activeTexture(g.TEXTURE0); g.bindTexture(T, t); n ? g.texStorage3D(T, L, this.f[srgb ? 1 : 0], w, h, n) : g.texStorage2D(T, L, this.f[srgb ? 1 : 0], w, h); const W = { [THREE.RepeatWrapping]: g.REPEAT, [THREE.MirroredRepeatWrapping]: g.MIRRORED_REPEAT, [THREE.ClampToEdgeWrapping]: g.CLAMP_TO_EDGE }; g.texParameteri(T, g.TEXTURE_WRAP_S, W[o.wrapS] || g.REPEAT); g.texParameteri(T, g.TEXTURE_WRAP_T, W[o.wrapT] || g.REPEAT); g.texParameteri(T, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(T, g.TEXTURE_MAG_FILTER, g.LINEAR); if (this.an) g.texParameterf(T, this.an.TEXTURE_MAX_ANISOTROPY_EXT, max(1, Math.min(o.anisotropy || 4, g.getParameter(this.an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))); return t; }
  // the picture becomes blocks and goes into the texture (or into one layer of it)
  fill(t, w, h, src, layer = -1, flip = 0) {
    const g = this.g, gam = t.fmt === this.f[1], L = this.sizes(w, h), aw = L[0].bw + ceil(L[0].bw / 2) + 1, ah = L[0].bh + 14; g.bindVertexArray(this.vao); g.disable(g.BLEND); g.disable(g.DEPTH_TEST); g.disable(g.SCISSOR_TEST); g.disable(g.CULL_FACE); g.disable(g.STENCIL_TEST); g.colorMask(true, true, true, true); g.activeTexture(g.TEXTURE0); g.bindBuffer(g.PIXEL_UNPACK_BUFFER, null); g.bindBuffer(g.PIXEL_PACK_BUFFER, null);
    if (this.sw !== w || this.sh !== h || this.gam !== gam) { this.gam = gam; if (this.st) g.deleteTexture(this.st); if (this.tt) g.deleteTexture(this.tt); this.st = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.st); g.texStorage2D(g.TEXTURE_2D, L.length, gam ? g.SRGB8_ALPHA8 : g.RGBA8, w, h); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST_MIPMAP_NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST); this.tt = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.tt); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32UI, aw, ah); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST); this.sw = w; this.sh = h; this.out = new Uint32Array(aw * ah * 4); }
    for (const [k, v] of [[g.UNPACK_FLIP_Y_WEBGL, 0], [g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0], [g.UNPACK_COLORSPACE_CONVERSION_WEBGL, 0], [g.UNPACK_ALIGNMENT, 4], [g.UNPACK_ROW_LENGTH, 0], [g.UNPACK_SKIP_ROWS, 0], [g.UNPACK_SKIP_PIXELS, 0], [g.PACK_ALIGNMENT, 4], [g.PACK_ROW_LENGTH, 0]]) g.pixelStorei(k, v);
    g.bindTexture(g.TEXTURE_2D, this.st); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, src); g.generateMipmap(g.TEXTURE_2D); g.useProgram(this.p); g.uniform1i(this.u.uS, 0); g.uniform1i(this.u.uFlip, flip); g.uniform1i(this.u.uGam, gam ? 1 : 0); g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.tt, 0); g.drawBuffers([g.COLOR_ATTACHMENT0]);
    L.forEach((l, i) => { g.viewport(l.x, l.y, l.bw, l.bh); g.enable(g.SCISSOR_TEST); g.scissor(l.x, l.y, l.bw, l.bh); g.uniform2i(this.u.uSize, l.lw, l.lh); g.uniform2i(this.u.uOff, l.x, l.y); g.uniform1i(this.u.uLod, i); g.drawArrays(g.TRIANGLES, 0, 3); }); g.disable(g.SCISSOR_TEST); g.readBuffer(g.COLOR_ATTACHMENT0); g.readPixels(0, 0, aw, ah, g.RGBA_INTEGER, g.UNSIGNED_INT, this.out);
    const T = layer < 0 ? g.TEXTURE_2D : g.TEXTURE_2D_ARRAY; g.bindTexture(T, t); const F = t.fmt; L.forEach((l, i) => { const D = new Uint32Array(l.bw * l.bh * 4); for (let y = 0; y < l.bh; y++) D.set(this.out.subarray(((l.y + y) * aw + l.x) * 4, ((l.y + y) * aw + l.x + l.bw) * 4), y * l.bw * 4); const B = new Uint8Array(D.buffer); layer < 0 ? g.compressedTexSubImage2D(T, i, 0, 0, l.lw, l.lh, F, B) : g.compressedTexSubImage3D(T, i, 0, 0, layer, l.lw, l.lh, 1, F, B); });
  }
  // the helpers of the encoder are thrown away when nothing is loading any more
  rest() { const g = this.g; if (this.st) g.deleteTexture(this.st); if (this.tt) g.deleteTexture(this.tt); this.st = this.tt = this.out = null; this.sw = this.sh = 0; }
  // hands the finished texture to three.js, which then only binds it
  give(x, t, w, h) { const p = this.r.properties.get(x), g = this.g; x.addEventListener('dispose', () => { g.deleteTexture(t); this.r.properties.remove(x); }); p.__webglTexture = t; p.__webglInit = false; p.__version = x.version = 0; x.userData.sq = [w, h]; return x; }
  array(w, h, n, o = {}) { const t = this.make(w, h, n, o.srgb, o); t.fmt = this.f[o.srgb ? 1 : 0]; const x = new THREE.DataArrayTexture(null, w, h, n); x.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; this.give(x, t, w, h); return { tex: x, put: (i, src, flip) => { this.fill(t, w, h, src, i, flip ? 1 : 0); this.r.resetState(); } }; }
  // an ordinary texture whose picture has just been loaded and was never drawn
  swap(x) {
    const im = x.source?.data; if (!im || !this.ok || x.isCompressedTexture || x.isDataTexture || x.format !== THREE.RGBAFormat || x.type !== THREE.UnsignedByteType || !x.generateMipmaps || this.r.properties.get(x).__webglTexture) return false; let w = im.width || im.naturalWidth, h = im.height || im.naturalHeight, src = im; if (!w || !h) return false; if (!this.fits(w, h)) { const W = this.etc ? round(w / 4) * 4 : 2 ** round(log2(w)), H = this.etc ? round(h / 4) * 4 : 2 ** round(log2(h)); if (!this.fits(W, H)) return false; const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(im, 0, 0, W, H); src = c; w = W; h = H; }
    const srgb = x.colorSpace === THREE.SRGBColorSpace, bmp = typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap && src === im; try { const t = this.make(w, h, 0, srgb, x); t.fmt = this.f[srgb ? 1 : 0]; this.fill(t, w, h, src, -1, x.flipY && !bmp ? 1 : 0); this.r.resetState(); if (src !== im) src.width = src.height = 1; x.source.data = { width: w, height: h }; x.source.dataReady = false; this.give(x, t, w, h); im.close?.(); return true; } catch (e) { console.warn('[squeeze]', e); this.r.resetState(); return false; }
  }
}
let one = null; export const squeezer = r => one ||= new Squeezer(r);
export const squeezed = () => one?.ok ? one : null;
// the loader of the game: a picture is squeezed as soon as it is there
export class Pics extends THREE.TextureLoader { load(u, ok, pr, no) { return super.load(u, t => { squeezed()?.swap(t); ok?.(t); }, pr, no); } }
// all pictures of a loaded model; keep: a small copy stays readable (the colour of the skin is looked up in it)
export function pack(root, keep) {
  const q = squeezed(); if (!q) return; const S = new Set(); root.traverse(o => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) if (m[k]) S.add(m[k]); });
  for (const t of S) { const im = t.source?.data; if (!im) continue; let c = null; if (keep) { c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0, 256, 256); } if (q.swap(t) && c) t.userData.small = c; }
}
// shadows only need the depth: the colour part of their picture is made as small as possible
export function thin(sh) { const w = sh.mapSize.x, h = sh.mapSize.y, m = sh.map = new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), d = m.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.format = THREE.DepthFormat; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return sh; }
