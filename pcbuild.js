// Комплектующие и сборка компьютера руками
const PARTS = {
  p_cpu1: { s: 'cpu', t: 1, n: 'Процессор на 4 ядра', d: 'Сделки идут быстрее: серверы держат на 5% больше людей', p: 350 },
  p_cpu2: { s: 'cpu', t: 2, n: 'Процессор на 8 ядер', d: 'Серверы держат на 10% больше людей', p: 1600, need: { cool: 1 } },
  p_cpu3: { s: 'cpu', t: 3, n: 'Процессор на 16 ядер', d: 'Серверы держат на 15% больше людей', p: 6500, need: { cool: 2, psu: 1 } },
  p_cool1: { s: 'cool', t: 1, n: 'Башенный кулер', d: 'Без него мощный процессор перегреется', p: 140 },
  p_cool2: { s: 'cool', t: 2, n: 'Водяное охлаждение', d: 'Нужно для самого мощного процессора', p: 750 },
  p_ram1: { s: 'ram', t: 1, n: 'Память 16 ГБ', d: 'Можно открыть 5 окон сразу', p: 180 },
  p_ram2: { s: 'ram', t: 2, n: 'Память 64 ГБ с подсветкой', d: 'Можно открыть 8 окон сразу', p: 900 },
  p_gpu1: { s: 'gpu', t: 1, n: 'Видеокарта', d: 'Фильтр отсекает часть атаки: бить меньше запросов', p: 600 },
  p_gpu2: { s: 'gpu', t: 2, n: 'Видеокарта с тремя вентиляторами', d: 'Фильтр отсекает почти половину атаки', p: 3200, need: { psu: 1 } },
  p_ssd1: { s: 'ssd', t: 1, n: 'Диск SSD на 500 ГБ', d: 'Компьютер и программы открываются быстрее', p: 160 },
  p_ssd2: { s: 'ssd', t: 2, n: 'Диск NVMe на 2 ТБ', d: 'Программы открываются мгновенно', p: 620 },
  p_psu1: { s: 'psu', t: 1, n: 'Блок питания на 850 Вт', d: 'Нужен мощным деталям', p: 260 },
  p_fan1: { s: 'fan', t: 1, n: 'Вентиляторы с подсветкой', d: 'Красиво светятся. Уют +4', p: 120 }
};
const SLOTN = { cpu: 'Процессор', cool: 'Охлаждение', ram: 'Память', gpu: 'Видеокарта', ssd: 'Диск', psu: 'Блок питания', fan: 'Вентиляторы' };
const PART0 = { cpu: 'Старый на 2 ядра', cool: 'Маленький кулер', ram: '4 ГБ', gpu: 'Нет', ssd: 'Старый жёсткий диск', psu: 'На 400 Вт', fan: 'Нет' };
const low1 = t => t[0].toLowerCase() + t.slice(1);
const Pc = {
  windows: () => [3, 5, 8][S.pc.ram], delay: () => [620, 260, 60][S.pc.ssd], boot: () => [2600, 1500, 800][S.pc.ssd], cap: () => 1 + S.pc.cpu * .05, need: () => 14 - S.pc.gpu * 3,
  name: s => S.pc[s] ? Object.values(PARTS).find(p => p.s == s && p.t == S.pc[s]).n : PART0[s],
  score: () => Math.round((S.pc.cpu / 3 * 30 + S.pc.ram / 2 * 18 + S.pc.gpu / 2 * 22 + S.pc.ssd / 2 * 16 + S.pc.cool / 2 * 8 + S.pc.psu * 6) * .92 + 8),
  lack(k) { const n = PARTS[k].need || {}; for (const s in n) if (S.pc[s] < n[s]) return Object.values(PARTS).find(p => p.s == s && p.t == n[s]).n; return ''; }
};
const CASE = [3.5, GF + .77, -1.62];
// место детали внутри корпуса, от середины дна
const SPOT = { cpu: () => [-.07, .335, -.066], cool: () => [-.07, .335, -.058], ram: () => [.05, .335, -.066], gpu: () => [-.06, .205, -.045], ssd: t => t == 2 ? [.045, .235, -.068] : [.14, .1, -.02], psu: () => [-.12, .06, -.005], fan: () => [.2, .24, 0] };
const TAPS = {
  cpu: [['lever', [-.035, .335, -.05], 'Закрой рычаг сокета'], ['paste', [-.07, .335, -.055], 'Нанеси термопасту']],
  cool: [['screw', [-.115, .38, -.03], 'Закрути винты кулера'], ['screw', [-.025, .38, -.03]], ['screw', [-.115, .29, -.03]], ['screw', [-.025, .29, -.03]], ['plug', [.012, .4, -.05], 'Подключи провод кулера']],
  ram: [['latch', [.05, .408, -.04], 'Защёлкни память сверху и снизу'], ['latch', [.05, .262, -.04]]],
  gpu: [['screw', [-.19, .235, -.02], 'Закрути винты видеокарты'], ['screw', [-.19, .175, -.02]], ['plug', [.07, .225, -.02], 'Подключи питание видеокарты']],
  ssd: [['screw', [.1, .1, .02], 'Закрепи диск'], ['plug', [.17, .1, .02], 'Подключи кабель']],
  psu: [['screw', [-.19, .09, .07], 'Закрути винты блока питания'], ['screw', [-.05, .03, .07]], ['plug', [.012, .3, -.05], 'Подключи питание платы']],
  fan: [['screw', [.18, .38, .03], 'Закрепи вентиляторы'], ['screw', [.18, .1, .03]], ['plug', [.012, .18, -.05], 'Подключи провод вентиляторов']]
};
function pcMats() {
  if (M.pcb) return; const c = cv(256), x = c.getContext('2d'); x.fillStyle = '#17352f'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#2f6b5c'; x.lineWidth = 2; for (let i = 0; i < 46; i++) { let a = rnd() * 256, b = rnd() * 256; x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 3; j++) { rnd() < .5 ? a += rr(-60, 60) : b += rr(-60, 60); x.lineTo(a, b); } x.stroke(); } for (let i = 0; i < 40; i++) { x.fillStyle = ['#0b1614', '#8c8f92', '#c9a13f'][i % 3]; x.fillRect(rnd() * 250, rnd() * 250, rr(4, 14), rr(4, 9)); }
  M.pcb = new THREE.MeshStandardMaterial({ map: ctex(c, true, false), roughness: .5, emissive: '#1f4a40', emissiveIntensity: .35 }); solid('caseIn', '#8a959f', .6, .1); solid('gold', '#d9ae4a', .3, .7); solid('beige', '#d9d2bd', .6); solid('gpuB', '#30363d', .4, .4); solid('pasteG', '#c9ced2', .7);
  M.rgb = new THREE.MeshBasicMaterial({ color: '#ffa136' }); M.glassC = new THREE.MeshStandardMaterial({ color: '#9fb6c4', roughness: .05, metalness: .2, transparent: true, opacity: .16, depthWrite: false }); M.ring = new THREE.MeshBasicMaterial({ color: '#ffa136', transparent: true, depthTest: false }); M.cable = new THREE.MeshStandardMaterial({ color: '#1b1e22', roughness: .8 }); W._en = -1;
}
function blades(r, m = 'dark') { const k = new Kit(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; k.rb(m, r * .85, r * .36, .004, Math.cos(a) * r * .5, Math.sin(a) * r * .5 - r * .18, 0, .002, 0, .5, a); } k.cyl(m, r * .28, r * .28, .012, 0, 0, 0, 16, Math.PI / 2); const g = k.group(false, false); g.userData.spin = 1; return g; }
function fanMesh(r, z, rim = 'dark') { const g = new THREE.Group(), k = new Kit(); k.put(rim, new THREE.TorusGeometry(r, r * .1, 8, 30), 0, 0, 0); g.add(k.group(false, false)); g.add(blades(r)); g.position.z = z; return g; }
function partMesh(s, t) {
  const G = new THREE.Group(), k = new Kit(), add = (o, x, y) => { o.position.x = x; o.position.y = y; G.add(o); };
  if (s == 'cpu') { k.rb('pcb', .052, .052, .006, 0, -.026, 0, .001); k.rb('steel', .04, .04, .006, 0, -.02, .005, .003); if (t) for (let i = 0; i < t; i++) k.rb('gold', .006, .006, .002, -.01 + i * .01, -.003, .0085, .001); }
  if (s == 'cool') {
    if (t == 0) { k.rb('steel', .068, .068, .022, 0, -.034, .012, .003); add(fanMesh(.031, .03), 0, 0); }
    if (t == 1) { k.rb('steel', .05, .05, .02, 0, -.025, .012, .003); for (let i = 0; i < 11; i++) k.rb('steel', .1, .11, .0025, 0, -.055, .026 + i * .0052, .001); for (const a of [-.03, 0, .03]) k.cyl('orangefruit', .004, .004, .07, a, .057, .05, 8, Math.PI / 2); add(fanMesh(.046, .092), 0, 0); }
    if (t == 2) { k.cyl('black', .034, .036, .03, 0, 0, .02, 28, Math.PI / 2); k.put(M.rgb, new THREE.TorusGeometry(.028, .003, 8, 30), 0, 0, .037); for (const a of [-1, 1]) k.put('black', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[a * .012, .02, .03], [.05 + a * .012, .05, .06], [.13 + a * .014, .07, .05], [.15 + a * .014, .095, .02]].map(p => new THREE.Vector3(...p))), 18, .0065, 8)); k.rb('black', .3, .024, .11, .06, .083, .04, .005); for (let i = 0; i < 16; i++) k.box('steel', .002, .006, .1, -.08 + i * .018, .082, .04); }
  }
  if (s == 'ram') { const n = [1, 2, 4][t]; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .012; k.rb(t ? 'black' : 'pcb', .006, .134, .034, x, -.067, .02, .001); if (t == 1) k.rb('red', .0065, .11, .02, x, -.055, .024, .001); if (t == 2) k.rb(M.rgb, .0066, .13, .006, x, -.065, .038, .002); } }
  if (s == 'gpu' && t) { const L = t == 2 ? .29 : .22, H = t == 2 ? .1 : .085, D = t == 2 ? .05 : .036, n = t == 2 ? 3 : 2; k.rb('gpuB', L, H, D, L / 2 - .13, -H / 2, .02, .008); k.rb('steel', .004, H + .02, D + .012, -.132, -H / 2 - .005, .02, .001); k.rb('gold', .1, .006, .004, -.05, -H / 2 - .004, 0, .001); if (t == 2) k.box(M.rgb, L * .9, .004, .004, L / 2 - .13, H / 2 - .006, .046); for (let i = 0; i < n; i++) add(fanMesh(H * .38, .022 + D / 2, t == 2 ? 'steel' : 'dark'), -.13 + L * (i + .5) / n, 0); }
  if (s == 'ssd') { if (t == 0) { k.rb('steel', .1, .066, .024, 0, -.033, 0, .003); k.cyl('gray', .025, .025, .002, -.01, 0, .013, 24, Math.PI / 2); k.rb('beige', .05, .016, .001, .015, -.026, .0125, .0004); } if (t == 1) { k.rb('black', .1, .066, .009, 0, -.033, 0, .003); k.rb('orangefruit', .06, .012, .001, 0, .008, .005, .0004); } if (t == 2) { k.rb('black', .09, .024, .005, 0, -.012, .003, .001); k.box(M.rgb, .05, .003, .002, 0, 0, .0065); } }
  if (s == 'psu') { k.rb(t ? 'black' : 'gray', .165, .088, .16, 0, -.044, 0, .004); k.rb(t ? 'orangefruit' : 'beige', .08, .026, .001, 0, -.01, .0805, .0004); for (let i = 0; i < 5; i++) k.box('dark', .05, .003, .002, .045, -.026 + i * .006, .0808); }
  if (s == 'fan' && t) for (const y of [-.14, 0, .14]) { const f = new THREE.Group(), q = new Kit(); q.put(M.rgb, new THREE.TorusGeometry(.055, .005, 8, 34), 0, 0, 0); q.put('black', new THREE.TorusGeometry(.063, .006, 8, 34), 0, 0, 0); f.add(q.group(false, false)); f.add(blades(.052, 'white')); f.rotation.y = Math.PI / 2; f.position.set(.027, y, 0); G.add(f); }
  if (k.b.size) G.add(k.group(false, true)); return G;
}
function caseMesh(pc) {
  pcMats(); const G = new THREE.Group(), k = new Kit(), w = .44, h = .47, d = .21; k.box('caseIn', w, h, .006, 0, h / 2, -d / 2); k.box('dark', w, .008, d, 0, .004, 0); k.box('dark', w, .008, d, 0, h - .004, 0); k.box('dark', .008, h, d, -w / 2, h / 2, 0);
  k.box('dark', .008, h, .035, w / 2, h / 2, -.088); k.box('dark', .008, h, .035, w / 2, h / 2, .088); k.box('dark', .008, .04, d, w / 2, .02, 0); k.box('dark', .008, .04, d, w / 2, h - .02, 0); if (!pc.fan) k.box('dark', .006, h, d, w / 2, h / 2, 0);
  k.rb('black', .28, .3, .006, -.05, .15, -.085, .002); k.box(M.pcb, .27, .29, .006, -.05, .3 - .002, -.081); k.box('black', .012, .15, .008, .05, .335, -.076); k.rb('steel', .075, .075, .005, -.07, .2975, -.077, .002); k.rb('black', .19, .009, .009, -.08, .168, -.076, .002); k.rb('gray', .03, .11, .014, -.165, .33, -.07, .003); for (let i = 0; i < 6; i++) k.cyl('gold', .004, .004, .012, .02 + (i % 3) * .012, .2 + ((i / 3) | 0) * .014 - .035, -.072, 8, Math.PI / 2);
  k.cyl('steel', .009, .009, .004, w / 2 + .004, h - .02, .05, 16, 0, 0, Math.PI / 2); for (const x of [-.17, .17]) for (const z of [-.07, .07]) k.cyl('rubber', .014, .014, .01, x, -.004, z, 12); G.add(k.group());
  const P = G.userData.parts = {}; for (const s in SPOT) if (pc[s] || !['gpu', 'fan'].includes(s)) { const m = partMesh(s, pc[s]); m.position.set(...SPOT[s](pc[s])); G.add(m); P[s] = m; }
  const wires = new Kit(), tube = (pts, r = .004) => wires.put(M.cable, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 16, r, 6)); tube([[-.04, .07, .02], [.07, .1, 0], [.08, .28, -.03], [.012, .3, -.07]], .007); tube([[-.04, .05, .02], [.05, .05, .05], [.13, .06, .04], [.15, .09, 0]]); if (pc.gpu) tube([[-.04, .08, .03], [.12, .12, .05], [.12, .22, .04], [.08, .235, 0]], .006); G.userData.wires = wires.group(false, true); G.add(G.userData.wires);
  const pn = new Kit(); pn.box(M.glassC, w - .02, h - .02, .004, 0, h / 2, 0); for (const y of [.008, h - .008]) pn.box('dark', w, .016, .008, 0, y, 0); for (const x of [-1, 1]) { pn.box('dark', .016, h, .008, x * (w / 2 - .008), h / 2, 0); } const p = G.userData.panel = pn.group(false, false); p.position.z = d / 2 + .004; G.add(p); G.position.set(...CASE); return G;
}
function syncCase() { if (W.case) { W.scene.remove(W.case); W.case.traverse(o => o.geometry && o.geometry.dispose()); } W.case = caseMesh(S.pc); W.scene.add(W.case); W.spin = []; W.case.traverse(o => o.userData.spin && W.spin.push(o)); if (W.low) W.setLow(true); }

