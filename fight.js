// 격투 엔진: 강체 몸통 + 스프링으로 따라오는 손발 + 부위 파손
const SQUASH = 1.2, KICK_OUT = .3, OUT_NEAR = 7, FLY = .5, WEAK = .15; // 찌그러짐 배율, 가장자리(OUT_NEAR 안)에서 기 모은 킥에 맞았을 때 바로 장외가 될 확률, 맞고 날아가는 거리 배율, 이보다 체력이 적으면 큰 기술에 가장자리를 넘는다
const DOWN_HITS = 2; // 바닥에 쓰러진 뒤 일어날 때까지 맞을 수 있는 횟수
const DRAG = .3; // 무거운 물건에 끌려가는 세기
const FULL = .85, POWER = 2.3;   // 기를 다 모으는 시간(초), 강한 공격 배율
const G_BODY = 19, G_PROP = 22, DOWN = V(0, -1, 0), UP = V(0, 1, 0);
const TEAM = ['#ff3b30', '#1f7bff', '#ffc21a', '#19b26b'];
const _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _eu = new T.Euler();
const yawOf = d => Math.atan2(d.x, d.z);
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const nearestOnBox = (f, p, out) => { out.copy(p).sub(f.pos).applyQuaternion(_q.copy(f.q).conjugate()); out.set(clamp(out.x, -f.h.x, f.h.x), clamp(out.y, -f.h.y, f.h.y), clamp(out.z, -f.h.z, f.h.z)); return out.applyQuaternion(f.q).add(f.pos); };
const spin = (q, w, dt) => { _q.set(w.x * dt / 2, w.y * dt / 2, w.z * dt / 2, 0).multiply(q); q.x += _q.x; q.y += _q.y; q.z += _q.z; q.w += _q.w; q.normalize(); };

// 상자 모서리 8곳으로 바닥 충돌을 푼다. 구르고 튀는 움직임이 여기서 나온다
function rigidGround(o, floor, e, mu) {
  const I = o.h.lengthSq() / 3 * .9; let touch = 0, deep = 0;
  for (let i = 0; i < 8; i++) {
    const r = _a.set(i & 1 ? o.h.x : -o.h.x, i & 2 ? o.h.y : -o.h.y, i & 4 ? o.h.z : -o.h.z); if (o.ball) r.set(0, -o.ball, 0); else r.applyQuaternion(o.q);
    const fy = floor(o.pos.x + r.x, o.pos.z + r.z), pen = fy - (o.pos.y + r.y); if (pen <= 0 || pen > 1.1 || fy > o.pos.y + .05) { if (o.ball) break; continue; } touch++; deep = Math.max(deep, pen);
    const v = _b.crossVectors(o.w, r).add(o.vel);
    if (v.y < 0) {
      const rn = _c.crossVectors(r, UP), j = -(1 + (v.y < -1.4 ? e : 0)) * v.y / (1 + rn.lengthSq() / I); o.vel.y += j; o.w.addScaledVector(rn, j / I);
      const t = _d.set(v.x, 0, v.z), s = t.length(); if (s > 1e-4) { t.multiplyScalar(-1 / s); const rt = _c.crossVectors(r, t), jt = Math.min(s / (1 + rt.lengthSq() / I), mu * j + .01); o.vel.addScaledVector(t, jt); o.w.addScaledVector(rt, jt / I); }
    }
    if (o.ball) break;
  }
  if (deep) o.pos.y += deep * .5; return touch;
}

class Prop {
  constructor(game, kind, pos, limb) {
    const d = kind ? JUNK[kind] : limb.def, S = kind && d.big ? 2 : 1; this.big = S > 1; this.game = game; this.kind = kind; this.uid = Prop.n = (Prop.n || 0) + 1; this.name = d.name; this.g = d.g; this.mat = d.mat; this.hp = kind ? d.hp : 5; this.h = kind ? V(...d.h).multiplyScalar(S) : V(.15, limb.L / 2, .15); this.ball = d.ball; this.obj = new T.Group();
    if (kind) { const f = new T.Group(); d.make(f); fuse(f); f.scale.setScalar(S); this.obj.add(f); } else { const f = new T.Group(); f.rotation.x = Math.PI; limb.up.position.set(0, limb.L / 2, 0); limb.up.quaternion.identity(); limb.up.scale.set(limb.th, 1, limb.th); limb.lo.position.set(0, 0, 0); limb.lo.quaternion.set(0, 0, limb.k1 * .4, 1).normalize(); limb.lo.scale.set(limb.th, 1, limb.th); f.add(limb.up, limb.lo); this.obj.add(f); }
    game.world.add(this.obj); this.pos = pos.clone(); this.vel = V(); this.q = new T.Quaternion().setFromEuler(new T.Euler(rnd(6), rnd(6), rnd(6))); this.w = V(rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)); this.hot = 0; this.age = 0;
  }
  step(dt) {
    const g = this.game; this.age += dt; this.hot -= dt;
    if (this.holder) { const f = this.holder, l = f.limbs[f.holdArm]; _a.copy(l.p).sub(l.m).normalize(); if (!(f.atk && f.atk.weapon || f.state === 'charge')) { if (this.g > 150) _a.set(0, -.12, 0).addScaledVector(f.fwd(_c), -1).normalize(); else _a.lerp(_b.set(0, 1.2, 0).add(f.fwd(_c).multiplyScalar(.5)), .75).normalize(); } this.dir = (this.dir || V(0, 1, 0)).lerp(_a, Math.min(1, dt * 28 / (1 + this.g / 260))).normalize(); if (this.big) { const tip = l.p.y + this.dir.y * this.h.y * 1.82, fy = g.floor(l.p.x + this.dir.x * this.h.y * 1.8, l.p.z + this.dir.z * this.h.y * 1.8) + Math.min(this.h.x, this.h.z); if (tip < fy && fy < f.pos.y + 1) { this.dir.y += (fy - tip) / (this.h.y * 1.82); this.dir.normalize(); } } this.q.setFromUnitVectors(UP, this.dir); this.pos.copy(l.p).addScaledVector(this.dir, this.ball ? .2 : this.h.y * .82); this.last = this.last || this.pos.clone(); this.vel.lerp(_a.copy(this.pos).sub(this.last).multiplyScalar(1 / dt).clampLength(0, 22), .15); this.last.copy(this.pos); return; } this.last = null;
    this.vel.y -= G_PROP * dt; this.pos.addScaledVector(this.vel, dt); spin(this.q, this.w, dt); const vy = this.vel.y; const n = rigidGround(this, g.floor, .42, .55); if (n && vy < -5) SFX.land(.15); if (n) { this.vel.multiplyScalar(1 - 1.2 * dt); this.w.multiplyScalar(1 - 2.5 * dt); if (this.hot > 0 && this.vel.length() < 5) this.hot = 0; }
    if (!this.sink) g.bound(this, this.pos.y - Math.min(this.h.x, this.h.y, this.h.z), .15, .5);
    for (const f of g.fighters) {
      if (f.state === 'out' || f === this.owner && this.hot > 0) continue; _a.copy(this.pos).sub(nearestOnBox(f, this.pos, _e)); const d = _a.length(), r = Math.min(this.h.x, this.h.z) + .12; if (d > r) continue;
      if (this.hot > 0 && this.vel.length() > 6 && this.owner && g.foes(this.owner, f)) { const v = this.vel.clone(); f.takeHit({ dmg: Math.min(34, 6 + 1.5 * Math.sqrt(this.g)), big: this.big, dir: v.clone().setY(0).normalize(), point: _e.clone(), kb: Math.min(13, 5 + Math.sqrt(this.g) * .6), up: this.big ? 7 : 3.5, stun: .4, from: this.owner, mat: this.mat, hard: 1, word: '명중!' }); f.by = null; this.hot = 0; this.vel.multiplyScalar(-.25).setY(4); if (--this.hp <= 0) return this.shatter(); }
      else if (d > .001) { _a.multiplyScalar(1 / d); this.pos.addScaledVector(_a, r - d); const k = _b.copy(f.vel).sub(this.vel).dot(_a); if (k > 0) { const m = f.s.W / (f.s.W + this.g); this.vel.addScaledVector(_a, k * 1.05 * (this.big ? m : 1)); if (this.big) { f.vel.x -= _a.x * k * (1 - m); f.vel.z -= _a.z * k * (1 - m); } } }
    }
    if (this.pos.y < -14 || this.age > 45 && !this.holder && g.props.length > 11) this.remove();
  }
  shatter() { this.game.fx.scraps(this.pos, ['#fff', '#d9b98a', '#999'], 10, 5); this.game.fx.word('빠직', this.pos, 1); SFX.snap(); this.remove(); }
  remove() { if (this.holder) { this.holder.hold = null; this.holder = null; } this.dead = true; this.game.world.remove(this.obj); this.obj.traverse(m => m.geometry && m.geometry.dispose()); }
  draw() { this.obj.position.copy(this.pos); this.obj.quaternion.copy(this.q); }
}

// a -> b 로 손발이 지나간다 (어깨/골반 기준, x 는 바깥쪽이 +)
const MOVES = {
  jab:   { t: [.06, .1, .13],  dmg: 5,  kb: 3.2, up: 0,   stun: .3,  lunge: 4.5, w: [.1, .1, -.3],  a: [0, .05, .7],   b: [-.15, .1, 1],   tw: -.4, word: '퍽' },
  cross: { t: [.08, .1, .17],  dmg: 6.5, kb: 4.5, up: 0,  stun: .34, lunge: 5,   w: [.3, .1, -.5],  a: [.1, .05, .6],  b: [-.3, .1, 1],    tw: -.9, pitch: .22, word: '빡' },
  upper: { t: [.13, .15, .3],  dmg: 9.5, kb: 4,  up: 9.6, stun: .5,  lunge: 5,   w: [.3, -1, -.2],  a: [0, -.7, .7],   b: [-.2, 1, .75],   tw: -.6, pitch: -.38, hop: 2.5, word: '쾅', big: 1 },
  front: { t: [.12, .12, .2], dmg: 7.5,  kb: 5, up: .8, stun: .4,  lunge: 4,   w: [0, -.25, .3],  a: [0, -.2, .7],   b: [-.1, .35, 1],   pitch: -.4, word: '퍽' },
  round: { t: [.17, .2, .3],   dmg: 11.5, kb: 9.5, up: 6, stun: .5,  lunge: 5,   w: [1, -.3, -.4],  a: [1, .25, .2],   b: [-.9, .4, .9],   tw: -1.5, roll: .4, word: '쾅', big: 1 },
  drop:  { t: [.05, .38, .26], dmg: 10.5, kb: 11, up: 5,  stun: .5,  lunge: 9,   w: [0, -.3, .5],   a: [0, -.15, 1],   b: [0, -.1, 1],     pitch: -1.15, word: '뻥', big: 1, both: 1 },
  smash: { t: [.09, .2, .22],  dmg: 9,  kb: 5,   up: 2.5, stun: .45, lunge: 4,   w: [.2, 1, -.4],   a: [.1, 1, .4],    b: [-.2, -.6, .9],  pitch: .5, word: '쿵', big: 1 },
  head:  { t: [.14, .2, .26],  dmg: 8,  kb: 7,   up: 3,   stun: .4,  lunge: 9,   pitch: .95, word: '박치기', big: 1, body: 1 },
  swing: { t: [.13, .19, .22], dmg: 5,  kb: 7,   up: 1.5, stun: .42, lunge: 4,   w: [1, .4, -.6],   a: [1, .35, .2],   b: [-.9, .05, .8],  tw: -1.1, word: '따악', weapon: 1 },
  slam:  { t: [.18, .18, .32], dmg: 8,  kb: 6,   up: 7.5, stun: .5,  lunge: 5,   w: [.2, 1, -.6],   a: [.1, 1, .3],    b: [-.2, -.25, 1],  pitch: .55, hop: 3, word: '쾅', weapon: 1, big: 1 },
  // 콤보에서만 나오는 동작
  hook:   { t: [.09, .12, .17], dmg: 6,   kb: 2.6, up: 0,    stun: .44, lunge: 5,   w: [1, .1, -.2],   a: [1, .1, .3],     b: [-.6, .1, .95],  tw: -1.2, word: '빡' },
  side:   { t: [.1, .13, .19],  dmg: 7,   kb: 4,   up: .4,   stun: .44, lunge: 5.5, w: [.4, 0, .1],    a: [.5, .1, .5],    b: [0, .2, 1],      tw: -.5, roll: .3, word: '퍽' },
  lift:   { t: [.12, .15, .3],  dmg: 8.5, kb: 2.2, up: 12.5, stun: .5,  lunge: 5,   w: [0, -.4, -.3],  a: [0, -.3, .7],    b: [0, .9, .8],     pitch: -.55, hop: 2, word: '뻥', big: 1 },
  sweep:  { t: [.12, .2, .26],  dmg: 9,   kb: 3.5, up: 4.6,  stun: .5,  lunge: 6,   w: [1, -.4, -.2],  a: [1, -.3, .3],    b: [-.9, -.1, .85], tw: -1.6, pitch: .2, word: '쿵', big: 1 },
  spin:   { t: [.15, .22, .32], dmg: 12, kb: 12.5, up: 5.5,  stun: .5,  lunge: 6.5, w: [1, 0, -.5],    a: [1, .3, .1],     b: [-1, .35, .9],   tw: -2.2, hop: 2.5, word: '콰앙', big: 1 },
  tackle: { t: [.11, .24, .28], dmg: 10,  kb: 10.5,  up: 4.4,  stun: .5,  lunge: 13,  pitch: .75, word: '박치기', big: 1, body: 1 },
  hammer: { t: [.14, .18, .3],  dmg: 16,  kb: 2,   up: 5,    stun: .6,  lunge: 5,   w: [.1, 1, -.4],   a: [.1, 1, .4],     b: [-.2, -.5, 1],   pitch: .6, hop: 2.5, word: '쿵', big: 1 },
  rise:   { t: [.11, .22, .36], dmg: 10,  kb: 3,   up: 14.5, stun: .5,  lunge: 6,   w: [.2, -1, -.2],  a: [0, -.6, .7],    b: [-.1, 1, .7],    tw: -.9, pitch: -.4, leap: 1, word: '콰앙', big: 1 },
};
// 누른 순서(P 펀치, K 킥)대로 이어지는 동작. COMBOS 에 있는 순서가 마무리 기술이다
const TREE = { P: 'jab', PP: 'cross', PPP: 'hook', K: 'front', KK: 'side', PK: 'front', KP: 'cross' };
const COMBOS = [
  { k: 'PPK', m: 'round', n: '기본 콤보', d: '잽, 스트레이트, 돌려차기. 상대를 옆으로 날린다.' },
  { k: 'PPPK', m: 'lift', n: '앞차기 띄우기', d: '주먹 세 방 뒤 앞차기로 높이 띄운다. 떨어질 때 더 때릴 수 있다.' },
  { k: 'PPPP', m: 'upper', n: '네 박자 어퍼', d: '주먹만 네 번. 마지막 어퍼컷으로 턱을 올려 친다.' },
  { k: 'PKP', m: 'tackle', n: '몸통 박치기', d: '온몸으로 들이받아 멀리 밀어낸다. 가장자리에서 좋다.' },
  { k: 'PKK', m: 'sweep', n: '다리 걸기', d: '낮게 휩쓸어 그 자리에 넘어뜨린다.' },
  { k: 'KKK', m: 'spin', n: '회오리 차기', d: '킥 세 번. 한 바퀴 돌며 가장 멀리 날린다.' },
  { k: 'KPP', m: 'hammer', n: '내려찍기', d: '킥으로 열고 주먹을 망치처럼 내리꽂는다. 가장 아프다.' },
  { k: 'KKP', m: 'rise', n: '승천 어퍼', d: '킥 두 번 뒤 뛰어오르며 친다. 가장 높이 띄운다.' },
];
for (const c of COMBOS) TREE[c.k] = c.m;
for (const k of ['jab', 'cross', 'hook', 'round', 'spin', 'swing']) MOVES[k].high = 1; // 높은 공격: 앉은 상대는 지나친다

