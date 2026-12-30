// Маленький движок анимаций: Anim.go(секунды, что делать, плавность, потом)
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const Ease = {
  lin: t => t, out: t => 1 - (1 - t) ** 3, io: t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2,
  back: t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
  bounce: t => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + .75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + .9375 : n * (t -= 2.625 / d) * t + .984375; }
};
const Anim = {
  l: [], go(d, fn, ease = Ease.out, done, wait = 0) { const a = { d: CALM ? .01 : d, t: -wait, fn, ease, done }; fn(ease(0), 0); Anim.l.push(a); return a; },
  tick(dt) { if (!Anim.l.length) return; for (const a of [...Anim.l]) { a.t += dt; if (a.t < 0) continue; const p = Math.min(1, a.t / a.d); a.fn(a.ease(p), p); if (p >= 1) { Anim.l.splice(Anim.l.indexOf(a), 1); if (a.done) a.done(); } } },
  el(e, frames, ms = 180, easing = 'cubic-bezier(.2,.9,.3,1.15)') { return CALM || !e.animate ? null : e.animate(frames, { duration: ms, easing }); }
};
// облачко пыли там, где поставили вещь
let puffTex; function puff(x, y, z, r = .4) {
  if (CALM || !W.scene) return; if (!puffTex) { const c = cv(64), q = c.getContext('2d'), g = q.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,250,238,.9)'); g.addColorStop(1, 'rgba(255,250,238,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); puffTex = ctex(c, true, false); }
  const m = new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false }), G = new THREE.Group(), L = []; for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(m), a = i / 9 * 6.283; L.push([s, Math.cos(a), Math.sin(a), Math.random()]); G.add(s); } G.position.set(x, y, z); W.scene.add(G);
  Anim.go(.6, (t, p) => { m.opacity = .7 * (1 - p); for (const [s, a, b, q] of L) { s.position.set(a * r * (.4 + t), .05 + t * .22 * q, b * r * (.4 + t)); s.scale.setScalar(.14 + t * .2); } }, Ease.out, () => { W.scene.remove(G); m.dispose(); });
}
// появление модели: растёт из точки с лёгким перелётом
const pop = (m, d = .45) => Anim.go(d, t => m.scale.setScalar(Math.max(.01, .35 + .65 * t)), Ease.back);
// стая птиц над посёлком, одна сетка на всех
function birds(scene) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.13, 0, 0, .13, .62, 0, -.1], 3)); const I = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#2c3440', side: THREE.DoubleSide }), 18), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(); I.frustumCulled = false; scene.add(I);
  W.birds = now => { const t = now / 1000 * .16; I.visible = W.up > .5; if (!I.visible) return; for (let i = 0; i < 9; i++) { const k = t - Math.abs(i - 4) * .035, r = 38 + (i - 4) * 1.5, f = Math.sin(now / 95 + i) * .55 * (Math.sin(now / 2100 + i * .2) > -.3 ? 1 : .15); p.set(Math.cos(k) * r - 4, 21 + Math.sin(k * 3 + i) * .9, Math.sin(k) * r - 6); for (const w of [0, 1]) { e.set(0, -k + Math.PI / 2 * 0, w ? f : -f, 'YXZ'); q.setFromEuler(e); s.set(w ? 1 : -1, 1, 1); I.setMatrixAt(i * 2 + w, m.compose(p, q, s)); } } I.instanceMatrix.needsUpdate = true; };
}
