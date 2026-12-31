// Инструменты: случайность, текстуры, материалы, сборка геометрии в общие сетки
THREE.ColorManagement.legacyMode = false;
const TOUCH = matchMedia('(pointer:coarse)').matches || /[?&#]touch/.test(location.href);
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + (b - a) * rnd();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const $ = s => document.querySelector(s);

// бесшовный шум
function noiseField(n, cells, oct) {
  const out = new Float32Array(n * n); let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++, cells *= 2, amp *= .5) {
    const g = new Float32Array(cells * cells).map(() => rnd()); sum += amp;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const fx = x / n * cells, fy = y / n * cells, ix = fx | 0, iy = fy | 0;
      let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const a = g[iy * cells + ix], b = g[iy * cells + (ix + 1) % cells], c = g[((iy + 1) % cells) * cells + ix], d = g[((iy + 1) % cells) * cells + (ix + 1) % cells];
      out[y * n + x] += amp * lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
    }
  }
  return out.map(v => v / sum);
}
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };
function ctex(c, srgb = true, rep = true) {
  const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
}
// paint(c,h,n): c — цвет, h — высота. Из высоты считается карта нормалей.
function surf(n, paint, { cells = 8, oct = 4, col = .12, bump = .25, str = 2, stretch = 1 } = {}) {
  const C = cv(n), H = cv(n), c = C.getContext('2d'), h = H.getContext('2d', { willReadFrequently: true });
  h.fillStyle = '#808080'; h.fillRect(0, 0, n, n); paint(c, h, n);
  const f = noiseField(n, cells, oct), id = c.getImageData(0, 0, n, n), d = id.data, hd = h.getImageData(0, 0, n, n).data;
  const ht = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, v = f[y * n + ((x * stretch) | 0) % n] - .5, k = 1 + v * 2 * col;
    d[i * 4] *= k; d[i * 4 + 1] *= k; d[i * 4 + 2] *= k; ht[i] = hd[i * 4] / 255 + v * bump;
  }
  c.putImageData(id, 0, 0);
  const N = cv(n), nc = N.getContext('2d'), nd = nc.createImageData(n, n), o = nd.data;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (ht[y * n + (x + 1) % n] - ht[y * n + (x + n - 1) % n]) * str, dy = (ht[((y + 1) % n) * n + x] - ht[((y + n - 1) % n) * n + x]) * str;
    const l = 1 / Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    o[i] = (-dx * l * .5 + .5) * 255; o[i + 1] = (dy * l * .5 + .5) * 255; o[i + 2] = (l * .5 + .5) * 255; o[i + 3] = 255;
  }
  nc.putImageData(nd, 0, 0);
  return { map: ctex(C), normalMap: ctex(N, false) };
}
const M = {}, MATS = [];
function mat(name, o, tile = 1, inside = 0) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: .8, metalness: 0 }, o));
  m.userData = { tile, inside }; MATS.push(m); return M[name] = m;
}
const solid = (name, color, rough = .7, metal = 0, inside = 1, more) => mat(name, Object.assign({ color, roughness: rough, metalness: metal }, more), 1, inside);