class Fighter {
  constructor(game, build, slot, team, pos, yaw) {
    Object.assign(this, { game, build, slot, team, yaw, s: statsOf(build), def: BY[build.body] }); this.color = TEAM[slot]; this.name = this.def.name;
    const b = buildBody(build.body); this.b = b; this.h = b.h; this.obj = new T.Group(); this.inner = b.g; this.obj.add(b.g); game.world.add(this.obj); this.rad = Math.max(.42, Math.max(b.h.x, b.h.z) * .85) + .2;
    this.jumpG = 8 * this.s.jumpH / (AIR * AIR); this.ht = { punch: 0, kick: 0 }; this.pos = V(pos.x, 0, pos.z); this.vel = V(); this.q = new T.Quaternion().setFromAxisAngle(UP, yaw); this.w = V(); this.max = this.hp = this.s.hp; this.ghost = this.hp;
    Object.assign(this, { state: 'free', t: 0, grounded: true, phase: rnd(6), chain: 0, chainT: 0, seq: '', line: [], dodgeT: 0, inv: 0, stun: 0, buf: {}, air: 0, airHits: 0, combo: 0, comboT: 0, crush: 0, guard: false, blink: rnd(2, 5) });
    this.limbs = [0, 1, 2, 3].map(i => {
      const leg = i > 1, def = BY[leg ? build.leg : build.arm], side = i % 2 ? -1 : 1, L = buildLimb(def.id), l = { i, leg, side, def, up: L.up, lo: L.lo, L: L.L, th: L.th, hp: def.hp, max: def.hp, st: 0, p: V(), v: V(), m: V(), sock: V(), k1: rnd(-1, 1), k2: rnd(-1, 1) };
      l.base = V(side * (leg ? b.hip[0] : b.sh[0]), leg ? b.hip[1] : b.sh[1], 0); const tape = M(this.color, .6); l.j1 = mesh(new T.IcosahedronGeometry(.15, 1), tape); l.j2 = mesh(new T.IcosahedronGeometry(def.g > 20 ? .15 : .125, 1), M('#f3ead0', .9, 0, null, { flatShading: true }));
      if (leg) { l.end = new T.Group(); const s = mesh(new T.SphereGeometry(.2, 16, 10), tape); s.scale.set(.85, .62, 1.35); s.position.set(0, .02, .09); l.end.add(s, mesh(box(.33, .06, .52), M('#fff', .8), 0, -.1, .09)); } else l.end = mesh(new T.IcosahedronGeometry(.19, 1), M(this.color, .75, 0, null, { flatShading: true }));
      const z = lerp(1, L.th, .55); for (const o of [l.j1, l.j2, l.end]) o.scale.setScalar(z); game.world.add(l.up, l.lo, l.j1, l.j2, l.end); return l;
    });
    this.legL = BY[build.leg].len; this.pos.y = this.standY() + Math.max(0, game.floor(pos.x, pos.z)); this.limbs.forEach(l => { this.sock(l); l.p.copy(l.sock).add(_a.set(0, -l.L * .8, .2)); });
    this.ring = new T.Mesh(new T.RingGeometry(.62, .78, 32), new T.MeshBasicMaterial({ color: this.color, transparent: true, opacity: .85, depthWrite: false })); this.ring.rotation.x = -Math.PI / 2; game.world.add(this.ring); const glow = () => { const s = new T.Sprite(new T.SpriteMaterial({ map: game.fx.glow, color: this.color, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false })); s.renderOrder = 8; s.visible = false; game.world.add(s); return s; }; this.aura = glow(); this.aura2 = glow(); this.pose(0);
  }
  legs() { return this.limbs.filter(l => l.leg && l.st < 2); }
  arms() { return this.limbs.filter(l => !l.leg && l.st < 2); }
  standY() { const n = this.legs().length; return n ? -this.b.hip[1] + this.legL * (n > 1 ? .9 : .84) + .1 : this.h.y + .06; }
  fwd(o) { return o.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  sock(l) { return l.sock.copy(l.base).applyQuaternion(this.q).add(this.pos); }
  get alive() { return this.state !== 'ko' && this.state !== 'out'; }
  get reach() { return BY[this.build.arm].len * (BY[this.build.arm].stretch || 1); }

  start(name, limb) {
    const m = MOVES[name], air = !this.grounded; let k = limb ? (limb.leg ? this.s.legSlow : this.s.armSlow) : 1.05 + this.s.W / 900; if (m.weapon) k = this.s.armSlow * .55 + .5 + .75 * Math.pow(this.hold.g / 100, .6); k = Math.min(k, 3.1); if (limb && limb.st) k *= 1.15;
    this.atk = { ...m, name, limb, k, t: 0, hit: new Set(), T: m.t.map(x => x * k), prev: [] }; this.state = 'attack'; this.chainT = this.atk.T[0] + this.atk.T[1] + this.atk.T[2] + .3; this.guard = false;
    const foe = this.game.nearest(this, 5.5); if (foe) { this.yaw = yawOf(_a.copy(foe.pos).sub(this.pos)); this.atk.foe = foe; } SFX.swing(.5 + k * .4); return true;
  }
  punch() {
    if (this.hold) { this.seq = ''; return this.start(this.chain++ % 3 === 2 || !this.grounded ? 'slam' : 'swing', this.limbs[this.holdArm]); } const A = this.arms(); if (!this.grounded || !A.length) { this.seq = ''; return A.length ? this.start('smash', A[this.chain % A.length]) : this.start('head', null); } return this.link('P', A);
  }
  kick() { if (!this.grounded) { if (this.airKick) return; this.airKick = true; } const L = this.legs(); if (!L.length) return this.start('head', null); if (!this.grounded) { this.seq = ''; return this.start('drop', L[this.chain % L.length]); }
    if (!this.seq && this.vel.dot(this.fwd(_a)) > this.s.speed * .82) return this.start('round', L[this.chain++ % L.length]); return this.link('K', L);
  }
  // 콤보 이어 가기: 지금까지 누른 순서에 c 를 붙인 동작이 있으면 그것, 없으면 처음부터
  link(c, L) {
    let q = this.seq + c; if (!TREE[q]) q = c; const end = COMBOS.find(x => x.k === q), m = TREE[q]; this.start(m, MOVES[m].body ? null : L[this.chain++ % L.length]); this.seq = end ? '' : q; this.atk.end = end; this.atk.mid = !end; this.atk.far = q.length > 1; return true;
  }
  // 뒤로 회피: 잠깐 무적으로 물러난다
  dodge() {
    this.state = 'dodge'; this.t = 0; this.dodgeT = .75; this.inv = Math.max(this.inv, .32); this.guard = false; this.seq = ''; this.line = []; const v = (9.5 + this.s.speed * .55) * (this.legs().length ? 1 : .6), f = this.fwd(_a); this.vel.x = -f.x * v; this.vel.z = -f.z * v; this.vel.y += 1.6; SFX.swing(1.3); this.game.fx.scraps(_b.copy(this.pos).setY(this.pos.y - this.standY() + .1), this.game.stage.dust || ['#fff', '#e8d6b0'], 7, 3.4);
  }
  grab() {
    const g = this.game; if (this.hold) { const p = this.hold, d = this.fwd(V()), foe = g.nearest(this, 14); if (foe) d.copy(foe.pos).sub(p.pos).setY(0).normalize(); this.drop(); p.vel.copy(d).multiplyScalar((17 - 5 * Math.min(1, p.g / 90)) / (1 + Math.max(0, p.g - 90) / (this.s.W + 700))).setY(p.big ? 4.5 : 2.6); if (p.big) { const m = p.g / (p.g + this.s.W); this.vel.addScaledVector(d, -7 * m * DRAG); } p.w.set(rnd(-9, 9), rnd(-9, 9), 14); p.owner = this; p.hot = 1.2; SFX.swing(1.2); const l = this.arms()[0]; if (l) l.v.addScaledVector(d, 16); return; }
    const A = this.arms(); if (!A.length) return g.isLocal(this) && g.toast('팔이 없어서 못 잡아요', this); let best = null, bd = 2.1; for (const p of g.props) if (!p.holder && !p.dead && p.hot <= 0) { _a.copy(p.pos).sub(this.pos).setY(0); if (g.duel) _a.z *= .4; const d = _a.length() - (p.big ? .7 : 0); if (d < bd && Math.abs(p.pos.y - this.pos.y) < 2.6) { bd = d; best = p; } }
    if (!best) { A[0].v.addScaledVector(this.fwd(_a), 9); return; } best.holder = this; this.hold = best; this.holdArm = A[A.length - 1].i; best.owner = this; SFX.grab(); if (g.isLocal(this)) g.toast(`${best.name} ${best.g}g 획득`, this);
  }
  chargeAt(o) { if (this.chg.k === 'kick') { const l = this.legs()[0]; return o.copy(l ? l.p : this.pos); } const l = this.hold ? this.limbs[this.holdArm] : this.arms()[0]; return o.copy(l ? l.p : this.pos); }
  release() {
    if (this.chg.k === 'kick' && !this.grounded) { if (this.airKick) { this.state = 'free'; return; } this.airKick = true; }
    const { k, t } = this.chg, u = clamp((t - .17) / (FULL - .17), 0, 1), mul = lerp(1, POWER, u); this.state = 'free'; const air = !this.grounded;
    if (k === 'punch') { if (this.hold) this.start('swing', this.limbs[this.holdArm]); else { const A = this.arms(); A.length ? this.start(air ? 'smash' : 'cross', A[0]) : this.start('head', null); } } else { const L = this.legs(); L.length ? this.start(air ? 'drop' : 'round', L[0]) : this.start('head', null); }
    const a = this.atk; a.mul = mul; a.kb *= 1 + .6 * u; a.up += 5.5 * u; a.lunge *= 1 + .7 * u; a.T[0] *= .7; if (u > .6) { a.big = 1; a.word = k === 'punch' ? '콰앙' : '빠각'; } this.chain = 0; this.seq = ''; SFX.swing(1.3);
  }
  drop() { if (this.hold) { this.hold.holder = null; this.hold = null; } }

  step(dt, inp) {
    const g = this.game, s = this.s; this.t += dt; this.inv -= dt; this.comboT -= dt; if (this.comboT < 0) this.combo = 0; if ((this.chainT -= dt) < 0) { this.chain = 0; this.seq = ''; } this.dodgeT -= dt; if (this.state === 'out') return;
    // 펀치와 킥은 누른 순서를 두 개까지 기억해서, 빠르게 눌러도 콤보가 이어진다
    const add = k => { if (this.line.length < 2) this.line.push({ k, t: .28 }); }; if (this.state !== 'attack') for (const x of this.line) x.t -= dt; this.line = this.line.filter(x => x.t > 0); if (inp.punch) add('punch'); if (inp.kick) add('kick');
    for (const k of ['jump', 'grab']) { if (inp[k]) this.buf[k] = .2; else if (this.buf[k] > 0) this.buf[k] -= dt; } const take = k => { if (k === 'punch' || k === 'kick') { if (!this.line.length || this.line[0].k !== k) return false; this.line.shift(); return true; } if (this.buf[k] > 0) { this.buf[k] = 0; return true; } return false; };
    // 짧게 누르면 보통 공격, 꾹 누르면 기를 모았다가 떼는 순간 강한 공격
    for (const k of ['punch', 'kick']) {
      if (inp[k + 'H'] || inp[k + 'D']) { this.ht[k] += dt; if (this.ht[k] > .17 && this.state === 'free') { this.state = 'charge'; this.chg = { k, t: this.ht[k], full: false }; this.guard = false; } }
      else if (this.ht[k] > 0) { this.ht[k] = 0; if (this.state === 'charge' && this.chg.k === k) this.release(); else if (this.state !== 'hurt' && this.state !== 'tumble') add(k); }
    }
    if (this.state === 'charge') { const c = this.chg; c.t += dt; if (Math.random() < dt * (18 + 30 * Math.min(1, c.t / FULL))) g.fx.gather(this, c.t >= FULL ? '#ffffff' : pick([this.color, '#ffd23c'])); if (!c.full && c.t >= FULL) { c.full = true; SFX.full(); g.fx.burst(this.chargeAt(V()), 1.5); } else if (!c.full && Math.floor(c.t * 9) !== Math.floor((c.t - dt) * 9)) SFX.charge(c.t / FULL); if (c.t > 3.2) { this.ht[c.k] = 0; this.release(); } }
    if (this.grounded) this.airKick = false;
    const fl = g.floor(this.pos.x, this.pos.z), rigid = this.state === 'tumble' || this.state === 'ko';
    if (rigid) {
      this.vel.y -= G_BODY * dt; this.pos.addScaledVector(this.vel, dt); spin(this.q, this.w, dt); const vy = this.vel.y, e = this.def.bounce || .3, n = rigidGround(this, g.floor, e, .5);
      if (this.safe) this.inv = Math.max(this.inv, .1); if (n) { if (this.state === 'tumble') this.floored = true; if (vy < -5) { SFX.land(.7); g.jolt(.12, this.owner); g.fx.scraps(_a.copy(this.pos).setY(fl + .1), g.stage.dust || ['#fff', '#e8d6b0'], 5, 3); } this.air += dt; this.vel.multiplyScalar(1 - 1.6 * dt); this.w.multiplyScalar(1 - 3 * dt); }
      if (this.state === 'tumble' && n && this.air > .12 && (take('jump') || this.air > (this.def.bounce ? .38 : .62) && this.vel.length() < 2.6 || this.air > 1.3)) { this.state = 'getup'; this.t = 0; this.inv = .75; this.grounded = true; this.vel.y = 2; this.airHits = this.downHits = 0; this.floored = this.safe = false; }
    } else {
      const st = this.state; let mx = inp.mx, mz = g.duel ? 0 : inp.mz; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; } const nl = this.legs().length; let sp = s.speed * [.42, .68, 1][nl]; const foe = g.nearest(this, 99);
      this.guard = st === 'free' && !!inp.guard && this.grounded && this.arms().length > 0; this.duck = st === 'free' && !!inp.duck && this.grounded; if (this.duck) sp *= .3; else if (this.guard) sp *= .35; if (this.hold) sp *= (1 - .22 * Math.min(1, this.hold.g / 90)) / (1 + Math.max(0, this.hold.g - 90) / (s.W + 330));
      if (st === 'charge') sp *= .32; if (st === 'free' || st === 'getup' || st === 'charge') {
        const a = (this.grounded ? s.accel : 4.5) * dt; this.vel.x += (mx * sp - this.vel.x) * Math.min(1, a); let tz = mz * sp; if (g.duel) tz = clamp(-this.pos.z * 2, -3.4, 3.4); this.vel.z += (tz - this.vel.z) * Math.min(1, a);
        const near = foe && _a.copy(foe.pos).sub(this.pos).setY(0).length() < (g.fighters.length > 2 ? 4 : g.duel ? 99 : 7); const ty = near ? yawOf(_a) : ml > .1 ? Math.atan2(mx, mz) : this.yaw; this.yaw += angDiff(ty, this.yaw) * Math.min(1, dt * 11);
        if (st === 'getup' && this.t > .32) this.state = 'free';
        if ((st === 'free' || st === 'charge') && inp.guard && this.grounded && this.dodgeT <= 0 && take('jump')) this.dodge(); else if (st === 'free') { if (this.grounded && take('jump')) { this.vel.y = this.jumpG * AIR / 2 * (nl ? 1 : .6); this.grounded = false; this.jumped = true; SFX.jump(); } else if (take('grab')) this.grab(); else if (take('punch')) this.punch(); else if (take('kick')) this.kick(); }
      } else {
        const a = this.atk, fr = this.grounded ? (st === 'attack' ? 5 : 3.4) : .4; this.vel.x *= 1 - fr * dt; this.vel.z *= 1 - fr * dt;
        if (st === 'attack' && a) this.stepAttack(dt, take); else if (st === 'hurt' && this.t > this.stun || st === 'dodge' && this.t > .4) this.state = 'free';
      }
      // 발이 몸을 받치는 스프링
      const sy = fl + this.standY() - (this.duck ? Math.max(.12, this.legs().length ? this.legL * .5 : 0) : this.guard ? .16 : 0);
      if (this.grounded && this.pos.y - sy > .4) { this.grounded = false; this.jumped = false; }
      if (this.grounded) this.vel.y += (430 * (sy - this.pos.y) - 27 * this.vel.y) * dt; else { this.vel.y -= (this.jumped ? this.jumpG : G_BODY) * dt; if (this.vel.y <= 0 && this.pos.y <= sy && this.pos.y > sy - 1.3) { this.grounded = true; this.jumped = false; this.vel.y = Math.max(this.vel.y, -8); SFX.land(.35); g.fx.scraps(_a.set(this.pos.x, fl + .05, this.pos.z), g.stage.dust || ['#fff', '#e8d6b0'], 4, 2.4); } }
      this.pos.addScaledVector(this.vel, dt);
      // 상체 기울기 스프링
      const f = this.fwd(_a), fs = this.vel.dot(f), ss = this.vel.x * f.z - this.vel.z * f.x; let p = clamp(fs * .035, -.25, .3), r = clamp(-ss * .03, -.25, .25), tw = 0; const L = this.limbs; r += (L[3].st > 1 && L[2].st < 2 ? .22 : 0) - (L[2].st > 1 && L[3].st < 2 ? .22 : 0); if (this.guard) p += .16; if (this.duck) p += .2;
      if (st === 'attack' && this.atk) { const a = this.atk, k = a.t < a.T[0] ? -.45 * a.t / a.T[0] : a.t < a.T[0] + a.T[1] ? 1 : Math.max(0, 1 - (a.t - a.T[0] - a.T[1]) / a.T[2] * 1.4), sd = a.limb ? a.limb.side : 1; p += (a.pitch || 0) * k; tw = (a.tw || 0) * k * sd; r += (a.roll || 0) * k * sd; } if (st === 'hurt') p -= .28; if (st === 'dodge') p -= .34 * Math.max(0, 1 - this.t / .34); if (st === 'charge') { const c = Math.min(1, this.chg.t / FULL); p += -.18 * c + rnd(-.05, .05) * c; tw = -.7 * c * (this.chg.k === 'punch' ? 1 : -1); }
      _q2.setFromAxisAngle(UP, this.yaw + tw).multiply(_q.setFromEuler(_eu.set(p, 0, r))); _q2.multiply(_q.copy(this.q).conjugate()); if (_q2.w < 0) _q2.set(-_q2.x, -_q2.y, -_q2.z, -_q2.w); const K = st === 'hurt' ? 150 : 300; this.w.x += (K * 2 * _q2.x - 21 * this.w.x) * dt; this.w.y += (K * 2 * _q2.y - 21 * this.w.y) * dt; this.w.z += (K * 2 * _q2.z - 21 * this.w.z) * dt; spin(this.q, this.w, dt);
    }
    // 1:1 은 맞고 날아가는 동안에도 같은 선을 지킨다
    if (g.duel && this.alive && !this.flyOut) { this.vel.z += (-9 * this.pos.z - 2.5 * this.vel.z) * dt; if (Math.abs(this.pos.z) > 1.1) { this.pos.z = clamp(this.pos.z, -1.1, 1.1); if (this.vel.z * this.pos.z > 0) this.vel.z = 0; } }
    // 둘 사이는 11 까지만 벌어진다. 가까워질수록 바깥으로 가는 힘이 빠져서 부드럽게 멈춘다
    if (g.duel && this.alive && !this.flyOut) { const o = g.fighters[1 - this.slot]; if (o && o.alive && !o.flyOut) { const dx = this.pos.x - o.pos.x, d = Math.abs(dx), sg = Math.sign(dx) || 1; if (d > 7 && this.vel.x * sg > 0) this.vel.x *= Math.max(0, 1 - (d - 7) * (rigid ? 2.2 : .8) * dt); if (d > 11) { this.pos.x = o.pos.x + sg * 11; if (this.vel.x * sg > 0) this.vel.x = 0; } } }
    // 경계
    const S = g.stage, foot = this.pos.y - (rigid ? .35 : this.standY()), live = g.inside(this.pos.x, this.pos.z); if (this.flyOut && (!rigid || this.air > .5 && live)) this.flyOut = false; if (!rigid) this.loose = false; else if (this.loose && !live) this.flyOut = true; if (this.sink && live && foot > -.4) this.sink = false;
    // 장외: 큰 기술에 떠서 넘어가거나(loose), 가장자리에서 기 모은 킥에 맞거나(flyOut), 딛고 있던 바닥이 무너졌을 때(sink)
    if (!(S.fall && (this.over || this.sink || this.flyOut && rigid || this.state === 'ko' && !g.inside(this.pos.x, this.pos.z)))) { const n = g.bound(this, foot, .4, rigid ? .55 : .1); if (n && n.v > 7.5 && this.alive && rigid) { g.jolt(.3, this); SFX.hit(this.def.mat, .8); g.fx.word('쾅', this.pos, 1.5); this.hurt(4, V(n.x, 0, n.z), nearestOnBox(this, _b.copy(this.pos).addScaledVector(_a.set(n.x, 0, n.z), -3), V())); } } else if (!live) this.over = true;
    if (this.pos.y < -7) { const live = this.alive; this.drop(); this.state = 'out'; this.hp = 0; this.hide(); if (S.splash) g.fx.scraps(_e.copy(this.pos).setY(S.splash).clone(), ['#fff', '#fdf8ec'], 30, 9); if (live) { SFX.ko(); g.toast(`${this.tag()} 장외!`); g.onDown(this, true); } return; }
    this.stepLimbs(dt, rigid);
  }
  stepAttack(dt, take) {
    const a = this.atk, g = this.game, [w, c, r] = a.T; const was = a.t; a.t += dt;
    if (was < w && a.t >= w) { const f = this.fwd(_a); let ln = a.lunge * (this.legs().length ? 1 : .6); if (a.foe) { const d = _b.copy(a.foe.pos).sub(this.pos).setY(0).length(); if (d < 1.7 && !(a.far && a.body)) ln *= .35; if (a.far) { const l = a.limb, gap = d - this.rad - a.foe.rad - (l ? Math.min(.6, l.L * .4) : 0); ln = Math.max(ln, Math.min(13, gap * (a.end ? 11 : 8))); } } // 콤보 중에는 밀려난 만큼 따라붙는다
      this.vel.addScaledVector(f, ln); if (a.leap && this.grounded) { this.grounded = false; this.jumped = this.airKick = true; this.vel.y = this.jumpG * AIR / 2 * .62; } if (a.hop && this.grounded) this.vel.y += a.hop; a.prev = []; }
    if (a.t >= w && a.t < w + c + .03) {
      const pts = []; if (a.body) pts.push(_c.copy(this.pos).addScaledVector(this.fwd(_a), Math.max(this.h.z + .25, this.rad)).clone()); else { pts.push(a.limb.p.clone()); if (a.both) this.legs().forEach(l => l !== a.limb && pts.push(l.p.clone())); if (a.weapon && this.hold) { const p = this.hold; for (const k of [0, .55, 1]) pts.push(p.pos.clone().addScaledVector(p.dir, p.h.y * k)); } else if (!a.body) pts.push(a.limb.p.clone().lerp(a.limb.m, .4)); }
      for (const f of g.fighters) { if (f === this || a.hit.has(f) || !f.hittable || !g.foes(this, f) || a.high && f.duck) continue; for (let i = 0; i < pts.length; i++) { let ok = false; for (const p of a.prev[i] ? [pts[i], a.prev[i].clone().lerp(pts[i], .5)] : [pts[i]]) if (nearestOnBox(f, p, _e).distanceTo(p) < (a.body ? .55 : a.weapon && this.hold ? .3 + Math.min(this.hold.h.x, this.hold.h.z) * .7 : .27 + (a.end ? .22 : 0) + .06 * (a.limb ? a.limb.th : 1))) { ok = true; break; } if (ok) { a.hit.add(f); this.connect(f, _e.clone()); break; } } if (this.state !== 'attack') return; }
      if (a.weapon) for (const p of g.props) if (!p.holder && this.hold && p.pos.distanceTo(pts[pts.length - 1]) < .7) { p.vel.addScaledVector(this.fwd(_a), 4).setY(5); p.hot = .8; p.owner = this; }
      a.prev = pts;
    }
    // 휘두른 물건이 가진 운동량이 몸을 잡아끈다. 물건이 무거울수록, 몸이 가벼울수록 심하다
    if (a.weapon && this.hold && a.t > w + c * .3) { const p = this.hold, m = p.g / (p.g + this.s.W); if (m > .25) { const pull = m * m * dt * 13 * DRAG; this.vel.x += p.vel.x * pull; this.vel.z += p.vel.z * pull; this.yaw -= (a.limb ? a.limb.side : 1) * m * m * dt * (a.name === 'swing' ? 7 : 1.5) * DRAG; a.foe = null; if (!a.drag && a.t > w + c) { a.drag = true; this.vel.y += m > .6 ? 3 * m * DRAG : 0; g.fx.scraps(_a.copy(this.pos).setY(this.pos.y - this.standY() + .1), g.stage.dust || ['#fff', '#e8d6b0'], 8, 4); if (m > .9) { g.fx.word('어어?', this.pos.clone(), 1.1, '#ffffff'); this.state = 'tumble'; this.jumped = false; this.t = this.air = 0; this.grounded = false; this.w.add(_b.crossVectors(UP, p.vel).multiplyScalar(.45 * m)); this.vel.addScaledVector(p.vel, .35 * m * DRAG); this.vel.y = Math.max(this.vel.y, 3.5); this.atk = null; return; } } } }
    const over = a.t - w - c; if (over > r * (a.hit.size ? .15 : .5)) { if (this.line.length) { if (take('punch')) this.punch(); else { take('kick'); this.kick(); } return; } } if (over > r) { this.state = 'free'; this.atk = null; }
  }
  get hittable() { return this.alive && !this.safe && this.inv <= 0 && this.airHits < 5; }
  connect(f, point) {
    const a = this.atk, l = a.limb, W = a.weapon && this.hold, pow = a.body ? .75 + this.s.W / 520 : W ? Math.min(4.2, .7 + .22 * Math.sqrt(W.g)) + this.s.armPow * .25 : (l.leg ? this.s.legPow : this.s.armPow) * (l.st ? .78 : 1), hurt = a.body ? this.s.bodyDmg : W ? pow : (l.leg ? this.s.legDmg : this.s.armDmg) * (l.st ? .78 : 1);
    const dir = _a.copy(f.pos).sub(this.pos).setY(0).normalize().clone(); this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 1.15;
    const res = f.takeHit({ dmg: a.dmg * hurt * (a.mul || 1) * Math.pow(.88, this.combo - 1), kb: a.kb * (.55 + .5 * pow), up: a.up * (.78 + .2 * pow), stun: a.stun, dir, point, from: this, mat: W ? W.mat : a.body ? this.def.mat : l.def.mat, hard: W ? 1 : a.body ? this.def.hard : l.def.hard, word: a.word, big: a.big, mid: a.mid, full: a.mul > 1.75, strong: l && l.leg && a.mul > 1.75 }); f.by = null; if (a.end && res === 'hit' && !a.told) { a.told = 1; if (this.game.isLocal(this)) this.game.toast(`${a.end.k} ${a.end.n}!`, this); }
    // 반작용: 단단한 상대를 약한 팔다리로 때리면 내 쪽이 상한다
    if (W) { W.hp -= a.big ? 1.4 : 1; if (W.hp <= 0) W.shatter(); } else if (a.body) this.hurt(1.5, dir.clone().negate(), nearestOnBox(this, point, V())); else this.limbHurt(l, a.dmg * .24 * f.def.hard / Math.max(.6, l.def.hard) * (res === 'block' ? 1.7 : 1), dir); if (this.combo > 1) this.game.combo(this);
  }
  takeHit(h) {
    if (!this.hittable) return; const g = this.game, front = this.fwd(_b).dot(h.dir) < .15, L = this.s.light; if (h.mid) h.kb = Math.min(h.kb, 6.2 / L);
    this.by = h.from; g.freeze(h.big ? .1 : .05, this, h.from); g.jolt(h.big ? .34 : .13, this, h.from);
    if (this.guard && front && h.from) { const A = this.arms(); A.forEach(l => this.limbHurt(l, h.dmg * .42 / A.length * (h.hard || 1), h.dir)); this.hp -= h.dmg * .12; this.vel.addScaledVector(h.dir, h.kb * .6 * L); SFX.block(); g.fx.word('막음', h.point, .9, '#ffffff'); g.fx.burst(h.point, .8); if (this.hp <= 0) this.ko(h.dir); return 'block'; }
    const air = this.state === 'tumble', down = air && this.air > .1, low = air && this.floored && this.pos.y - Math.max(-50, g.floor(this.pos.x, this.pos.z)) < 1.6; if (!air) { this.floored = this.safe = false; this.downHits = 0; } else if (low && ++this.downHits >= DOWN_HITS) this.safe = true;
    const dmg = h.dmg * (down ? .55 : 1); if (air) this.airHits++;
    this.vel.x = h.dir.x * h.kb * L + this.vel.x * .2; this.vel.z = h.dir.z * h.kb * L + this.vel.z * .2; this.poise = (this.t < 1.2 && this.state === 'hurt' ? this.poise || 0 : 0) + h.kb * L;
    const launch = h.up * L > 4 || air || !this.grounded || !h.mid && this.poise > 17; const arm = _c.copy(h.point).sub(this.pos); this.w.add(_d.crossVectors(arm, h.dir).multiplyScalar(h.kb * L * (launch ? 1.5 : 1.1)));
    if (this.hold) { const p = this.hold; this.drop(); p.vel.set(h.dir.x * 2.2, 3.2, h.dir.z * 2.2); p.w.set(rnd(-5, 5), rnd(-5, 5), rnd(-5, 5)); } // 맞으면 들고 있던 물건을 놓친다. 막으면 안 놓친다
    this.atk = null; this.seq = ''; this.line = []; if (launch) { this.vel.y = Math.max(3.4, h.up * Math.pow(L, .6)) * (air ? .8 : 1); this.state = 'tumble'; this.jumped = false; this.air = 0; this.grounded = false; this.w.add(_d.crossVectors(UP, h.dir).multiplyScalar(-2.4 * L * (1 + h.up * .1))); } else { this.state = 'hurt'; this.stun = h.stun * lerp(.8, 1.15, clamp(L - .5, 0, 1)); } this.t = 0; this.guard = false;
    if (launch) { this.vel.x *= FLY; this.vel.z *= FLY; if (h.big && h.from && g.stage.fall && (h.full || this.hp - dmg < this.max * WEAK)) this.loose = true; } // 기 모은 공격에 뜨거나, 체력이 얼마 없을 때 큰 기술에 뜨면 가장자리를 넘어 떨어진다
    if (h.strong && g.stage.fall && !this.over && !g.inside(this.pos.x + h.dir.x * OUT_NEAR, this.pos.z + h.dir.z * OUT_NEAR) && Math.random() < KICK_OUT) { let d = 0; while (d < 26 && g.inside(this.pos.x + h.dir.x * d, this.pos.z + h.dir.z * d)) d += .4; const v = clamp(d + 1.6, 7, 24); this.state = 'tumble'; this.jumped = this.grounded = false; this.air = 0; this.flyOut = true; this.vel.set(h.dir.x * v, 10.5, h.dir.z * v); }
    SFX.hit(this.def.mat, h.big ? 1 : .65); if (h.mat !== this.def.mat) SFX.hit(h.mat, .35); g.fx.burst(h.point, h.big ? 2.3 : 1.2); if (h.big || Math.random() < .6) g.fx.word(h.word || '퍽', h.point, h.big ? 1.7 : 1);
    // 맞은 높이에 가까운 팔다리도 상한다
    const live = this.limbs.filter(l => l.st < 2); if (live.length) { live.sort((a, b) => a.p.distanceTo(h.point) - b.p.distanceTo(h.point)); const low = h.point.y < this.pos.y - this.h.y * .35; const l = low ? live.find(x => x.leg) || live[0] : live[Math.random() < .7 ? 0 : live.length - 1]; this.limbHurt(l, dmg * .72 * (h.hard || 1), h.dir); }
    this.hurt(dmg, h.dir, h.point, h.big); return 'hit';
  }
  hurt(d, dir, pt, big) { if (!this.alive) return; this.hp -= d; this.dent(pt, dir, clamp(d / 30, .1, .5) * (big ? 1.4 : 1)); this.flash = .09; const frac = 1 - Math.max(0, this.hp) / this.max; if (frac > .5 && !this.half) { this.half = 1; SFX.crumple(); this.game.fx.word(this.def.soft > .6 ? '구깃' : '찌그덕', this.pos, 1.3, '#ffffff'); } this.game.fx.scraps(pt, this.scrap(), big ? 11 : 4, 5); if (this.hp <= 0) this.ko(dir); }
  scrap() { return { cup: ['#fff', '#ff5a36', '#1f4fd8'], can: ['#e2231a', '#d5d9de', '#fff'], duck: ['#ffcf1f', '#ff7a1a'], spoon: ['#cfd4da', '#fff'], cube: ['#e2231a', '#ffd61f', '#1f4fd8', '#1f9d4d'], dcell: ['#17181c', '#e8a11c'], tissue: ['#fff', '#fff', '#38b6b0'], tape: ['#dba552', '#c98f3f'] }[this.build.body]; }
  // 실제 정점을 밀어 넣어 구긴다
  dent(pt, dir, amt) {
    amt *= SQUASH; if (this.game.tap) this.game.tap('d', [this, pt, dir, amt]); const soft = this.def.soft, R = .75; this.obj.position.copy(this.pos); this.obj.quaternion.copy(this.q); this.obj.updateMatrixWorld(true); const inv = new T.Matrix4(), lp = V(), ld = V(), v = V();
    this.inner.children.forEach(m => {
      if (this.def.pieces && m.isMesh) { inv.copy(this.obj.matrixWorld).invert(); lp.copy(pt).applyMatrix4(inv); const d = m.position.distanceTo(lp); if (d < .8) { ld.copy(dir).transformDirection(inv); m.position.addScaledVector(ld, amt * .3 * (1 - d / .8)); m.rotation.x += rnd(-.35, .35) * amt; m.rotation.z += rnd(-.35, .35) * amt; } return; }
      if (m.isGroup) { inv.copy(this.obj.matrixWorld).invert(); lp.copy(pt).applyMatrix4(inv); const d = m.position.distanceTo(lp); if (d < R) m.position.addScaledVector(ld.copy(dir).transformDirection(inv), amt * soft * .8 * Math.pow(1 - d / R, 2)); return; } if (!m.geometry) return;
      inv.copy(m.matrixWorld).invert(); lp.copy(pt).applyMatrix4(inv); ld.copy(dir).transformDirection(inv); const P = m.geometry.attributes.position; let ch = false;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const d = v.distanceTo(lp); if (d > R) continue; const k = Math.pow(1 - d / R, 1.5) * amt * soft, n = Math.sin(v.x * 23.1 + v.y * 17.7 + v.z * 31.3 + this.phase) * .4 + 1; v.addScaledVector(ld, k * n); v.y += Math.sin(v.x * 19 + v.z * 27) * k * .3; P.setXYZ(i, v.x, v.y, v.z); ch = true; }
      if (ch) { P.needsUpdate = true; m.geometry.computeVertexNormals(); }
    });
  }
  limbHurt(l, d, dir) {
    if (l.st > 1 || !this.alive) return; l.hp -= d; const g = this.game; if (l.hp <= 0) return this.breakLimb(l, dir);
    if (l.hp < l.max * .5 && !l.st) { l.st = 1; l.k1 = rnd(.55, 1) * pick([-1, 1]); l.k2 = rnd(-1, 1); SFX.crumple(); g.fx.word({ metal: '휘청', wood: '찌직', plastic: '꺾!' }[l.def.mat] || '꺾!', l.m, 1.1, '#ffffff'); }
  }
  breakLimb(l, dir) {
    const g = this.game; l.st = 2; if (this.hold && this.holdArm === l.i) this.drop(); const p = new Prop(g, null, l.m, l); p.vel.copy(dir).multiplyScalar(5).add(_a.set(rnd(-2, 2), 7, rnd(-2, 2))); p.limbKey = this.slot * 4 + l.i; p.name = '부러진 ' + l.def.name; g.props.push(p); for (const o of [l.j2, l.end]) g.world.remove(o); g.fx.scraps(l.m, ['#f3ead0', this.color, '#fff'], 14, 6); g.fx.word({ wood: '뚝!', metal: '챙강!', plastic: '뽀각!' }[l.def.mat], l.m, 1.8, '#ff6a4d'); SFX.snap(); g.freeze(.09, this, this.by); g.jolt(.3, this, this.by); if (this.atk && this.atk.limb === l) { this.atk = null; if (this.state === 'attack') this.state = 'free'; } if (this.alive && g.live) g.toast(`${this.tag()} ${l.leg ? '다리' : '팔'} 부러짐!`);
  }
  tag() { return `${this.slot + 1}P ${this.name}`; }
  ko(dir) { this.hp = 0; this.drop(); this.state = 'ko'; this.atk = null; this.air = 0; this.grounded = false; this.vel.x += dir.x * 5; this.vel.z += dir.z * 5; this.vel.y = Math.max(this.vel.y, 7); this.w.set(rnd(-9, 9), rnd(-5, 5), rnd(-9, 9)); for (let i = 0; i < 5; i++) this.dent(_e.set(rnd(-1, 1) * this.h.x, rnd(-1, 1) * this.h.y, rnd(-1, 1) * this.h.z).applyQuaternion(this.q).add(this.pos).clone(), V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), .4); this.limbs.forEach(l => { if (l.st < 2 && Math.random() < .55) this.breakLimb(l, V(rnd(-1, 1), 0, rnd(-1, 1))); }); this.game.fx.scraps(this.pos, this.scrap(), 40, 9); SFX.ko(); this.game.onDown(this); }

  stepLimbs(dt, rigid) {
    const a = this.state === 'attack' ? this.atk : null, sp = Math.hypot(this.vel.x, this.vel.z); this.phase += (2.2 + sp * 1.9) * dt; const yq = _q2.setFromAxisAngle(UP, this.yaw), mv = _d.set(this.vel.x, 0, this.vel.z).applyQuaternion(_q.copy(yq).conjugate()); const nl = this.legs().length, fl = this.game.floor(this.pos.x, this.pos.z);
    for (const l of this.limbs) {
      if (l.st > 1) continue; this.sock(l); const R = l.L * (l.def.stretch || 1), heavy = Math.sqrt(l.def.g / 180), act = a && (a.limb === l || a.both && l.leg); let k = lerp(620, 210, heavy) * (l.st ? .5 : 1), z = l.def.loose || .85, t = _a;
      if (rigid) { k = 30; z = .5; t.copy(l.base).multiplyScalar(1.7).add(_b.set(l.side * .5, l.leg ? -.6 : .5, .1)).applyQuaternion(this.q).add(this.pos); }
      else if (act && a.w && !(a.t > a.T[0] + a.T[1])) {
        const [w, c] = a.T, A = a.t < w ? a.w : a.a, B = a.t < w ? a.w : a.b, u = a.t < w ? 0 : clamp((a.t - w) / (c * .75), 0, 1); t.set(lerp(A[0], B[0], u) * l.side, lerp(A[1], B[1], u), lerp(A[2], B[2], u)); const ext = a.t < w ? .75 : 1.02; if (t.length() > 1) t.normalize(); t.multiplyScalar((a.t < w ? l.L : R) * ext).applyQuaternion(yq).add(l.sock);
        if (u > .45 && a.foe && a.foe.hittable && !a.weapon && !(a.high && a.foe.duck)) { nearestOnBox(a.foe, l.sock, _c); if (_c.distanceTo(l.sock) < R + .35) t.lerp(_c, .75); } k = 2300; z = .8;
      } else if (l.leg) {
        const ph = this.phase * 1.25 + (l.side > 0 ? 0 : Math.PI), run = Math.min(1, sp / 3); if (this.grounded) { t.set(l.base.x * 1.15 + mv.x * .09 * Math.sin(ph), 0, (l.side > 0 ? .16 : -.16) * (1 - run) + mv.z * .115 * Math.sin(ph)).applyQuaternion(yq); t.x += this.pos.x; t.z += this.pos.z; t.y = fl + .13 + Math.max(0, Math.cos(ph)) * .42 * run * (nl > 1 ? 1 : 1.3); if (this.state === 'charge' && this.chg.k === 'kick' && l === this.legs()[0]) { t.set(l.side * .35, -.25, -.75).applyQuaternion(yq).add(this.pos); t.y -= this.h.y * .5; } } else t.set(l.base.x * 1.2, l.base.y - l.L * .62, l.side > 0 ? .35 : -.3).applyQuaternion(this.q).add(this.pos);
      } else {
        const bob = Math.sin(this.phase * 1.4 + l.i) * .05; if (this.guard) t.set(l.side * .16, this.h.y * .45, this.h.z + .42); else if (this.hold && this.holdArm === l.i) t.set(l.base.x + l.side * .22, l.base.y + .2, l.L * .55); else if (this.state === 'hurt') t.set(l.base.x + l.side * l.L * .55, l.base.y + .5, .5); else if (!this.grounded) t.set(l.base.x + l.side * l.L * .6, l.base.y + l.L * .45, .1); else t.set(l.base.x + l.side * .14 - l.side * (l.side > 0 ? .05 : .16), l.base.y + l.L * .16 + bob - (l.st ? .5 : 0), l.L * (l.side > 0 ? .62 : .44) + Math.sin(this.phase * 1.25 + (l.side > 0 ? Math.PI : 0)) * Math.min(.3, sp * .06));
        if (this.state === 'charge' && this.chg.k === 'punch' && (this.hold ? this.holdArm === l.i : l === this.arms()[0])) t.set(l.base.x + l.side * .45, l.base.y + (this.hold ? .35 : -.05), -l.L * .6).add(_c.set(rnd(-.06, .06), rnd(-.06, .06), rnd(-.06, .06))); else if (this.hold && this.hold.g > 150 && this.holdArm === l.i) t.set(l.base.x + l.side * .3, l.base.y - l.L * .55, -.25);
        if (this.win) t.set(l.base.x + l.side * .3, l.base.y + l.L * .85 + Math.sin(this.phase * 5) * .15, .2); t.applyQuaternion(this.q).add(this.pos);
      }
      const c = 2 * Math.sqrt(k) * z; const f = rigid ? .6 : .95; l.v.x += (k * (t.x - l.p.x) + c * (this.vel.x * f - l.v.x)) * dt; l.v.y += (k * (t.y - l.p.y) + c * (this.vel.y * (l.leg && this.grounded ? 0 : f) - l.v.y) - 14) * dt; l.v.z += (k * (t.z - l.p.z) + c * (this.vel.z * f - l.v.z)) * dt; l.p.addScaledVector(l.v, dt);
      const lim = act ? R : l.L * (l.def.stretch ? 1.08 : .995); _b.copy(l.p).sub(l.sock); const d = _b.length(); if (d > lim) { _b.multiplyScalar(1 / d); l.p.copy(l.sock).addScaledVector(_b, lim); const vn = l.v.dot(_b) - this.vel.dot(_b); if (vn > 0) l.v.addScaledVector(_b, -vn); }
      const fy = this.game.floor(l.p.x, l.p.z) + .12; if (l.p.y < fy && l.p.y > fy - .8 && fy < this.pos.y + .1) { l.p.y = fy; if (l.v.y < 0) l.v.y = 0; } this.elbow(l);
    }
  }
  elbow(l) {
    const d = _b.copy(l.p).sub(l.sock), n = Math.max(.05, d.length()); d.multiplyScalar(1 / n); const pole = _c.set(l.leg ? l.side * .25 : l.side * .8, l.leg ? .2 : -.75, l.leg ? 1 : -.35).applyQuaternion(this.q); pole.addScaledVector(d, -pole.dot(d)); if (pole.lengthSq() < 1e-4) pole.set(1, 0, 0); pole.normalize(); const H = l.L / 2; let o = Math.sqrt(Math.max(0, H * H - n * n / 4)); if (l.def.id === 'spring') o *= .35;
    l.m.copy(l.sock).addScaledVector(d, n / 2).addScaledVector(pole, o); if (l.st) { l.m.x += l.k1 * .2; l.m.y += .08 * l.k2; l.m.z += l.k2 * .2; }
  }
  pose(dt) {
    this.obj.position.copy(this.pos); this.obj.quaternion.copy(this.q); const hurt = 1 - Math.max(0, this.hp) / this.max; this.crush += ((this.state === 'ko' ? 1.15 : hurt) * this.def.soft * SQUASH - this.crush) * Math.min(1, dt * 12); const sq = clamp(-this.vel.y * .012 * (this.def.soft + .2), -.1, .14); this.inner.scale.set(1 + this.crush * .1 + sq * .6, 1 - this.crush * .24 - sq, 1 + this.crush * .06 + sq * .6); this.inner.rotation.z = this.crush * .13 * Math.sin(this.slot * 3 + 1); this.inner.rotation.x = this.build.body === 'spoon' ? -this.crush * .7 : 0;
    this.blink -= dt; if (this.blink < -.12) this.blink = rnd(1.5, 5); const acc = _a.copy(this.vel).applyQuaternion(_q.copy(this.q).conjugate());
    this.b.eyes.forEach((e, i) => { const p = e.userData.pupil, s = e.userData.s; this.ex = lerp(this.ex || 0, clamp(-acc.x * .05 + this.w.y * .03, -1, 1), .2); this.ey = lerp(this.ey || 0, clamp(-acc.y * .06 - .15, -1, 1), .2); p.position.x = (this.ex || 0) * s * .42; p.position.y = (this.ey || 0) * s * .42; e.scale.y = this.state === 'ko' ? .22 : this.blink < 0 ? .12 : this.state === 'hurt' || this.state === 'tumble' ? 1.25 : 1; }); this.b.brow.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * (this.state === 'hurt' || this.state === 'tumble' || this.state === 'ko' || this.win ? -.3 : .38); });
    if (this.flash > 0) this.flash -= dt; this.inner.visible = !(this.inv > 0 && this.state !== 'getup' && Math.floor(this.t * 18) % 2) || !this.alive;
    for (const l of this.limbs) {
      this.sock(l); if (l.st > 1) { l.j1.position.copy(l.sock); continue; } this.elbow(l); const H = l.L / 2; const seg = (o, a, b) => { o.position.copy(a); _a.copy(b).sub(a); const n = _a.length() || .01; o.quaternion.setFromUnitVectors(DOWN, _a.multiplyScalar(1 / n)); const s = (l.st ? .86 : 1) * l.th; o.scale.set(s, n / H, s); }; seg(l.up, l.sock, l.m); seg(l.lo, l.m, l.p); l.j1.position.copy(l.sock); l.j2.position.copy(l.m); l.end.position.copy(l.p); if (l.leg) { l.end.quaternion.setFromAxisAngle(UP, this.yaw); if (!this.grounded || this.atk && this.atk.limb === l) l.end.quaternion.copy(this.q); } else l.end.quaternion.copy(l.lo.quaternion);
    }
    const fy = this.game.floor(this.pos.x, this.pos.z); this.ring.visible = fy > -50 && this.alive; this.ring.position.set(this.pos.x, fy + .04, this.pos.z);
    if (this.aura) { const on = this.state === 'charge'; this.aura.visible = on; if (on) { const c = Math.min(1, this.chg.t / FULL); this.chargeAt(this.aura.position); const s = .5 + 1.3 * c + Math.sin(this.t * 40) * .12 * c; this.aura.scale.set(s, s, 1); this.aura.material.color.set(this.chg.full ? '#fff6c8' : this.color); this.aura2.visible = true; this.aura2.material.color.set(this.chg.full ? '#ffd23c' : this.color); this.aura2.position.copy(this.pos); const z = (2.2 + Math.sin(this.t * 22) * .15) * (.6 + .6 * c); this.aura2.scale.set(z, z * 1.25, 1); this.aura2.material.opacity = .5 * c; } else this.aura2.visible = false; }
  }
  // 망가진 모습은 그대로 두고 자세만 바로 세운다
  stand(at) {
    Object.assign(this, { team: 0, yaw: 0, state: 'free', t: 0, grounded: true, jumped: false, atk: null, hold: null, ai: null, seq: '', line: [], buf: {}, ht: { punch: 0, kick: 0 }, inv: 0, flash: 0, air: 0, airHits: 0, guard: false, duck: false, flyOut: false, loose: false, sink: false, safe: false, floored: false, rest: .2, twirl: false, slot0: undefined });
    this.q.identity(); this.w.set(0, 0, 0); this.vel.set(0, 0, 0); this.pos.set(at.x, this.standY() + Math.max(0, this.game.floor(at.x, at.z)), at.z); this.obj.visible = true;
    for (const l of this.limbs) { l.j1.visible = true; this.sock(l); if (l.st > 1) continue; for (const o of [l.up, l.lo, l.j2, l.end]) o.visible = true; l.v.set(0, 0, 0); l.p.copy(l.sock).add(_a.set(0, -l.L * .8, .2)); }
  }
  hide() { this.obj.visible = this.ring.visible = this.aura.visible = this.aura2.visible = false; for (const l of this.limbs) { for (const o of [l.j1, l.j2, l.end]) o.visible = false; if (l.st < 2) l.up.visible = l.lo.visible = false; } }
  dispose() { const g = this.game.world; g.remove(this.obj, this.ring, this.aura, this.aura2); this.aura.material.dispose(); this.aura2.material.dispose(); this.ring.geometry.dispose(); this.inner.traverse(o => o.geometry && o.geometry.dispose()); for (const l of this.limbs) for (const o of [l.up, l.lo, l.j1, l.j2, l.end]) { g.remove(o); o.traverse(m => m.geometry && m.geometry.dispose()); } }
}

