// Участок: небольшой дом, гараж и двор
const W = { cols: [], time: { value: 0 }, dyn: {} };
const HX0 = -12, HX1 = -2, HZ0 = -8, HZ1 = 0, HF = .16, HH = 2.75;   // дом
const GX0 = 3, GX1 = 10, GZ0 = -7, GZ1 = 1, GF = .05, GH = 2.9;      // гараж
const RACKX = [4.75, 5.75, 6.75], RACKZ = -6.45, SLOTY = s => .28 + s * .3;
const inHouse = (x, z) => x > HX0 && x < HX1 && z > HZ0 && z < HZ1, inGarage = (x, z) => x > GX0 && x < GX1 && z > GZ0 && z < GZ1;
function floorY(x, z) { if (inHouse(x, z)) return HF; if (inGarage(x, z)) return GF; if (x > -5.4 && x < -2.9 && z >= 0 && z < 1.5) return .12; return 0; }
const col = (x0, z0, x1, z1, y0 = 0, y1 = 2) => { const c = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1 }; W.cols.push(c); return c; };

function wall(K, dir, at, a, b, y0, h, ops, outM, inM, out) {
  const T = .12;
  const piece = (p, q, y, t) => {
    if (q - p < .01 || t - y < .01) return; const L = q - p, H = t - y, c = (p + q) / 2, cy = (y + t) / 2;
    for (const [m, s] of [[outM, 1], [inM, -1]]) dir == 'x' ? K.box(m, L, H, T, c, cy, at + out * s * T / 2) : K.box(m, T, H, L, at + out * s * T / 2, cy, c);
    dir == 'x' ? col(p, at - T, q, at + T, y, t) : col(at - T, p, at + T, q, y, t);
  };
  let cur = a; for (const o of [...ops].sort((p, q) => p.a - q.a)) { piece(cur, o.a, y0, h); piece(o.a, o.b, y0, o.y0); piece(o.a, o.b, o.y1, h); cur = o.b; } piece(cur, b, y0, h);
}
// окно: синяя рама снаружи, белая внутри, стекло и подоконник
function windowAt(K, dir, at, a, b, y0, y1, out) {
  const w = b - a, h = y1 - y0, c = (a + b) / 2, cy = (y0 + y1) / 2;
  const P = (m, L, H, D, u, y, off) => dir == 'x' ? K.rb(m, L, H, D, c + u, y - H / 2, at + out * off, .012) : K.rb(m, D, H, L, at + out * off, y - H / 2, c + u, .012);
  for (const s of [-1, 1]) { P('bluewood', .12, h + .26, .05, s * (w / 2 + .06), cy, .14); P('white', .07, h, .1, s * (w / 2 - .035), cy, 0); }
  P('bluewood', w + .36, .16, .07, 0, y1 + .08, .15); P('bluewood', w + .3, .08, .16, 0, y0 - .04, .17); P('white', w, .07, .1, 0, y1 - .035, 0); P('white', w, .07, .1, 0, y0 + .035, 0); P('white', .05, h, .07, 0, cy, 0); P('white', w + .1, .04, .28, 0, y0 - .02, -.2);
  dir == 'x' ? K.box('glass', w, h, .015, c, cy, at) : K.box('glass', .015, h, w, at, cy, c);
}
function swing(scene, x, z, ry, w, h, y, mk) { // дверь на петле
  const g = new THREE.Group(); g.position.set(x, y, z); const k = new Kit(); mk(k, w, h); g.add(k.group()); g.rotation.y = ry; scene.add(g);
  return { g, base: ry, t: 0, want: 0, x, z, w };
}