function makeMaterials(hq) {
  const n = hq ? 512 : 256;
  const planks = (w, base, vert, gap = 2) => (c, h, n) => {
    const k = n / w; for (let i = 0; i < w; i++) {
      const l = rr(-7, 7), a = vert ? [i * k, 0, k, n] : [0, i * k, n, k];
      c.fillStyle = `hsl(${base[0]} ${base[1]}% ${base[2] + l * base[3]}%)`; c.fillRect(...a);
      h.fillStyle = '#909090'; h.fillRect(...a); c.fillStyle = 'rgba(0,0,0,.45)'; h.fillStyle = '#202020';
      const g = vert ? [i * k, 0, gap, n] : [0, i * k, n, gap]; c.fillRect(...g); h.fillRect(...g);
    }
  };
  mat('plaster', { ...surf(n, (c, h, n) => { c.fillStyle = '#f1eee6'; c.fillRect(0, 0, n, n); }, { cells: 10, oct: 5, col: .09, bump: .6, str: 2.2 }), roughness: .95 }, 2.5);
  mat('inwall', { ...surf(256, (c, h, n) => { c.fillStyle = '#e9dcc3'; c.fillRect(0, 0, n, n); c.fillStyle = 'rgba(190,150,96,.2)'; for (let i = 0; i < 8; i++)c.fillRect(i * n / 8, 0, n / 16, n); }, { col: .05, bump: .15 }), roughness: .95 }, 1.2, 1);
  mat('bedwall', { ...surf(256, (c, h, n) => { c.fillStyle = '#b9cbdb'; c.fillRect(0, 0, n, n); }, { cells: 12, col: .06, bump: .3 }), roughness: .95 }, 1.6, 1);
  mat('ceil', { color: '#f3f1ea', roughness: 1, emissive: '#e9e4d6' }, 1, 1);
  mat('brick', {
    ...surf(n, (c, h, n) => {
      c.fillStyle = '#a79a8b'; c.fillRect(0, 0, n, n); h.fillStyle = '#303030'; h.fillRect(0, 0, n, n); const R = 12, W = n / 4, Hh = n / R;
      for (let y = 0; y < R; y++)for (let x = -1; x < 5; x++) { c.fillStyle = `hsl(${rr(11, 18)} ${rr(38, 48)}% ${rr(32, 43)}%)`; const X = (x + (y % 2) / 2) * W + 2; seed += x == 4 ? 0 : 0; c.fillRect(X, y * Hh + 2, W - 4, Hh - 4); h.fillStyle = '#b0b0b0'; h.fillRect(X + 1, y * Hh + 3, W - 6, Hh - 6); }
    }, { cells: 16, col: .16, bump: .35, str: 2.4 }), roughness: .92
  }, 1);
  mat('blockin', { ...surf(n, (c, h, n) => { c.fillStyle = '#c9c6bd'; c.fillRect(0, 0, n, n); for (let y = 0; y < 4; y++)for (let x = 0; x < 2; x++) { h.fillStyle = '#404040'; h.fillRect(0, y * n / 4, n, 3); h.fillRect((x + (y % 2) / 2) * n / 2, y * n / 4, 3, n / 4); } }, { cells: 12, oct: 5, col: .13, bump: .5 }), roughness: .95 }, 1.6, 1);
  mat('floor', { ...surf(n, planks(6, [28, 45, 38, .6], 1), { cells: 8, oct: 5, col: .28, bump: .1, stretch: 8 }), roughness: .5 }, 1.2, 1);
  mat('wood', { ...surf(n, planks(3, [27, 46, 42, .5], 1, 1), { cells: 6, oct: 5, col: .3, bump: .1, stretch: 7 }), roughness: .55 }, 1, 1);
  mat('darkwood', { ...surf(256, planks(4, [22, 38, 24, .5], 1, 1), { cells: 6, oct: 5, col: .3, bump: .15, stretch: 7 }), roughness: .6 }, 1, 1);
  mat('bluewood', { ...surf(n, planks(1, [212, 62, 38, 0], 1, 0), { cells: 6, oct: 5, col: .16, bump: .25, stretch: 6 }), roughness: .6 }, .8);
  mat('concrete', { ...surf(n, (c, h, n) => { c.fillStyle = '#9d9b95'; c.fillRect(0, 0, n, n); }, { cells: 5, oct: 6, col: .22, bump: .4, str: 1.6 }), roughness: .85 }, 3, 1);
  mat('drive', { ...surf(n, (c, h, n) => { c.fillStyle = '#8f8b81'; c.fillRect(0, 0, n, n); c.fillStyle = h.fillStyle = '#3a3a36'; c.fillRect(0, 0, n, 4); h.fillRect(0, 0, n, 4); }, { cells: 6, oct: 6, col: .25, bump: .5, str: 2 }), roughness: .95 }, 2.4);
  mat('asphalt', { ...surf(n, (c, h, n) => { c.fillStyle = '#4b4c4e'; c.fillRect(0, 0, n, n); }, { cells: 32, oct: 4, col: .3, bump: .9, str: 2 }), roughness: .95 }, 3);
  mat('roof', { ...surf(n, (c, h, n) => { c.fillStyle = '#6e2f25'; c.fillRect(0, 0, n, n); for (let y = 0; y < 4; y++)for (let x = 0; x < n; x += 2) { const w = Math.abs(Math.sin(x / n * Math.PI * 4)); h.fillStyle = `hsl(0 0% ${25 + w * 55}%)`; h.fillRect(x, y * n / 4, 2, n / 4); c.fillStyle = `rgba(0,0,0,${.28 * (1 - w)})`; c.fillRect(x, y * n / 4, 2, n / 4); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, y * n / 4, 2, 5); } }, { col: .12, bump: .1, str: 3 }), roughness: .5, metalness: .25 }, 1.2);
  mat('grass', { ...surf(n, (c, h, n) => { c.fillStyle = '#566f33'; c.fillRect(0, 0, n, n); for (let i = 0; i < n * 18; i++) { c.strokeStyle = `hsl(${rr(72, 98)} ${rr(30, 46)}% ${rr(23, 43)}%)`; const x = rnd() * n, y = rnd() * n; c.beginPath(); c.moveTo(x, y); c.lineTo(x + rr(-3, 3), y - rr(3, 9)); c.stroke(); } }, { cells: 4, oct: 5, col: .3, bump: .7, str: 1.5 }), roughness: 1 }, 4);
  mat('soil', { ...surf(256, (c, h, n) => { c.fillStyle = '#5a4331'; c.fillRect(0, 0, n, n); }, { cells: 16, oct: 4, col: .4, bump: 1, str: 3 }), roughness: 1 }, 1);
  mat('bark', { ...surf(256, (c, h, n) => { c.fillStyle = '#5b4a3b'; c.fillRect(0, 0, n, n); }, { cells: 5, oct: 5, col: .45, bump: 1.4, str: 3, stretch: 4 }), roughness: 1 }, 1);
  mat('tile', { ...surf(256, (c, h, n) => { c.fillStyle = '#e8ecec'; c.fillRect(0, 0, n, n); c.fillStyle = '#9da9ab'; h.fillStyle = '#404040'; for (let i = 0; i < 4; i++)for (const x of [c, h]) { x.fillRect(0, i * n / 4, n, 3); x.fillRect(i * n / 4, 0, 3, n); } }, { col: .04, bump: .03 }), roughness: .25 }, .6, 1);
  mat('fabric', { ...surf(256, (c, h, n) => { c.fillStyle = '#4a6a86'; c.fillRect(0, 0, n, n); for (let i = 0; i < n; i += 4) { h.fillStyle = i % 8 ? '#999' : '#555'; h.fillRect(i, 0, 4, n); } }, { cells: 32, oct: 2, col: .16, bump: .6 }), roughness: 1 }, .5, 1);
  mat('linen', { ...surf(256, (c, h, n) => { c.fillStyle = '#eee9dd'; c.fillRect(0, 0, n, n); }, { cells: 10, oct: 4, col: .07, bump: .7 }), roughness: 1 }, .9, 1);
  mat('rug', { ...surf(n, (c, h, n) => { c.fillStyle = '#8e2f2a'; c.fillRect(0, 0, n, n); const s = n / 8; for (let y = 0; y < 8; y++)for (let x = 0; x < 8; x++) { c.save(); c.translate((x + .5) * s, (y + .5) * s); c.rotate(.785); c.fillStyle = (x + y) % 2 ? '#e2c58e' : '#1d3e66'; c.fillRect(-s * .28, -s * .28, s * .56, s * .56); c.fillStyle = '#8e2f2a'; c.fillRect(-s * .12, -s * .12, s * .24, s * .24); c.restore(); } }, { cells: 32, oct: 2, col: .25, bump: .8 }), roughness: 1 }, 2, 1);
  mat('card', { ...surf(256, (c, h, n) => { c.fillStyle = '#b98d5c'; c.fillRect(0, 0, n, n); c.fillStyle = 'rgba(226,208,170,.8)'; c.fillRect(n * .42, 0, n * .16, n); }, { cells: 24, oct: 3, col: .1, bump: .2 }), roughness: .95 }, .55);
  solid('steel', '#aeb4ba', .35, .8); solid('dark', '#1d2126', .45, .3); solid('rackm', '#3b434c', .5, .25); solid('black', '#0c0e10', .3, .2); solid('white', '#f2f3f2', .4); solid('gray', '#7d858c', .55, .2);
  solid('blue', '#1b4f92', .4, .1); solid('red', '#b5321f', .45); solid('yellow', '#e3a51c', .5); solid('green', '#3d7a45', .6); solid('skin', '#c98f6b', .65); solid('sleeve', '#2d4c6e', .95);
  solid('rubber', '#1a1a1b', .95); solid('ceramic', '#e9efef', .15); solid('orangefruit', '#f08a24', .5, 0, 0); solid('pave', '#b8a58c', .9, 0, 0); solid('door', '#6b3f22', .5); solid('van', '#f4f5f3', .28, .1, 0); solid('fur', '#c98645', 1); solid('fur2', '#f1e4d2', 1); solid('book1', '#7a2d2d', .8); solid('book2', '#2f5d50', .8); solid('book3', '#c79a3b', .8);
  mat('glass', { color: '#bcd6e2', roughness: .05, metalness: .1, transparent: true, opacity: .22, depthWrite: false });
  mat('carglass', { color: '#18242e', roughness: .06, metalness: .4 });
  mat('panel', { color: '#10284e', roughness: .12, metalness: .5 });
  M.lamp = new THREE.MeshBasicMaterial({ color: '#fff3d6' }); M.shade = new THREE.MeshBasicMaterial({ map: shadeTex(), transparent: true, depthWrite: false, toneMapped: false });
}
function shadeTex() { const c = cv(64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 6, 32, 32, 32); g.addColorStop(0, 'rgba(8,10,14,.62)'); g.addColorStop(1, 'rgba(8,10,14,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return ctex(c, false, false); }

// ---- геометрия
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
class Kit {
  constructor() { this.b = new Map(); }
  put(m, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sc) {
    if (typeof m == 'string') m = M[m]; g = g.clone(); _s.set(1, 1, 1); if (sc) Array.isArray(sc) ? _s.set(...sc) : _s.setScalar(sc);
    g.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s));
    if (!this.b.has(m)) this.b.set(m, []); this.b.get(m).push(g); return this;
  }
  box(m, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) { return this.put(m, uvBox(new THREE.BoxGeometry(w, h, d), typeof m == 'string' ? M[m] : m, x + z), x, y, z, rx, ry, rz); }
  // y — низ предмета
  rb(m, w, h, d, x, y, z, r = .02, ry = 0, rx = 0, rz = 0) { return this.put(m, uvBox(round(w, h, d, r), typeof m == 'string' ? M[m] : m), x, y + h / 2, z, rx, ry, rz); }
  cyl(m, r1, r2, h, x, y, z, seg = 20, rx = 0, ry = 0, rz = 0) { const r = Math.max(r1, r2); if (r < .03) seg = Math.min(seg, 8); else if (r < .08) seg = Math.min(seg, 14); return this.put(m, new THREE.CylinderGeometry(r1, r2, h, seg), x, y, z, rx, ry, rz); }
  ball(m, r, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { const q = r * Math.max(sx, sy, sz), w = q < .05 ? 9 : q < .12 ? 13 : 20; return this.put(m, new THREE.SphereGeometry(r, w, Math.ceil(w * .7)), x, y, z, rx, ry, rz, [sx, sy, sz]); }
  shade(w, d, x, y, z) { return this.put(M.shade, new THREE.PlaneGeometry(w * 1.35, d * 1.35), x, y + .008, z, -Math.PI / 2); }
  group(cast = true, recv = true, cell = 0) { // cell > 0: сетка делится на куски, и камера отбрасывает те, что вне взгляда
    const G = new THREE.Group(), parts = [];
    for (const [m, l] of this.b) { if (!cell || l.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count), 0) < 9000) { parts.push([m, l]); continue; } const by = new Map(); for (const g of l) { g.computeBoundingSphere(); const s = g.boundingSphere, k = s.radius > cell * 1.2 ? 'big' : Math.floor(s.center.x / cell) + ',' + Math.floor(s.center.z / cell); if (!by.has(k)) by.set(k, []); by.get(k).push(g); } for (const q of by.values()) parts.push([m, q]); }
    for (const [m, l] of parts) { const me = new THREE.Mesh(merge(l), m); const t = m.transparent && !m.alphaTest; me.castShadow = cast && !t; me.receiveShadow = recv && !t; if (m === M.shade) me.renderOrder = 1; G.add(me); }
    return G;
  }
}
function merge(l) {
  let nv = 0, ni = 0; for (const g of l) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, i = 0;
  for (const g of l) {
    const a = g.attributes, c = a.position.count; P.set(a.position.array, v * 3); N.set(a.normal.array, v * 3); if (a.uv) U.set(a.uv.array, v * 2);
    if (g.index) for (let k = 0; k < g.index.count; k++)I[i++] = g.index.array[k] + v; else for (let k = 0; k < c; k++)I[i++] = k + v; v += c;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
function uvBox(g, m, off = 0) {
  const t = 1 / ((m && m.userData.tile) || 1), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay > ax && ay > az) u.setXY(i, p.getX(i) * t + off, p.getZ(i) * t); else if (ax > az) u.setXY(i, p.getZ(i) * t + off, p.getY(i) * t); else u.setXY(i, p.getX(i) * t + off, p.getY(i) * t);
  } return g;
}
function round(w, h, d, r) {
  r = Math.min(r, w / 2, h / 2, d / 2); const seg = r > .045 ? 5 : 3, g = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg), p = g.attributes.position, n = g.attributes.normal, hs = .5 / seg, a = _p, b = _s;
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(p, i); const sx = Math.sign(a.x), sy = Math.sign(a.y), sz = Math.sign(a.z); b.set(a.x - sx * hs, a.y - sy * hs, a.z - sz * hs).normalize();
    p.setXYZ(i, sx * (w / 2 - r) + b.x * r, sy * (h / 2 - r) + b.y * r, sz * (d / 2 - r) + b.z * r); n.setXYZ(i, b.x, b.y, b.z);
  } return g;
}
function prism(pts, depth, bevel = 0) { // профиль в плоскости xy, толщина по z от центра
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -depth / 2 + bevel); return g;
}
function label(text, { w = 256, h = 64, bg = '#fff', fg = '#14202e', font = '700 30px Onest,sans-serif' } = {}) {
  const c = cv(w, h), x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  text.split('\n').forEach((t, i, a) => x.fillText(t, w / 2, h / 2 + (i - (a.length - 1) / 2) * 34)); return ctex(c, true, false);
}
