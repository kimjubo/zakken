// 친구 대전. 초대한 쪽이 물리를 계산해 장면을 보내고, 친구는 조작만 보낸다.
// 두 브라우저가 WebRTC로 직접 이어진다. 서로를 찾을 때만 PeerJS 공개 중개 서버를 쓴다. 받은 값은 모두 검사하고 쓴다
const SITE = 'https://kimjubo.github.io/zakken/', ON_SITE = /(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
const PEERJS = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', 'sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR'];
function loadPeer() { return window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = PEERJS[0]; s.integrity = PEERJS[1]; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = no; document.head.append(s); }); }
// 방. 초대한 쪽에 친구가 셋까지 붙는다. 각자 자기 상태 하나를 계속 최신으로 보낸다 (중간 것은 잃어도 된다)
class Room {
  constructor(id, target, cb) {
    Object.assign(this, { cb, target, mine: {}, n: 0, con: new Map(), up: false, dead: false }); this.id = id || ''; const p = this.p = id ? new Peer(id) : new Peer();
    p.on('open', i => { this.id = i; this.up = true; if (target && !this.con.size) this.use(p.connect(target, { reliable: false, serialization: 'json' })); cb.change(); });
    p.on('connection', c => { if (!target && this.con.size >= 3) this.prune(); if (target || this.con.size >= 3 && !this.con.has(c.peer)) { c.on('open', () => { c.send({ full: 1 }); setTimeout(() => c.close(), 400); }); return; } this.use(c); }); p.on('disconnected', () => { if (!this.dead) setTimeout(() => { if (!this.dead && !p.destroyed) p.reconnect(); }, 1500); });
    p.on('error', e => { if (this.dead) return; if (e.type === 'peer-unavailable') cb.fail('초대한 친구의 방을 찾을 수 없습니다. 친구가 초대 화면을 켜 두었는지 확인해 주세요.'); else if (!this.up) cb.fail('연결 서버에 닿지 못했습니다. 인터넷을 확인하고 다시 해 주세요.'); });
    this.iv = setInterval(() => this.beat(), 32);
  }
  // 꽉 찼을 때는 소식이 끊긴 연결부터 비운다. 튕긴 친구가 바로 다시 들어올 수 있게
  prune() { const t = performance.now(); for (const [id, o] of [...this.con]) if (t - o.heard > 2500) { this.con.delete(id); o.c.close(); } }
  use(c) {
    const o = { c, got: 0, heard: performance.now(), dirty: true, sent: 0, them: null }, id = c.peer, on = () => this.con.get(id) === o, off = () => { if (on()) { this.con.delete(id); this.cb.change(); } }; this.con.set(id, o);
    c.on('open', () => { o.heard = performance.now(); o.dirty = true; }); c.on('close', off); c.on('error', off);
    c.on('data', d => { if (!on() || !d || typeof d !== 'object') return; if (d.full) return this.cb.fail('방이 꽉 찼습니다. 모두 넷까지 들어갈 수 있습니다.'); if (!(d.n > o.got) || !d.p || typeof d.p !== 'object') return; o.got = d.n; o.heard = performance.now(); o.them = { peer: id, presence: d.p, y: d.y }; this.cb.change(); });
  }
  beat() {
    const t = performance.now(); for (const [id, o] of [...this.con]) { const c = o.c; if (!c.open) { if (!this.target && t - o.heard > 15000) { this.con.delete(id); c.close(); } continue; } if (t - o.heard > 9000) { c.close(); continue; } if (!o.dirty && t - o.sent < 250) continue; if (c.dataChannel && c.dataChannel.bufferedAmount > 40000) continue; o.dirty = false; o.sent = t; c.send({ n: ++this.n, p: this.mine, y: this.cb.seat(id) }); }
  }
  presence(o) { for (const k in o) if (o[k] === null) delete this.mine[k]; else this.mine[k] = o[k]; for (const c of this.con.values()) c.dirty = true; }
  peers() { return [{ peer: this.id, sameTab: true, presence: this.mine }, ...[...this.con.values()].map(o => o.them).filter(Boolean)]; }
  close() { this.beat(); this.dead = true; clearInterval(this.iv); setTimeout(() => this.p.destroy(), 300); }
}
const Net = (() => {
  const ST = ['free', 'attack', 'hurt', 'tumble', 'getup', 'charge', 'ko', 'out', 'dodge'], KINDS = Object.keys(JUNK), SND = ['hit', 'swing', 'block', 'snap', 'crumple', 'jump', 'grab', 'charge', 'full', 'bell', 'ko', 'key'], MATS = ['paper', 'metal', 'plastic', 'rubber', 'wood', 'stone'];
  const r2 = x => Math.round(x * 100) / 100, num = (x, m = 99) => { x = +x; return x === x ? clamp(x, -m, m) : 0; }, enc = new TextEncoder(), size = o => enc.encode(JSON.stringify(o)).length;
  const okBuild = b => b && typeof b === 'object' && BODIES.some(p => p.id === b.body) && LIMBS.some(p => p.id === b.arm) && LIMBS.some(p => p.id === b.leg) && weigh(b) <= LIMIT ? { body: b.body, arm: b.arm, leg: b.leg } : null;
  let room = null, H, G; const N = { link: '', role: null, partner: null, ready: false, match: false, invites: [], okBuild };
  let ev = [], evId = 0, acc = 0, seen = 0, gone = 0, cnt = [0, 0, 0, 0], last = null, key = 0, left = 0, lastIn = '', meta = null, map = new Map(), snap = null, heard = 0, sig = '', ended = 0, clk = 0;
  // 친구 자리. seats[0] 이 1번 자리(초대한 쪽이 0번). 싸우는 동안에는 나간 사람 자리도 남겨 두어 번호가 밀리지 않는다
  let seats = [], my = 1; const active = () => seats.filter(s => !s.left && !s.out), slotOf = id => seats.findIndex(s => s.peer === id && !s.left) + 1, mask = () => seats.reduce((a, s, i) => s.left || s.out ? a : a | 2 << i, 1), humOf = m => [0, 1, 2, 3].filter(i => m >> i & 1);
  const put = o => { if (room) room.presence(o); else if (N.role) wait.push(o); }, me = () => { const p = room && room.peers().find(p => p.sameTab); return p ? p.peer : ''; }, find = id => room && room.peers().find(p => p.peer === id), pr = () => { const p = N.partner && find(N.partner); return p ? p.presence : null; };
  const code = (new URLSearchParams(location.search).get('r') || '').toLowerCase(), invited = ON_SITE && /^[a-z0-9]{10}$/.test(code) ? ['zakken-' + code] : [];
  const open = async (id, target) => { try { await loadPeer(); } catch (e) { return N.lost('연결 도구를 불러오지 못했습니다. 인터넷을 확인해 주세요.'); } if (!N.role) return; const r = room = new Room(id, target, { change: () => { if (room === r) scan(); }, fail: t => { if (room === r) N.lost(t); }, seat: slotOf }); for (const o of wait) r.presence(o); wait = []; };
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
    if (!room) return; const P = room.peers(); N.up = room.up; N.linked = P.length > 1;
    if (N.role === 'host') {
      if (!N.match) admit(P);
      for (const s of seats) {
        if (s.left) continue; const p = P.find(p => p.peer === s.peer); if (!p) continue; const q = p.presence; if (q.j !== me()) { leave(s, '친구가 방에서 나갔습니다.'); continue; } if (!N.match) s.build = okBuild(q.b) || s.build; s.ready = !!q.r; s.gp = !!q.gp; input(s, q.i);
        if (N.match && !s.ready && !s.out) { s.out = true; if (active().length) H.takeover(seats.indexOf(s) + 1, '친구가 조립대로 돌아갔습니다.'); else H.friendLeft(); }
      }
      if (N.match) H.pause(active().some(s => s.gp)); N.ready = seats.length > 0 && seats.every(s => s.ready && !s.left);
    } else if (N.role === 'guest') {
      const q = pr(); if (q) { if (!q.inv) return N.lost('친구가 초대를 끝냈습니다.'); N.sel = STAGE_IDS.includes(q.sel) ? q.sel : null; N.md = ['1', '4', '2'].includes(q.md) ? q.md : '1'; follow(q, num(find(N.partner).y, 3)); }
    }
    const s = JSON.stringify([N.role, N.partner, N.ready, seats.map(s => [s.build, s.ready, s.left]), N.up, N.linked, N.sel, N.md]); if (s !== sig) { sig = s; H.changed(); }
  }
  function admit(P) { for (const p of P) if (!p.sameTab && seats.length < 3 && !slotOf(p.peer) && p.presence.j === me() && okBuild(p.presence.b)) { seats.push({ peer: p.peer, build: okBuild(p.presence.b), ready: false, last: null, gone: 0 }); put({}); H.joined(); } }
  function input(s, i) {
    if (!Array.isArray(i)) return; if (!N.match || s.out) { s.last = i.slice(5, 9).map(x => num(x, 1e9)); return; } const o = G.input[seats.indexOf(s) + 1]; o.world = 1; o.x = num(i[0], 1); o.z = num(i[1], 1); o.guard = i[2] & 1; o.duck = i[2] & 2; o.punchH = i[3] ? 1 : 0; o.kickH = i[4] ? 1 : 0;
    const c = i.slice(5, 9).map(x => num(x, 1e9)); if (s.last) ['punchD', 'kickD', 'jump', 'grab'].forEach((k, j) => { if (c[j] > s.last[j]) o[k] = 1; }); s.last = c;
  }
  // 한 명이 나가도 다른 친구가 남아 있으면 그 파이터를 컴퓨터가 이어받는다
  function leave(s, why) { const was = !s.out; s.left = true; if (!N.match) { seats = seats.filter(x => x !== s); N.ready = seats.length > 0 && seats.every(x => x.ready); H.changed(); H.notice(why, false); } else if (!active().length) H.notice(why, true); else if (was) H.takeover(seats.indexOf(s) + 1, why); }
  // 새 대결을 시작하기 전에 빈자리를 메우고, 기다리던 친구를 앉힌다
  N.regroup = () => { seats = seats.filter(s => !s.left); seats.forEach(s => s.out = false); if (room) admit(room.peers()); N.ready = seats.length > 0 && seats.every(s => s.ready); };
  N.seat = i => { const s = N.role === 'host' && i > 0 && seats[i - 1]; return s || null; }; N.count = () => seats.filter(s => !s.left).length; N.readyCount = () => seats.filter(s => !s.left && s.ready).length; N.hum = () => humOf(mask());
  N.remask = () => { if (meta) { meta.h = mask(); send(); } };
  N.invite = () => { N.role = 'host'; N.partner = null; seats = []; N.ready = false; N.up = false; const c = [...crypto.getRandomValues(new Uint8Array(10))].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join(''); N.link = location.origin + location.pathname + '?r=' + c; put({ inv: 1, sel: H.stage(), md: H.mode() }); open('zakken-' + c); H.changed(); };
  N.select = s => { if (N.role === 'host') put({ sel: s, md: H.mode() }); };
  N.join = (id, build) => { N.role = 'guest'; N.partner = id; N.ready = false; N.linked = false; gone = 0; key = left = 0; seen = 0; put({ j: id, b: build, r: 0, gp: 0, i: [0, 0, 0, 0, 0, ...cnt] }); open('', id); H.changed(); };
  N.setBuild = b => { if (N.role === 'guest') { N.ready = false; put({ b, r: 0 }); } };
  N.setReady = (v, b) => { N.ready = v; put({ r: v ? 1 : 0, b, gp: 0 }); H.changed(); };
  N.leave = () => { if (room) { put({ inv: null, j: null, m: null, s: null }); room.close(); } room = null; wait = []; N.role = N.partner = null; seats = []; meta = null; N.ready = N.match = N.linked = false; sig = ''; H.changed(); };
  N.lost = why => { const m = N.match; N.leave(); H.notice(why, m); };
  N.present = () => N.role === 'host' && (N.match ? active() : seats).length > 0;
  // ---- 초대한 쪽 ----
  N.round = (c, rn, wins, id) => { N.match = true; ev = []; meta = { k: id * 100 + rn, st: c.stage, n: c.n, tm: c.teams ? 1 : 0, b: c.builds.slice(0, c.n).map(b => [b.body, b.arm, b.leg]), rn, h: mask(), w: [...wins] }; G.input.forEach((o, i) => { if (i) o.x = o.z = o.guard = o.duck = 0; }); send(); };
  N.end = team => { if (meta) { meta.w = H.wins(); meta.end = team; send(); } };
  N.close = () => { if (N.role === 'host' && N.match) { N.match = false; meta = null; seats = seats.filter(s => !s.left); seats.forEach(s => s.out = false); N.ready = seats.length > 0 && seats.every(s => s.ready); put({ m: null, s: null }); } else if (N.role === 'guest') { N.match = false; left = Math.floor(key / 100); N.ready = false; put({ r: 0, gp: 0 }); } };
  N.pause = v => { if (N.role === 'guest') put({ gp: v ? 1 : 0 }); else send(); };
  function send() {
    if (!meta) return; const now = performance.now(), F = G.mode === 'fight' ? G.fighters : [], q3 = (a, k = 100) => a.map(x => Math.round(x * k));
    const s = { t: r2(G.time), l: G.live ? 1 : 0, o: G.over ? 1 : 0, fo: G.focus ? G.focus.slot : -1, p: seats.reduce((a, s, i) => s.gp && !s.left && !s.out ? a | 2 << i : a, H.myPause() ? 1 : 0),
      f: F.map(f => [ST.indexOf(f.state), ...q3([f.pos.x, f.pos.y, f.pos.z]), ...q3([f.q.x, f.q.y, f.q.z, f.q.w]), Math.round(f.yaw * 100), ...q3([f.vel.x, f.vel.y, f.vel.z], 10), Math.round(Math.max(0, f.hp) * 10), f.grounded ? 1 : 0, f.inv > 0 ? 1 : 0, f.state === 'charge' ? (f.chg.k === 'kick' ? 1 : 0) + (f.chg.full ? 2 : 0) + 4 * Math.round(Math.min(2, f.chg.t) * 20) : 0, f.win ? 1 : 0, f.limbs.reduce((a, l) => a * 3 + l.st, 0), ...f.limbs.flatMap(l => l.st > 1 ? [0, 0, 0] : q3([l.p.x - f.pos.x, l.p.y - f.pos.y, l.p.z - f.pos.z]))]),
      q: F.length ? G.props.slice(0, 18).map(p => [p.uid, p.kind ? KINDS.indexOf(p.kind) : -1 - p.limbKey, ...q3([p.pos.x, p.pos.y, p.pos.z]), ...q3([p.q.x, p.q.y, p.q.z, p.q.w])]) : [] };
    if (G.st.tile) s.c = G.st.tile.join(''); const z = G.st.ball || G.st.bot; if (z) s.h = [z.visible ? 1 : 0, ...q3([z.position.x, z.position.y, z.position.z]), ...q3([z.quaternion.x, z.quaternion.y, z.quaternion.z, z.quaternion.w])];
    // 한 번에 보낼 수 있는 크기(4KB) 안에서 최근 효과를 새것부터 담는다. 겹쳐 보내서 몇 번 놓쳐도 이어진다
    let room4 = 3850 - size(meta) - size(s) - 120; const E = []; for (let i = ev.length - 1; i >= 0; i--) { const x = ev[i]; if (now - x.t > (x.a[1] === 'M' ? 1200 : 420)) { if (x.a[1] !== 'M') continue; continue; } const n = size(x.a) + 1; if (n > room4) { if (x.a[1] === 'M') continue; break; } room4 -= n; E.unshift(x.a); } s.e = E; put({ m: meta, s });
  }
  // ---- 참가한 쪽 ----
  function follow(q, y) {
    const m = q.m; if (!m || typeof m !== 'object') { if (N.match) { N.match = false; N.ready = false; put({ r: 0, gp: 0 }); H.back(); } return; }
    const k = num(m.k, 1e12), hm = num(m.h, 15) | 0; if (N.ready && y > 0 && hm >> y & 1 && k !== key && Math.floor(k / 100) !== left) {
      const n = m.n === 4 ? 4 : 2, B = (Array.isArray(m.b) ? m.b : []).slice(0, n).map(b => okBuild(b && { body: b[0], arm: b[1], leg: b[2] })); if (B.length !== n || B.some(b => !b) || !STAGE_IDS.includes(m.st)) return;
      key = k; ended = 0; my = y; N.mk = hm; map.clear(); snap = null; N.match = true; heard = performance.now(); H.guestRound({ n, teams: !!m.tm, stage: m.st, builds: B, two: false, net: 1, me: y, hum: humOf(hm), guest: 1, level: 'normal' }, num(m.rn, 99), wins(m.w));
    }
    if (N.match && k === key) { if (hm !== N.mk) { N.mk = hm; H.hum(humOf(hm)); } const s = q.s; if (s && typeof s === 'object' && Array.isArray(s.f)) { if (s !== snap) heard = performance.now(); snap = s; G.time = num(s.t); G.live = !!s.l; H.pause(!!(num(s.p, 15) & ~(1 << my))); events(s.e); } if (m.end !== undefined && !ended) { ended = 1; H.guestEnd(num(m.end, 3), wins(m.w)); } }
  }
  const wins = w => [0, 1, 2, 3].map(i => clamp(Math.round(num(Array.isArray(w) ? w[i] : 0)), 0, 9));
  function events(E) {
    if (!Array.isArray(E) || G.mode !== 'fight') return; for (const e of E.slice(0, 90)) {
      if (!Array.isArray(e) || !(e[0] > seen)) continue; seen = e[0]; const [, k, ...a] = e, at = i => V(num(a[i]), num(a[i + 1]), num(a[i + 2])); 
      if (k === 'S') { const n = SND[a[0]]; if (n) n === 'hit' ? SFX.hit(MATS[a[1]] || 'paper', num(a[2], 1)) : SFX[n](num(a[1], 2)); }
      else if (k === 'w') { const w = String(a[0]).slice(0, 5); if ([...w].every(c => WORD_CHARS.includes(c) || '!?'.includes(c))) G.fx.word(w, at(1), num(a[4], 3), /^#[0-9a-f]{6}$/.test(a[5]) ? a[5] : undefined); }
      else if (k === 'b') G.fx.burst(at(0), num(a[3], 4)); else if (k === 's') { const c = String(a[3]).split(',').filter(x => /^#[0-9a-f]{3,6}$/i.test(x)); G.fx.scraps(at(0), c.length ? c : ['#fff'], clamp(num(a[4]), 0, 40), num(a[5], 12)); }
      else if (k === 'd') { const f = G.fighters[a[0]]; if (f && f.state !== 'out') f.dent(at(1).add(f.pos), at(4), num(a[7], 1)); }
      else if (k === 'M') H.say(a[0], a[1], a[2]); else if (k === 't') { if (!(a[1] >= 0) || a[1] === my) H.toast(String(a[0]).slice(0, 40)); } else if (k === 'c' && a[1] === my) H.combo(num(a[0]));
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
    const tl = G.st.tile; if (tl && typeof s.c === 'string' && s.c.length === tl.length) for (let i = 0; i < tl.length; i++) tl[i] = clamp(num(s.c[i], 2) | 0, 0, 2);
    const z = G.st.ball || G.st.bot; if (z && Array.isArray(s.h)) { z.visible = !!s.h[0]; v.set(h(s.h[1]), h(s.h[2]), h(s.h[3])); if (z.position.distanceTo(v) > 4) z.position.copy(v); else z.position.lerp(v, k); q.set(h(s.h[4]), h(s.h[5]), h(s.h[6]), h(s.h[7])); if (q.lengthSq() > .1) z.quaternion.slerp(q.normalize(), k); }
  };
  function snapOff(f, l) { l.st = 2; const p = l.prop = new Prop(G, null, l.m, l); G.props.push(p); G.world.remove(l.j2, l.end); }
  // 매 프레임
  N.tick = dt => {
    if (!N.role || !room) return; clk += dt; if (N.role === 'host') { for (const s of [...seats]) if (!s.left) { if (find(s.peer)) s.gone = 0; else if ((s.gone += dt) > 4) leave(s, '친구와 연결이 끊겼습니다.'); } } else if (N.partner && !find(N.partner)) { if ((gone += dt) > (!N.linked && !key ? 20 : 4)) { gone = 0; N.lost(key || N.linked ? '친구와 연결이 끊겼습니다.' : '친구에게 연결하지 못했습니다. 다른 와이파이나 데이터로 다시 해 보세요.'); return; } } else gone = 0;
    if (!N.match) return; acc += dt; if (N.role === 'host') { if (acc >= 1 / 31) { acc = 0; send(); } return; }
    if (G.mode === 'fight' && performance.now() - heard > 2500 && !H.paused()) { heard += 2000; H.toast('친구의 응답을 기다리는 중'); }
    const o = G.input[0]; ['punchD', 'kickD', 'jump', 'grab'].forEach((k, j) => { if (o[k]) { cnt[j]++; o[k] = 0; } }); const c = Math.cos(G.camYaw), s = Math.sin(G.camYaw), x = o.x || 0, z = o.z || 0, w = n => Math.round(n * 20) / 20, i = [w(x * c + z * s), w(z * c - x * s), (o.guard ? 1 : 0) + (o.duck ? 2 : 0), o.punchH ? 1 : 0, o.kickH ? 1 : 0, ...cnt], j = JSON.stringify(i); if (j !== lastIn && acc >= 1 / 31) { acc = 0; lastIn = j; put({ i }); }
  };
  return N;
})();