function buildWorld(hq) {
  const scene = W.scene = new THREE.Scene(), KO = new Kit(), KH = new Kit(), KG = new Kit(), KF = new Kit(); let K = KO; // улица, дом внутри, гараж внутри, даль
  makeMaterials(hq); marketMats(); W.screen = screenTex(); W.scrMat = new THREE.MeshBasicMaterial({ map: W.screen.tex, toneMapped: false });
  // ---------- земля, дорога, дорожки
  const gr = new THREE.PlaneGeometry(260, 260, 1, 1); gr.rotateX(-Math.PI / 2); const u = gr.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 65, u.getY(i) * 65);
  K.put('grass', gr, 0, 0, 0);
  const flat = (m, w, d, x, z, y) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); const t = M[m].userData.tile, v = g.attributes.uv; for (let i = 0; i < v.count; i++)v.setXY(i, v.getX(i) * w / t, v.getY(i) * d / t); K.put(m, g, x, y, z); };
  flat('asphalt', 240, 6.5, 0, 20.5, .03); flat('drive', 3.9, 16.1, 6.5, 9.17, .035); flat('soil', 240, 1.6, 0, 16.6, .012);
  for (let i = 0; i < 24; i++) K.box('white', 2.2, .01, .12, -115 + i * 10, .035, 20.5);
  const path = [[4.1, 3.4], [3.1, 3.3], [2.1, 3.2], [1.1, 3.05], [.1, 2.95], [-.9, 2.85], [-1.9, 2.6], [-2.9, 2.3], [-3.9, 2.05]];
  for (const [x, z] of path) K.rb('pave', .82, .07, .95, x, -.025, z, .03, rr(-.12, .12));
  for (let i = 0; i < 5; i++) K.rb('pave', .7, .07, .7, .5 + rr(-.06, .06), -.025, 1.9 - i * 1.05, .03, rr(-.2, .2)); // проход между домом и гаражом

  // ---------- дом
  K.box('concrete', 10.3, .3, 8.3, -7, .0, -4); flat('floor', 5.9, 7.8, -5, -4, HF + .002); flat('floor', 3.9, 7.8, -10, -4, HF + .002);
  flat('tile', 5.8, 2.2, -5, -6.8, HF + .006);
  const dO = { a: -4.65, b: -3.7, y0: 0, y1: HF + 2.1 }, ht = HF + HH;
  wall(K, 'x', HZ1, HX0, HX1, 0, ht, [dO, { a: -7.3, b: -5.6, y0: 1.05, y1: 2.35 }, { a: -11.1, b: -9.4, y0: 1.05, y1: 2.35 }], 'plaster', 'inwall', 1);
  wall(K, 'x', HZ0, HX0, HX1, 0, ht, [{ a: -6.1, b: -4.7, y0: 1.3, y1: 2.3 }], 'plaster', 'inwall', -1);
  wall(K, 'z', HX1, HZ0, HZ1, 0, ht, [{ a: -5.3, b: -3.9, y0: 1.05, y1: 2.35 }], 'plaster', 'inwall', 1);
  wall(K, 'z', HX0, HZ0, HZ1, 0, ht, [{ a: -4.8, b: -3.4, y0: 1.05, y1: 2.35 }], 'plaster', 'bedwall', -1);
  wall(K, 'z', -8, HZ0 + .12, HZ1 - .12, HF, ht, [{ a: -5.3, b: -4.35, y0: 0, y1: HF + 2.1 }], 'inwall', 'bedwall', 1);
  windowAt(K, 'x', HZ1, -7.3, -5.6, 1.05, 2.35, 1); windowAt(K, 'x', HZ1, -11.1, -9.4, 1.05, 2.35, 1); windowAt(K, 'x', HZ0, -6.1, -4.7, 1.3, 2.3, -1); windowAt(K, 'z', HX1, -5.3, -3.9, 1.05, 2.35, 1); windowAt(K, 'z', HX0, -4.8, -3.4, 1.05, 2.35, -1);
  K.box('ceil', 10, .08, 8, -7, ht + .04, -4);
  for (const x of [HX0 - .06, HX1 + .06]) for (const z of [HZ0 - .06, HZ1 + .06]) K.box('bluewood', .3, ht, .3, x, ht / 2, z);
  for (const z of [HZ0 - .14, HZ1 + .14]) for (const [a, b] of z < 0 && z > -1 || z < -8 ? [[-12.2, -1.8]] : [[-12.2, -5.4], [-2.9, -1.8]]) K.box('concrete', b - a, .36, .1, (a + b) / 2, .1, z);
  for (const x of [HX0 - .14, HX1 + .14]) K.box('concrete', .1, .36, 8.3, x, .1, -4); // цоколь
  const roof = (cx, cz, L, half, rise, y, alongX, over) => { // двускатная крыша
    const run = half + over, a = Math.atan2(rise, half), S = run / Math.cos(a) + .06, yy = y + rise - (run / 2) * Math.tan(a);
    for (const s of [-1, 1]) alongX ? K.box('roof', L, .07, S, cx, yy + .05, cz + s * run / 2, 0, s * a) : K.box('roof', S, .07, L, cx + s * run / 2, yy + .05, cz, 0, 0, -s * a);
    alongX ? K.cyl('red', .09, .09, L + .04, cx, y + rise + .09, cz, 10, 0, 0, Math.PI / 2) : K.cyl('red', .09, .09, L + .04, cx, y + rise + .09, cz, 10, Math.PI / 2);
    for (const s of [-1, 1]) { const e = y + rise - run * Math.tan(a) - .02; alongX ? K.box('bluewood', L, .16, .04, cx, e, cz + s * run) : K.box('bluewood', .04, .16, L, cx + s * run, e, cz); }
  };
  roof(-7, -4, 11.1, 4, 2, ht, true, .55);
  for (const s of [-1, 1]) K.put('bluewood', uvBox(prism([[-4.05, 0], [4.05, 0], [0, 2.02]], .16), M.bluewood), -7 + s * 4.98, ht, -4, 0, Math.PI / 2);
  K.box('brick', .62, 1.7, .62, -9.4, ht + 1.75, -5.1); K.box('concrete', .74, .1, .74, -9.4, ht + 2.62, -5.1);
  // крыльцо
  K.box('concrete', 2.5, .24, 1.5, -4.15, 0, .87); K.box('concrete', 1.5, .1, .4, -4.15, .02, 1.75);
  for (const x of [-5.2, -3.1]) { K.rb('bluewood', .11, 2.35, .11, x, .12, 1.45, .02); K.box('white', .15, .06, .15, x, .3, 1.45); col(x - .07, 1.38, x + .07, 1.52); }
  K.box('roof', 2.7, .05, 1.7, -4.15, 2.63, .85, 0, .16); K.box('bluewood', 2.6, .12, .06, -4.15, 2.47, 1.5);
  // ---------- мебель: кухня и гостиная
  const F = HF; K = KH;
  K.rb('white', 3.9, .86, .58, -5.85, F, -7.55, .02); K.rb('wood', 3.96, .04, .63, -5.85, F + .86, -7.53, .012); col(-7.85, -7.9, -3.9, -7.22, 0, 1.1);
  for (let i = 0; i < 6; i++) { K.rb('white', .61, .7, .02, -7.45 + i * .64, F + .1, -7.25, .008); K.rb('steel', .16, .02, .025, -7.45 + i * .64, F + .72, -7.225, .008); }
  for (const x of [-7.35, -6.68, -4.35]) { K.rb('white', .64, .66, .34, x, F + 1.5, -7.7, .015); K.rb('steel', .02, .16, .02, x + .24, F + 1.56, -7.52, .008); }
  K.rb('steel', .56, .015, .42, -5.4, F + .895, -7.52, .006); K.cyl('steel', .014, .014, .26, -5.4, F + 1.03, -7.75, 10); K.cyl('steel', .012, .012, .18, -5.4, F + 1.16, -7.67, 10, Math.PI / 2);
  K.rb('black', .58, .012, .5, -6.68, F + .9, -7.52, .005); for (const [x, z] of [[-.14, -.11], [.14, -.11], [-.14, .12], [.14, .12]]) K.put('gray', new THREE.TorusGeometry(.075, .005, 6, 24), -6.68 + x, F + .914, -7.52 + z, Math.PI / 2);
  K.cyl('red', .1, .09, .12, -6.54, F + .975, -7.63, 24); K.cyl('black', .02, .02, .03, -6.54, F + 1.05, -7.63, 10); // кастрюля
  K.rb('dark', .26, .34, .3, -4.4, F + .9, -7.6, .03); K.rb('steel', .2, .015, .16, -4.4, F + .92, -7.44, .005); K.cyl('ceramic', .034, .026, .07, -4.4, F + .965, -7.45, 16); K.rb('red', .03, .03, .02, -4.32, F + 1.16, -7.445, .01); // кофемашина
  K.rb('white', .68, 1.85, .66, -3.2, F, -7.52, .05); K.rb('steel', .025, .5, .035, -3.46, F + 1, -7.17, .01); K.rb('steel', .025, .28, .035, -3.46, F + .5, -7.17, .01); K.box('gray', .66, .012, .01, -3.2, F + .85, -7.186); col(-3.56, -7.9, -2.84, -7.15);
  W.codePlate = new THREE.Mesh(new THREE.PlaneGeometry(.17, .17), new THREE.MeshStandardMaterial({ roughness: 1 })); W.codePlate.position.set(-3.1, F + 1.42, -7.183); W.codePlate.rotation.z = .07; scene.add(W.codePlate);
  const table = (x, z, w, d, h, m = 'wood') => { K.rb(m, w, .04, d, x, F + h - .04, z, .015); for (const a of [-1, 1]) for (const b of [-1, 1]) K.cyl(m, .028, .02, h - .04, x + a * (w / 2 - .07), F + (h - .04) / 2, z + b * (d / 2 - .07), 10); K.shade(w, d, x, F, z); };
  const chair = (x, z, ry, y = F) => { const c = Math.cos(ry), s = Math.sin(ry), o = (a, b) => [x + a * c + b * s, z - a * s + b * c]; K.rb('wood', .42, .035, .42, x, y + .44, z, .015, ry); for (const a of [-1, 1]) for (const b of [-1, 1]) { const [p, q] = o(a * .17, b * .17); K.cyl('wood', .018, .014, .44, p, y + .22, q, 8); } for (const a of [-1, 1]) { const [p, q] = o(a * .17, -.19); K.cyl('wood', .016, .016, .46, p, y + .7, q, 8); } for (const h of [.62, .78, .9]) { const [p, q] = o(0, -.19); K.rb('wood', .36, .06, .02, p, y + h, q, .008, ry); } };
  table(-3.35, -4.6, 1.0, 1.3, .75); col(-3.85, -5.25, -2.85, -3.95, 0, .9); chair(-4.15, -4.9, Math.PI / 2); chair(-4.15, -4.25, Math.PI / 2 + .2);
  K.ball('ceramic', .16, -3.15, F + .8, -4.2, 1, .45, 1); for (const [a, b] of [[-.05, 0], [.06, .04], [0, -.06]]) K.ball(a > 0 ? 'orangefruit' : 'red', .05, -3.15 + a, F + .87, -4.2 + b);
  K.rb('steel', .25, .016, .36, -3.5, F + .75, -4.88, .007); K.box('dark', .11, .002, .31, -3.47, F + .767, -4.88); K.box('gray', .06, .002, .1, -3.585, F + .767, -4.88); K.rb('steel', .012, .25, .36, -3.33, F + .757, -4.88, .005, 0, 0, -.28);
  // диван
  K.rb('fabric', .85, .34, 1.95, -7.4, F + .08, -2.35, .07); K.rb('fabric', .24, .72, 1.95, -7.74, F + .1, -2.35, .09); for (const s of [-1, 1]) { K.rb('fabric', .85, .5, .2, -7.4, F + .08, -2.35 + s * .96, .08); K.rb('fabric', .6, .15, .84, -7.3, F + .4, -2.35 + s * .43, .06); }
  K.rb('linen', .16, .36, .4, -7.52, F + .52, -3.0, .07, 0, 0, .3); K.shade(.95, 2.2, -7.4, F, -2.35); col(-7.9, -3.45, -6.95, -1.25, 0, 1);
  K.box('rug', 2, .012, 2.7, -5.75, F + .008, -2.4); table(-6.0, -2.4, .5, .9, .4, 'darkwood'); col(-6.27, -2.87, -5.73, -1.93, 0, .6); K.rb('book1', .16, .03, .22, -6.02, F + .4, -2.6, .004, .3); K.rb('book2', .15, .03, .21, -6.0, F + .43, -2.58, .004, .1); K.cyl('ceramic', .04, .03, .09, -5.95, F + .445, -2.1, 16);
  // тумба, телевизор, роутер
  K.rb('darkwood', .4, .45, 1.7, -2.36, F, -2.2, .015); col(-2.6, -3.08, -2.1, -1.33, 0, .8); K.rb('black', .05, .68, 1.18, -2.3, F + .53, -2.2, .015); K.rb('black', .18, .03, .4, -2.34, F + .45, -2.2, .01);
  K.rb('white', .16, .035, .24, -2.38, F + .45, -1.5, .012); for (const s of [-1, 1]) K.cyl('white', .007, .007, .18, -2.33, F + .56, -1.5 + s * .1, 8);
  // полка у входа
  K.rb('wood', .9, .03, .24, -2.75, F + 1.3, -.27, .008); K.rb('wood', .9, .03, .24, -2.75, F + 1.65, -.27, .008); for (let i = 0; i < 15; i++) K.rb(['book1', 'book2', 'book3', 'blue'][i % 4], rr(.026, .045), rr(.2, .27), .17, -3.1 + (i % 9) * .052 + (i > 8 ? .35 : 0), F + (i > 8 ? 1.68 : 1.33), -.27, .004);
  K.cyl('ceramic', .07, .05, .12, -2.45, F + 1.39, -.27, 16); leaves(K, -2.45, F + 1.58, -.27, .13, 14, .1);
  // спальня
  K.rb('darkwood', 1.55, .28, 2.05, -10.95, F + .08, -6.72, .03); K.rb('darkwood', 1.6, .95, .07, -10.95, F, -7.78, .03); K.rb('linen', 1.48, .2, 1.95, -10.95, F + .34, -6.72, .08); K.rb('fabric', 1.54, .12, 1.3, -10.95, F + .45, -6.38, .055); for (const s of [-1, 1]) K.rb('linen', .6, .13, .38, -10.95 + s * .35, F + .52, -7.45, .06, 0, -.15); K.shade(1.7, 2.2, -10.95, F, -6.7); col(-11.75, -7.85, -10.15, -5.68, 0, .8);
  K.rb('wood', .42, .48, .4, -9.85, F, -7.6, .015); K.cyl('ceramic', .06, .08, .2, -9.85, F + .58, -7.62, 16); K.cyl('linen', .08, .14, .18, -9.85, F + .77, -7.62, 20); col(-10.1, -7.85, -9.62, -7.38, 0, .9);
  K.rb('wood', .58, 2.05, 1.35, -8.45, F, -7.1, .02); for (const s of [-1, 1]) { K.rb('wood', .02, 1.9, .62, -8.75, F + .07, -7.1 + s * .325, .008); K.rb('steel', .025, .18, .02, -8.77, F + .95, -7.1 + s * .07, .008); } col(-8.8, -7.85, -8.1, -6.4);
  K.box('rug', 1.4, .012, 2, -10.2, F + .008, -3.9);
  K.rb('dark', .62, .74, .6, -11.5, F, -.55, .03); K.rb('gray', .02, .62, .48, -11.18, F + .06, -.55, .015); K.cyl('steel', .06, .06, .03, -11.155, F + .4, -.62, 20, 0, 0, Math.PI / 2); K.rb('steel', .02, .03, .16, -11.15, F + .4, -.42, .008); K.shade(.7, .7, -11.5, F, -.55); col(-11.85, -.88, -11.15, -.12, 0, 1); W.safe = [-11.5, F + .4, -.55];
  // ---------- гараж
  K = KO;
  flat('concrete', 6.8, 7.8, 6.5, -3, GF); K.box('concrete', 7.2, .14, 8.2, 6.5, -.03, -3);
  wall(K, 'x', GZ1, GX0, GX1, 0, GH, [{ a: 4.7, b: 8.3, y0: 0, y1: 2.45 }], 'brick', 'blockin', 1); wall(K, 'x', GZ0, GX0, GX1, 0, GH, [], 'brick', 'blockin', -1);
  wall(K, 'z', GX0, GZ0, GZ1, 0, GH, [], 'brick', 'blockin', -1); wall(K, 'z', GX1, GZ0, GZ1, 0, GH, [{ a: -2.1, b: -.7, y0: 1.5, y1: 2.3 }], 'brick', 'blockin', 1); windowAt(K, 'z', GX1, -2.1, -.7, 1.5, 2.3, 1);
  K.box('ceil', 7, .08, 8, 6.5, GH + .04, -3); roof(6.5, -3, 9.0, 3.5, 1.35, GH, false, .45);
  for (const s of [-1, 1]) K.put('bluewood', uvBox(prism([[-3.55, 0], [3.55, 0], [0, 1.37]], .16), M.bluewood), 6.5, GH, -3 + s * 3.98);
  for (const x of [4.62, 8.38]) K.box('bluewood', .16, 2.5, .3, x, 1.25, GZ1); K.box('bluewood', 3.92, .16, .3, 6.5, 2.53, GZ1);
  // стол с компьютером у западной стены
  K = KG;
  K.rb('wood', .78, .05, 1.9, 3.55, GF + .72, -2.4, .015); for (const s of [-1, 1]) K.rb('dark', .66, .72, .05, 3.55, GF, -2.4 + s * .85, .01); K.shade(.9, 2, 3.55, GF, -2.4); col(3.1, -3.4, 3.96, -1.4, 0, 1);
  const mon = (z, ry, w = .62) => { K.rb('black', .035, w * .6, w, 3.42, GF + .9, z, .012, ry); K.cyl('dark', .02, .02, .2, 3.4, GF + .85, z, 10); K.rb('dark', .18, .015, .24, 3.42, GF + .77, z, .006); };
  mon(-2.12, 0, .72); mon(-2.86, .32, .62); K.rb('dark', .15, .022, .44, 3.74, GF + .77, -2.2, .008); K.rb('white', .1, .028, .06, 3.75, GF + .77, -1.86, .013); K.cyl('ceramic', .042, .034, .1, 3.72, GF + .82, -2.75, 20); K.rb('linen', .2, .006, .28, 3.74, GF + .77, -3.1, .002, .2);
  // верстак
  K.rb('wood', .68, .07, 2.1, 9.5, GF + .84, -3.6, .012); for (const s of [-1, 1]) { K.rb('bluewood', .6, .84, .08, 9.5, GF, -3.6 + s * .95, .01); } K.rb('bluewood', .6, .04, 1.85, 9.5, GF + .3, -3.6, .01); col(9.12, -4.68, 9.9, -2.52, 0, 1.1); K.shade(.8, 2.2, 9.5, GF, -3.6);
  K.box('gray', .03, .9, 2, 9.85, GF + 1.55, -3.6); for (let i = 0; i < 6; i++) { K.rb(i % 2 ? 'red' : 'yellow', .03, .13, .035, 9.81, GF + 1.42 + (i % 3) * .05, -4.35 + i * .3, .012); K.cyl('steel', .008, .008, .16, 9.81, GF + 1.63 + (i % 3) * .05, -4.35 + i * .3, 8); }
  K.rb('gray', .16, .12, .1, 9.4, GF + .91, -4.3, .02); K.rb('steel', .06, .1, .26, 9.38, GF + 1.0, -4.3, .02);
  // стеллаж с банками, шины, велосипедный шлем, лампы
  for (const y of [.1, .75, 1.4]) K.rb('steel', .5, .03, 1.3, 9.6, GF + y, -5.75, .005); for (const a of [-1, 1]) for (const b of [-1, 1]) K.rb('steel', .035, 1.8, .035, 9.6 + a * .23, GF, -5.75 + b * .63, .004); col(9.3, -6.45, 9.9, -5.05);
  for (let i = 0; i < 9; i++) { const y = [.13, .78, 1.43][i % 3], z = -6.2 + ((i / 3) | 0) * .42; i % 4 == 1 ? K.rb('card', .36, .28, .34, 9.6, GF + y, z, .01, rr(-.1, .1)) : K.cyl(['blue', 'yellow', 'green', 'gray'][i % 4], .1, .1, .24, 9.58, GF + y + .12, z, 20); }
  for (let i = 0; i < 3; i++) K.put('rubber', new THREE.TorusGeometry(.24, .1, 12, 28), 9.35, GF + .1 + i * .2, .3, Math.PI / 2); col(9.0, -.05, 9.75, .7, 0, .8);
  for (const z of [-1, -4.6]) { K.rb('white', .16, .06, 1.3, 6.5, GH - .09, z, .02); K.put(M.lamp, new THREE.BoxGeometry(.11, .02, 1.22), 6.5, GH - .1, z); }
  // щиток на наружной стене
  K = KO;
  K.rb('gray', .12, .62, .44, 2.82, 1.15, -1.6, .02); K.rb('yellow', .012, .1, .1, 2.755, 1.55, -1.6, .003); K.cyl('dark', .02, .02, 1.2, 2.84, 2.36, -1.6, 10); W.panel = [2.8, 1.45, -1.6];
  // ---------- двор
  const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / .16), al = Math.abs(x1 - x0) > .1; for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t), h = 1.5 + Math.sin(i * .35) * .03; K.box('bluewood', al ? .12 : .025, h, al ? .025 : .12, x, h / 2 + .06, z); } for (const y of [.45, 1.25]) K.box('bluewood', al ? L : .05, .08, al ? .05 : L, (x0 + x1) / 2, y, (z0 + z1) / 2 + (al ? -.04 : 0)); for (let i = 0; i <= L / 2.4; i++) { const t = i / Math.floor(L / 2.4); K.rb('gray', .08, 1.75, .08, lerp(x0, x1, t), 0, lerp(z0, z1, t), .01); } al ? col(x0, z0 - .1, x1, z0 + .1) : col(x0 - .1, z0, x0 + .1, z1); };
  fence(-16, 14, 4.4, 14); fence(8.6, 14, 15, 14); fence(-16, -13, -16, 14); fence(15, -13, 15, 14); fence(-16, -13, 15, -13); col(4, 16.2, 9, 16.6);
  for (const x of [4.4, 8.6]) { K.box('brick', .42, 1.95, .42, x, .97, 14); K.box('concrete', .52, .08, .52, x, 1.98, 14); col(x - .21, 13.79, x + .21, 14.21); } col(4.2, 14.2, 4.5, 16.5); col(8.5, 14.2, 8.8, 16.5);
  K.rb('blue', .3, .24, .18, 4.12, 1.2, 14.2, .03); // почта
  // стол под абрикосом, бочка, дрова, грядки, верёвка с бельём
  K.rb('wood', 1.7, .06, .8, -8.4, .7, 6.3, .015); for (const s of [-1, 1]) { K.rb('wood', .08, .7, .66, -8.4 + s * .65, 0, 6.3, .01); K.rb('wood', 1.7, .05, .28, -8.4, .42, 6.3 + s * .72, .012); for (const q of [-1, 1]) K.rb('wood', .07, .42, .22, -8.4 + q * .65, 0, 6.3 + s * .72, .01); } col(-9.3, 5.4, -7.5, 7.2, 0, .9); K.shade(1.9, 1.8, -8.4, 0, 6.3);
  K.cyl('blue', .3, .28, .82, 2.55, .41, -5.4, 28); for (const y of [.12, .7]) K.put('steel', new THREE.TorusGeometry(.3, .012, 6, 32), 2.55, y, -5.4, Math.PI / 2); col(2.2, -5.75, 2.9, -5.05, 0, 1);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) K.cyl(i % 3 ? 'bark' : 'wood', .09, .09, .5, -12.5, .1 + r * .165, -7.6 + i * .19 + (r % 2) * .09, 9, 0, 0, Math.PI / 2); col(-12.8, -7.8, -12.1, -5.7, 0, 1.1);
  for (let i = 0; i < 3; i++) { const z = -9.7 - i * 1.05; K.rb('soil', 5, .2, .72, -7, -.05, z, .08); for (let j = 0; j < 11; j++) leaves(K, -9.2 + j * .44, .26, z, .17, 7, .1); } col(-9.55, -12.2, -4.45, -9.3, 0, .5);
  for (const x of [-15, -10.6]) K.cyl('gray', .04, .04, 2, x, 1, 1.9, 10); K.cyl('white', .006, .006, 4.4, -12.8, 1.95, 1.9, 5, 0, 0, Math.PI / 2); [['linen', -14, .9, .8], ['fabric', -12.8, .7, 1], ['linen', -11.6, .8, .7]].forEach(([m, x, w, h]) => K.rb(m, w, h, .015, x, 1.94 - h, 1.9, .006));
  for (let i = 0; i < 9; i++) { leaves(K, -7.6 + i * .27, .25, .45, .17, 8, .08); K.ball(['red', 'yellow', 'white'][i % 3], .045, -7.6 + i * .27 + rr(-.08, .08), .42 + rr(-.05, .06), .5 + rr(-.08, .08), 1, .7, 1); K.ball(['yellow', 'red'][i % 2], .04, -11.3 + i * .27, .4 + rr(-.05, .05), .5); leaves(K, -11.3 + i * .27, .25, .45, .16, 7, .08); }
  // мачта с антенной
  K.cyl('gray', .05, .05, 3.2, .5, 1.6, -8.2, 14); K.rb('concrete', .5, .16, .5, .5, 0, -8.2, .03); col(.3, -8.4, .7, -8); W.antenna = [.5, 1.5, -8.2];
  // фонарь
  K.cyl('dark', .045, .06, 3, 9.6, 1.5, 7.2, 14); K.rb('dark', .7, .05, .07, 9.3, 2.97, 7.2, .02); K.rb('dark', .34, .06, .16, 9, 2.9, 7.2, .02); K.put(M.lamp, new THREE.BoxGeometry(.28, .015, .11), 9, 2.895, 7.2); col(9.5, 7.1, 9.7, 7.3); K.ball(M.lamp, .07, -4.15, 2.42, .3);
  W.ap = appleTree(K, -11, 8.2); col(-11.3, 7.9, -10.7, 8.5);
  neighbours(KF); W.boardTex = ctex(cv(512, 256), true, false); KF.rb('dark', 5.3, 2.75, .14, -7, 3.2, 26.4, .03); for (const s of [-1, 1]) KF.cyl('gray', .09, .09, 3.4, -7 + s * 1.7, 1.7, 26.5, 12); KF.put(new THREE.MeshStandardMaterial({ map: W.boardTex, roughness: .7 }), new THREE.PlaneGeometry(5.1, 2.55), -7, 4.575, 26.32, 0, Math.PI);
  W.gOut = KO.group(true, true, 9); W.gHouse = KH.group(true, true, 4.5); W.gGar = KG.group(true, true, 3.5); W.gFar = KF.group(false, true, 16); for (const g of [W.gOut, W.gHouse, W.gGar, W.gFar]) { g.traverse(o => { o.matrixAutoUpdate = false; }); scene.add(g); }
  aoRooms(scene); W.dish = dish(scene); vegetation(scene, hq); mountains(scene); skyDome(scene, hq);

  // ---------- подвижное
  W.front = swing(scene, -4.63, 0, 0, .91, 2.06, HF, (k, w, h) => { k.rb('door', w, h, .06, w / 2, 0, 0, .012); for (const y of [.18, 1.12]) for (const s of [-1, 1]) k.rb('door', w - .24, .78, .02, w / 2, y, s * .035, .01); for (const s of [-1, 1]) { k.cyl('steel', .012, .012, .06, w - .09, 1, s * .055, 8, Math.PI / 2); k.rb('steel', .12, .02, .02, w - .13, .99, s * .085, .008); } });
  W.front.col = col(-4.65, -.1, -3.7, .1, 0, 2.2);
  const ZC = GZ1 - .2, YB = 2.3, RR = .38, ARC = Math.PI * RR / 2; W.gdoor = { t: 0, want: 0, sec: [], col: col(4.7, ZC - .06, 8.3, GZ1 + .1, 0, 2.4) }; const H = 2.45 / 5;
  for (const s of [-1, 1]) for (const k of [0, 1]) { const g = k ? new THREE.BoxGeometry(.05, .03, 3.2) : new THREE.BoxGeometry(.05, YB + .1, .03); KG.put('steel', g, 6.5 + s * 1.83, k ? YB + RR : (YB + .1) / 2, k ? ZC - RR - 1.6 : ZC - .04); }
  for (let i = 0; i < 5; i++) { const g = new THREE.Group(), k = new Kit(); k.rb('blue', 3.58, H - .012, .05, 0, -H / 2, 0, .01); for (let j = 0; j < 4; j++) k.rb('blue', .74, H - .16, .018, -1.33 + j * .885, -H / 2 + .08, .03, .008); if (i == 0) k.rb('steel', .3, .03, .05, 0, -H / 2 + .1, .05, .01); g.add(k.group()); scene.add(g); W.gdoor.sec.push(g); }
  W.gdoor.pose = t => W.gdoor.sec.forEach((g, i) => { const s = (i + .5) * H + t * (YB + ARC + .25); let y = s, z = ZC, a = 0; if (s > YB + ARC) { y = YB + RR; z = ZC - RR - (s - YB - ARC); a = Math.PI / 2; } else if (s > YB) { a = (s - YB) / RR; y = YB + RR * Math.sin(a); z = ZC - RR * (1 - Math.cos(a)); } g.position.set(6.5, y, z); g.rotation.x = -a; }); W.gdoor.pose(0);
  const sm = W.scrMat;
  for (const [x, y, z, w, ry] of [[3.44, GF + 1.116, -2.12, .68, Math.PI / 2], [3.443, GF + 1.086, -2.857, .58, Math.PI / 2 + .32], [-2.328, HF + .87, -2.2, 1.12, -Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .56), sm); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); }
  { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(.335, .21), sm); m.rotation.y = -Math.PI / 2; m.position.set(-.008, .13, 0); g.add(m); g.position.set(-3.33 - .034, HF + .757, -4.88); g.rotation.z = -.28; scene.add(g); }
  W.thermo = { c: cv(256, 128) }; W.thermo.t = ctex(W.thermo.c, true, false); const th = new THREE.Mesh(new THREE.PlaneGeometry(.4, .2), new THREE.MeshBasicMaterial({ map: W.thermo.t, toneMapped: false })); th.position.set(3.95, 1.75, -6.87); scene.add(th);
  lights(scene, hq); W.van = van(scene); W.cat = cat(scene); rain(scene, hq); W.sky(12, 0, 0);
  birds(scene); envMap(); return W;
}
function chairOffice(K, x, z) { K.rb('fabric', .5, .1, .5, x, GF + .42, z, .045); K.rb('fabric', .09, .58, .46, x + .27, GF + .56, z, .04, 0, 0, -.12); K.cyl('dark', .03, .03, .34, x, GF + .25, z, 12); for (let i = 0; i < 5; i++) { const a = i * 1.2566; K.rb('dark', .28, .03, .045, x + Math.cos(a) * .14, GF + .06, z + Math.sin(a) * .14, .01, -a); K.ball('black', .03, x + Math.cos(a) * .27, GF + .03, z + Math.sin(a) * .27); } K.shade(.6, .6, x, GF, z); }
// мягкое затемнение по углам комнат
function aoRooms(scene) {
  const c = cv(128), x = c.getContext('2d'), id = x.createImageData(128, 128); for (let j = 0; j < 128; j++)for (let i = 0; i < 128; i++) { const e = Math.min(i, j, 127 - i, 127 - j) / 127, a = Math.exp(-e * 11) * .5 + .02; id.data[(j * 128 + i) * 4 + 3] = a * 255; } x.putImageData(id, 0, 0);
  const m = new THREE.MeshBasicMaterial({ map: ctex(c, false, false), transparent: true, depthWrite: false }), K = new Kit(), P = (w, h) => new THREE.PlaneGeometry(w, h);
  for (const [x0, x1, z0, z1, f, h] of [[-7.88, -2.12, -7.88, -.12, HF, HH], [-11.88, -8.12, -7.88, -.12, HF, HH], [3.12, 9.88, -6.88, .88, GF, GH - GF]]) { const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; K.put(m, P(w, d), cx, f + .012, cz, -Math.PI / 2); K.put(m, P(w, d), cx, f + h - .006, cz, Math.PI / 2); }
  const g = K.group(false, false); g.children[0].renderOrder = 1; scene.add(g);
}
// листва: карточки с нормалями наружу, свет ложится мягко
function leafMat() {
  if (M.leaf) return; const c = cv(256), x = c.getContext('2d');
  for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 96, px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r, s = rr(13, 22); x.save(); x.translate(px, py); x.rotate(a + rr(-.8, .8)); x.fillStyle = `hsl(${rr(82, 104)} ${rr(36, 50)}% ${rr(25, 42)}%)`; x.beginPath(); x.moveTo(-s, 0); x.quadraticCurveTo(0, -s * .85, s, 0); x.quadraticCurveTo(0, s * .85, -s, 0); x.fill(); x.strokeStyle = 'rgba(210,230,150,.35)'; x.beginPath(); x.moveTo(-s, 0); x.lineTo(s, 0); x.stroke(); x.restore(); }
  const g = cv(128), y = g.getContext('2d'); for (let i = 0; i < 34; i++) { const b = rr(6, 122), t = b + rr(-22, 22), h = rr(45, 122), w = rr(2.5, 4.5); y.fillStyle = `hsl(${rr(74, 98)} ${rr(34, 50)}% ${rr(26, 45)}%)`; y.beginPath(); y.moveTo(b - w, 128); y.quadraticCurveTo(b, 128 - h * .6, t, 128 - h); y.quadraticCurveTo(b + w, 128 - h * .6, b + w, 128); y.fill(); }
  const sway = (m, k) => { m.customProgramCacheKey = () => k; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;'); s.uniforms.uT = W.time; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vec3 wp=position;\n#ifdef USE_INSTANCING\n wp+=vec3(instanceMatrix[3]);\n#endif\n transformed.x+=${k};`); }; };
  mat('leaf', { map: ctex(c, true, false), alphaTest: .45, side: THREE.DoubleSide, roughness: .9 }); sway(M.leaf, 'sin(uT*1.3+wp.x*1.7+wp.z)*.03*min(1.,wp.y*.4)');
  mat('blade', { map: ctex(g, true, false), alphaTest: .4, side: THREE.DoubleSide, roughness: 1 }); sway(M.blade, 'sin(uT*1.7+wp.x*2.+wp.z*1.3)*.07*uv.y');
}
function leaves(K, x, y, z, R, n, s) {
  leafMat(); for (let i = 0; i < n; i++) {
    const t = Math.acos(rr(-.7, 1)), f = rnd() * 6.283, r = R * Math.cbrt(rr(.25, 1)), px = r * Math.sin(t) * Math.cos(f), py = r * Math.cos(t), pz = r * Math.sin(t) * Math.sin(f), g = new THREE.PlaneGeometry(1, 1), k = s * rr(1.7, 2.6);
    g.applyMatrix4(_m.compose(_p.set(px, py, pz), _q.setFromEuler(_e.set(rr(-1, 1), rnd() * 6.283, rnd() * 6)), _s.set(k, k, k))); const p = g.attributes.position, N = g.attributes.normal; for (let j = 0; j < 4; j++) { const v = new THREE.Vector3(p.getX(j), p.getY(j) + R * .35, p.getZ(j)).normalize(); N.setXYZ(j, v.x, v.y, v.z); } K.put('leaf', g, x, y, z);
  }
}
function limb(K, pts, r0, r1) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n = 8, g = new THREE.TubeGeometry(c, n, 1, 9), p = g.attributes.position, fr = c.computeFrenetFrames(n, false); for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), r = lerp(r0, r1, i / n); for (let j = 0; j <= 9; j++) { const k = i * 10 + j; _p.fromBufferAttribute(p, k).sub(o).multiplyScalar(r).add(o); p.setXYZ(k, _p.x, _p.y, _p.z); } } K.put('bark', g); }
function appleTree(K, x, z) {
  limb(K, [[x, -.1, z], [x + .1, .8, z], [x - .05, 1.6, z + .05], [x + .05, 2.3, z]], .24, .15);
  const tips = [[1.6, 3.5, .5], [-1.5, 3.4, .7], [.3, 3.8, -1.5], [-.7, 4.3, -.3], [.8, 4.4, .7], [0, 3.3, 1.7]];
  for (const [a, b, c] of tips) { limb(K, [[x, 1.8, z], [x + a * .4, 2.5, z + c * .4], [x + a, b, z + c]], .11, .03); leaves(K, x + a, b + .2, z + c, 1.15, 34, .32); }
  for (let i = 0; i < 42; i++) { const t = tips[i % 6]; const a = rnd() * 6.28; K.ball('orangefruit', .055, x + t[0] + Math.cos(a) * rr(.5, 1.05), t[1] + rr(-.6, .5), z + t[2] + Math.sin(a) * rr(.5, 1.05)); }
}
function vegetation(scene, hq) {
  leafMat(); const T = new Kit(), inst = (kit, list, sh) => { for (const m of kit.group().children) { const I = new THREE.InstancedMesh(m.geometry, m.material, list.length); list.forEach(([x, y, z, s, r], i) => I.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, r, 0)), _s.set(s, s, s)))); I.castShadow = sh; I.receiveShadow = true; I.frustumCulled = false; scene.add(I); } };
  const P = new Kit(); limb(P, [[0, -.1, 0], [.05, 3, 0], [0, 7, .05], [0, 11, 0]], .22, .03); for (let i = 0; i < 12; i++) leaves(P, 0, 1.5 + i * .86, 0, 1.15 - Math.abs(i - 3.5) * .09, 20, .5);
  const L = []; for (let i = 0; i < 9; i++) L.push([-15 + i * 3.7 + rr(-.5, .5), 0, -17 + rr(-1, 1), rr(.75, 1.05), rnd() * 6]); for (let i = 0; i < 14; i++) L.push([(i % 2 ? 1 : -1) * rr(22, 70), 0, rr(-40, 12), rr(.7, 1.2), rnd() * 6]); for (let i = 0; i < 16; i++) L.push([-75 + i * 10 + rr(-2, 2), 0, 27 + rr(0, 3), rr(.75, 1.15), rnd() * 6]); inst(P, L, hq);
  for (const a of [0, 1.05, 2.1]) { const g = new THREE.PlaneGeometry(.62, .34); g.translate(0, .15, 0); const n = g.attributes.normal; for (let i = 0; i < 4; i++)n.setXYZ(i, 0, 1, 0); T.put('blade', g, 0, 0, 0, 0, a); }
  const free = (x, z) => !(x > -12.6 && x < -1.6 && z > -8.6 && z < 1.9) && !(x > 2.3 && x < 10.4 && z > -7.4 && z < 1.4) && !(x > 4.3 && x < 8.7 && z > 0) && !path2(x, z) && !(z > 15.6 && z < 24) && !(x > -9.8 && x < -4.2 && z < -9.1 && z > -12.4), G = [];
  while (G.length < (hq ? 5200 : 1500)) { const far = rnd() < .22, x = far ? rr(-34, 34) : rr(-15.8, 14.8), z = far ? rr(-26, 30) : rr(-12.8, 15.4); if (free(x, z)) G.push([x, 0, z, rr(.45, 1.05), rnd() * 6]); } const cells = {}; for (const g of G) { const k = Math.floor(g[0] / 9) + ',' + Math.floor(g[2] / 9); (cells[k] = cells[k] || []).push(g); }
  const src = T.group().children[0].geometry; W.grass = Object.values(cells).map(l => { const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) g.setAttribute(n, src.attributes[n]); g.setIndex(src.index); let x = 0, z = 0; for (const p of l) { x += p[0]; z += p[2]; } const c = new THREE.Vector3(x / l.length, .2, z / l.length); g.boundingSphere = new THREE.Sphere(c, 7.4); const I = new THREE.InstancedMesh(g, M.blade, l.length); l.forEach(([x, y, z, s, r], i) => I.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, r, 0)), _s.set(s, s, s)))); I.receiveShadow = true; I.userData = { c, n: l.length }; scene.add(I); return I; });
}
const path2 = (x, z) => (x > -4.6 && x < 4.8 && z > 1.7 && z < 4) || (x > 0 && x < 1 && z > -3 && z < 3) || (x > -9.4 && x < -7.4 && z > 5.3 && z < 7.3);
function neighbours(K) {
  const H = (x, z, w, d, h, m, ry) => { K.box(m, w, h, d, x, h / 2, z, ry); const c = Math.cos(ry), s = Math.sin(ry), a = Math.atan2(1.8, d / 2), S = (d / 2 + .5) / Math.cos(a); for (const q of [-1, 1]) K.put('roof', uvBox(new THREE.BoxGeometry(w + .8, .08, S), M.roof), x + q * d / 4 * s * 1.05, h + 1.8 - (d / 4 + .12) * Math.tan(a), z + q * d / 4 * c * 1.05, 0, ry, 0); };
  // дома соседей: стены и вальмовая крыша
  for (const [x, z, w, d, h, m] of [[-30, -4, 9, 7, 2.9, 'plaster'], [29, -5, 10, 7, 3, 'brick'], [-24, 34, 11, 7, 3, 'brick'], [2, 36, 9, 7, 2.9, 'plaster'], [24, 35, 10, 8, 3.1, 'plaster'], [48, 2, 9, 8, 3, 'plaster'], [-52, 0, 10, 8, 3, 'brick'], [-6, -34, 10, 8, 3, 'plaster'], [22, -32, 9, 7, 3, 'brick']]) {
    K.box(m, w, h, d, x, h / 2, z); K.put('roof', uvBox(prism([[-d / 2 - .5, 0], [d / 2 + .5, 0], [0, 2]], w + .8), M.roof), x, h, z, 0, Math.PI / 2); const s = z > 20 ? -1 : 1; for (const q of [-.28, .28]) { K.box('bluewood', 1.5, 1.3, .1, x + q * w, 1.7, z + s * d / 2); K.box('carglass', 1.2, 1, .12, x + q * w, 1.7, z + s * d / 2); }
    K.box('door', 1, 2, .1, x, 1, z + s * d / 2);
  }
  for (let i = 0; i < 90; i++) { const x = -90 + i * 2; if (Math.abs(x) > 17) K.box(i % 7 < 4 ? 'wood' : 'bluewood', 1.96, 1.4, .06, x, .7, 14.2); K.box(i % 9 < 5 ? 'gray' : 'wood', 1.96, 1.5, .06, x, .75, 25.6); }
  for (let i = 0; i < 8; i++) { const x = -70 + i * 20; K.cyl('darkwood', .1, .13, 7, x, 3.5, 24.8, 8); K.box('darkwood', 1.6, .1, .1, x, 6.6, 24.8, Math.PI / 2); for (const s of [-.6, .6]) { const g = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 6.7, 24.8 + s), new THREE.Vector3(x + 10, 5.7, 24.8 + s), new THREE.Vector3(x + 20, 6.7, 24.8 + s)), 10, .015, 4); K.put('black', g); } }
}
function mountains(scene) {
  const n = 420, J = 14, P = [], C = [], I = [], f2 = noiseField(256, 6, 6), N = (u, v) => { const x = ((u % 1) + 1) % 1 * 255, y = ((v % 1) + 1) % 1 * 255; return f2[(y | 0) * 256 + (x | 0)]; };
  const H = []; for (let i = 0; i <= n; i++) { const a = i / n, th = a * Math.PI * 2, north = .32 + .68 * Math.max(0, -Math.sin(th)), peak = (18 + 95 * Math.pow(N(a * 2, .13), 1.6)) * north; for (let j = 0; j < J; j++) { const t = j / (J - 1), rid = 1 - Math.abs(N(a * 5 + t * .06, .3 + t * .16) - .5) * 3.4; H.push(peak * Math.pow(t, 1.25) * (.55 + .45 * lerp(rid, 1, t * t * .6))); } }
  for (let i = 0; i <= n; i++) for (let j = 0; j < J; j++) { const th = i / n * Math.PI * 2, t = j / (J - 1), r = 270 + t * 110, y = H[i * J + j], e = H[Math.min(n, i + 1) * J + j] - y, sh = clamp(.86 + e * .11 * (Math.sin(th) < 0 ? 1 : -1), .58, 1.12), sn = clamp((y - 24 + N(i / n * 9, t) * 14 - 7) / 7, 0, 1); P.push(Math.cos(th) * r, y, Math.sin(th) * r); C.push(lerp(.35, .9, sn) * sh, lerp(.44, .94, sn) * sh, lerp(.47, 1, sn) * sh); if (i < n && j < J - 1) { const k = i * J + j; I.push(k, k + 1, k + J, k + 1, k + J + 1, k + J); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  W.mount = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, toneMapped: false })); W.mount.position.y = -2; W.mount.renderOrder = 5; scene.add(W.mount);
}
function skyDome(scene, hq) {
  const U = W.skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, sc: { value: new THREE.Color() }, night: { value: 0 }, cl: { value: .4 }, T: W.time, cc: { value: new THREE.Color() } };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform vec3 top,hor,sun,sc,cc;uniform float night,cl,T;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<${hq ? 5 : 3};i++){v+=a*n(p);p=p*2.03+17.;a*=.5;}return v;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(y,.55));float s=max(dot(v,sun),0.);c+=sc*(pow(s,900.)*3.+pow(s,24.)*.22+pow(s,4.)*.1);