const Build = {
  on: false, start(k) {
    const p = PARTS[k], lack = Pc.lack(k); if (lack) return say('Сначала поставь: ' + lack); if (S.pc[p.s] >= p.t) return say('В компьютере уже стоит деталь не хуже');
    Build.on = true; Build.k = k; Build.p = p; Build.i = -1; Build.done = 0; UI.kind = 'build'; Game.release(); $('#hud').classList.add('osed'); $('#build').hidden = false; $('#bname').textContent = p.n; Anim.el($('#build'), [{ transform: 'translate(-50%,40px)', opacity: 0 }, { transform: 'translate(-50%,0)', opacity: 1 }], 260);
    const s = p.s, st = [['open', 'Нажми на стеклянную крышку, чтобы снять её']]; if (s == 'cpu') st.push(['off', 'Сними кулер, он закрывает процессор']); if (S.pc[s] || !['gpu', 'fan'].includes(s)) st.push(['out', 'Нажми на старую деталь, чтобы вынуть её']); st.push(['in', 'Перетащи деталь на светящееся место']); const tp = s == 'ssd' && p.t == 2 ? [['screw', [.095, .235, -.055], 'Закрепи диск винтом']] : TAPS[s]; tp.forEach(t => st.push(['tap', t[2], t])); if (s == 'cpu') st.push(['back', 'Верни кулер на место']); st.push(['close', 'Закрой корпус']); let last = ''; for (const q of st) last = q[1] = q[1] || last; Build.st = st;
    Build.rings = []; const a = innerWidth / innerHeight, f = Math.tan((a < 1 ? 82 : 70) * Math.PI / 360), dist = Math.max(.35 / f, .3 / (f * a)); Game.look([CASE[0], CASE[1] + .165, CASE[2] + .1 + dist], 0, 0, 1); C3.addEventListener('pointerdown', Build.dn); addEventListener('pointermove', Build.mv); addEventListener('pointerup', Build.up); Anim.go(.5, () => { }, Ease.lin, () => Build.next());
  },
  ring(p, r = .02) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * .13, 8, 32), M.ring); m.renderOrder = 20; m.position.set(...p); m.userData.p = p; W.case.add(m); Build.rings.push(m); return m; },
  clear() { for (const m of Build.rings) W.case.remove(m); Build.rings = []; },
  next() {
    if (!Build.on) return; Build.clear(); Build.i++; Build.busy = false; const q = Build.st[Build.i]; $('#bstep').textContent = q[1]; $('#bdots').style.width = Build.i / Build.st.length * 100 + '%'; Anim.el($('#bstep'), [{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 200); $('#bno').hidden = Build.done > 0; const s = Build.p.s, u = W.case.userData;
    if (q[0] == 'open' || q[0] == 'close') Build.ring([0, .235, .115], .07); if (q[0] == 'off') Build.ring([-.07, .335, -.01], .055); if (q[0] == 'out') { const c = SPOT[s](S.pc[s]); Build.ring([c[0], c[1], c[2] + .045], .05); }
    if (q[0] == 'in') { const c = SPOT[s](Build.p.t); Build.goal = c; Build.ring([c[0], c[1], c[2] + .02], s == 'cpu' ? .035 : .05); const m = Build.m = partMesh(s, Build.p.t); if (W.low) setTimeout(() => W.setLow(true)); W.case.add(m); Build.home = [.08, .13, .2]; m.traverse(o => o.userData.spin && W.spin.push(o)); Anim.go(.45, t => m.position.set(.08, lerp(-.35, .13, t), .2), Ease.back); }
    if (q[0] == 'back') { Build.goal = SPOT.cool(); Build.ring([-.07, .335, 0], .05); } if (q[0] == 'tap') Build.ring(q[2][1], .016);
  },
  scr(p) { const v = new THREE.Vector3(...p).add(W.case.position).project(W.cam); return [(v.x * .5 + .5) * innerWidth, (-v.y * .5 + .5) * innerHeight]; },
  near(e, p, r) { const [x, y] = Build.scr(p); return Math.hypot(x - e.clientX, y - e.clientY) < r; },
  plane(e, z) { const v = new THREE.Vector3(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1, .5).unproject(W.cam).sub(W.cam.position), k = (CASE[2] + z - W.cam.position.z) / v.z; return [W.cam.position.x + v.x * k - CASE[0], W.cam.position.y + v.y * k - CASE[1]]; },
  dn(e) {
    if (Build.busy || Build.i < 0) return; const q = Build.st[Build.i], u = W.case.userData, B = Game.beep, s = Build.p.s; const fin = () => Build.next();
    if (q[0] == 'open') { const [x, y] = Build.plane(e, .11); if (Math.abs(x) > .26 || y < -.05 || y > .53) return; Build.busy = true; B('snap'); const p = u.panel, z = p.position.z; Anim.go(.6, t => { p.position.set(t * t * .5, -t * t * .12, z + Math.min(1, t * 3) * .07); p.rotation.y = t * .5; }, Ease.io, () => { p.visible = false; fin(); }); }
    else if (q[0] == 'close') { Build.busy = true; const p = u.panel, z = .109; p.visible = true; Anim.go(.6, t => { const k = 1 - t; p.position.set(k * k * .5, -k * k * .12, z + Math.min(1, k * 3) * .07); p.rotation.y = k * .5; }, Ease.io, Build.finish); }
    else if (q[0] == 'off' || q[0] == 'out') { const o = q[0] == 'off' ? 'cool' : s, m = u.parts[o], c = m.position.toArray(); if (!Build.near(e, [c[0], c[1], .05], Math.max(60, innerHeight * .13))) return; Build.busy = true; B('snap'); if (q[0] == 'out') u.wires.visible = false; Anim.go(.5, t => m.position.set(c[0] + t * t * (o == 'cool' ? -.1 : .1), c[1] - t * t * .55, c[2] + Math.min(1, t * 2.5) * .16), Ease.io, () => { m.visible = false; fin(); }); }
    else if (q[0] == 'back') { if (!Build.near(e, [-.07, .335, 0], Math.max(60, innerHeight * .13))) return; Build.busy = true; const m = u.parts.cool, c = SPOT.cool(); m.visible = true; Anim.go(.5, t => m.position.set(c[0], c[1] - (1 - t) * .4, c[2] + Math.min(1, (1 - t) * 2.5) * .16), Ease.io, () => { B('drop'); fin(); }); }
    else if (q[0] == 'in') { const m = Build.m; if (Build.near(e, [m.position.x, m.position.y, m.position.z], Math.max(80, innerHeight * .2))) { Build.drag = e.pointerId; const [x, y] = Build.plane(e, .16); Build.off = [m.position.x - x, m.position.y - y]; Build.mv(e); } else if (Build.near(e, Build.goal, 60)) Build.put(); }
    else if (q[0] == 'tap') { const [kind, p] = q[2]; if (!Build.near(e, p, 52)) return; Build.busy = true; Build.done = 1; Build.tapDo(kind, p, fin); }
  },
  mv(e) { if (Build.drag !== e.pointerId || !Build.m) return; const [x, y] = Build.plane(e, .16); Build.m.position.set(clamp(x + Build.off[0], -.35, .35), clamp(y + Build.off[1], -.1, .5), .16); const g = Build.goal, d = Math.hypot(Build.m.position.x - g[0], Build.m.position.y - g[1]); Build.rings[0] && Build.rings[0].scale.setScalar(d < .07 ? 1.3 : 1); },
  up(e) { if (Build.drag !== e.pointerId) return; Build.drag = null; const m = Build.m, g = Build.goal; if (Math.hypot(m.position.x - g[0], m.position.y - g[1]) < .075) Build.put(); else { const a = m.position.toArray(), h = Build.home; Anim.go(.35, t => { if (Build.drag == null) m.position.set(lerp(a[0], h[0], t), lerp(a[1], h[1], t), lerp(a[2], h[2], t)); }, Ease.back); } },
  put() { const m = Build.m, g = Build.goal, a = m.position.toArray(); Build.busy = true; Build.done = 1; Anim.go(.4, (t, p) => m.position.set(lerp(a[0], g[0], Math.min(1, p * 2)), lerp(a[1], g[1], Math.min(1, p * 2)), lerp(a[2], g[2], p < .45 ? 0 : t)), Ease.back, () => { m.position.set(...g); Game.beep('drop'); Game.beep('snap'); Build.next(); }); },
  tapDo(kind, p, fin) {
    const k = new Kit(), B = Game.beep;
    if (kind == 'screw') { k.cyl('steel', .006, .006, .004, 0, 0, 0, 14, Math.PI / 2); k.box('dark', .009, .0018, .001, 0, 0, .0024); k.cyl('gray', .0025, .0025, .014, 0, 0, -.008, 8, Math.PI / 2); const g = k.group(false, false), d = new Kit(); d.cyl('steel', .003, .003, .09, 0, 0, .05, 8, Math.PI / 2); d.cyl('red', .011, .009, .07, 0, 0, .125, 14, Math.PI / 2); const drv = d.group(false, false); W.case.add(g, drv); let n = 0; Anim.go(.62, (t, q) => { const z = p[2] + .02 * (1 - q); g.position.set(p[0], p[1], z); g.rotation.z = -q * 19; drv.position.set(p[0], p[1], z + .003 + (q > .9 ? (q - .9) * 1.5 : 0)); drv.rotation.z = -q * 19; if (Math.floor(q * 6) > n) { n++; B('click'); } }, Ease.lin, () => { W.case.remove(drv); B('snap'); fin(); }); }
    else if (kind == 'plug') { const c = new THREE.CatmullRomCurve3([[-.04, .08, .03], [.1, .12, .07], [p[0] + .06, (p[1] + .12) / 2 + .03, .06], [p[0] + .02, p[1], p[2] + .03], p].map(q => new THREE.Vector3(...q))), n = 40, g = new THREE.TubeGeometry(c, n, .005, 7), m = new THREE.Mesh(g, M.cable), tot = g.index.count; k.rb('beige', .022, .014, .02, 0, -.007, 0, .003); const pl = k.group(false, false); W.case.add(m, pl); Anim.go(.6, t => { g.setDrawRange(0, Math.floor(t * n) * 42); pl.position.copy(c.getPoint(t)); }, Ease.io, () => { g.setDrawRange(0, tot); B('snap'); fin(); }); }
    else if (kind == 'paste') { k.cyl('pasteG', .013, .016, .004, 0, 0, 0, 24, Math.PI / 2); const g = k.group(false, false); g.position.set(p[0], p[1], p[2] + .002); W.case.add(g); Build.paste = g; B('click'); Anim.go(.45, t => g.scale.setScalar(Math.max(.05, t)), Ease.back, fin); }
    else if (kind == 'latch') { k.rb('beige', .02, .008, .02, 0, -.004, 0, .002); const g = k.group(false, false); W.case.add(g); Anim.go(.3, t => g.position.set(p[0], p[1] + (1 - t) * .02 * (p[1] > .33 ? 1 : -1), p[2]), Ease.back, () => { B('snap'); fin(); }); }
    else { k.rb('steel', .004, .06, .004, 0, 0, 0, .002); const g = k.group(false, false); g.position.set(p[0], p[1] - .03, p[2]); W.case.add(g); Anim.go(.35, t => g.rotation.x = 1.3 * (1 - t), Ease.out, () => { B('snap'); fin(); }); }
  },
  finish() {
    const p = Build.p, old = S.pc[p.s]; S.pc[p.s] = p.t; S.stat.parts = (S.stat.parts || 0) + 1; S.held = null; Game.hands(); let x = ''; if (old) { const c = Object.values(PARTS).find(q => q.s == p.s && q.t == old).p * .25; S.money += c; x = `. Старую деталь купили за ${fmt(c)}`; } syncCase(); OS.booted.pc = 0; W.spinK = 0; Anim.go(1.2, t => W.spinK = t, Ease.io); [523, 659, 784].forEach((f, i) => Game.tone(f, .06, .28, i * .11)); puff(CASE[0], CASE[1] + .5, CASE[2] + .1, .2); Build.leave(); say(`${p.n}: работает! Мощность ${Pc.score()} из 100${x}`, 'good'); Game.save();
  },
  cancel() { if (Build.done) return; syncCase(); Build.leave(); },
  leave() { Build.on = false; Build.clear(); Build.m = null; C3.removeEventListener('pointerdown', Build.dn); removeEventListener('pointermove', Build.mv); removeEventListener('pointerup', Build.up); $('#build').hidden = true; $('#hud').classList.remove('osed'); UI.kind = null; Game.look(null); Game.resume(); },
  tick(now) { for (const r of Build.rings) { const k = 1 + Math.sin(now / 170) * .12; r.children; r.material.opacity = .75 + Math.sin(now / 170) * .25; r.scale.setScalar(r.scale.x > 1.25 ? 1.3 : k); } if (Build.m && Build.st[Build.i] && Build.st[Build.i][0] == 'in' && Build.drag == null && !Build.busy) Build.m.rotation.y = Math.sin(now / 700) * .12; else if (Build.m) Build.m.rotation.y = 0; }
};
const C3 = $('#view');
$('#bno').onclick = () => Build.cancel();