// ---------- 컴퓨터 ----------
const LEVEL = { normal: { react: .22, hit: .58, guard: .32, item: .4 }, hard: { react: .1, hit: .9, guard: .62, item: .5 }, pro: { react: .06, hit: 1, guard: .9, item: .5, pro: 1 } };
class AI {
  constructor(f, lv) { this.f = f; this.L = LEVEL[lv]; this.t = rnd(.3); this.side = pick([-1, 1]); this.mode = 'close'; this.g = 0; this.dk = 0; this.last = 0; this.see = 0; this.bait = 0; this.cmb = ''; }
  // 아는 콤보 가운데 지금 순서에서 이어지는 버튼을 고른다
  next() { const q = this.f.seq, e = this.f.game.nearest(this.f, 99); if (!q && e && e.duck) return 'kick'; const C = q && !this.f.hold && Math.random() < .8 ? COMBOS.filter(c => c.k.startsWith(q)) : []; return (C.length ? pick(C).k[q.length] : pick(['P', 'P', 'K'])) === 'P' ? 'punch' : 'kick'; }
  think(dt) {
    const f = this.f, g = f.game, L = this.L, o = { mx: 0, mz: 0 }; const foe = g.nearest(f, 99); if (!foe || !f.alive) return o; const d = _a.copy(foe.pos).sub(f.pos).setY(0), dist = d.length() || .01; d.multiplyScalar(1 / dist); const dx = d.x, dz = d.z; this.t -= dt; this.g -= dt; const reach = f.reach + .75 + (f.hold ? f.hold.h.y * 1.4 : 0); if (L.pro) return this.pro(dt, o, foe, dist, dx, dz, reach);
    if (this.t <= 0) {
      this.t = L.react * rnd(.7, 1.6); if (Math.random() < .25) this.side *= -1; const r = Math.random(); this.item = null;
      if (!f.hold && f.arms().length && r < L.item && dist > 2.4) { let bd = 4; for (const p of g.props) { const q = Math.hypot(p.pos.x - f.pos.x, p.pos.z - f.pos.z); if (!p.holder && q < bd && !(g.duel && Math.abs(p.pos.z - f.pos.z) > 1) && (p.g < 500 || Math.random() < .3)) { bd = q; this.item = p; } } }
      this.mode = this.item ? 'item' : f.hp < f.max * .3 && r < .3 ? 'back' : r < .72 ? 'close' : 'circle';
      if (foe.state === 'attack' && dist < reach + .8 && Math.random() < L.guard) { if (g.duel && Math.random() < .4) this.dk = rnd(.3, .5); else this.g = rnd(.25, .5); }
      if (this.ch) { } else if (dist > reach * .7 && dist < reach + 3 && f.state === 'free' && Math.random() < L.hit * .16) this.ch = { k: pick(['punch', 'kick']), t: rnd(.6, 1.15) }; else if (dist < reach && this.g <= 0 && Math.random() < L.hit) o[this.next()] = true; else if (foe.state === 'attack' && dist < reach + .5 && f.dodgeT <= 0 && Math.random() < L.guard * .3) o.guard = o.jump = true; else if (dist < reach + 1.5 && dist > reach && Math.random() < L.hit * .1) { o.jump = true; this.air = rnd(.15, .45); } else if (f.hold && dist > 4 && Math.random() < .25) o.grab = true; else if (f.state === 'tumble' && Math.random() < L.hit) o.jump = true;
    }
    if (this.air > 0 && (this.air -= dt) <= 0) o.kick = true; if (this.ch) { this.ch.t -= dt; if (this.ch.t > 0 && !(f.chg && f.state === 'charge' && dist < reach * .8 && f.chg.t > .5)) o[this.ch.k + 'H'] = 1; else this.ch = null; } else if (this.g > 0) { o.guard = true; return o; }
    if (this.mode === 'item' && this.item && !this.item.holder && !this.item.dead) { const p = this.item.pos; o.mx = p.x - f.pos.x; o.mz = p.z - f.pos.z; const n = Math.hypot(o.mx, o.mz); if (n < 1.4) { o.grab = true; this.item = null; this.mode = 'close'; } o.mx /= n || 1; o.mz /= n || 1; }
    else if (this.mode === 'back') { o.mx = -dx; o.mz = -dz; } else if (this.mode === 'circle' && g.duel) { o.mx = dx * (this.side > 0 ? .8 : -.7); o.mz = dz * .4; } else if (this.mode === 'circle') { o.mx = -dz * this.side + dx * .3; o.mz = dx * this.side + dz * .3; } else if (dist > reach * .72) { o.mx = dx; o.mz = dz; } else if (g.duel) o.mx = dx * .3 * this.side; else { o.mx = -dz * .35 * this.side; o.mz = dx * .35 * this.side; }
    if (g.duel) { o.mz = 0; if ((this.dk -= dt) > 0) { o.duck = 1; o.mx = 0; } }
    return this.nav(o, L.react * .8);
  }
  // 턱이 있으면 뛰어오르고, 바깥이면 안으로 돌아온다
  // 무너지려는 바닥에서는 하던 일을 멈추고 가운데로 달아난다
  flee(o) {
    const f = this.f, bad = f.game.stage.unsafe; if (!bad || !(f.sink || bad(f.pos.x, f.pos.z))) return o; const d = Math.hypot(f.pos.x, f.pos.z) || 1; return { mx: -f.pos.x / d, mz: f.game.duel ? 0 : -f.pos.z / d, jump: f.state === 'tumble' };
  }
  nav(o, late) {
    const f = this.f, g = f.game, bad = g.stage.unsafe;
    const n = Math.hypot(o.mx, o.mz); if (n > .2) { const ux = o.mx / n, uz = o.mz / n, foot = f.pos.y - f.standY(), a = g.floor(f.pos.x + ux * .9, f.pos.z + uz * .9); if (a < -50 || bad && bad(f.pos.x + ux * .9, f.pos.z + uz * .9)) { const c = g.nearIn(f.pos.x * .8, f.pos.z * .8); o.mx = c.x - f.pos.x; o.mz = c.z - f.pos.z; } else if (a > foot + .35 && f.grounded && f.state === 'free' && this.t < late) o.jump = true; }
    return o;
  }
  // 고수: 상대 동작을 보고 짧게 반응한다. 공격은 막거나 앉거나 피하고, 빈틈에만 들어가서 콤보를 끝까지 잇는다
  pro(dt, o, foe, dist, dx, dz, reach) {
    const f = this.f, g = f.game, L = this.L, a = foe.state === 'attack' ? foe.atk : null, dy = foe.pos.y - f.pos.y, can = foe.hittable && Math.abs(dy) < 1.5, down = foe.state === 'tumble' && foe.floored, near = dist < reach + .15; this.see -= dt; this.bait -= dt;
    if (f.state === 'tumble') { o.jump = true; return o; }
    if (a && a !== this.seen) { this.seen = a; this.see = rnd(.05, .13); const r = Math.random(); this.ans = r > L.guard ? '' : !f.arms().length || (a.mul > 1.6 || a.weapon) && r < .4 ? 'dodge' : g.duel && a.high && r < .45 ? 'duck' : 'guard'; }
    const hot = a && a.t < a.T[0] + a.T[1] + .03 && dist < foe.reach + 2 + (a.lunge > 8 ? 1.6 : 0) + (a.weapon ? 1.2 : 0), gap = foe.state === 'hurt' || foe.state === 'charge' || a && !hot;
    if (f.state === 'attack') { // 맞았거나 막혔으면 다음 버튼, 헛쳤으면 멈춘다
      const m = f.atk, q = f.seq; if (m && q && !f.line.length && m.hit.size && this.cmb.startsWith(q) && this.cmb.length > q.length && m.t > m.T[0] + .03 && !(foe.guard && this.cmb.length - q.length > 1 && Math.random() < dt * 4)) o[this.cmb[q.length] === 'P' ? 'punch' : 'kick'] = true; return o;
    }
    if (this.ch) { this.ch.t -= dt; const go = f.state === 'charge' && f.chg.t > .3 && can && dist < reach + .3 || this.ch.t <= 0 || hot && this.see <= 0; if (!go) { o[this.ch.k + 'H'] = 1; if (dist > reach) { o.mx = dx; o.mz = dz; } return this.nav(o, 0); } this.ch = null; return o; }
    if (hot && this.see <= 0 && this.ans && f.grounded) { if (this.ans === 'dodge' && f.dodgeT <= 0) { o.guard = o.jump = true; return o; } if (this.ans === 'duck') { o.duck = 1; return o; } o.guard = true; this.g = .16; return o; }
    if ((this.g -= dt) > 0 && !gap) { o.guard = true; return o; }
    if ((this.t -= dt) <= 0 && f.state === 'free') {
      this.t = L.react * rnd(.7, 1.6);
      if (f.hold) { if (can && dist > 1.6 && dist < 8 && !foe.guard) { o.grab = true; return o; } }
      else if (dist > 3.4 && !this.item && f.arms().length && Math.random() < .12) { let bd = 2.6; for (const p of g.props) { const q = Math.hypot(p.pos.x - f.pos.x, p.pos.z - f.pos.z); if (!p.holder && !p.dead && p.hot <= 0 && p.g < 420 && q < bd && !(g.duel && Math.abs(p.pos.z - f.pos.z) > 1)) { bd = q; this.item = p; } } }
      if (can && near && !f.hold && (gap || Math.random() < (foe.guard ? .22 : .6))) { // 상황에 맞는 콤보를 고른다
        const S = g.stage, edge = S.fall && !g.inside(foe.pos.x + dx * 4, foe.pos.z + dz * 4); this.cmb = foe.duck || down ? pick(['KPP', 'KKP']) : dy > .7 ? 'PPPP' : edge ? pick(['PKP', 'KKK']) : foe.hp < foe.max * .25 ? pick(['PPK', 'KPP']) : pick(['PPPP', 'KPP', 'KPP', 'KKP', 'PPPK', 'PPK']); o[this.cmb[0] === 'P' ? 'punch' : 'kick'] = true; return o;
      }
      if (!f.hold && !this.item && (foe.inv > .25 || foe.state === 'tumble' && dist > reach) && dist < reach + 3 && Math.random() < .3) { this.ch = { k: pick(['kick', 'kick', 'punch']), t: rnd(.7, 1.2) }; return o; } // 일어나는 때에 맞춰 기를 모은다
      if (!gap && dist > reach && dist < reach + 1.4 && this.bait < -.6 && Math.random() < .12) this.bait = rnd(.15, .35);
    }
    const p = this.item; if (p && (p.holder || p.dead || f.hold || dist < 2.4)) this.item = null;
    if (this.item) { o.mx = p.pos.x - f.pos.x; o.mz = p.pos.z - f.pos.z; const n = Math.hypot(o.mx, o.mz) || 1; if (n < 1.4) { o.grab = true; this.item = null; } o.mx /= n; o.mz /= n; }
    else if (this.bait > 0 || foe.state === 'charge' && foe.chg.t > .45 && dist > reach && dist < reach + 2) { o.mx = -dx; o.mz = -dz; }
    else if (dist > reach * .74) { o.mx = dx; o.mz = dz; } else if (!g.duel) { o.mx = -dz * .35 * this.side; o.mz = dx * .35 * this.side; }
    if (g.duel) o.mz = 0; return this.nav(o, 9);
  }
}