if(night>.05){vec3 q=v*70.;vec3 iq=floor(q);float st=step(.9945,h(iq.xy+iq.z*7.31))*smoothstep(.32,.05,length(fract(q)-.5));c+=st*night*smoothstep(0.,.25,y);float mo=max(dot(v,normalize(vec3(-.45,.62,.5))),0.);c+=vec3(.9,.92,.85)*smoothstep(.9994,.9997,mo)*night+vec3(.1,.13,.2)*pow(mo,60.)*night;}
if(v.y>.01){vec2 p=v.xz/(v.y+.12)*1.1+T*.004;float f=smoothstep(1.02-cl,1.32-cl,fb(p)*1.35+.12)*smoothstep(.01,.2,v.y);float sh=fb(p+sun.xz*.12);c=mix(c,cc*(.78+.4*sh),f*.9);}
gl_FragColor=vec4(c,1.);}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), m); s.renderOrder = 6; s.frustumCulled = false; scene.add(s); W.dome = s;
}
function lights(scene, hq) {
  W.hemi = new THREE.HemisphereLight('#cfe3ff', '#7d7354', .6); scene.add(W.hemi);
  const s = W.sun = new THREE.DirectionalLight('#fff', 2); s.castShadow = true; s.shadow.mapSize.setScalar(hq ? 2048 : 1024); const c = s.shadow.camera; c.left = -19; c.right = 19; c.top = 19; c.bottom = -19; c.near = 5; c.far = 90; s.shadow.bias = -.0004; s.shadow.normalBias = .035; s.target.position.set(-1, 0, 0); scene.add(s, s.target);
  const p = (x, y, z, i, d, c = '#ffd9a3') => ({ p: new THREE.Vector3(x, y, z), d, c: new THREE.Color(c), want: 0 }); // мест света четыре, ламп две: горят ближайшие
  W.lamps = [0, 1].map(() => { const l = new THREE.PointLight('#fff', 0, 9, 1.6); scene.add(l); return l; });
  W.pts = { garage: p(6.5, 2.45, -2.6, 1.5, 10, '#fff0dc'), living: p(-5, 2.4, -4, 1.4, 9), bed: p(-10, 2.4, -4.2, 1, 7), pc: p(3.75, 1.55, -.95, 1.5, 3.2, '#fff4e4'), yard: p(7.6, 2.8, 7.2, 1.6, 15) };
}
const pal = { day: ['#3f86c9', '#bcd9ea', '#fff3df', '#ffffff'], gold: ['#4a6a9c', '#f0b98a', '#ffb066', '#f6c6a4'], night: ['#0a1428', '#1a2740', '#000000', '#1c2638'] }; const PC = {}; for (const k in pal) PC[k] = pal[k].map(h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; });
W.sky = (h, cloud, rainK) => { // h — час, облачность и дождь 0..1
  const a = (h - 5.6) / 14.8 * Math.PI, e = Math.sin(a), day = clamp((e + .02) / .4, 0, 1), up = clamp((e + .22) / .26, 0, 1), U = W.skyU, dim = 1 - .5 * cloud;
  const mix = i => [0, 1, 2].map(k => lerp(lerp(PC.night[i][k], PC.gold[i][k], up), PC.day[i][k], day)), g = (c, t) => { const m = (c[0] + c[1] + c[2]) / 3; return c.map(v => lerp(v, m * .85, t)); };
  const T = g(mix(0), cloud * .8), R = g(mix(1), cloud * .8), Sx = mix(2), Cc = g(mix(3), cloud * .5); U.top.value.setRGB(...T); U.hor.value.setRGB(...R); U.sc.value.setRGB(...Sx).multiplyScalar(1 - cloud * .8); U.cc.value.setRGB(...Cc).multiplyScalar(1 - rainK * .35); U.night.value = (1 - up) * (1 - cloud); U.cl.value = .42 + cloud * .5;
  U.sun.value.set(Math.cos(a) * .8, Math.max(e, -.2) * .95 + .02, .5).normalize(); W.scene.fog = W.scene.fog || new THREE.Fog(0, 30, 260); W.scene.fog.color.setRGB(...R); W.scene.fog.near = lerp(45, 8, rainK); W.scene.fog.far = lerp(330, 130, rainK); W.mount.material.color.setRGB(lerp(R[0], 1, .3) * lerp(.35, 1, up), lerp(R[1], 1, .3) * lerp(.35, 1, up), lerp(R[2], 1, .3) * lerp(.38, 1, up));
  const s = W.sun, v = e > -.03 ? U.sun.value : _p.set(-.45, .62, .5).normalize(); s.position.copy(v).multiplyScalar(45).add(s.target.position); const k = e > -.03 ? clamp((e + .03) * 6, 0, 1) : clamp((-.03 - e) * 8, 0, 1) * .14; s.intensity = (e > -.03 ? 2.25 * k * lerp(1, .12, cloud) : k); s.color.setStyle(e > -.03 ? '#fff' : '#9fb8e8'); if (e > -.03) s.color.setRGB(1, lerp(.62, .93, day), lerp(.34, .82, day));
  W.hemi.intensity = lerp(.13, .62, up) * lerp(1, .95, cloud) * (W.low ? 1.45 : 1); W.hemi.color.setRGB(lerp(.45, .82, up), lerp(.58, .9, up), 1);
  const en = lerp(.08, .75, up) * dim; if (Math.abs(en - (W._en || 0)) > .02) { W._en = en; for (const m of MATS) m.envMapIntensity = en * (m.userData.inside ? .55 : 1); }
  M.ceil.emissiveIntensity = lerp(.1, .34, up); W.dark = 1 - up * .75 - day * .25; W.up = up;
};
W.lightTick = (dt, eye) => {
  const L = Object.values(W.pts).filter(s => s.want > .01).sort((a, b) => a.p.distanceToSquared(eye) - b.p.distanceToSquared(eye)).slice(0, 2);
  for (const l of W.lamps) if (l.s && !L.includes(l.s)) { l.intensity -= dt * 6; if (l.intensity <= 0) { l.intensity = 0; l.s = null; } }
  for (const s of L) if (!W.lamps.some(l => l.s == s)) { const l = W.lamps.find(l => !l.s); if (l) { l.s = s; l.position.copy(s.p); l.color.copy(s.c); l.distance = s.d; l.intensity = 0; } }
  for (const l of W.lamps) if (l.s && L.includes(l.s)) l.intensity += clamp(l.s.want - l.intensity, -dt * 6, dt * 6);
};
// простой режим для слабых устройств: дешёвые материалы без бликов и рельефа
W.setLow = on => { W.low = on; for (const sc of [W.scene, W.hs]) if (sc) sc.traverse(o => { if (!o.isMesh) return; const m = o.material; if (on && m.isMeshStandardMaterial) { if (!m.userData.low) { const l = m.userData.low = new THREE.MeshLambertMaterial({ map: m.map, color: m.color, alphaTest: m.alphaTest, transparent: m.transparent, opacity: m.opacity, side: m.side, depthWrite: m.depthWrite, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity }); l.userData.hi = m; if (m === M.leaf || m === M.blade) { l.onBeforeCompile = m.onBeforeCompile; l.customProgramCacheKey = m.customProgramCacheKey; } if (m.map == null && m.metalness > .5) l.color = m.color.clone().multiplyScalar(.8); } o.material = m.userData.low; } else if (!on && m.userData.hi) o.material = m.userData.hi; }); };
function envMap() { const p = new THREE.PMREMGenerator(W.r), s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){vec3 v=normalize(d);vec3 c=v.y>0.?mix(vec3(.62,.72,.8),vec3(.12,.3,.6),pow(v.y,.6)):mix(vec3(.35,.34,.26),vec3(.12,.12,.09),-v.y);c+=vec3(5.,4.5,3.8)*pow(max(dot(v,normalize(vec3(.5,.7,.5))),0.),60.);gl_FragColor=vec4(c,1.);}' }))); W.scene.environment = p.fromScene(s, .02).texture; p.dispose(); }
function dish(scene) { const g = new THREE.Group(), k = new Kit(), pr = []; for (let i = 0; i <= 10; i++) { const r = i / 10 * .55; pr.push(new THREE.Vector2(r, r * r * .55)); } for (let i = 10; i >= 0; i--) { const r = i / 10 * .55; pr.push(new THREE.Vector2(r, r * r * .55 - .015)); } k.put('white', new THREE.LatheGeometry(pr, 36), 0, 0, 0, Math.PI / 2 + .6); k.cyl('gray', .012, .012, .55, 0, -.02, .26, 8, 1.1); k.rb('dark', .08, .08, .12, 0, .08, .5, .02); k.rb('gray', .1, .2, .14, 0, -.12, -.04, .02); g.add(k.group()); g.position.set(.5, 3.25, -8.2); g.rotation.y = .3; scene.add(g); return g; }
function van(scene) {
  const g = new THREE.Group(), k = new Kit(); // едет вдоль дороги, нос в -x
  k.put('van', prism([[-2.55, .42], [2.5, .42], [2.55, 2.2], [2.4, 2.35], [-.9, 2.35], [-1.25, 2.28], [-2.0, 1.42], [-2.5, 1.25], [-2.62, .9]], 1.95, .07)); k.put('carglass', prism([[-1.95, 1.4], [-1.28, 2.18], [-1.18, 2.2], [-1.8, 1.42]], 1.7, .02), -.06, .02, 0); for (const s of [-1, 1]) { k.put('carglass', prism([[-1.75, 1.42], [-1.2, 2.08], [-.55, 2.08], [-.55, 1.42]], .02, 0), 0, 0, s * .975); k.box('blue', 2.7, .34, .012, 1.0, 1.35, s * .98); k.box('dark', .02, 1.6, .012, -.42, 1.4, s * .98); for (const x of [-1.65, 1.6]) { k.cyl('rubber', .36, .36, .24, x, .36, s * .86, 28, Math.PI / 2); k.cyl('steel', .2, .2, .25, x, .36, s * .865, 20, Math.PI / 2); } k.rb('white', .04, .16, .3, -2.58, .84, s * .68, .02); k.rb('red', .04, .3, .14, 2.55, 1, s * .85, .02); }
  k.rb('dark', .12, .22, 1.9, -2.58, .4, 0, .05); k.rb('dark', .1, .2, 1.9, 2.56, .4, 0, .04); const t = new THREE.MeshStandardMaterial({ map: label('Бегом · доставка', { w: 512, h: 64, bg: '#1b4f92', fg: '#fff', font: '700 44px Onest,sans-serif' }), roughness: .4 }); for (const s of [-1, 1]) k.put(t, new THREE.PlaneGeometry(2.6, .325), 1, 1.35, s * .99, 0, s < 0 ? Math.PI : 0); g.add(k.group()); g.position.set(200, 0, 18.9); g.visible = false; scene.add(g); return { g, st: 0 };
}
function cat(scene) {
  const g = new THREE.Group(), k = new Kit(); k.ball('fur', .13, 0, .13, 0, 1.75, .85, 1); k.ball('fur', .11, -.13, .14, 0, 1, 1, 1.1); k.ball('fur', .1, .14, .15, .02, 1, .95, 1); k.ball('fur2', .08, .17, .1, .05, 1, .7, .9); const h = new THREE.Group(), q0 = new Kit(), X = .22, Y = .19, Z = .03; q0.ball('fur', .085, .25 - X, .21 - Y, .03 - Z, 1, .92, 1); q0.ball('fur2', .04, .32 - X, .185 - Y, .03 - Z, .9, .75, 1); q0.ball('skin', .011, .357 - X, .2 - Y, .03 - Z); for (const s of [-1, 1]) { q0.put('fur', new THREE.ConeGeometry(.034, .075, 14), .24 - X, .3 - Y, s * .048, s * .2, 0, -.1); q0.rb('black', .006, .005, .032, .322 - X, .222 - Y, s * .034, .002, 0, s * .25); } h.add(q0.group()); h.position.set(X, Y, Z); g.add(h); for (const s of [-1, 1]) k.ball('fur2', .035, .24, .035, .03 + s * .06, 1.7, .7, 1); g.add(k.group());
  const t = new THREE.Group(), q = new Kit(); q.put('fur', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [-.12, -.02, .06], [-.13, -.03, .2], [0, -.03, .28]].map(p => new THREE.Vector3(...p))), 16, .028, 10)); t.add(q.group()); t.position.set(-.2, .08, 0); g.add(t); scene.add(g); return { g, t, h, spots: [[-7.3, HF + .56, -1.95, 1.3], [-11.45, HF + .6, -5.98, .2], [-8.8, .76, 6.3, 2.6], [8.9, GF, -1.4, 2.5], [-3.4, .12, 1.0, -1.2]], i: 4 };
}
function rain(scene, hq) { const n = hq ? 900 : 400, p = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = rr(-9, 9), y = rr(0, 9), z = rr(-9, 9); p.set([x, y, z, x + .02, y + .32, z], i * 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); W.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#c8d8e4', transparent: true, opacity: .4 })); W.rain.frustumCulled = false; W.rain.visible = false; scene.add(W.rain); }
function screenTex() { const c = cv(512, 288); return { c, tex: ctex(c, true, false) }; }

// ---------- предметы, которые покупает игрок
const frontTex = {}; function front(t) {
  if (frontTex[t]) return frontTex[t]; const c = cv(512, 128), x = c.getContext('2d'); x.fillStyle = ['#4d565f', '#34506f', '#3a3f45', '#2b2d33'][t]; x.fillRect(0, 0, 512, 128); x.fillStyle = '#0b0d10'; if (t < 2) for (let i = 0; i < 4; i++) { x.fillRect(24 + i * 88, 18, 78, 92); x.fillStyle = '#4b545d'; x.fillRect(30 + i * 88, 88, 66, 12); x.fillStyle = '#0b0d10'; } else for (let i = 0; i < 22; i++)for (let j = 0; j < 7; j++) { x.beginPath(); x.arc(28 + i * 16 + (j % 2) * 8, 18 + j * 15, 5, 0, 7); x.fill(); }
  x.fillStyle = ['#c9d1d8', '#6fa8e0', '#e3a51c', '#d8432c'][t]; x.fillRect(400, 0, 6, 128); x.font = '700 26px Onest,sans-serif'; x.fillText(['Малыш', 'Работяга', 'Атлант', 'Титан'][t], 418, 44, 86); return frontTex[t] = new THREE.MeshStandardMaterial({ map: ctex(c, true, false), roughness: .45, metalness: .3 });
}
const LED = { ok: new THREE.MeshBasicMaterial({ color: '#4dff9a' }), ok2: new THREE.MeshBasicMaterial({ color: '#1c7a48' }), warn: new THREE.MeshBasicMaterial({ color: '#ffb02e' }), bad: new THREE.MeshBasicMaterial({ color: '#ff3a20' }), off: new THREE.MeshBasicMaterial({ color: '#15181b' }) };
function serverMesh(t) { const k = new Kit(); k.rb('gray', .66, .25, .62, 0, -.125, 0, .008); k.put(front(t), new THREE.PlaneGeometry(.65, .235), 0, 0, .3115); for (const s of [-1, 1]) k.rb('steel', .015, .16, .03, s * .305, -.08, .325, .006); const g = k.group(true, true); const l = new THREE.Mesh(new THREE.PlaneGeometry(.018, .13), LED.off); l.position.set(.262, 0, .314); g.add(l); g.userData.led = l; const d = new THREE.Mesh(new THREE.PlaneGeometry(.65, .235), new THREE.MeshBasicMaterial({ color: '#8d8069', transparent: true, opacity: 0, depthWrite: false })); d.position.z = .3135; g.add(d); g.userData.dust = d; return g; }
function thing(k) { // предмет в руках, на полу и на месте
  const K = new Kit();
  if (k == 'usb') { K.rb('blue', .07, .02, .16, 0, 0, 0, .009); K.rb('steel', .045, .012, .05, 0, .004, -.1, .003); }
  else if (k == 'tools') { K.rb('red', .46, .2, .22, 0, 0, 0, .03); K.rb('steel', .1, .05, .012, 0, .1, .112, .004); K.cyl('steel', .013, .013, .3, 0, .29, 0, 10, 0, 0, Math.PI / 2); for (const s of [-1, 1]) K.cyl('steel', .01, .01, .1, s * .14, .24, 0, 8); }
  else if (k == 'fanon') { K.cyl('white', .2, .22, .04, 0, .02, 0, 28); K.cyl('white', .02, .02, 1, 0, .5, 0, 12); K.ball('white', .09, 0, 1.1, -.06, 1, 1, 1.2); for (let i = 0; i < 3; i++) K.put('steel', new THREE.TorusGeometry(.12 + i * .07, .005, 6, 36), 0, 1.1, .08); for (let i = 0; i < 10; i++) K.rb('steel', .008, .52, .006, 0, .84, .085, .002, 0, 0, i * .314); }
  else if (k == 'acon') { K.rb('white', .26, .32, 1.0, 0, -.16, 0, .05); K.rb('gray', .02, .05, .86, .125, -.13, 0, .008); K.box(LED.ok, .004, .012, .03, .131, .06, .4); }
  else if (k == 'upson') { K.rb('gray', .55, .9, .55, 0, 0, 0, .03); K.rb('dark', .4, .26, .02, 0, .56, .275, .01); K.box(LED.ok, .2, .04, .01, 0, .69, .29); for (let i = 0; i < 5; i++) K.rb('dark', .4, .015, .012, 0, .12 + i * .06, .276, .004); }
  else if (k == 'solaron') { K.rb('panel', 2, .05, 1.5, 0, .72, 0, .012, 0, .5); for (let i = -2; i <= 2; i++) K.box('steel', .012, .056, 1.5, i * .4, .745, 0, 0, .5); for (let i = -1; i <= 1; i++) K.box('steel', 2, .056, .012, 0, .745 - i * .24, i * .44, 0, .5); for (const s of [-1, 1]) { K.cyl('gray', .025, .025, 1.05, s * .85, .52, -.6, 8); K.cyl('gray', .025, .025, .4, s * .85, .2, .6, 8); } }
  else if (k == 'rackon') { for (const a of [-1, 1]) for (const b of [-1, 1]) K.rb('rackm', .05, 2.02, .05, a * .37, 0, b * .32, .006); K.rb('rackm', .8, .06, .72, 0, 2.02, 0, .01); K.rb('rackm', .8, .08, .72, 0, 0, 0, .01); for (const s of [-1, 1]) K.box('rackm', .012, 1.95, .62, s * .392, 1.05, 0); K.box('rackm', .74, 1.95, .012, 0, 1.05, -.34); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) K.box('steel', .03, .015, .6, s * .345, SLOTY(i) - .135, 0); K.shade(.9, .8, 0, 0, 0); }
  else if (k == 'robot') { K.cyl('white', .17, .17, .08, 0, .055, 0, 36); K.cyl('dark', .172, .172, .02, 0, .03, 0, 36); K.cyl('dark', .05, .05, .03, .04, .1, 0, 20); K.box(LED.ok, .02, .004, .05, -.09, .097, 0); }
  else { const big = PARTS[k] ? [.4, .2, .3] : MARKET[k] ? (MARKET[k].big ? [.78, .5, .5] : [.52, .38, .4]) : { rack: [.7, .55, .5], ac: [.9, .4, .4], solar: [1, .7, .16], fan: [.5, .5, .4], ups: [.55, .5, .5] }[k] || [.62, .3, .5]; K.rb('card', big[0], big[1], big[2], 0, 0, 0, .012); K.put(new THREE.MeshStandardMaterial({ map: label(ITEM(k).n.replace(/«|»/g, '').replace(' ', '\n'), { w: 256, h: 110, font: '700 27px Onest,sans-serif' }), roughness: .9 }), new THREE.PlaneGeometry(Math.min(.44, big[0] * .8), .19), 0, big[1] / 2, big[2] / 2 + .003); }
  return K.group();
}
