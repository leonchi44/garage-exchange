// Экономика биржи. Состояние S сохраняется целиком, tick(dt) двигает его на dt игровых минут.
let S = null;
const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[ri(0, a.length - 1)];
const fmt = n => { const s = n < 0 ? '−' : '', a = Math.abs(n); return s + '$' + (a >= 1e6 ? (a / 1e6).toFixed(2).replace('.', ',') + ' млн' : Math.round(a).toLocaleString('ru-RU')); };
const num = n => Math.round(n).toLocaleString('ru-RU');
const hhmm = m => { m = Math.floor(m) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const say = (t, k = '') => { if (Sim.onSay) Sim.onSay(t, k); if (S) { S.log.unshift({ d: S.day, m: S.min, t, k }); S.log.length = Math.min(S.log.length, 30); } };

function newState() {
  const S = { v: 1, name: '', day: 1, min: 7 * 60, money: 1500, rep: 15, traders: 0, fee: .2, live: false, slots: Array(18).fill(null), racks: 1, fan: 0, ac: 0, ups: 0, upsE: 90, solar: 0, dev: {}, brk: [1, 1, 1, 1], over: 0, net: 1, door: 1, temp: 24, items: [], held: null, orders: [], coins: [], hot: 0, cold: 0, tickets: [], kyc: [], offers: [], ad: null, market: 0, news: null, attack: null, energy: 100, wx: 0, rain: 0, wxT: 0, goal: 0, stat: { inst: 0, kyc: 0, tick: 0, list: 0, post: 0, earn: 0, vol: 0, lost: 0 }, today: { fee: 0, exp: 0, down: 0 }, hist: [], log: [], pos: [6.5, 11.5, .25], codeSeen: 0, code: String(ri(1000, 9999)), kwh: 0, minus: 0, uid: 1, won: 0, pc: { cpu: 0, cool: 0, ram: 0, gpu: 0, ssd: 0, psu: 0, fan: 0 }, own: {}, du: {}, hype: 0, prt: {}, post: null, mv: null, riv: RIVALS.map(r => ({ id: r.id, tr: r.k * (.95 + Math.random() * .1), dn: 0, out: 0 })) };
  S.coins = COINS.map(c => mkCoin(c.id, c.n, c.c, c.p, c.v)); return S;
}
function mkCoin(id, n, c, p, v, scam) { const o = { id, n, c, p, v, h: [], t: 0, scam: scam || 0 }; let q = p * (.85 + R() * .2); for (let i = 0; i < 48; i++) { const a = q; q *= 1 + (R() - .49) * v * 2.4; const m = Math.abs(q - a); o.h.push([a, q, Math.min(a, q) - m * R() * .8, Math.max(a, q) + m * R() * .8]); } o.p = q; o.o = o.h[24][0]; return o; }

const Sim = {
  onSay: null, onChange: null, asleep: false,
  limit: () => S.dev.wire2 ? 22 : S.dev.wire1 ? 9 : 3,
  sun() { const h = S.min / 60; return S.solar * 3 * Math.max(0, Math.sin((h - 6) / 14 * Math.PI)) * (1 - S.wx * .65); },
  srvKw: () => S.slots.reduce((a, s) => a + (s && s.w && s.hp > 0 ? SHOP[s.k].kw : 0), 0),
  use() { const b = S.brk; return (b[0] ? .4 : 0) + (b[1] ? Sim.srvKw() : 0) + (b[2] ? S.ac * 1 + S.fan * .1 : 0) + (b[3] ? .1 : 0); },
  load() { return Math.max(0, Sim.use() - Sim.sun()); },
  srvPower: () => S.brk[1] || S.ups && S.upsE > 0,
  cap() { if (!S.net || !Sim.srvPower()) return 0; const heat = S.temp > 45 ? .5 : S.temp > 38 ? .8 : 1; return S.slots.reduce((a, s) => a + (s && s.w && s.hp > 0 ? SHOP[s.k].cap * (s.hp < 35 ? .7 : 1) * (1 - Math.max(0, s.d - 50) / 250) : 0), 0) * heat * Pc.cap(); },
  act() { const h = S.min / 60; return .16 + .24 * Math.max(0, Math.sin((h - 6) / 18 * Math.PI)); },
  online: () => S.live ? S.traders * Sim.act() * (1 + Math.abs(S.market) * .5) * (S.attack ? 1.35 : 1) : 0,
  dep: () => S.traders * 190,
  target() {
    const n = S.coins.length; let t = 26 * Math.exp(S.rep * .043) * (1 + .22 * (n - 1)) * Math.exp(-(S.fee - .2) * 3.2);
    if (S.dev.app) t *= 1.35; if (S.ad) t *= 1 + S.ad.k * .8; t *= 1 + S.hype / 170; if (own('y_sign')) t *= 1.06; if (S.mv && S.mv.k == 'war' && S.fee > S.mv.fee + .001) t *= .76; if (S.mv && S.mv.k == 'ads') t *= .82; if (S.market < -.4) t *= .85; if (S.market > .4) t *= 1.15; return t;
  },
  rep(d) { S.rep = clamp(S.rep + (d > 0 ? d * (1.25 - S.rep / 100) * (S.dev.por ? 1.25 : 1) * (own('w_board') ? 1.1 : 1) : d), 0, 100); },
  abs: () => S.day * 1440 + S.min,
  board() { return [...S.riv.filter(r => !r.out).map(r => ({ ...RIVALS.find(q => q.id == r.id), tr: r.tr, dn: r.dn })), { me: 1, id: 'me', n: S.name || 'Моя биржа', c: '#1b4f92', tr: S.traders, fee: S.fee }].sort((a, b) => b.tr - a.tr); },
  place: () => Sim.board().findIndex(b => b.me) + 1,
  cost: k => Math.round(({ war: 150, ads: 180, rumor: 120, poach: 250, fail: 80 }[k] + S.traders * { war: 1.1, ads: 1.2, rumor: .9, poach: 1.3, fail: .5 }[k]) / 10) * 10,
  rival() { // ход соперника
    const L = S.riv.filter(r => !r.out); if (!L.length) return; const ks = ['war', 'ads', 'rumor', 'fail']; if (S.coins.length > 3) ks.push('poach'); const k = pick(ks), near = L.sort((a, b) => Math.abs(a.tr - S.traders) - Math.abs(b.tr - S.traders)); let r = near[R() < .65 ? 0 : ri(0, L.length - 1)]; if (k == 'war' && R() < .5) r = L.find(q => q.id == 'kub') || r; if ((k == 'fail' || k == 'ads') && R() < .5) r = L.find(q => q.id == 'rak') || r;
    const n = RIVALS.find(q => q.id == r.id).n, m = S.mv = { k, r: r.id, n, t: { war: 600, ads: 600, rumor: 150, poach: 240, fail: 200 }[k] };
    if (k == 'war') { m.fee = Math.max(.05, +(S.fee - .1).toFixed(2)); m.x = `«${n}» снизила комиссию до ${String(m.fee).replace('.', ',')}% и переманивает клиентов`; } if (k == 'ads') m.x = `«${n}» запустила рекламу против тебя`; if (k == 'rumor') m.x = `«${n}» пускает слух, что у тебя нет денег клиентов`; if (k == 'poach') { const c = pick(S.coins.slice(2)); m.c = c.id; m.x = `«${n}» уговаривает монету ${c.n} уйти к ним`; } if (k == 'fail') { r.dn = 1; m.x = `«${n}» упала, её клиенты ищут новую биржу`; } say(m.x + '. Программа «Соперники»', k == 'fail' ? 'good' : 'bad');
  },
  answer(how) {
    const m = S.mv; if (!m) return ''; const free = m.k == 'war' && how == 'fee' || m.k == 'rumor' && S.dev.por, c = free ? 0 : Sim.cost(m.k); if (S.money < c) return 'Не хватает денег'; S.money -= c; S.today.exp += c; const r = S.riv.find(q => q.id == m.r); S.mv = null;
    if (m.k == 'war') { if (how == 'fee') { S.fee = m.fee; return 'Комиссия снижена, клиенты остались'; } S.hype = Math.min(100, S.hype + 8); return 'Акция сработала, ценовая война окончена'; } if (m.k == 'ads') { S.hype = Math.min(100, S.hype + 12); return 'Честное сравнение убедило людей'; } if (m.k == 'rumor') { Sim.rep(2); return 'Клиенты увидели резервы, слух умер'; } if (m.k == 'poach') return 'Монета осталась у тебя';
    const d = Math.min(r.tr * .12, Math.max(15, S.traders * .3)); r.tr -= d; r.dn = 0; S.traders += d; S.hot += d * 190; return `К тебе перешли ${num(d)} клиентов. Следи, чтобы хватило серверов`;
  },
  mvEnd() { const m = S.mv, r = S.riv.find(q => q.id == m.r); S.mv = null; if (r) r.dn = 0; if (m.k == 'rumor') { Sim.rep(-4); S.traders *= .96; say('Слух разошёлся, часть клиентов ушла', 'bad'); } if (m.k == 'poach') { const c = S.coins.find(c => c.id == m.c); S.coins = S.coins.filter(q => q != c); if (c) say(`Монета ${c.n} ушла к «${m.n}»`, 'bad'); } },
  buyPrice: r => Math.round(r.tr * 45 / 100) * 100,
  buyout(id) { const r = S.riv.find(q => q.id == id), p = Sim.buyPrice(r); if (S.money < p || S.traders < r.tr * 1.5) return ''; S.money -= p; S.today.exp += p; r.out = 1; const d = r.tr * .4; S.traders += d; S.hot += d * 190; if (S.mv && S.mv.r == id) S.mv = null; return `«${RIVALS.find(q => q.id == id).n}» теперь твоя. Перешли ${num(d)} клиентов`; },
  prWait: k => Math.max(0, (S.prt[k] || -1e9) + (k == 'post' ? 300 : PR[k].cd) - Sim.abs()),
  pr(k) { const i = PR[k]; if (S.money < i.p || Sim.prWait(k) || i.need && S.rep < i.need || i.cozy && cozy() < i.cozy) return false; S.money -= i.p; S.today.exp += i.p; S.prt[k] = Sim.abs(); S.hype = Math.min(100, S.hype + i.hype); Sim.rep(i.rep); S.stat.pr = (S.stat.pr || 0) + 1; return true; },
  mkPost() { if (!S.post) S.post = { i: ri(0, POSTS.length - 1), o: [0, 1, 2].sort(() => R() - .5) }; return S.post; },
  postDo(j) { S.prt.post = Sim.abs(); S.post = null; S.stat.post++; if (j == 0) { S.hype = Math.min(100, S.hype + 11); Sim.rep(.8); return 'Пост разошёлся: людям нравится честность'; } if (j == 1) { S.hype = Math.min(100, S.hype + 3); return 'Пост почти никто не заметил'; } S.hype = Math.min(100, S.hype + 13); Sim.rep(-3.5); return 'Шума много, но враньё заметили. Репутация упала'; },
  status() { // что сейчас мешает работать
    if (!S.live) return ['Не запущена', 1]; if (!Sim.srvPower()) return ['Серверы без тока: выбило автомат', 2]; if (!S.net) return ['Нет интернета: сбилась антенна', 2]; if (!S.slots.some(s => s && s.w && s.hp > 0)) return ['Нет рабочих серверов', 2];
    const c = Sim.cap(), o = Sim.online(); if (o > c) return ['Перегрузка: серверов не хватает', 2]; if (S.temp > 38) return ['Серверы перегреваются', 1]; if (o > c * .85) return ['Серверы почти заполнены', 1]; return ['Работает нормально', 0];
  },
  tick(dt) {
    const prevH = Math.floor(S.min / 60); S.min += dt; const h = dt / 60;
    if (S.min >= 1440) { S.min -= 1440; S.day++; Sim.midnight(); }
    if (Math.floor(S.min / 60) != prevH) Sim.hour();
    // погода
    S.wxT -= dt; if (S.wxT <= 0) { S.wxT = ri(150, 420); const r = R(); S.wxW = r < .5 ? R() * .3 : r < .78 ? .7 : 1; S.rainW = S.wxW == 1 ? 1 : 0; if (S.day == 1 && S.min < 900) { S.wxW = .15; S.rainW = 0; } if (S.rainW) say('Собирается дождь. Коробки во дворе промокнут'); }
    S.wx += clamp((S.wxW || 0) - S.wx, -.02 * dt, .02 * dt); S.rain += clamp((S.rainW && S.wx > .8 ? 1 : 0) - S.rain, -.03 * dt, .03 * dt);
    if (S.rain > .5) for (const i of S.items) if (!inHouse(i.x, i.z) && !inGarage(i.x, i.z) && ITEM(i.k) && !i.wet) { i.r = (i.r || 0) + dt; if (i.r > 50) { i.wet = 1; say('Коробка промокла под дождём: ' + ITEM(i.k).n, 'bad'); } }
    // доставка
    // ток
    if (S.brk[1] || S.brk[0]) { if (Sim.load() > Sim.limit()) { S.over += dt; if (S.over > 12) { S.brk = [0, 0, 0, 0]; S.over = 0; say('Выбило автоматы! Щиток на стене гаража, со стороны дома', 'bad'); } } else S.over = 0; }
    if (!S.brk[1] && S.ups) S.upsE = Math.max(0, S.upsE - dt); else S.upsE = Math.min(90, S.upsE + dt * .5); S.kwh += Sim.load() * h;
    // температура
    const hr = S.min / 60, out = 21 + 9 * Math.sin((hr - 9) / 24 * 2 * Math.PI) - S.wx * 4, heat = Sim.srvPower() ? Sim.srvKw() : 0, cool = S.brk[2] ? 1 + S.fan * .7 + S.ac * 2.6 : 1;
    const want = out + 2 + heat * 14 / (cool * (S.door ? 1.6 : 1)) - (S.ac && S.brk[2] ? 5 : 0); S.temp += (want - S.temp) * Math.min(1, dt / 70);
    // серверы
    if (Sim.srvPower()) for (const s of S.slots) if (s && s.w && s.hp > 0) { s.d = Math.min(100, s.d + h * .75 * (own('w_robot') ? .33 : 1)); s.hp -= h * .3 * (own('w_cable') ? .7 : 1) * (S.temp > 45 ? 5 : S.temp > 38 ? 2.5 : 1) * (1 + s.d / 90); if (s.hp < 30 && R() < h * .12 || s.hp <= 0) { s.hp = 0; say(SHOP[s.k].n + ' сломался. Возьми инструменты с верстака', 'bad'); } }
    // клиенты и деньги
    for (const c of S.coins) { c.p *= 1 + (R() - .5) * c.v * Math.sqrt(dt / 10) + S.market * .0006 * dt; const b = c.h[c.h.length - 1]; b[1] = c.p; b[2] = Math.min(b[2], c.p); b[3] = Math.max(b[3], c.p); c.t += dt; if (c.t >= 15) { c.t = 0; c.h.push([c.p, c.p, c.p, c.p]); if (c.h.length > 48) c.h.shift(); } }
    if (S.live) {
      const cap = Sim.cap(), on = Sim.online(), served = Math.min(on, cap), vol = served * 900 * h * (1 + Math.abs(S.market) * .6) * (S.tut ? 1 : 1), fee = vol * S.fee / 100;
      S.money += fee; S.today.fee += fee; S.stat.earn += fee; S.stat.vol += vol;
      const T = Sim.target(); S.old = S.traders; S.traders = Math.max(3, S.traders + (T - S.traders) * h * (T > S.traders ? .075 : .09)); const d = (S.traders - S.old) * 190; S.hot = Math.max(0, S.hot + d); if (d > 0) { const L = S.riv.filter(r => !r.out), q = L.reduce((a, r) => a + r.tr, 0); for (const r of L) r.tr -= d / 190 * .3 * r.tr / q; }
      if (cap <= 0) { Sim.rep(-1.3 * h); S.traders *= 1 - .025 * h; S.today.down += dt; } else if (on > cap * 1.02) { Sim.rep(-Math.min(1.4, (on / cap - 1) * 2) * h); } else Sim.rep(.16 * h);
      if (S.rep > 0 && S.hot < Sim.dep() * .08 && S.cold > 0) { Sim.rep(-1.2 * h); if (!S.stuck) { S.stuck = 1; say('Горячий кошелёк почти пуст, выводы встали. Принеси монеты из сейфа', 'bad'); } } else S.stuck = 0;
    }
    S.hype = Math.max(0, S.hype - 2.2 * h); if (S.mv && (S.mv.t -= dt) <= 0) Sim.mvEnd(); for (const r of S.riv) { const q = RIVALS.find(x => x.id == r.id); r.tr += (q.k * (1 + q.g * S.day) - r.tr) * h * .02 * (r.dn ? -2 : 1); }
    if (S.tickets.length > 6) Sim.rep(-.5 * h); if (S.ad && (S.ad.t -= dt) <= 0) S.ad = null; if (S.news && (S.news.t -= dt) <= 0) { S.news = null; S.market = 0; }
    if (S.attack && (S.attack.t -= dt) <= 0) Sim.hacked();
    if (!Sim.asleep) S.energy = Math.max(0, S.energy - dt * .075 * (1 - cozy() * .002) * (own('h_bed') ? .92 : 1) * (own('w_chair') && inGarage(S.px || 0, S.pz || 0) ? .85 : 1) * (own('w_sound') && inGarage(S.px || 0, S.pz || 0) ? .92 : 1));
    const g = GOALS[S.goal]; if (g && g.ok(S)) { S.goal++; if (S.goal > 1) say('Цель выполнена', 'good'); if (Sim.onGoal) Sim.onGoal(); }
  },
  hour() {
    if (!S.live) return; const q = Math.sqrt(S.traders), z = Sim.asleep ? .45 : 1;
    let k = S.stat.kyc < 3 ? 3 : R() < .55 * z ? ri(1, 2) : 0; while (k-- > 0 && S.kyc.length < 6) { if (S.dev.akyc && R() < .8) { S.traders += Math.max(1, S.traders * .003); continue; } S.kyc.push(Sim.mkKyc()); }
    k = S.stat.tick < 2 && S.stat.kyc >= 1 ? 2 : R() < Math.min(.85, .2 + q / 60) * z ? 1 : 0; while (k-- > 0 && S.tickets.length < 9) { if (S.dev.bot && R() < .8) continue; const u = S.tickets.map(t => t.i); let i = ri(0, TICKETS.length - 1); if (u.includes(i)) i = (i + 1) % TICKETS.length; S.tickets.push({ i, n: pick(FIRST) + ' ' + pick(LAST)[0] + '.' }); }
    if (S.stat.kyc >= 3 && S.offers.length < 3 && S.coins.length < 12 && (S.stat.list == 0 && !S.offers.length || R() < .12)) Sim.offer();
    if (S.stat.list > 0 && !S.news && R() < .06) { const up = R() < .55; S.market = up ? .5 + R() * .5 : -(.5 + R() * .5); S.news = { t: ri(180, 480), x: up ? pick(['Рынок растёт, все торгуют', 'Крупный фонд вошёл в крипту']) : pick(['Рынок падает, люди нервничают', 'Слухи о запретах, цены вниз']) }; say(S.news.x, up ? 'good' : ''); }
    if (!S.mv && S.traders > 45 && S.stat.kyc >= 3 && S.stat.tick >= 2 && R() < .085 * z) Sim.rival();
    if (S.net && S.day > 1 && R() < (S.rain > .5 ? .09 : .012) * z) { S.net = 0; say('Пропал интернет: антенну за домом сбило ветром', 'bad'); }
    const lv = S.dev.fw3 ? 3 : S.dev.fw2 ? 2 : S.dev.fw1 ? 1 : 0;
    if (!S.attack && S.traders > 90 && S.stat.list > 0 && R() < [.055, .035, .022, .02][lv] * z) { if (lv == 3 && R() < .85) say('Команда безопасности отбила атаку', 'good'); else { S.attack = { t: own('w_mon') ? 110 : 75 }; say('На биржу напали! Беги к компьютеру, программа «Обзор»', 'bad'); } }
    for (const c of S.coins) if (c.scam && --c.scam <= 0) { S.coins = S.coins.filter(x => x != c); Sim.rep(-9); S.traders *= .93; say(`Монета ${c.n} оказалась обманом: авторы сбежали с деньгами`, 'bad'); break; }
  },
  midnight() {
    const p = S.kwh * .22; S.money -= p; const tax = Math.max(0, S.today.fee * .1); S.money -= tax; S.today.exp += p + tax; S.last = { ...S.today, p, tax, day: S.day - 1, tr: S.traders, rep: S.rep }; S.hist.push([S.day - 1, Math.round(S.today.fee), Math.round(S.traders)]); if (S.hist.length > 30) S.hist.shift(); S.kwh = 0; S.today = { fee: 0, exp: 0, down: 0 }; S.minus = S.money < 0 ? S.minus + 1 : 0;
  },
  hacked() { const lv = S.dev.fw2 ? .5 : S.dev.fw1 ? .75 : 1; let l = S.hot * .16 * lv; l = Math.min(l, Math.max(200, S.money * .45)); if (S.dev.ins) l *= .3; S.attack = null; S.money -= l; S.stat.lost += l; Sim.rep(-5); S.traders *= .95; say(`Взлом! С горячего кошелька украли ${fmt(l)}. Биржа вернула деньги клиентам`, 'bad'); },
  mkKyc() {
    const n = pick(LAST) + ' ' + pick(FIRST), y = ri(1965, 2006), c = pick(CITY), id = ri(100000, 999999), ex = ri(2027, 2034), bad = R() < .42 ? ri(1, 5) : 0;
    const a = { n, y, c, id }, b = { n, y, c, id, ex };
    if (bad == 1) a.n = pick(LAST.filter(x => !n.startsWith(x))) + ' ' + n.split(' ')[1]; if (bad == 2) { b.ex = ri(2021, 2025); } if (bad == 3) { a.y = b.y = ri(2010, 2013); } if (bad == 4) { const s = String(id); a.id = +(s.slice(0, 3) + s[4] + s[3] + s[5]); if (a.id == id) a.id = id + 10; } if (bad == 5) a.y = y + ri(2, 9);
    return { a, b, bad, f: ri(0, 9999) };
  },
  KW: ['', 'фамилии не совпадают', 'документ просрочен', 'клиенту нет 18 лет', 'номера документа разные', 'разный год рождения'],
  kyc(ok) {
    const k = S.kyc.shift(); if (!k) return ''; const right = ok == !k.bad; S.stat.kyc++;
    if (ok && right) { const d = Math.max(2, S.traders * .008); S.traders += d; S.hot += d * 190; } if (right) Sim.rep(.5); else if (ok) { const f = 60 + S.traders * .4; S.money -= f; Sim.rep(-1); return `Ошибка: ${Sim.KW[k.bad]}. Штраф ${fmt(f)}`; } else { Sim.rep(-.6); return 'Ошибка: с документами всё было в порядке'; }
    return ok ? 'Верно, клиент принят' : 'Верно, отказ: ' + Sim.KW[k.bad];
  },
  ticket(n, good) { const t = S.tickets.splice(n, 1)[0]; S.stat.tick++; Sim.rep(good ? .8 : -1.2); return TICKETS[t.i].w; },
  offer() {
    const used = [...S.coins.map(c => c.id), ...S.offers.map(o => o.id), ...(S.gone || [])], free = NEWNAMES.filter(x => !used.includes(x.split(' ')[1])); if (!free.length) return; const [n, id] = pick(free).split(' '), scam = S.stat.list > 0 && R() < .5; let bad = scam ? ri(2, 4) : ri(0, 1);
    const F = [['Проверка кода', 'есть, независимая', 'нет, «скоро будет»'], ['Команда', 'известна, есть имена', 'скрыта'], ['Доля авторов', ri(6, 18) + '%', ri(55, 85) + '%'], ['Деньги в обороте', 'заморожены на год', 'можно забрать в любой момент'], ['Обещания', 'без гарантий дохода', '«рост в 100 раз»']];
    const order = F.map((_, i) => i).sort(() => R() - .5), set = new Set(order.slice(0, bad)); S.offers.push({ id, n, scam, pay: Math.round((300 + S.traders * 3) * (scam ? 1.8 : 1) / 10) * 10, f: F.map((x, i) => [x[0], set.has(i) ? x[2] : x[1]]) }); if (Sim.onSay) say(`Монета ${n} просится на биржу`);
  },
  list(i, yes) { const o = S.offers.splice(i, 1)[0]; (S.gone = S.gone || []).push(o.id); if (S.gone.length > 8) S.gone.shift(); S.stat.list++; if (yes) { S.money += o.pay; S.coins.push(mkCoin(o.id, o.n, COINCOL[S.stat.list % COINCOL.length], Math.pow(10, R() * 2.6), .018 + R() * .012, o.scam ? ri(14, 34) : 0)); Sim.rep(o.scam ? 0 : 1.2); return `${o.n} теперь торгуется. Проект заплатил ${fmt(o.pay)}`; } if (o.scam) { Sim.rep(1.5); return 'Верно: это был обман'; } return 'Проект был честным, но отказ ничего не стоит'; },
  buy(k) { const i = ITEM(k); if (S.money < i.p) return false; S.money -= i.p; S.today.exp += i.p; S.orders.push({ k, t: 0 }); return true; },
  owned(k) { const n = S.orders.filter(o => o.k == k).length + S.items.filter(o => o.k == k).length + (S.held && S.held.k == k ? 1 : 0); return n + (PARTS[k] ? (S.pc[PARTS[k].s] >= PARTS[k].t ? 1 : 0) : k == 'rack' ? S.racks - 1 : MARKET[k] ? S.own[k] || 0 : S[k] || 0); },
  dev(k) { const i = DEV[k]; if (S.dev[k] || S.money < i.p || i.need && !S.dev[i.need]) return false; if (k == 'lic' && (S.traders < 5000 || S.rep < 80)) return false; S.money -= i.p; S.today.exp += i.p; S.dev[k] = 1; if (k == 'lic') { S.won = 1; Sim.rep(10); } return true; },
  ads(k) { const i = ADS[k]; if (S.ad || S.money < i.p) return false; S.money -= i.p; S.today.exp += i.p; S.ad = { k: i.k, t: 1440 }; return true; },
  launch() { S.live = true; S.traders = 12; S.hot = 12 * 190; S.kyc = [Sim.mkKyc(), Sim.mkKyc(), Sim.mkKyc()]; say('Биржа открыта! Первые клиенты уже здесь', 'good'); },
  sleep() { // ночь проходит сразу, утром отчёт
    const m0 = S.money, d0 = S.day, r0 = S.rep, t0 = S.traders, ev = []; const f = Sim.onSay; Sim.asleep = true; Sim.onSay = (t, k) => ev.push([t, k]); let n = 0; while (n++ < 2000 && !(S.day > d0 && S.min >= 420 || S.day == d0 && S.min >= 420 && S.min < 430 && n > 5)) Sim.tick(2); Sim.asleep = false; Sim.onSay = f; S.energy = own('h_aqua') ? 105 : 100;
    return { money: S.money - m0, rep: S.rep - r0, tr: S.traders - t0, ev: ev.filter(e => e[0] != 'Цель выполнена').slice(-6) };
  }
};
if (typeof module != 'undefined') module.exports = {};