// ---------- 게임 ----------
class Game {
  constructor(canvas) {
    const low = matchMedia('(pointer:coarse)').matches; this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches; const R = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.outputEncoding = T.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false; this.dpr = 1; this.q = 0; this.frame = 0;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(40, 1, .1, 220); this.world = new T.Group(); this.scene.add(this.world); this.sun = new T.DirectionalLight('#fff', 2); this.sun.castShadow = true; this.sun.shadow.mapSize.set(low ? 1024 : 1536, low ? 1024 : 1536); this.sun.shadow.radius = 1.6; const c = this.sun.shadow.camera; c.left = c.bottom = -17; c.right = c.top = 17; c.far = 60; this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .03; this.hemi = new T.HemisphereLight('#fff', '#888', .7); this.scene.add(this.sun, this.sun.target, this.hemi);
    const es = new T.Scene(), pm = new T.PMREMGenerator(R); es.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: '#8b93a0', side: T.BackSide }))); for (const [x, y, z, s, k] of [[0, 9, 0, 8, 5], [-9, 2, 3, 5, 3], [9, 3, -2, 4, 3], [0, 2, 9, 5, 2]]) { const m = new T.Mesh(new T.BoxGeometry(s, s * .5, s), new T.MeshBasicMaterial({ color: new T.Color(k, k, k) })); m.position.set(x, y, z); es.add(m); } this.scene.environment = pm.fromScene(es, .03).texture;
    this.fx = new FX(this.scene); this.cache = {}; this.fighters = []; this.props = []; this.floor = this.floor.bind(this); this.shake = this.stop = 0; this.camYaw = 0; this.camP = V(0, 6, 14); this.camL = V(0, 1, 0); this.slow = 1; this.on = {}; this.input = [{}, {}, {}, {}];
  }
  // 화면 흔들림은 이 화면에서 조종하는 파이터가 때리거나 맞은 때만. 잠깐 멈추는 연출은 사람이 낀 타격에만
  mine(f) { const c = this.cfg || {}; return !!f && (f.slot === (c.me || 0) || f.slot === 1 && !!c.two && !c.net); }
  jolt(v, ...F) { if (F.some(f => this.mine(f))) this.shake = Math.max(this.shake, v); }
  freeze(v, ...F) { if (F.some(f => f && f.human)) this.stop = Math.max(this.stop, v); }
  isLocal(f) { return this.mode === 'fight' && f.human; }
  toast(t, f) { this.on.toast && this.on.toast(t, f); } combo(f) { this.on.combo && this.on.combo(f); }
  floor(x, z) { const P = this.stage.plates; if (!P) return 0; let y = -99; for (const p of P) if (p.y > y && Math.abs(x - p.x) <= p.w / 2 && Math.abs(z - p.z) <= p.d / 2) y = p.y; return y; }
  inside(x, z) { return this.floor(x, z) > -50; }
  nearIn(x, z) { let b = 1e9, r = { x, z }; for (const p of this.stage.plates || []) { const cx = clamp(x, p.x - p.w / 2 + .02, p.x + p.w / 2 - .02), cz = clamp(z, p.z - p.d / 2 + .02, p.z + p.d / 2 - .02), d = (cx - x) ** 2 + (cz - z) ** 2; if (d < b) { b = d; r = { x: cx, z: cz }; } } return r; }
  // 바깥 경계와 판의 옆면에서 막는다. 부딪힌 방향과 세기를 돌려준다
  bound(o, foot, r, e) {
    const P = this.stage.plates; if (!P) return null; let hit = null; const back = (nx, nz) => { const v = -(o.vel.x * nx + o.vel.z * nz); if (v > 0) { o.vel.x += nx * v * (1 + e); o.vel.z += nz * v * (1 + e); } if (!hit || v > hit.v) hit = { x: nx, z: nz, v }; };
    if (!this.inside(o.pos.x, o.pos.z)) { const c = this.nearIn(o.pos.x, o.pos.z), dx = c.x - o.pos.x, dz = c.z - o.pos.z, d = Math.hypot(dx, dz) || 1; o.pos.x = c.x; o.pos.z = c.z; back(dx / d, dz / d); }
    for (const p of P) { if (p.y <= foot + .35) continue; const dx = o.pos.x - p.x, dz = o.pos.z - p.z, w = p.w / 2 + r, d = p.d / 2 + r; if (Math.abs(dx) >= w || Math.abs(dz) >= d || o.pos.y > p.y && Math.abs(dx) < p.w / 2 && Math.abs(dz) < p.d / 2) continue; const C = [[w - dx, 1, 0], [w + dx, -1, 0], [d - dz, 0, 1], [d + dz, 0, -1]].sort((a, b) => a[0] - b[0]); for (const [m, nx, nz] of C) if (this.inside(o.pos.x + nx * m, o.pos.z + nz * m)) { o.pos.x += nx * m; o.pos.z += nz * m; back(nx, nz); break; } }
    const fy = this.floor(o.pos.x, o.pos.z); if (o.pos.y < fy + .04) { o.pos.y = fy + .04; if (o.vel.y < 0) o.vel.y = 0; } // 바닥을 뚫지 않게
    return hit;
  }
  // 1:1 대전: 카메라는 옆모습으로 고정, 두 파이터는 같은 선 위에서 싸운다
  get duel() { return this.mode === 'fight' && !!this.cfg && this.cfg.n === 2; }
  foes(a, b) { return a.team !== b.team; }
  nearest(f, max) { let r = null, b = max; for (const o of this.fighters) if (o !== f && o.alive && this.foes(f, o)) { const d = Math.hypot(o.pos.x - f.pos.x, o.pos.z - f.pos.z); if (d < b) { b = d; r = o; } } return r; }
  setStage(id) {
    if (this.stage) this.scene.remove(this.cache[this.stage.id].g); const S = STAGES[id]; S.id = id; if (!this.cache[id]) { const g = new T.Group(), s = {}; S.build(g, s); fuse(g, new Set(Object.values(s).flat().filter(o => o && o.isObject3D))); if (id !== 'bench') g.traverse(o => { if (o.isMesh) o.updateMatrix(); }); this.cache[id] = { g, s }; } this.scene.add(this.cache[id].g); this.stage = S; this.st = this.cache[id].s; const [c, i, p] = S.sun; this.sun.color.set(c); this.sun.intensity = i * .43; this.sun.position.set(...p).multiplyScalar(1.6); this.hemi.color.set(S.hemi[0]); this.hemi.groundColor.set(S.hemi[1]); this.hemi.intensity = S.hemi[2] * .62; { const c = this.sun.shadow.camera, h = S.half || 17; c.left = c.bottom = -h; c.right = c.top = h; c.updateProjectionMatrix(); } this.scene.fog = new T.Fog(S.fog[0], S.fog[1], S.fog[2]); this.scene.background = new T.Color(S.fog[0]); S.reset && S.reset(this.st);
  }
  // 승리 무대: 주변을 어둡게 하고, 이긴 파이터마다 위에서 핀 조명을 비추고, 뒤쪽에 종이가루를 날린다
  party(on, X = []) {
    const S = this.stage; if (!S) return; let p = this.pt; if (!on) { if (p && p.g.visible) { p.g.visible = false; this.sun.intensity = S.sun[1] * .43; this.hemi.intensity = S.hemi[2] * .62; } return; }
    if (!p) {
      p = this.pt = { g: new T.Group(), L: [], n: 190 }; this.scene.add(p.g);
      const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying float h; varying vec3 n, e; void main(){ h = uv.y; n = normalize(normalMatrix * normal); vec4 q = modelViewMatrix * vec4(position, 1.); e = normalize(-q.xyz); gl_Position = projectionMatrix * q; }', fragmentShader: 'varying float h; varying vec3 n, e; void main(){ float r = pow(abs(dot(normalize(n), normalize(e))), 1.6); gl_FragColor = vec4(vec3(1., .94, .74), r * (.17 + .3 * h * h)); }' });
      const pool = ctex(128, 128, c => { const l = c.createRadialGradient(64, 64, 6, 64, 64, 62); l.addColorStop(0, 'rgba(255,246,205,.85)'); l.addColorStop(.72, 'rgba(255,236,170,.5)'); l.addColorStop(.9, 'rgba(255,230,160,.12)'); l.addColorStop(1, 'rgba(255,230,160,0)'); c.fillStyle = l; c.fillRect(0, 0, 128, 128); });
      for (let i = 0; i < 2; i++) { const l = new T.SpotLight("#fff3cf", 2.6, 30, .2, .45, 0), cone = new T.Mesh(new T.CylinderGeometry(.35, 2, 1, 40, 1, true), mat), d = new T.Mesh(new T.PlaneGeometry(4.6, 4.6), new T.MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .28 })); d.rotation.x = -Math.PI / 2; d.renderOrder = 1; cone.renderOrder = 3; p.g.add(l, l.target, cone, d); p.L.push({ l, cone, d }); }
      p.m = new T.InstancedMesh(new T.PlaneGeometry(.17, .25), new T.MeshBasicMaterial({ side: T.DoubleSide }), p.n); p.m.frustumCulled = false; p.g.add(p.m); const C = ['#ff4b2b', '#ffd23c', '#1f6fe5', '#2fc27e', '#ff6fa3', '#ffffff', '#8f6bff'].map(x => new T.Color(x)); p.b = [...Array(p.n)].map((_, i) => { p.m.setColorAt(i, C[i % 7]); return { x: rnd(-11, 11), y: rnd(0, 10), z: rnd(-8, 1.4), v: rnd(.8, 1.7), a: rnd(6.28), s: rnd(1.5, 4.2), w: rnd(.3, 1.1), k: rnd(.7, 1.5) }; });
    }
    p.g.visible = true; this.sun.intensity = S.sun[1] * .43 * .42; this.hemi.intensity = S.hemi[2] * .62 * .5; p.g.position.set(this.vc.x, 0, this.vc.z);
    p.L.forEach((o, i) => { const x = X[i], u = x !== undefined; o.cone.visible = o.d.visible = u; const at = u ? x - this.vc.x : 0, side = X.length > 1 ? (i ? 1 : -1) : -.6, from = V(at + side * 2.4, 13, 4.6), to = V(at, 0, 0); o.l.intensity = u ? 2.6 : 0; o.l.position.copy(from); o.l.target.position.copy(to).setY(1.2); o.d.position.set(at, .05, 0); const q = to.clone().sub(from), n = q.length(); o.cone.scale.set(1, n, 1); o.cone.position.copy(from).addScaledVector(q, .5); o.cone.quaternion.setFromUnitVectors(UP, q.normalize().negate()); });
  }
  flutter(dt) {
    const p = this.pt; if (!p || !p.g.visible) return; const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), at = V(), sc = V(), n = p.m.count = this.q > 2 ? 90 : p.n, k = this.calm ? .35 : 1;
    for (let i = 0; i < n; i++) { const b = p.b[i]; b.a += dt * b.s * k; b.y -= dt * b.v * k * (1 + .45 * Math.sin(b.a)); if (b.y < 0) { b.y = 10; b.x = rnd(-11, 11); } at.set(b.x + Math.sin(b.a * .8) * b.w, b.y, b.z + Math.cos(b.a * .6) * .3); q.setFromEuler(e.set(b.a, b.a * .37 + i, Math.sin(b.a) * .7)); m.compose(at, q, sc.setScalar(b.k)); p.m.setMatrixAt(i, m); } p.m.instanceMatrix.needsUpdate = true;
  }
  clear() { this.party(false); this.fighters.forEach(f => f.dispose()); this.props.forEach(p => { p.holder = null; p.remove(); }); this.fighters = []; this.props = []; }
  bench(build, slot) { const keep = this.mode === 'bench' && this.fighters[0]; const y = keep ? keep.yaw : .35; this.clear(); if (this.mode !== 'bench') this.setStage('bench'); this.mode = 'bench'; this.live = false; const f = new Fighter(this, build, slot, slot, V(), y); f.pos.y += keep ? .5 : 1.6; f.grounded = false; this.fighters = [f]; this.benchT = 1.2; this.slow = 1; }
  // 콤보 시범: 조립대 위에서 진짜 물리로 상대를 때려 보인다. 입력도 사람과 똑같이 버튼으로 넣는다
  demo(build, foe, key) {
    if (!this.stage || this.stage.id !== 'bench') this.setStage('bench'); const again = this.mode === 'demo'; this.clear(); this.mode = 'demo'; this.live = this.over = false; this.slow = 1; this.stop = this.shake = 0; this.camYaw = 0; this.snap = !again; this.dm = { build, foe, key, i: 0, t: 0, end: 0, a: null };
    this.fighters = [build, foe].map((b, i) => new Fighter(this, b, i, i, V(0, 0, .2), i ? -Math.PI / 2 : Math.PI / 2)); { const [A, B] = this.fighters, w = (A.rad + B.rad + .6) / 2; A.pos.x = -w; B.pos.x = w; A.human = true; } for (const f of this.fighters) f.pos.y = f.standY(); this.on.demo && this.on.demo(0);
  }
  demoInput(f, dt) {
    const d = this.dm, [A, B] = this.fighters, o = { mx: 0, mz: 0 }; f.hp = f.max; for (const l of f.limbs) l.hp = l.max; const go = k => { o[k] = 1; };
    if (f === A) { d.t += dt; if (d.end && (d.end -= dt) <= 0 || d.t > 9) { d.redo = 1; return o; } }
    if (d.key === 'D') { // 회피: 상대가 치는 순간 뒤로 빠진다
      if (f === B && d.t > .8 && d.i === 0) { go('kick'); d.i = 1; } if (f === A && d.i === 1 && B.atk && B.atk.t > B.atk.T[0] * .35) { o.guard = 1; go('jump'); d.i = 2; d.end = 1.7; this.on.demo && this.on.demo(1); } return o;
    }
    if (f === A && d.i < d.key.length && (d.i ? f.atk && f.atk !== d.a && f.atk.t >= f.atk.T[0] : d.t > .75)) { d.a = f.atk; go(d.key[d.i++] === 'P' ? 'punch' : 'kick'); this.on.demo && this.on.demo(d.i); if (d.i === d.key.length) d.end = 2.9; } return o;
  }
  // 승리 화면: 이긴 쪽만 무대 가운데에, 싸우다 찌그러지고 부러진 모습 그대로 세워 방방 뛰게 한다
  victory(list) {
    const kept = list.map(w => this.fighters.find(f => f.slot === w.slot && ['body', 'arm', 'leg'].every(k => f.build[k] === w.build[k]))); this.fighters = this.fighters.filter(f => !kept.includes(f)); this.clear(); this.mode = 'win'; this.live = this.over = false; this.slow = 1; this.stop = this.shake = 0; this.camYaw = 0; this.fx.sprites.forEach(x => x.visible = false); const p = this.stage.plates[0], n = list.length; this.vc = V(p.x, 0, this.stage.fall ? p.z + 1.5 : 2.6); if (this.st.ball) this.st.ball.visible = false; if (this.st.bot) this.st.bot.position.set(-6, 0, 5.4);
    this.fighters = list.map((w, i) => { const at = V(this.vc.x + (i - (n - 1) / 2) * 3, 0, this.vc.z), f = kept[i] || new Fighter(this, w.build, w.slot, 0, at, 0); if (kept[i]) f.stand(at); f.win = true; f.hop = i; f.ringOff = 1; return f; }); this.party(true, this.fighters.map(f => f.pos.x)); this.snap = true;
  }
  cheer(f, dt) { // 콩콩 뛰다가 네 번째는 크게 한 바퀴
    f.vel.x += (this.vc.x + (f.slot0 = f.slot0 === undefined ? f.pos.x - this.vc.x : f.slot0) - f.pos.x) * dt * 20; f.vel.z += (this.vc.z - f.pos.z) * dt * 20; const big = f.hop % 4 === 3; f.yaw = !f.grounded && f.twirl ? f.yaw + dt * 6.6 : f.yaw + angDiff(Math.sin(f.t * 3) * .35, f.yaw) * Math.min(1, dt * 12);
    if (f.grounded && (f.rest = (f.rest || 0) - dt) < 0) { f.rest = .09; f.grounded = f.jumped = false; const nl = f.legs().length; f.vel.y = (big ? 9.4 : 6.2) * [.5, .85, 1][nl]; f.twirl = big && nl > 0; f.hop++; f.w.z += (f.hop % 2 ? 1 : -1) * 3.2; SFX.jump(); if (big) this.fx.scraps(_a.copy(f.pos).setY(f.pos.y + 1.6).clone(), TEAM.concat('#fff'), 34, 9); }
  }
  round(cfg) {
    this.clear(); this.cfg = cfg; this.mode = 'fight'; if (this.stage.id !== cfg.stage) this.setStage(cfg.stage); else this.stage.reset(this.st); const n = cfg.n, P = n === 2 ? [[-3.2, 0], [3.2, 0]] : cfg.teams ? [[-4, 1.8], [-4, -1.8], [4, 1.8], [4, -1.8]] : [[-4, 2.4], [4, -2.4], [4, 2.4], [-4, -2.4]];
    this.fighters = P.map((p, i) => { const f = new Fighter(this, cfg.builds[i], i, cfg.teams ? (i < 2 ? 0 : 1) : i, V(p[0], 0, p[1]), Math.atan2(-p[0], -p[1])); f.human = cfg.hum ? cfg.hum.includes(i) : i === 0 || i === 1 && cfg.two; f.pad = i; if (!f.human) f.ai = new AI(f, cfg.level); return f; });
    if (!cfg.guest) for (let i = 0, n = this.stage.items || 7; i < n; i++) this.spawn(1.2 + (i % 7) * .3, i < (n > 7 ? 3 : 2)); this.focus = null; this.live = false; this.time = 60; this.spawnT = 8; this.slow = 1; this.over = false; this.camYaw = 0; this.input.forEach(o => { o.world = 0; for (const k of ['punch', 'kick', 'jump', 'grab', 'punchD', 'kickD', 'punchH', 'kickH']) o[k] = 0; });
  }
  spawn(y, big) { const S = this.stage, P = this.duel ? S.plates.filter(p => Math.abs(p.z) < p.d / 2 - .8) : S.plates, p = pick(P), x = p.x + rnd(-.5, .5) * (p.w - 2.4), z = this.duel ? rnd(-.8, .8) : p.z + rnd(-.5, .5) * (p.d - 2.4); this.props.push(new Prop(this, pick(big ? S.big : S.junk), V(x, Math.max(0, this.floor(x, z)) + y + (big ? .8 : 0), z))); }
  hazard(p, r, v, hits, dmg, dt, low) {
    const hv = Math.hypot(v.x, v.z); for (const f of this.fighters) { if (f.state === 'out') continue; const foot = f.pos.y - (f.alive && f.state !== 'tumble' ? f.standY() : f.h.y), dx = f.pos.x - p.x, dz = f.pos.z - p.z, d = Math.hypot(dx, dz) || .01, R = r + f.rad * .7; if (d > R || foot > p.y + (low ? .5 : this.duel ? .3 : r * .8)) continue; f.pos.x += dx / d * (R - d); f.pos.z += dz / d * (R - d); const last = hits.get(f) || -9; if (f.alive && this.clock - last > 1.4) { hits.set(f, this.clock); const dir = V(v.x / (hv || 1) + dx / d * .6, 0, v.z / (hv || 1) + dz / d * .6).normalize(); if (dmg > 5) f.takeHit({ dmg, dir, point: nearestOnBox(f, p, V()), kb: hv * 1.2, up: 7.5, stun: .4, mat: 'plastic', hard: .7, word: low ? '위잉쾅' : '뻥!', big: 1 }); else f.vel.addScaledVector(dir, 5); } }
    for (const q of this.props) if (!q.holder) { const dx = q.pos.x - p.x, dz = q.pos.z - p.z, d = Math.hypot(dx, dz) || .01; if (d < r + .2 && q.pos.y < p.y + r) { q.vel.set(dx / d * hv * 1.2, rnd(2, 5), dz / d * hv * 1.2); q.pos.x = p.x + dx / d * (r + .22); q.pos.z = p.z + dz / d * (r + .22); } }
  }
  onDown(f, ring) { if (this.over || this.mode !== 'fight') return; const T0 = new Set(this.fighters.filter(x => x.alive).map(x => x.team)); if (T0.size <= 1) { this.finish([...T0][0], ring ? '장외!' : 'K.O.', f); } }
  finish(team, why, f) { this.over = true; this.live = false; this.fx.sprites.forEach(x => x.visible = false); this.slow = this.calm ? 1 : .28; this.focus = f; this.fighters.forEach(x => { if (x.alive && x.team === team) x.win = true; }); this.on.end && this.on.end(team, why); }
  step(dt) {
    this.clock = (this.clock || 0) + dt; const idle = { mx: 0, mz: 0 }; const cy = Math.cos(this.camYaw), sy = Math.sin(this.camYaw);
    for (const f of this.fighters) { let i = idle; if (this.mode === 'bench') { i = { mx: 0, mz: 0 }; if ((this.benchT -= dt) < 0) { this.benchT = f.seq && Math.random() < .8 ? .34 : rnd(1, 2); i[pick(['punch', 'punch', 'kick', 'jump'])] = 1; if (Math.random() < .25) this.benchC = 1.1; } if ((this.benchC -= dt) > 0) { i = { mx: 0, mz: 0, punchH: 1 }; this.benchT = .8; } f.yaw += dt * .5; f.vel.x -= f.pos.x * dt * 14; f.vel.z -= f.pos.z * dt * 14; } else if (this.mode === 'win') this.cheer(f, dt); else if (this.mode === 'demo') i = this.demoInput(f, dt); else if (this.live) { if (f.ai) i = f.ai.flee(f.ai.think(dt)); else { const p = this.input[f.pad]; i = { ...p, mx: p.world ? p.x || 0 : (p.x || 0) * cy + (p.z || 0) * sy, mz: p.world ? p.z || 0 : (p.z || 0) * cy - (p.x || 0) * sy }; p.punch = p.kick = p.jump = p.grab = p.punchD = p.kickD = 0; } } f.step(dt, i); }
    if (this.mode === 'demo' && this.dm.redo) { const d = this.dm; return this.demo(d.build, d.foe, d.key); }
    for (let i = 0; i < this.fighters.length; i++) for (let j = i + 1; j < this.fighters.length; j++) { const a = this.fighters[i], b = this.fighters[j]; if (a.state === 'out' || b.state === 'out' || Math.abs(a.pos.y - b.pos.y) > a.h.y + b.h.y) continue; const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz) || .01, R = a.rad + b.rad; if (d < R) { const m = b.s.W / (a.s.W + b.s.W), k = (R - d) * .25; a.pos.x -= dx / d * k * m; a.pos.z -= dz / d * k * m; b.pos.x += dx / d * k * (1 - m); b.pos.z += dz / d * k * (1 - m); } }
    for (const p of [...this.props]) if (!p.dead) p.step(dt); this.props = this.props.filter(p => !p.dead); if (this.mode !== 'win' && this.stage.update) this.stage.update(dt, this.st, this);
    if (this.live) { this.time -= dt; if ((this.spawnT -= dt) < 0) { this.spawnT = 7; if (this.props.length < (this.stage.items || 7) + 2) this.spawn(9, !this.props.some(p => p.big)); } if (this.time <= 0) { const sc = {}; this.fighters.forEach(f => sc[f.team] = (sc[f.team] || 0) + Math.max(0, f.hp) / f.max); const best = Object.entries(sc).sort((a, b) => b[1] - a[1]); this.finish(best[0][1] - best[1][1] < .001 ? -1 : +best[0][0], '시간 종료'); } }
  }
  update(real) {
    if (this.stage && !this.paused) { if (this.cfg && this.cfg.guest && this.mode === 'fight') { this.stop = 0; Net.puppet(real); } else if (this.stop > 0) this.stop -= real; else { this.acc = Math.min(.3, (this.acc || 0) + real * this.slow); while (this.acc >= 1 / 120) { this.step(1 / 120); this.acc -= 1 / 120; if (this.stop > 0) break; } } const d = this.stop > 0 ? 0 : real * this.slow; this.fighters.forEach(f => { if (f.state !== 'out') f.pose(d); f.ghost += (Math.max(0, f.hp) - f.ghost) * Math.min(1, real * 3); }); this.props.forEach(p => p.draw()); if (this.stage.look) this.stage.look(d, this.st, this); this.fx.update(d, this.floor); if (this.mode === 'win') this.flutter(d); }
    this.camera(real); if (this.frame++ % (this.q > 1 ? 3 : 2) === 0) this.r.shadowMap.needsUpdate = true; this.r.render(this.scene, this.cam);
  }
  camera(dt) {
    const a = this.cam.aspect, t = Math.tan(this.cam.fov * Math.PI / 360), k = this.snap ? 1 : 1 - Math.exp(-dt * (this.mode === 'demo' ? 9 : this.duel ? (a < 1 ? 10 : 5.5) : 3.2)); this.snap = false; let L, P, me = [], keep = [];
    if (this.mode === 'bench') { L = V(0, 1.55, 0); const u = this.view || { w: 1, h: 1 }; const D = 2.35 / t / Math.min(u.h, a * u.w * 1.05); P = V(0, 1.55 + D * .2, D); }
    else if (this.mode === 'demo') { const u = this.view || { w: 1, h: 1 }, [A, B] = this.fighters, x = (A.pos.x + B.pos.x) / 2, w = Math.abs(A.pos.x - B.pos.x) / 2 + 1.5, y = Math.max(3.4, Math.max(A.pos.y, B.pos.y) + 1.2) / 2, D = Math.min(19, Math.max((y + .45) / (t * u.h), w / (t * a * u.w))), far = w - D * t * a * u.w, cx = x + (far > 0 ? Math.sign(B.pos.x - A.pos.x) * far : 0); L = V(cx, y, .2); P = V(cx, y + D * .16, D); }
    else if (this.mode === 'win') { const n = this.fighters.length, D = Math.max(3.5 / t, (1.1 + n * 1.35) / (t * a)); const low = this.fighters.filter(f => !f.legs().length).length, y = 2.3 - (low === n ? 1 : low ? .6 : 0); L = V(this.vc.x, y, this.vc.z); P = V(this.vc.x, y + D * .14, this.vc.z + D); }
    else if (this.duel) { // 철권식: 방향은 고정, 둘의 가운데를 보면서 거리만큼 당기고 민다
      const [A, B] = this.fighters, on = f => f.state !== 'out' && (f.alive || this.over), S = [A, B].filter(on), Q = S.length ? S : [A], X = Q.map(f => f.pos.x), Y = Q.map(f => f.pos.y), mid = v => (Math.min(...v) + Math.max(...v)) / 2; this.camYaw = 0; keep = Q.filter(f => f.pos.y > -1 && !f.flyOut);
      let x = mid(X), z = mid(Q.map(f => f.pos.z)), lo = Math.max(-1, Math.min(...Y) - 1.7), top = Math.max(lo + 4.4, Math.max(...Y) + 1.7), w = (Math.max(...X) - Math.min(...X)) / 2; const tall = a < 1; let D = clamp(Math.max((w + (tall ? 1.3 : 2.1)) / (t * Math.min(a, 2)), (top - lo) / 2 / t), tall ? 10 : 9, tall ? 40 : 23) + Math.abs(Q[0].pos.z - Q[Q.length - 1].pos.z) / 2;
      if (this.over && this.focus && this.focus.state !== 'out') { x = lerp(x, this.focus.pos.x, .45); D *= .78; } const y = (lo + top) / 2 + (tall ? -D * .05 : .15); L = V(x, y, z); P = V(x, y + D * (tall ? .26 : .15), z + D); }
    else { const F = this.fighters.filter(f => f.state !== 'out' && (f.alive || this.over)); const c = V(); let sp = 0; F.forEach(f => c.add(f.pos)); c.multiplyScalar(1 / Math.max(1, F.length)); me = F.filter(f => f.alive && f.pos.y > -1 && (f.slot === (this.cfg.me || 0) || f.slot === 1 && this.cfg.two && !this.cfg.net)); if (me.length && !this.over) { const m = V(); me.forEach(f => m.add(f.pos)); c.lerp(m.multiplyScalar(1 / me.length), F.length > 2 ? .6 : .3); } F.forEach(f => sp = Math.max(sp, Math.hypot(f.pos.x - c.x, (f.pos.z - c.z) * (a < 1 ? 1 : 1.25)))); if (F.length === 2) { const d = _a.copy(F[1].pos).sub(F[0].pos); if (Math.hypot(d.x, d.z) > 1.2) { let y = Math.atan2(-d.z, d.x); if (Math.cos(y) < 0) y += Math.PI; y = Math.atan2(Math.sin(y), Math.cos(y)); this.camYaw += angDiff(clamp(y, -.75, .75), this.camYaw) * Math.min(1, dt * 1.1); } } else this.camYaw *= 1 - Math.min(1, dt); let D = clamp((sp + (a < 1 ? 1.5 : 2.5)) / (t * Math.min(a, 1.7)), a < 1 ? 11 : 8.6, a < 1 ? 27 : 25); if (this.over && this.focus && this.focus.state !== 'out') { c.lerp(this.focus.pos, .45); D *= .74; } const lift = a < 1 ? .5 : .33; L = V(c.x, clamp(c.y * .7 + .4, .6, 5) - (a < 1 ? D * .05 : 0), c.z); P = V(c.x + Math.sin(this.camYaw) * D, L.y + D * lift, c.z + Math.cos(this.camYaw) * D); }
    this.camP.lerp(P, k); this.camL.lerp(L, k);
    // 1:1 은 둘 다 늘 화면 안에 있어야 한다. 몸이 가장자리를 넘으려 하면 그만큼 바로 뒤로 물러난다
    if (!this.over && keep.length) for (let i = 0; i < 4; i++) { this.cam.position.copy(this.camP); this.cam.lookAt(this.camL); this.cam.updateMatrixWorld(); this.cam.matrixWorldInverse.copy(this.cam.matrixWorld).invert(); let m = 1; for (const f of keep) { const v = _a.copy(f.pos).applyMatrix4(this.cam.matrixWorldInverse), d = Math.max(2, -v.z); m = Math.max(m, (Math.abs(v.x) + f.rad + .2) / (d * t * a * .98), (Math.abs(v.y) + 1) / (d * t * .98)); } if (m < 1.002) break; this.camP.sub(this.camL).multiplyScalar(m).add(this.camL); }
    // 천천히 따라가되, 내 파이터가 화면 가장자리에 닿으면 그만큼 카메라를 같이 민다
    if (!this.over) for (const f of me) { this.cam.position.copy(this.camP); this.cam.lookAt(this.camL); this.cam.updateMatrixWorld(); const v = _a.copy(f.pos).applyMatrix4(this.cam.matrixWorldInverse.copy(this.cam.matrixWorld).invert()), d = Math.max(2, -v.z), x = v.x / (d * t * a), y = v.y / (d * t), ex = x - clamp(x, -.74, .74), ey = y - clamp(y, a < 1 ? -.35 : -.62, .5); if (ex || ey) { const e = this.cam.matrixWorld.elements, mx = ex * d * t * a, my = ey * d * t; for (const q of [this.camP, this.camL]) { q.x += e[0] * mx + e[4] * my; q.y += e[1] * mx + e[5] * my; q.z += e[2] * mx + e[6] * my; } } }
    this.cam.position.copy(this.camP); if (this.shake > .002) { const s = this.calm ? 0 : this.shake; this.cam.position.add(_a.set(rnd(-s, s), rnd(-s, s), 0)); this.shake *= Math.exp(-dt * 9); } this.cam.lookAt(this.camL);
  }
  // 화질 단계 0(좋음)~4(가벼움). 픽셀 수 상한, 그림자, 재질을 바꾼다
  quality(q) {
    this.q = q; const low = q > 2; this.sun.castShadow = q < 3; const z = q > 1 ? 1024 : 1536, sh = this.sun.shadow; if (sh.mapSize.x > z) { sh.mapSize.set(z, z); if (sh.map) { sh.map.dispose(); sh.map = null; } } this.r.shadowMap.needsUpdate = true;
    if (low !== GFX.low) { GFX.low = low; const f = m => low ? cheap(m) : m.userData.full || m, go = r => r.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); }); go(this.scene); for (const k in this.cache) go(this.cache[k].g); }
    this.resize(this.sw || innerWidth, this.sh || innerHeight, this.view);
  }
  // 자동 화질: 초당 45장 아래로 느리면 한 단계씩 낮추고 기억해 둔다
  tune(raw) {
    if (!this.auto || raw > .5 || document.hidden) return; this.fps = (this.fps || .016) * .94 + Math.min(raw, .1) * .06;
    this.lag = this.fps > 1 / 45 ? (this.lag || 0) + raw : 0; if (this.lag < 1.2 || this.q > 3) return; // 잠깐 끊긴 것은 넘어간다
    this.lag = 0; this.quality(this.q + (this.fps > 1 / 24 && this.q < 3 ? 2 : 1)); this.fps = .016; this.on.quality && this.on.quality(this.q);
  }
  resize(w, h, view) { this.sw = w; this.sh = h; this.dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt([2.1, 1.5, 1.05, .75, .45][this.q] * 1e6 / (w * h))); this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.view = view; if (view && this.mode !== 'fight') this.cam.setViewOffset(w, h, w / 2 - (view.x + view.w / 2) * w, h / 2 - (view.y + view.h / 2) * h, w, h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); this.snap = true; }
}
