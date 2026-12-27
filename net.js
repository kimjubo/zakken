// 친구 대전. 초대한 쪽이 물리를 계산해 장면을 보내고, 친구는 조작만 보낸다.
// 두 브라우저가 WebRTC로 직접 이어진다. 서로를 찾을 때만 PeerJS 공개 중개 서버를 쓴다. 받은 값은 모두 검사하고 쓴다
const SITE = 'https://kimjubo.github.io/zakken/', ON_SITE = /(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
const PEERJS = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', 'sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR'];
function loadPeer() { return window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = PEERJS[0]; s.integrity = PEERJS[1]; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = no; document.head.append(s); }); }
// 두 사람짜리 방. 각자 자기 상태 하나를 계속 최신으로 보낸다 (중간 것은 잃어도 된다)
class Room {
  constructor(id, target, cb) {
    Object.assign(this, { cb, target, mine: {}, n: 0, got: 0, dirty: true, up: false, them: null, dead: false }); this.id = id || ''; const p = this.p = id ? new Peer(id) : new Peer();
    p.on('open', i => { this.id = i; this.up = true; if (target && !this.conn) this.use(p.connect(target, { reliable: false, serialization: 'json' })); cb.change(); });
    p.on('connection', c => { if (target || this.conn) { c.on('open', () => { c.send({ full: 1 }); setTimeout(() => c.close(), 400); }); return; } this.use(c); }); p.on('disconnected', () => { if (!this.dead) setTimeout(() => { if (!this.dead && !p.destroyed) p.reconnect(); }, 1500); });
    p.on('error', e => { if (this.dead) return; if (e.type === 'peer-unavailable') cb.fail('초대한 친구의 방을 찾을 수 없습니다. 친구가 초대 화면을 켜 두었는지 확인해 주세요.'); else if (!this.up) cb.fail('연결 서버에 닿지 못했습니다. 인터넷을 확인하고 다시 해 주세요.'); });
    this.iv = setInterval(() => this.beat(), 32);
  }
  use(c) { this.conn = c; this.got = 0; const off = () => { if (this.conn === c) { this.conn = this.them = null; this.cb.change(); } }; c.on('open', () => { this.heard = performance.now(); this.dirty = true; }); c.on('data', d => { if (this.conn !== c || !d || typeof d !== 'object') return; if (d.full) return this.cb.fail('이미 다른 친구가 참가한 방입니다.'); if (!(d.n > this.got) || !d.p || typeof d.p !== 'object') return; this.got = d.n; this.heard = performance.now(); this.them = { peer: c.peer, presence: d.p }; this.cb.change(); }); c.on('close', off); c.on('error', off); }
  beat() { const c = this.conn, t = performance.now(); if (!c || !c.open) return; if (t - this.heard > 9000) { c.close(); return; } if (!this.dirty && t - (this.sent || 0) < 250) return; if (c.dataChannel && c.dataChannel.bufferedAmount > 40000) return; this.dirty = false; this.sent = t; c.send({ n: ++this.n, p: this.mine }); }
  presence(o) { for (const k in o) if (o[k] === null) delete this.mine[k]; else this.mine[k] = o[k]; this.dirty = true; }
  peers() { return [{ peer: this.id, sameTab: true, presence: this.mine }, ...(this.them ? [this.them] : [])]; }
  close() { this.beat(); this.dead = true; clearInterval(this.iv); setTimeout(() => this.p.destroy(), 300); }
}
const Net = (() => {
  const ST = ['free', 'attack', 'hurt', 'tumble', 'getup', 'charge', 'ko', 'out', 'dodge'], KINDS = Object.keys(JUNK), SND = ['hit', 'swing', 'block', 'snap', 'crumple', 'jump', 'grab', 'charge', 'full', 'bell', 'ko'], MATS = ['paper', 'metal', 'plastic', 'rubber', 'wood', 'stone'];
  const r2 = x => Math.round(x * 100) / 100, num = (x, m = 99) => { x = +x; return x === x ? clamp(x, -m, m) : 0; }, enc = new TextEncoder(), size = o => enc.encode(JSON.stringify(o)).length;
  const okBuild = b => b && typeof b === 'object' && BODIES.some(p => p.id === b.body) && LIMBS.some(p => p.id === b.arm) && LIMBS.some(p => p.id === b.leg) && weigh(b) <= LIMIT ? { body: b.body, arm: b.arm, leg: b.leg } : null;
  let room = null, H, G; const N = { link: '', role: null, partner: null, ready: false, match: false, invites: [], okBuild };
  let ev = [], evId = 0, acc = 0, seen = 0, gone = 0, cnt = [0, 0, 0, 0], last = null, key = 0, left = 0, lastIn = '', meta = null, map = new Map(), snap = null, heard = 0, sig = '', ended = 0, clk = 0;
  const put = o => { if (room) room.presence(o); else if (N.role) wait.push(o); }, me = () => { const p = room && room.peers().find(p => p.sameTab); return p ? p.peer : ''; }, find = id => room && room.peers().find(p => p.peer === id), pr = () => { const p = N.partner && find(N.partner); return p ? p.presence : null; };
  const code = (new URLSearchParams(location.search).get('r') || '').toLowerCase(), invited = ON_SITE && /^[a-z0-9]{10}$/.test(code) ? ['zakken-' + code] : [];
  const open = async (id, target) => { try { await loadPeer(); } catch (e) { return N.lost('연결 도구를 불러오지 못했습니다. 인터넷을 확인해 주세요.'); } if (!N.role) return; const r = room = new Room(id, target, { change: () => { if (room === r) scan(); }, fail: t => { if (room === r) N.lost(t); } }); for (const o of wait) r.presence(o); wait = []; };
  let wait = [];
  N.init = (g, h) => {
    G = g; H = h; N.invites = invited;
    SFX.tap = (k, a) => { if (N.match && N.role === 'host' && SND.includes(k)) push('S', SND.indexOf(k), ...(k === 'hit' ? [MATS.indexOf(a[0]), r2(a[1])] : a.slice(0, 1).map(x => r2(+x || 0)))); };
    G.fx.tap = (k, a) => { if (!N.match || N.role !== 'host') return; const at = [r2(a[k === 'w' ? 1 : 0].x), r2(a[k === 'w' ? 1 : 0].y), r2(a[k === 'w' ? 1 : 0].z)]; if (k === 'w') push('w', a[0], ...at, r2(a[2] || 1.5), a[3] || ''); else if (k === 'b') push('b', ...at, r2(a[1])); else push('s', ...at, a[1].slice(0, 3).join(), a[2], a[3] || 5); };
    G.tap = (k, a) => { if (N.match && N.role === 'host') push('d', a[0].slot, r2(a[1].x - a[0].pos.x), r2(a[1].y - a[0].pos.y), r2(a[1].z - a[0].pos.z), r2(a[2].x), r2(a[2].y), r2(a[2].z), r2(a[3] / SQUASH)); };
  };
  function push(...a) { ev.push({ t: performance.now(), a: [++evId, ...a] }); if (ev.length > 90) ev.shift(); }
  N.push = push;
  // 방 안 사람들의 상태가 바뀔 때마다
  function scan() {
    if (!room) return; const P = room.peers(); N.up = room.up; N.linked = !!room.them;
    if (N.role === 'host') {
      if (!N.partner) { const p = P.find(p => !p.sameTab && p.presence.j === me() && okBuild(p.presence.b)); if (p) { N.partner = p.peer; last = null; put({ acc: p.peer }); H.joined(); } }
      const q = pr(); if (q) { if (q.j !== me()) return drop('친구가 방에서 나갔습니다.'); N.build = okBuild(q.b) || N.build; N.ready = !!q.r; input(q.i); if (N.match) { if (!N.ready) { H.friendLeft(); } else H.pause(!!q.gp); } }
    } else if (N.role === 'guest') {
      const q = pr(); if (q) { if (!q.inv) return N.lost('친구가 초대를 끝냈습니다.'); if (q.acc && q.acc !== me()) return N.lost('이미 다른 친구가 참가한 방입니다.'); N.sel = STAGE_IDS.includes(q.sel) ? q.sel : null; N.md = ['1', '4', '2'].includes(q.md) ? q.md : '1'; follow(q); }
    }
    const s = JSON.stringify([N.role, N.partner, N.ready, N.build, N.up, N.linked, N.sel, N.md]); if (s !== sig) { sig = s; H.changed(); }
  }
  function input(i) {
    if (!Array.isArray(i)) return; const o = G.input[1]; if (!N.match) { last = i.slice(5, 9).map(x => num(x, 1e9)); return; } o.world = 1; o.x = num(i[0], 1); o.z = num(i[1], 1); o.guard = i[2] & 1; o.duck = i[2] & 2; o.punchH = i[3] ? 1 : 0; o.kickH = i[4] ? 1 : 0;
    const c = i.slice(5, 9).map(x => num(x, 1e9)); if (last) ['punchD', 'kickD', 'jump', 'grab'].forEach((k, j) => { if (c[j] > last[j]) o[k] = 1; }); last = c;
  }
  const drop = why => { const m = N.match; N.partner = null; N.ready = false; N.match = false; put({ acc: null, m: null, s: null }); H.changed(); if (why) H.notice(why, m); };
  N.invite = () => { N.role = 'host'; N.partner = null; N.ready = false; N.up = false; const c = [...crypto.getRandomValues(new Uint8Array(10))].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join(''); N.link = location.origin + location.pathname + '?r=' + c; put({ inv: 1, sel: H.stage(), md: H.mode() }); open('zakken-' + c); H.changed(); };
  N.select = s => { if (N.role === 'host') put({ sel: s, md: H.mode() }); };
  N.join = (id, build) => { N.role = 'guest'; N.partner = id; N.ready = false; N.linked = false; gone = 0; key = left = 0; seen = 0; put({ j: id, b: build, r: 0, gp: 0, i: [0, 0, 0, 0, 0, ...cnt] }); open('', id); H.changed(); };
  N.setBuild = b => { if (N.role === 'guest') { N.ready = false; put({ b, r: 0 }); } };
  N.setReady = (v, b) => { N.ready = v; put({ r: v ? 1 : 0, b, gp: 0 }); H.changed(); };
  N.leave = () => { if (room) { put({ inv: null, acc: null, j: null, m: null, s: null }); room.close(); } room = null; wait = []; N.role = N.partner = null; N.ready = N.match = N.linked = false; sig = ''; H.changed(); };
  N.lost = why => { const m = N.match; N.leave(); H.notice(why, m); };
  N.present = () => N.role === 'host' && !!N.partner;
  // ---- 초대한 쪽 ----
  N.round = (c, rn, wins, id) => { N.match = true; ev = []; meta = { k: id * 10 + rn, st: c.stage, n: c.n, tm: c.teams ? 1 : 0, b: c.builds.slice(0, c.n).map(b => [b.body, b.arm, b.leg]), rn, w: [...wins] }; const o = G.input[1]; o.x = o.z = o.guard = 0; send(); };
  N.end = team => { if (meta) { meta.w = H.wins(); meta.end = team; send(); } };
  N.close = () => { if (N.role === 'host' && N.match) { N.match = false; meta = null; put({ m: null, s: null }); } else if (N.role === 'guest') { N.match = false; left = Math.floor(key / 10); N.ready = false; put({ r: 0, gp: 0 }); } };
  N.pause = v => { if (N.role === 'guest') put({ gp: v ? 1 : 0 }); else send(); };
  function send() {
    if (!meta) return; const now = performance.now(), F = G.mode === 'fight' ? G.fighters : [], q3 = (a, k = 100) => a.map(x => Math.round(x * k));
    const s = { t: r2(G.time), l: G.live ? 1 : 0, o: G.over ? 1 : 0, fo: G.focus ? G.focus.slot : -1, p: H.myPause() ? 1 : 0,
      f: F.map(f => [ST.indexOf(f.state), ...q3([f.pos.x, f.pos.y, f.pos.z]), ...q3([f.q.x, f.q.y, f.q.z, f.q.w]), Math.round(f.yaw * 100), ...q3([f.vel.x, f.vel.y, f.vel.z], 10), Math.round(Math.max(0, f.hp) * 10), f.grounded ? 1 : 0, f.inv > 0 ? 1 : 0, f.state === 'charge' ? (f.chg.k === 'kick' ? 1 : 0) + (f.chg.full ? 2 : 0) + 4 * Math.round(Math.min(2, f.chg.t) * 20) : 0, f.win ? 1 : 0, f.limbs.reduce((a, l) => a * 3 + l.st, 0), ...f.limbs.flatMap(l => l.st > 1 ? [0, 0, 0] : q3([l.p.x - f.pos.x, l.p.y - f.pos.y, l.p.z - f.pos.z]))]),
      q: F.length ? G.props.slice(0, 18).map(p => [p.uid, p.kind ? KINDS.indexOf(p.kind) : -1 - p.limbKey, ...q3([p.pos.x, p.pos.y, p.pos.z]), ...q3([p.q.x, p.q.y, p.q.z, p.q.w])]) : [] };
    const z = G.st.ball || G.st.bot; if (z) s.h = [z.visible ? 1 : 0, ...q3([z.position.x, z.position.y, z.position.z]), ...q3([z.quaternion.x, z.quaternion.y, z.quaternion.z, z.quaternion.w])];
    // 한 번에 보낼 수 있는 크기(4KB) 안에서 최근 효과를 새것부터 담는다. 겹쳐 보내서 몇 번 놓쳐도 이어진다
    let room4 = 3850 - size(meta) - size(s) - 120; const E = []; for (let i = ev.length - 1; i >= 0; i--) { const x = ev[i]; if (now - x.t > (x.a[1] === 'M' ? 1200 : 420)) { if (x.a[1] !== 'M') continue; continue; } const n = size(x.a) + 1; if (n > room4) { if (x.a[1] === 'M') continue; break; } room4 -= n; E.unshift(x.a); } s.e = E; put({ m: meta, s });
  }
  // ---- 참가한 쪽 ----
  function follow(q) {
    const m = q.m; if (!m || typeof m !== 'object') { if (N.match) { N.match = false; N.ready = false; put({ r: 0, gp: 0 }); H.back(); } return; }
    const k = num(m.k, 1e12); if (N.ready && k !== key && Math.floor(k / 10) !== left) {
      const n = m.n === 4 ? 4 : 2, B = (Array.isArray(m.b) ? m.b : []).slice(0, n).map(b => okBuild(b && { body: b[0], arm: b[1], leg: b[2] })); if (B.length !== n || B.some(b => !b) || !STAGE_IDS.includes(m.st)) return;
      key = k; ended = 0; map.clear(); snap = null; N.match = true; heard = performance.now(); H.guestRound({ n, teams: !!m.tm, stage: m.st, builds: B, two: true, net: 1, me: 1, guest: 1, level: 'normal' }, num(m.rn, 9), wins(m.w));
    }
    if (N.match && k === key) { const s = q.s; if (s && typeof s === 'object' && Array.isArray(s.f)) { if (s !== snap) heard = performance.now(); snap = s; G.time = num(s.t); G.live = !!s.l; H.pause(!!s.p); events(s.e); } if (m.end !== undefined && !ended) { ended = 1; H.guestEnd(num(m.end, 3), wins(m.w)); } }
  }
  const wins = w => [0, 1, 2, 3].map(i => clamp(Math.round(num(Array.isArray(w) ? w[i] : 0)), 0, 9));
  function events(E) {
    if (!Array.isArray(E) || G.mode !== 'fight') return; for (const e of E.slice(0, 90)) {
      if (!Array.isArray(e) || !(e[0] > seen)) continue; seen = e[0]; const [, k, ...a] = e, at = i => V(num(a[i]), num(a[i + 1]), num(a[i + 2])); 
      if (k === 'S') { const n = SND[a[0]]; if (n) n === 'hit' ? SFX.hit(MATS[a[1]] || 'paper', num(a[2], 1)) : SFX[n](num(a[1], 2)); }
      else if (k === 'w') { const w = String(a[0]).slice(0, 5); if ([...w].every(c => WORD_CHARS.includes(c) || '!?'.includes(c))) G.fx.word(w, at(1), num(a[4], 3), /^#[0-9a-f]{6}$/.test(a[5]) ? a[5] : undefined); }
      else if (k === 'b') G.fx.burst(at(0), num(a[3], 4)); else if (k === 's') { const c = String(a[3]).split(',').filter(x => /^#[0-9a-f]{3,6}$/i.test(x)); G.fx.scraps(at(0), c.length ? c : ['#fff'], clamp(num(a[4]), 0, 40), num(a[5], 12)); }
      else if (k === 'd') { const f = G.fighters[a[0]]; if (f && f.state !== 'out') f.dent(at(1).add(f.pos), at(4), num(a[7], 1)); }
      else if (k === 'M') H.say(a[0], a[1], a[2]); else if (k === 't') H.toast(String(a[0]).slice(0, 40)); else if (k === 'c') H.combo(num(a[0]));
    }
  }
  // 받은 장면 쪽으로 부드럽게 따라간다
  N.puppet = dt => {
    const s = snap; if (!s) return; const k = 1 - Math.exp(-dt * 24), h = i => num(i, 5000) / 100, q = new T.Quaternion(), v = V(); G.over = !!s.o; G.focus = G.fighters[s.fo] || null;
    G.fighters.forEach((f, i) => {
      const a = s.f[i]; if (!Array.isArray(a) || f.state === 'out') return; const st = ST[a[0]] || 'free'; f.t += dt; if (st === 'out') { f.state = st; f.hp = 0; f.hide(); return; } if (st !== f.state) f.t = 0; f.state = st; v.set(h(a[1]), h(a[2]), h(a[3])); if (f.pos.distanceTo(v) > 4) f.pos.copy(v); else f.pos.lerp(v, k); q.set(h(a[4]), h(a[5]), h(a[6]), h(a[7])); if (q.lengthSq() > .1) f.q.slerp(q.normalize(), k); f.yaw = h(a[8]); f.vel.set(num(a[9], 400) / 10, num(a[10], 400) / 10, num(a[11], 400) / 10); f.hp = clamp(num(a[12], 5000) / 10, 0, f.max); f.grounded = !!a[13]; f.inv = a[14] ? 1 : 0;
      const c = num(a[15], 500) | 0; f.chg = { k: c & 1 ? 'kick' : 'punch', full: !!(c & 2), t: (c >> 2) / 20 }; if (st === 'charge' && Math.random() < dt * 35) G.fx.gather(f, f.chg.full ? '#ffffff' : pick([f.color, '#ffd23c'])); f.win = !!a[16]; let b = num(a[17], 80) | 0; const L = []; for (let j = 3; j >= 0; j--) { L[j] = b % 3; b = Math.floor(b / 3); }
      f.limbs.forEach((l, j) => { f.sock(l); if (l.st > 1) return; if (L[j] > 1) return snapOff(f, l); if (L[j] && !l.st) { l.st = 1; l.k1 = rnd(.55, 1) * pick([-1, 1]); l.k2 = rnd(-1, 1); } v.set(h(a[18 + j * 3]), h(a[19 + j * 3]), h(a[20 + j * 3])); l.rel = (l.rel || v.clone()).lerp(v, Math.min(1, k * 1.3)); l.p.copy(f.pos).add(l.rel); });
    });
    const live = new Set(); for (const a of (Array.isArray(s.q) ? s.q : []).slice(0, 18)) {
      if (!Array.isArray(a)) continue; const id = num(a[0], 1e9); let p = map.get(id); v.set(h(a[2]), h(a[3]), h(a[4])); if (!p) { if (a[1] >= 0) { const kd = KINDS[a[1]]; if (!kd) continue; p = new Prop(G, kd, v); G.props.push(p); } else { const n = -1 - num(a[1], 99), f = G.fighters[n >> 2]; if (!f) continue; const l = f.limbs[n & 3]; if (l.st < 2) snapOff(f, l); p = l.prop; if (!p) continue; } map.set(id, p); p.pos.copy(v); }
      live.add(id); if (p.dead) continue; if (p.pos.distanceTo(v) > 5) p.pos.copy(v); else p.pos.lerp(v, k); q.set(h(a[5]), h(a[6]), h(a[7]), h(a[8])); if (q.lengthSq() > .1) p.q.slerp(q.normalize(), k);
    }
    for (const [id, p] of map) if (!live.has(id)) { if (!p.dead) p.remove(); map.delete(id); } G.props = G.props.filter(p => !p.dead);
    const z = G.st.ball || G.st.bot; if (z && Array.isArray(s.h)) { z.visible = !!s.h[0]; v.set(h(s.h[1]), h(s.h[2]), h(s.h[3])); if (z.position.distanceTo(v) > 4) z.position.copy(v); else z.position.lerp(v, k); q.set(h(s.h[4]), h(s.h[5]), h(s.h[6]), h(s.h[7])); if (q.lengthSq() > .1) z.quaternion.slerp(q.normalize(), k); }
  };
  function snapOff(f, l) { l.st = 2; const p = l.prop = new Prop(G, null, l.m, l); G.props.push(p); G.world.remove(l.j2, l.end); }
  // 매 프레임
  N.tick = dt => {
    if (!N.role || !room) return; clk += dt; if (N.partner && !find(N.partner)) { if ((gone += dt) > (N.role === 'guest' && !N.linked && !key ? 20 : 4)) { gone = 0; N.role === 'host' ? drop('친구와 연결이 끊겼습니다.') : N.lost(key || N.linked ? '친구와 연결이 끊겼습니다.' : '친구에게 연결하지 못했습니다. 다른 와이파이나 데이터로 다시 해 보세요.'); return; } } else gone = 0;
    if (!N.match) return; acc += dt; if (N.role === 'host') { if (acc >= 1 / 31) { acc = 0; send(); } return; }
    if (G.mode === 'fight' && performance.now() - heard > 2500 && !H.paused()) { heard += 2000; H.toast('친구의 응답을 기다리는 중'); }
    const o = G.input[0]; ['punchD', 'kickD', 'jump', 'grab'].forEach((k, j) => { if (o[k]) { cnt[j]++; o[k] = 0; } }); const c = Math.cos(G.camYaw), s = Math.sin(G.camYaw), x = o.x || 0, z = o.z || 0, w = n => Math.round(n * 20) / 20, i = [w(x * c + z * s), w(z * c - x * s), (o.guard ? 1 : 0) + (o.duck ? 2 : 0), o.punchH ? 1 : 0, o.kickH ? 1 : 0, ...cnt], j = JSON.stringify(i); if (j !== lastIn && acc >= 1 / 31) { acc = 0; lastIn = j; put({ i }); }
  };
  return N;
})();
