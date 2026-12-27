// 화면: 조립대, 전투 표시, 입력
{
const $ = i => document.getElementById(i), INK = ['#fff', '#fff', '#14161f', '#fff'];
const cfg = { mode: '1', stage: 'playground', level: 'normal', two: false, builds: [{ body: 'tissue', arm: 'spring', leg: 'aa' }, { body: 'dcell', arm: 'pencil', leg: 'binder' }, { body: 'duck', arm: 'bolt', leg: 'chop' }, { body: 'can', arm: 'straw', leg: 'spring' }] };
const load = s => { try { if (!s) return; for (const k of ['mode', 'stage', 'level', 'two']) if (k in s) cfg[k] = s[k]; if (!STAGE_IDS.includes(cfg.stage)) cfg.stage = 'playground'; if (!LEVEL[cfg.level]) cfg.level = 'normal'; (s.builds || []).forEach((b, i) => { if (i < 4 && BY[b.body] && BY[b.arm] && BY[b.leg] && weigh(b) <= LIMIT) cfg.builds[i] = b; }); } catch (e) {} };
try { load(JSON.parse(localStorage.getItem('junk-cfg'))); } catch (e) {}
const save = () => { try { localStorage.setItem('junk-cfg', JSON.stringify(cfg)); } catch (e) {} };
let matchId = 0, myPause = false, otherPause = false, tip = null;
let slot = 0, kind = 'body', G, screen = 'load', wins = [0, 0, 0, 0], rn = 1, timers = [], thumbs = {}, hud = [];
// 라운드 연출용 타이머. 일시정지하면 같이 멈춘다
const later = (f, ms) => timers.push({ f, t: ms / 1000 }), stopTimers = () => { timers = []; }, runTimers = d => { for (const x of [...timers]) if ((x.t -= d) <= 0 && timers.includes(x)) { timers.splice(timers.indexOf(x), 1); x.f(); } };
const guest = () => Net.role === 'guest', hostNet = () => Net.present(), builds = () => cfg.builds.map((b, i) => { const s = Net.seat(i); return s ? s.build : b; }), pal = (i, many) => '친구' + (many ? ' ' + (i + 1) : '');
const count = () => cfg.mode === '1' ? 2 : 4, josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c % 28 ? a : b); };

function shots() { // 부품과 스테이지 미리보기를 한 장씩 그려 둔다
  const R = G.r, sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1.25, .1, 50); sc.environment = G.scene.environment; const l = new T.DirectionalLight('#fff', 1.05); l.position.set(3, 5, 6); sc.add(l, new T.HemisphereLight('#fff', '#99a', .55)); R.setPixelRatio(1); R.setSize(200, 160, false); R.setClearColor(0, 0);
  for (const p of [...BODIES, ...LIMBS]) { const g = new T.Group(); let s; if (BODIES.includes(p)) { g.add(buildBody(p.id).g); s = 2.2; g.rotation.y = -.45; } else { const L = buildLimb(p.id); L.lo.position.y = -L.L / 2; const o = new T.Group(); o.add(L.up, L.lo); o.position.y = L.L / 2; g.add(o); g.rotation.z = .75; g.rotation.y = .2; s = 1.75; } sc.add(g); cam.position.set(0, s * .25, s * 2.05); cam.lookAt(0, 0, 0); R.render(sc, cam); thumbs[p.id] = R.domElement.toDataURL('image/png'); sc.remove(g); }
  R.setSize(320, 200, false); const c2 = new T.PerspectiveCamera(42, 1.6, .1, 220); for (const id of STAGE_IDS) { G.setStage(id); if (id === 'living') G.st.bot.position.set(3, 0, 1); if (id === 'playground') G.st.ball.visible = false; c2.position.set(0, 10, 21); c2.lookAt(0, 2, -4); R.render(G.scene, c2); thumbs[id] = R.domElement.toDataURL('image/jpeg', .85); }
}
// 느리면 스스로 가볍게 그리고, 찾은 단계를 다음 접속에도 쓴다
function applyGfx() { let q = 1; try { q = clamp(+(localStorage.getItem('junk-q') || 1), 0, 4); } catch (e) {} G.auto = true; G.on.quality = n => { try { localStorage.setItem('junk-q', n); } catch (e) {} }; G.quality(q); }
const seg = (id, opts, get, set) => { $(id).innerHTML = opts.map(([v, t]) => `<button data-v="${v}" aria-pressed="${String(get()) === v}">${t}</button>`).join(''); $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; SFX.init(); SFX.ui(); set(b.dataset.v); draw(); }; };
function draw() {
  save(); if (guest()) slot = 0; const n = count(), B = builds()[slot], s = statsOf(B);
  seg('mode', [['1', '둘이서 1:1'], ['4', '넷이서 난투'], ['2', '2:2 팀전']], () => cfg.mode, v => { if (v === '1' && Net.count() > 1) return note('친구가 둘 이상이면 1:1은 고를 수 없습니다.'); cfg.mode = v; Net.select(cfg.stage); if (slot >= count()) { slot = 0; show(); } });
  seg('level', [['normal', '보통'], ['hard', '어려움'], ['pro', '고수']], () => cfg.level, v => cfg.level = v); seg('two', [['false', '컴퓨터'], ['true', '같은 키보드로']], () => cfg.two, v => cfg.two = v === 'true'); drawNet(); drawKeys();
  $('slots').innerHTML = [...Array(n)].map((_, i) => { const c = cfg.mode === '2' ? [0, 0, 1, 1][i] : i; return `<button data-i="${i}" style="--c:${TEAM[i]};--t:${INK[i]}" aria-pressed="${i === slot}">${i ? (Net.seat(i) ? pal(i, Net.count() > 1) : i === 1 && cfg.two ? '2P' : 'CPU ' + (i + 1)) : '나'}${cfg.mode === '2' ? ['', ' · 우리 편', ' · 상대', ' · 상대'][i] : ''}<small>${BY[builds()[i].body].name}</small></button>`; }).join('');
  $('kinds').innerHTML = [['body', '몸통', 1], ['arm', '팔', 2], ['leg', '다리', 2]].map(([k, t, m]) => `<button data-k="${k}" aria-pressed="${k === kind}">${t}<b>${BY[B[k]].name}</b></button>`).join('');
  const L = kind === 'body' ? BODIES : LIMBS, m = kind === 'body' ? 1 : 2;
  $('grid').innerHTML = L.map(p => { const w = weigh({ ...B, [kind]: p.id }), over = w - LIMIT; return `<button data-p="${p.id}" aria-pressed="${B[kind] === p.id}" aria-disabled="${over > 0}"><img alt="" src="${thumbs[p.id]}"><b>${p.name}</b><i>${over > 0 ? `${over}g 초과` : `${p.g}g${m > 1 ? ' ×2' : ''}`}</i></button>`; }).join('');
  drawTip();
  $('g').textContent = s.W + 'g'; $('gs').textContent = `/ ${LIMIT}g, ${LIMIT - s.W}g 남음`; const bg = [[BY[B.body].g, '#1b45bd'], [BY[B.arm].g * 2, '#ff4b2b'], [BY[B.leg].g * 2, '#ffc21a'], [TAPE_G, '#14161f']]; $('bar').innerHTML = bg.map(([w, c]) => `<i style="width:${w / LIMIT * 100}%;background:${c}"></i>`).join('');
  const st = [['이동 속도', (s.speed - 3) / 4.6], ['맷집', s.hp / 180], ['펀치 힘', s.armDmg / (HEAVY * LIMB_AVG)], ['펀치 빠르기', .78 / s.armSlow], ['킥 힘', s.legDmg / (HEAVY * LIMB_AVG)], ['킥 빠르기', .78 / s.legSlow], ['점프 높이', s.jumpH / 4.6], ['팔다리 한계', (BY[B.arm].hp + BY[B.leg].hp) / 350]]; $('stats').innerHTML = st.map(([t, v]) => `<span>${t}</span><u><i style="width:${clamp(v * 100, 5, 100)}%"></i></u>`).join('');
  $('stages').innerHTML = STAGE_IDS.map(i => `<button data-s="${i}" aria-pressed="${cfg.stage === i}"><img alt="" src="${thumbs[i]}"><span><b>${STAGES[i].name}</b>${STAGES[i].note}</span></button>`).join('');
}
// 콤보 리스트를 열면 대기 화면 무대가 시범 무대가 된다. dk 는 보고 있는 콤보 (D 는 회피)
let dk = '';
const show = () => dk ? G.demo(cfg.builds[0], cfg.builds[1], dk) : G.bench(builds()[slot], slot), locked = () => !!Net.seat(slot);
// 누른 부품 옆에 뜨는 말풍선
function drawTip() {
  const old = $('tip'); if (old) old.remove(); if (!tip || tip.kind !== kind) return; const b = $('grid').querySelector(`[data-p="${tip.id}"]`); if (!b) return; const p = BY[tip.id], d = document.createElement('div'); d.id = 'tip'; d.setAttribute('role', 'status'); const h = document.createElement('b'); h.textContent = p.name; d.append(h, tip.text || p.desc); if (!tip.text) { const s = document.createElement('span'); s.textContent = `한계량 ${p.hp}${p.src === 'est' ? ' · 무게는 추정' : ''}`; d.append(s); } else d.className = 'no';
  const W = $('grid').clientWidth, right = b.offsetLeft + b.offsetWidth / 2 < W / 2; d.classList.add(right ? 'rt' : 'lf'); d.style.top = b.offsetTop + 6 + 'px'; d.style[right ? 'left' : 'right'] = (right ? b.offsetLeft + b.offsetWidth + 6 : W - b.offsetLeft + 6) + 'px'; $('grid').append(d); d.scrollIntoView({ block: 'nearest' });
}
const hideTip = () => { tip = null; const t = $('tip'); if (t) t.remove(); };
document.addEventListener('pointerdown', e => { if (tip && !e.target.closest('#grid')) hideTip(); }, true);
$('slots').onclick = e => { const b = e.target.closest('button'); if (b) { slot = +b.dataset.i; SFX.init(); SFX.ui(); show(); draw(); } };
$('kinds').onclick = e => { const b = e.target.closest('button'); if (b) { kind = b.dataset.k; SFX.init(); SFX.ui(); draw(); } };
$('grid').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; SFX.init(); const id = b.dataset.p; if (locked()) { SFX.no(); tip = { kind, id, text: '이 파이터는 친구가 직접 조립합니다.' }; return drawTip(); }
  const nb = { ...cfg.builds[slot], [kind]: id }; if (weigh(nb) > LIMIT) { SFX.no(); tip = { kind, id, text: `${josa(BY[id].name, '을', '를')} 달면 ${weigh(nb)}g! ${LIMIT}g을 넘으니 다른 부위를 먼저 가볍게 바꾸세요.` }; return drawTip(); }
  cfg.builds[slot] = nb; tip = { kind, id }; Net.setBuild(nb); SFX.grab(); show(); draw();
};
$('stages').onclick = e => { const b = e.target.closest('button'); if (b) { cfg.stage = b.dataset.s; Net.select(cfg.stage); SFX.init(); SFX.ui(); draw(); } };
$('dice').onclick = () => { if (locked()) return SFX.no(); hideTip(); cfg.builds[slot] = randomBuild(); Net.setBuild(cfg.builds[slot]); SFX.init(); SFX.ui(); show(); draw(); };

// 조작법: 넓은 화면에서는 로고 양옆 빈 하늘에, 배경 격자와 같은 소실점으로 모이는 두 벽처럼 세운다
function drawKeys() {
  const du = (Net.role === 'guest' ? Net.md : cfg.mode) === '1', two = cfg.two && !Net.role, row = ([k, t]) => `<span><b>${k}</b><em>${t}</em></span>`;
  const A = du ? [['A D', '이동'], ['W, 스페이스', '점프'], ['S', '앉기']] : [['W A S D', '이동'], ['스페이스', '점프']]; A.push(['Shift', '막기'], ['Shift + 스페이스', '뒤로 회피']);
  const B = [['좌클릭', '펀치'], ['우클릭', '킥'], ['좌/우클릭 꾹', '기 모으기'], ['E', '잡기, 던지기'], ['Esc', '일시정지']];
  $('kl').innerHTML = A.map(row).join(''); $('kr').innerHTML = B.map(row).join(''); $('keys2').hidden = !two; $('keys2').innerHTML = [...(du ? [['← →', '2P 이동'], ['↑, /', '점프'], ['↓', '앉기']] : [['방향키', '2P 이동'], ['/', '점프']]), [',', '펀치'], ['.', '킥'], [';', '잡기'], ["'", '막기']].map(row).join('');
  $('duel').hidden = !du; $('duel').textContent = touch() ? '1:1은 옆에서 보는 고정 화면. 스틱 위로 점프, 아래로 앉기. 앉으면 주먹과 돌려차기가 머리 위로 지나간다.' : '1:1은 옆에서 보는 고정 화면. W 점프, S 앉기. 앉으면 주먹과 돌려차기가 머리 위로 지나간다.'; placeKeys();
}
function placeKeys() {
  const K = $('keys'), w = $('panel').getBoundingClientRect().left, h = innerHeight, wall = w >= 740 && h > 560; K.classList.toggle('wall', wall); for (const i of ['kl', 'kr']) $(i).style.cssText = ''; K.style.cssText = ''; if (!wall || !$('kl').offsetWidth) return;
  // 대기실 카메라는 5 대 1 기울기로 내려다본다(fight.js camera 의 bench). 그 지평선이 소실점
  const vx = w / 2, vy = h * (.67 - .1 / Math.tan(Math.PI / 9)), near = vx - 22, far = $('title').querySelector('.logo').getBoundingClientRect().width / 2 + 26, P = w * .62, d = P * (near / far - 1), fs = clamp(w * .0245, 17, 36), top = 84;
  K.style.cssText = `width:${w}px;perspective:${P}px;perspective-origin:${vx}px ${vy}px;font-size:${fs}px`;
  for (const [i, s] of [['kl', -1], ['kr', 1]]) { const e = $(i), n = e.offsetWidth; e.style.height = Math.min(h * .44, vy + h * .1 - top) + 'px'; e.style[s < 0 ? 'left' : 'right'] = '22px'; e.style.top = top + 'px'; e.style.transform = `rotateY(${-s * 90}deg) scaleX(${Math.min(d / n, 2.3)})`; }
}
const DODGE = { k: 'D', n: '뒤로 회피', d: '뒤로 훌쩍 물러나며 잠깐 맞지 않는다. 모으던 기도 버리고 피한다.' }, chips = k => k === 'D' ? '<i>Shift</i><i>Space</i>' : [...k].map(c => `<i class="${c}">${c}</i>`).join('');
function demo(k) {
  dk = k; const L = [...COMBOS, DODGE], c = L.find(x => x.k === k); $('dn').textContent = c.n; $('dk').innerHTML = chips(k); $('cbl').innerHTML = L.map(x => `<button data-c="${x.k}" aria-pressed="${x === c}"><span>${chips(x.k)}</span><b>${x.n}</b><small>${x.d}</small></button>`).join('');
  $('cb').hidden = $('demo').hidden = false; $('menu').classList.add('demo'); show(); layout();
}
function closeDemo(back) { if (!dk) return; dk = ''; $('cb').hidden = $('demo').hidden = true; $('menu').classList.remove('demo'); if (back) { show(); layout(); $('cbBtn').focus(); } }
$('cbBtn').onclick = () => { SFX.init(); SFX.ui(); hideTip(); demo(COMBOS[0].k); $('cbx').focus(); }; $('cbx').onclick = () => closeDemo(true);
$('cbl').onclick = e => { const b = e.target.closest('button'); if (!b) return; SFX.init(); demo(b.dataset.c); const n = $('cbl').querySelector('[aria-pressed=true]'); n.focus({ preventScroll: true }); };
addEventListener('keydown', e => { if (e.key === 'Escape' && dk && screen === 'menu') { e.stopImmediatePropagation(); closeDemo(true); } }, true);

function layout() { const w = innerWidth, h = innerHeight; if (!w || !h) return; const p = $('panel').getBoundingClientRect(), side = p.left > 10; G.resize(w, h, screen === 'menu' ? dk ? side ? { x: 0, y: h > 560 ? .24 : .26, w: p.left / w, h: h > 560 ? .68 : .7 } : { x: 0, y: .11, w: 1, h: p.top / h - .125 } : (side ? h > 560 ? { x: 0, y: .42, w: p.left / w, h: .5 } : { x: 0, y: .42, w: p.left / w, h: .56 } : { x: .3, y: .08, w: .7, h: p.top / h - .09 }) : null); if (screen === 'menu' && !dk) placeKeys(); placeGlow(); }
// 휘광은 3D 화면 안에서 그린다. 로고가 놓인 자리를 알려준다
function placeGlow() { const m = G.cache.bench && G.cache.bench.s.glow; if (!m) return; const r = document.querySelector('#title .logo').getBoundingClientRect(), on = screen === 'menu' && !dk && r.width > 0; m.visible = on; if (!on) return; const w = innerWidth, h = innerHeight, U = m.material.uniforms; U.c.value.set((r.left + r.width / 2) / w * 2 - 1, 1 - (r.top + r.height * .52) / h * 2); U.s.value.set(r.width / w * 2, r.width / h * 2); }
function menu() { stopTimers(); closeBoard(); closeDemo(); Net.close(); $('end').className = ''; myPause = otherPause = false; screen = 'menu'; G.paused = false; G.mode = 'menu'; $('menu').hidden = false; $('hud').hidden = $('end').hidden = true; SFX.music('lobby'); show(); draw(); layout(); }
function msg(t, s = '', c = '#fff') { $('mt').textContent = t; $('ms').textContent = s; $('mt').style.color = c; $('msg').classList.remove('pop'); void $('msg').offsetWidth; $('msg').classList.add('pop'); }
function enter(stage) { closeBoard(); closeDemo(); SFX.init(); SFX.music(stage); hideTip(); window.focus(); screen = 'fight'; myPause = otherPause = false; $('menu').hidden = $('end').hidden = true; $('end').className = ''; $('hud').hidden = false; if (document.activeElement) document.activeElement.blur(); }
function startMatch() {
  if (Net.role === 'host') { Net.regroup(); if (!hostNet() || !Net.ready) { menu(); return note('친구가 준비완료를 누르면 시작할 수 있습니다.'); } matchId = Math.floor(Date.now() / 1000) % 1e8; } wins = [0, 0, 0, 0]; rn = 1; enter(cfg.stage); round();
}
$('go').onclick = () => { if (guest()) { SFX.init(); SFX.ui(); return Net.setReady(!Net.ready, cfg.builds[0]); } startMatch(); };
// 어느 모드든 먼저 두 라운드를 이겨야 끝난다. 무승부는 세지 않고 다시 싸운다
const NEED = 2, sides = () => G.cfg.teams ? 2 : G.cfg.n, stars = t => '★'.repeat(Math.min(NEED, wins[t])) + '☆'.repeat(Math.max(0, NEED - wins[t]));
const lastRound = () => wins.slice(0, sides()).every(w => w === NEED - 1), drawWins = () => hud.forEach((h, i) => { h.d.querySelector('.win').textContent = stars(G.fighters[i].team); });
// 라운드 문구. 친구 화면에도 같은 신호를 보내고, 문장은 각자 자기 기준으로 만든다
function say(k, a, b) {
  if (hostNet() && Net.match) Net.push('M', k, a === undefined ? 0 : a, b === undefined ? 0 : b);
  if (k === 'R') msg(lastRound() ? '마지막 라운드' : `라운드 ${a}`, STAGES[G.cfg.stage].name + ': ' + STAGES[G.cfg.stage].note); else if (k === 'F') msg('싸워!', '', '#ffd23c'); else if (k === 'C') msg(''); else if (k === 'E') { if (guest() && b >= 0) wins[b]++; drawWins(); msg(['K.O.', '장외!', '시간 종료'][a] || 'K.O.', b < 0 ? '무승부' : `${who(b)} 라운드 승리`, '#ff6a4d'); }
}
function guestRound(c, r, w) { stopTimers(); if (r === 1 || screen !== 'fight') enter(c.stage); else { $('end').hidden = true; $('hud').hidden = false; } rn = r; wins = w; $('msg').style.opacity = 1; G.paused = false; G.round(c); buildHud(); layout(); }
function round() {
  stopTimers(); $("msg").style.opacity = 1; $("end").hidden = true; G.paused = false; const net = hostNet(), c = { n: count(), teams: cfg.mode === '2', stage: cfg.stage, level: cfg.level, two: !net && cfg.two && !touch(), net: net ? 1 : 0, hum: net ? Net.hum() : undefined, me: 0, builds: builds().map(b => ({ ...b })) }; G.round(c); if (net) Net.round(c, rn, wins, matchId); buildHud(); layout();
  say('R', rn); SFX.bell(); later(() => { say('F'); G.live = true; SFX.bell(); }, 1500); later(() => say('C'), 2200);
}
function buildHud() {
  const F = G.fighters, teams = G.cfg.teams; $('L').innerHTML = $('R').innerHTML = ''; hud = F.map((f, i) => { const d = document.createElement('div'); d.className = 'f'; d.style.cssText = `--c:${TEAM[i]};--t:${INK[i]}`; d.innerHTML = `<div class="nm"><em>${label(i)}</em><s>${f.name} ${f.s.W}g</s><span class="win">${stars(f.team)}</span></div><div class="hp"><i></i><i></i></div><div class="lm"><i>팔</i><i>팔</i><i>발</i><i>발</i></div>`; $(teams ? (i < 2 ? 'L' : 'R') : i % 2 ? 'R' : 'L').append(d); return { d, hp: d.querySelectorAll('.hp i'), lm: d.querySelectorAll('.lm i'), k: '' }; });
}
const label = i => { const c = G.cfg, m = c.me || 0; return i === m ? '나' : c.net && c.hum.includes(i) ? pal(i, c.hum.length > 2) : i === 1 && c.two ? '2P' : 'CPU' + (c.n > 2 ? ' ' + (i + 1) : ''); };
let tt = -1, ct;
function drawHud() { if (G.mode !== 'fight') return; const t = Math.max(0, Math.ceil(G.time)); if (t !== tt) { tt = t; $('time').textContent = t; $('time').style.color = t <= 10 ? '#ff7a5c' : '#fff'; } G.fighters.forEach((f, i) => { const h = hud[i]; if (!h) return; h.hp[0].style.setProperty('--v', f.ghost / f.max); h.hp[1].style.setProperty('--v', Math.max(0, f.hp) / f.max); const k = f.limbs.map(l => l.st).join('') + f.alive; if (k !== h.k) { h.k = k; h.lm.forEach((e, j) => e.className = ['', 'b', 'x'][f.limbs[j].st]); h.d.classList.toggle('dead', !f.alive); } }); }
const who = team => G.cfg.teams ? (team !== (G.cfg.me || 0) >> 1 ? '상대 팀' : '우리 팀') : label(team);
const toast = t => { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(e.t); e.t = setTimeout(() => e.hidden = true, 1500); }, combo = n => { const e = $('combo'); e.textContent = n + '연타!'; e.hidden = false; clearTimeout(ct); ct = setTimeout(() => e.hidden = true, 900); };
function setupGame() {
  G.on.toast = (t, f) => { const net = G.cfg && G.cfg.net; if (net && (!f || f.pad)) Net.push('t', t, f ? f.pad : -1); if (!net || !f || f.pad === 0) toast(t); };
  G.on.demo = n => { if (dk) [...$('dk').children].forEach((e, i) => e.classList.toggle('on', dk === 'D' ? n > 0 : i < n)); };
  G.on.combo = f => { if (!f.human || G.mode !== 'fight') return; if (G.cfg.net && f.pad) Net.push('c', f.combo, f.pad); else combo(f.combo); };
  G.on.end = (team, why) => {
    stopTimers(); if (team >= 0) wins[team]++; say('E', ['K.O.', '장외!', '시간 종료'].indexOf(why), team); later(() => G.slow = 1, 1500); const done = team >= 0 && wins[team] >= NEED ;
    later(() => { if (!done) { rn++; return round(); } say('C'); const w = wins.indexOf(Math.max(...wins)); if (hostNet()) Net.end(w); showWin(w); }, 3300);
  };
}
// 이기든 지든 "승리". 이긴 파이터가 가운데서 방방 뛴다
// 마지막 라운드에 체력이 많이 남은 순서로 10명만 남긴다. 같으면 남은 시간이 긴 쪽이 위
const order = (a, b) => b.s - a.s || (b.t || 0) - (a.t || 0), LB = 'zakken-lb', cut8 = v => [...String(v).replace(/\s+/g, ' ').trim()].slice(0, 8).join(''); let lbMem = [], lbName = '';
// 공용 순위: Firebase 실시간 데이터베이스의 lb/0~9 열 칸. 새 기록은 가장 낮은 칸을 덮어쓰므로 11위부터는 저절로 지워진다
const db = () => String(window.ZAKKEN_DB || '').replace(/\/+$/, ''), okRow = r => r && typeof r.n === 'string' && r.n && r.s > 0 && r.s <= 100 && BY[r.b]; let lbOff = false;
async function call(path, opt = {}) { const c = new AbortController(), t = setTimeout(() => c.abort(), 6000); try { return await fetch(db() + path, { ...opt, signal: c.signal, cache: 'no-store' }); } finally { clearTimeout(t); } }
async function slots() { const r = await call('/lb.json'); if (!r.ok) throw Error('db ' + r.status); const v = await r.json() || {}; return [...Array(10)].map((_, i) => v[i] || null); }
const tidy = a => a.filter(okRow).map(r => ({ n: cut8(r.n), b: r.b, s: r.s, t: r.t || 0 })).sort(order).slice(0, 10);
async function board() {
  if (!db()) { try { const a = JSON.parse(localStorage.getItem(LB)); if (Array.isArray(a)) lbMem = tidy(a); } catch (e) {} return lbMem; }
  try { lbMem = tidy(await slots()); lbOff = false; } catch (e) { lbOff = true; } return lbMem;
}
// 저장 결과: 'ok' 저장됨, 'low' 그사이 10위 밖으로 밀림. 연결이 안 되면 오류를 던진다
async function record(r) {
  if (!db()) { lbMem = tidy([...await board(), r]); try { localStorage.setItem(LB, JSON.stringify(lbMem)); } catch (e) {} return 'ok'; }
  for (let k = 0; k < 4; k++) {
    const a = await slots(); let i = a.findIndex(x => !x); if (i < 0) { i = 0; a.forEach((x, j) => { if (order(x, a[i]) > 0) i = j; }); if (order(r, a[i]) >= 0) return 'low'; }
    const p = await call(`/lb/${i}.json`, { method: 'PUT', body: JSON.stringify({ n: r.n, b: r.b, s: r.s, t: r.t }) }); if (p.ok) return 'ok'; if (p.status !== 401 && p.status !== 403) throw Error('db ' + p.status); // 그 칸을 남이 먼저 채웠으면 다시 고른다
  }
  throw Error('규칙에서 거절됨');
}
function myScore(team) {
  const c = G.cfg, on = i => (c.teams ? i >> 1 : i) === team, i = [c.me || 0, c.two && !c.net ? 1 : -1].find(i => i >= 0 && on(i)); if (i === undefined) return null;
  const f = G.fighters[i], hp = f && f.alive ? Math.max(1, Math.round(f.hp / f.max * 100)) : 0; return hp ? { n: '', b: c.builds[i].body, s: Math.min(100, hp), t: Math.max(0, Math.round(G.time)) } : null;
}
// 공용 순위가 생기기 전에 이 기기에만 저장된 기록. 누르면 모두의 순위에 올린다
const localRows = () => { try { const a = JSON.parse(localStorage.getItem(LB)); return Array.isArray(a) ? tidy(a) : []; } catch (e) { return []; } };
$('lbu').onclick = async () => {
  const b = $('lbu'), a = localRows(); if (b.disabled || !a.length) return; b.disabled = true; b.textContent = '올리는 중'; let last = a[0], err = '';
  while (a.length) { try { await record(a[0]); } catch (e) { err = e.message; break; } a.shift(); try { a.length ? localStorage.setItem(LB, JSON.stringify(a)) : localStorage.removeItem(LB); } catch (e) {} }
  b.disabled = false; await openBoard(last); if (err) b.textContent = `올리지 못했습니다 (${err}). 다시 시도`;
};
// Claude 링크처럼 바깥 연결이 막힌 곳에서는 깃헙 페이지로 안내한다
function toSite(e) { e.textContent = '모두의 순위는 '; const a = document.createElement('a'); a.href = SITE; a.target = '_blank'; a.rel = 'noopener'; a.style.color = 'inherit'; a.textContent = '깃헙 페이지'; e.append(a, '에서 볼 수 있습니다.'); }
function drawBoard(hit, wait) {
  const o = $('lbl'), a = lbMem, me = hit ? a.map(r => r.n === hit.n && r.s === hit.s && r.t === hit.t).lastIndexOf(true) : -1; o.innerHTML = ''; { const n = db() && !lbOff && !wait ? localRows() : []; $('lbu').hidden = !n.length; $('lbu').textContent = `이 기기에만 있는 기록 ${n.length}개 올리기 (${n.map(r => r.n).join(', ')})`; } $('lbe').hidden = a.length > 0 && !lbOff; $('lbe').textContent = wait ? '순위를 불러오는 중입니다.' : lbOff ? '순위 저장소에 연결하지 못했습니다. 잠시 뒤 다시 열어 주세요.' : '아직 기록이 없습니다. 이기고 첫 이름을 남기세요!'; if (lbOff && !wait && !ON_SITE) toSite($('lbe')); $('lbw').textContent = db() ? '이름은 게임을 하는 모두에게 보입니다.' : '기록은 이 기기에 저장됩니다.';
  a.forEach((r, i) => { const l = document.createElement('li'); if (i === me) l.className = 'me'; for (const t of [i + 1, r.n, BY[r.b].name, r.s + '%']) { const e = document.createElement('span'); if (t === r.n) e.dataset.raw = ''; e.textContent = t; l.append(e); } o.append(l); });
}
async function openBoard(hit) { drawBoard(hit, !lbMem.length && !lbOff); $('lb').hidden = false; $('lbx').focus(); await board(); if (!$('lb').hidden) drawBoard(hit); }
const closeBoard = () => { $('lb').hidden = true; };
$('lbx').onclick = closeBoard; $('lb').onclick = e => { if (e.target === $('lb')) closeBoard(); }; $('lbBtn').onclick = () => { SFX.init(); SFX.ui(); hideTip(); openBoard(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('lb').hidden) { e.stopImmediatePropagation(); closeBoard(); } }, true);
// 승리 화면의 점수와 이름 칸
async function scoreForm(r) {
  const e = $('es'), p = document.createElement('b'); e.hidden = false; p.textContent = `남은 체력 ${r.s}%`; e.append(p); const a = await board(); if (!p.isConnected) return; if (lbOff) { if (ON_SITE) p.textContent = `남은 체력 ${r.s}%. 순위 저장소에 연결하지 못했습니다`; else toSite(p); return; }
  const rank = a.filter(x => order(x, r) <= 0).length + 1; p.textContent = `남은 체력 ${r.s}%` + (rank <= 10 ? `, ${rank}위!` : `. 10위는 ${a[9].s}%`); if (rank > 10) return;
  const f = document.createElement('form'), i = document.createElement('input'), b = document.createElement('button'); i.placeholder = '이름 (8자까지)'; i.setAttribute('aria-label', '순위표에 남길 이름, 8자까지'); i.autocomplete = 'off'; i.enterKeyHint = 'done'; try { lbName = lbName || localStorage.getItem('zakken-name') || ''; } catch (x) {} i.value = cut8(lbName);
  const fit = () => { if ([...i.value].length > 8) i.value = [...i.value].slice(0, 8).join(''); }; i.addEventListener('input', x => { if (!x.isComposing) fit(); }); i.addEventListener('compositionend', fit); b.textContent = '이름 남기기'; f.append(i, b); e.append(f);
  f.onsubmit = async x => {
    x.preventDefault(); const n = cut8(i.value); if (!n) return i.focus(); if (b.disabled) return; lbName = r.n = n; try { localStorage.setItem('zakken-name', n); } catch (y) {} b.disabled = true; b.textContent = '저장 중'; let k = '', why = ''; try { k = await record(r); } catch (y) { why = y.message; }
    if (!f.isConnected) return; if (!k) { b.disabled = false; b.textContent = '다시 시도'; p.textContent = `저장하지 못했습니다 (${why})`; return; } f.remove(); p.textContent = `남은 체력 ${r.s}%, 이름을 남겼습니다`; if (k === 'low') { p.textContent = '그사이 10위 밖으로 밀렸습니다'; return openBoard(); } SFX.bell(); openBoard(r);
  };
}
function showWin(team) {
  const score = myScore(team);
  stopTimers(); msg(''); $('hud').hidden = true; $('toast').hidden = $('combo').hidden = true; G.paused = false; const c = G.cfg, L = c.teams ? [team * 2, team * 2 + 1] : [team], F = L.map(i => ({ build: c.builds[i], slot: i })); G.victory(F); layout(); SFX.music('win'); const b = c.builds[L[0]];
  dialog('승리', c.teams ? `${who(team)}: ${F.map(f => BY[f.build.body].name).join(', ')}` : `${label(team)}: ${BY[b.body].name} + ${BY[b.arm].name} 팔 + ${BY[b.leg].name} 다리, ${weigh(b)}g` + (c.guest ? '. 친구가 다시 싸우기를 누르면 이어집니다.' : ''), c.guest ? [['조립대로', menu]] : [['다시 싸우기', startMatch], ['조립대로', menu]]); $('end').className = 'win'; if (score) scoreForm(score);
}
function dialog(t, p, bs) { $('et').textContent = t; $('ep').textContent = p; $('eb').innerHTML = $('es').innerHTML = ''; $('es').hidden = true; closeBoard(); bs.forEach(([l, f]) => { const b = document.createElement('button'); b.textContent = l; b.onclick = f; $('eb').append(b); }); $('end').hidden = false; }
const paused = () => screen === 'fight' && myPause;
// 일시정지: 친구 대전에서는 둘 중 한 사람만 멈춰도 같이 멈춘다
function applyPause() {
  if (screen !== 'fight' || G.mode !== 'fight') return; const on = myPause || otherPause, was = G.paused; G.paused = on; $("msg").style.opacity = on ? 0 : 1; if (on !== was) { clear(); SFX.music(on ? false : G.cfg.stage); } if (!on) { $('end').hidden = true; $('end').className = ''; if (was) window.focus(); return; } $('end').className = 'pause';
  if (!myPause) return dialog('일시정지', '친구가 잠시 멈췄습니다.', [['기다리지 않고 돌아가기', menu]]);
  const it = [['계속하기', resume], ['소리 ' + (SFX.on ? '끄기' : '켜기'), () => { SFX.toggle(); applyPause(); }], ['돌아가기 (조립 화면)', menu]]; if (!G.cfg.guest) it.splice(1, 0, ['처음부터 다시', startMatch]); dialog('일시정지', 'Esc를 누르면 바로 이어서 싸웁니다.', it);
}
function resume() { myPause = false; applyPause(); if (G.cfg.net) Net.pause(false); }
function pause() { if (screen !== 'fight' || G.mode !== 'fight' || myPause) return; myPause = true; applyPause(); if (G.cfg.net) Net.pause(true); }
$('menuBtn').onclick = pause;
const note = t => { const e = $('note'); e.textContent = t; e.hidden = false; clearTimeout(e.t); e.t = setTimeout(() => e.hidden = true, 4500); };
function drawNet() {
  drawInvite(); const e = $('net'), r = Net.role, B = (t, f, c = '') => { const b = document.createElement('button'); b.textContent = t; b.className = c; b.onclick = () => { SFX.init(); SFX.ui(); f(); }; return b; }, P = t => { const p = document.createElement('p'); p.textContent = t; return p; }; e.innerHTML = ''; $('menu').className = (r === 'guest' ? 'guest' : r ? 'host' : '') + (dk ? ' demo' : '');
  const go = $('go'); go.disabled = r === 'host' && !(hostNet() && Net.ready); go.textContent = r === 'guest' ? (Net.ready ? '준비 취소' : '준비완료') : r === 'host' ? (hostNet() ? (Net.ready ? '싸우기' : '친구가 조립하는 중') : '친구를 기다리는 중') : '싸우기';
  if (r === 'guest') { e.append(P(!Net.linked ? '친구에게 연결하는 중입니다.' : Net.ready ? '준비됐습니다. 친구가 싸우기를 누르면 바로 시작합니다.' : '친구 방에 들어왔습니다. 조립을 마치고 준비완료를 누르세요.' + (Net.sel ? ` 장소: ${STAGES[Net.sel].name}` : '')), B('나가기', () => Net.leave())); return; }
  if (r === 'host') {
    const n = Net.count(); if (n) e.append(P(`친구 ${n}/3명 참가, ${Net.readyCount()}명 준비 완료`)); if (n > 2) { e.append(B('초대 끝내기', () => Net.leave())); return; }
    const i = document.createElement('input'); i.readOnly = true; i.value = Net.link; i.setAttribute('aria-label', '초대 링크'); i.onfocus = () => i.select(); const d = document.createElement('div'); d.append(i, B(copied ? '복사됨!' : '링크 복사', copy, copied ? 'hot ok' : 'hot')); e.append(d); if (!n) { const o = document.createElement('ol'); for (const t of ['링크를 친구에게 보내세요. 셋까지 들어올 수 있고, 로그인은 필요 없습니다.', '친구가 열고 참가하기를 누를 때까지 이 화면을 켜 두세요.']) { const l = document.createElement('li'); l.textContent = t; o.append(l); } e.append(o); } e.append(B(n ? '초대 끝내기' : '초대 취소', () => Net.leave())); return;
  }
  if (!ON_SITE) return e.append(P('친구 대전은 깃헙 페이지에서 열립니다.'));
  if (Net.invites.length) { e.append(P('친구가 대전에 초대했습니다!')); Net.invites.slice(0, 3).forEach((id, n) => e.append(B(Net.invites.length > 1 ? `${n + 1}번 방 참가` : '참가하기', () => { hideTip(); slot = 0; Net.join(id, cfg.builds[0]); show(); draw(); }, 'hot'))); }
}
// 아티팩트에서 친구 초대를 누르고 넘어온 경우: 조립을 이어받고 바로 방을 연다
function fromArtifact() { const m = /^#host=([a-z]+)\.([a-z]+)\.([a-z]+)$/.exec(location.hash); if (!m || !ON_SITE) return; history.replaceState(null, '', location.pathname); const b = Net.okBuild({ body: m[1], arm: m[2], leg: m[3] }); if (b) cfg.builds[0] = b; show(); Net.invite(); }
let copied = 0;
function copy() {
  const ok = () => { clearTimeout(copied); copied = setTimeout(() => { copied = 0; if (screen === 'menu') drawNet(); }, 1800); drawNet(); note('복사됨!'); }, no = () => { const i = $('net').querySelector('input'); let d = false; if (i) { i.focus(); i.select(); try { d = document.execCommand('copy'); } catch (e) {} } d ? ok() : note('링크를 길게 누르거나 Ctrl+C로 복사해 주세요.'); };
  try { navigator.clipboard.writeText(Net.link).then(ok, no); } catch (e) { no(); }
}
// 왼쪽 화면 하단의 친구 초대 단추. 방이 열려 있으면 링크를 다시 복사한다. Claude 링크에서는 깃헙 페이지로 넘어간다
function drawInvite() { const b = $('ivBtn'); if (!ON_SITE) { b.href = SITE + '#host=' + Object.values(cfg.builds[0]).join('.'); return; } b.textContent = copied ? '복사됨!' : '친구 초대'; b.disabled = guest() || Net.role === 'host' && Net.count() > 2; }
if (ON_SITE) $('ivBtn').onclick = () => { SFX.init(); SFX.ui(); hideTip(); if (Net.role !== 'host') { Net.invite(); draw(); } $('body').scrollTop = 0; copy(); };
else { const a = document.createElement('a'); a.id = 'ivBtn'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = '친구 초대'; $('ivBtn').replaceWith(a); }
const HOOK = {
  changed() { if (screen === 'menu') { if (slot && Net.role && !dk) show(); draw(); } }, joined() { if (Net.count() > 1 && cfg.mode === '1') { cfg.mode = '4'; Net.select(cfg.stage); } if (screen === 'menu') SFX.bell(); note('친구가 들어왔습니다!'); }, stage: () => cfg.stage, mode: () => cfg.mode, wins: () => [...wins], myPause: () => myPause, paused: () => myPause || otherPause, toast, combo, say, guestRound,
  takeover(i, t) { const c = G.cfg, f = G.mode === 'fight' && G.fighters[i]; c.hum = c.hum.filter(x => x !== i); if (f) { f.human = false; f.ai = new AI(f, c.level); buildHud(); } Net.remask(); Net.push('t', t, -1); toast(t); }, hum(h) { if (!G.cfg) return; G.cfg.hum = h; if (G.mode === 'fight') buildHud(); },
  notice(t, inMatch) { if (inMatch && screen === 'fight') menu(); else if (screen === 'fight' && G.cfg.net) menu(); draw(); note(t); }, friendLeft() { menu(); note('친구가 조립대로 돌아갔습니다.'); }, back() { if (screen === 'fight') menu(); }, guestEnd(t, w) { wins = w; showWin(t); }, pause(v) { if (v !== otherPause) { otherPause = v; applyPause(); } },
};

// ---------- 입력 (e.code 를 써서 한글 입력 상태에서도 동작) ----------
const held = {}, K1 = { Space: 'jump', KeyE: 'grab', KeyJ: 'punch', KeyK: 'kick' }, K2 = { Comma: 'punch', Period: 'kick', Slash: 'jump', Semicolon: 'grab', Numpad1: 'punch', Numpad2: 'kick', Numpad0: 'jump', Numpad3: 'grab' };
// 펀치와 킥은 누름(H)과 눌린 순간(D)을 따로 넘겨서 기 모으기를 구분한다
const press = (i, k, on) => { const o = G.input[i]; if (k === 'punch' || k === 'kick') { o[k + 'H'] = on; if (on) o[k + 'D'] = 1; } else if (on) o[k] = 1; };
const clear = () => { for (const k in held) held[k] = 0; for (const o of G.cfg && G.cfg.net ? [G.input[0]] : G.input) o.punchH = o.kickH = o.guard = 0; axes(); };
function axes() { const a = G.input[0], b = G.input[1], net = G.cfg && G.cfg.net, two = G.cfg && G.cfg.two && !net, h = k => held[k] ? 1 : 0; const solo = two ? () => 0 : h; a.x = h('KeyD') - h('KeyA') + solo('ArrowRight') - solo('ArrowLeft'); const du = G.duel; a.z = du ? 0 : h('KeyS') - h('KeyW') + solo('ArrowDown') - solo('ArrowUp'); a.duck = du ? h('KeyS') || solo('ArrowDown') : 0; a.guard = h('ShiftLeft') || h('ShiftRight'); if (net) return; b.x = h('ArrowRight') - h('ArrowLeft'); b.z = du ? 0 : h('ArrowDown') - h('ArrowUp'); b.duck = du ? h('ArrowDown') : 0; b.guard = h('Quote') || h('Numpad5'); }
addEventListener('keydown', e => { if (screen !== 'fight' || e.target.tagName === 'INPUT') return; if (e.code === 'Escape' || e.key === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (e.repeat) return; return paused() ? resume() : pause(); } if (!$('end').hidden) return; if (/^(Arrow|Space|Slash|Quote|Key[WASDE]|Numpad)/.test(e.code) && !e.ctrlKey && !e.metaKey) e.preventDefault(); if (e.repeat) return; held[e.code] = 1; axes(); if (G.duel && e.code === 'KeyW') press(0, 'jump', 1); if (G.duel && e.code === 'ArrowUp') press(G.cfg.two && !G.cfg.net ? 1 : 0, 'jump', 1); if (K1[e.code]) press(0, K1[e.code], 1); if (G.cfg.two && !G.cfg.net && K2[e.code]) press(1, K2[e.code], 1); });
addEventListener('keyup', e => { held[e.code] = 0; if (!G) return; axes(); if (K1[e.code]) press(0, K1[e.code], 0); if (K2[e.code] && !(G.cfg && G.cfg.net)) press(1, K2[e.code], 0); }); addEventListener('blur', () => { if (G && G.stage) { clear(); pause(); } }); document.addEventListener('visibilitychange', () => document.hidden && G && pause());
const touch = () => document.body.classList.contains('touch');
$('c').addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.classList.add('touch'); });
$('c').addEventListener('mousedown', e => { window.focus(); if (screen === 'fight' && !touch() && e.button !== 1) press(0, e.button ? 'kick' : 'punch', 1); });
addEventListener('mouseup', e => { if (G && screen === 'fight' && !touch() && e.button !== 1) press(0, e.button ? 'kick' : 'punch', 0); });
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => SFX.init(), { capture: true }); // 첫 입력에서 소리를 켠다 (브라우저 규칙)
addEventListener('contextmenu', e => e.preventDefault());
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch'); addEventListener('touchstart', () => document.body.classList.add('touch'), { passive: true, once: true });
$('btns').innerHTML = [['punch', '펀치', 68, 116, '#ff4b2b'], ['kick', '킥', 134, 60, '#1f6fe5'], ['jump', '점프', 64, 40, '#19955b'], ['grab', '잡기', 136, -12, '#b87400'], ['guard', '막기', 0, 90, '#59617a']].map(([k, t, x, y, c]) => `<button data-b="${k}" style="left:${x}px;top:${y}px;--b:${c}">${t}</button>`).join('');
$('btns').querySelectorAll('button').forEach(b => { const k = b.dataset.b; b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} b.classList.add('on'); k === 'guard' ? G.input[0].guard = 1 : press(0, k, 1); }); for (const u of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(u, () => { b.classList.remove('on'); k === 'guard' ? G.input[0].guard = 0 : press(0, k, 0); }); });
{ const s = $('stick'), n = s.firstElementChild; let id = null, wasUp = false; const mv = e => { if (e.pointerId !== id) return; const r = s.getBoundingClientRect(), R = r.width / 2 - 14; let x = (e.clientX - r.left - r.width / 2) / R, y = (e.clientY - r.top - r.height / 2) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } n.style.transform = `translate(${x * R}px,${y * R}px)`; const o = G.input[0], up = y < -.55; o.x = l < .18 ? 0 : x; o.z = l < .18 || G.duel ? 0 : y; o.duck = G.duel && y > .55 ? 1 : 0; if (G.duel && up && !wasUp) press(0, 'jump', 1); wasUp = up; }; s.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; try { s.setPointerCapture(id); } catch (x) {} mv(e); }); s.addEventListener('pointermove', mv); for (const u of ['pointerup', 'pointercancel']) s.addEventListener(u, e => { if (e.pointerId !== id) return; id = null; n.style.transform = ''; G.input[0].x = G.input[0].z = G.input[0].duck = 0; wasUp = false; }); }

async function boot(state) {
  load(state && state.cfg); if (!window.THREE) { $('loadp').textContent = '3D 엔진을 불러오지 못했습니다. 인터넷 연결을 확인하고 새로고침해 주세요.'; return; }
  try { await Promise.race([Promise.all([document.fonts.load('40px "Black Han Sans"', '힘센전지톡톡오늘의수업격투국어사전잡권' + WORD_CHARS), document.fonts.load('40px "Yuji Boku"', '雜拳')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  try { G = window.game = new Game($('c')); } catch (e) { $('loadp').textContent = '이 브라우저에서는 WebGL(3D 그래픽)을 쓸 수 없어 게임을 실행할 수 없습니다.'; return; }
  $('loadp').textContent = '테이프 자르는 중'; await new Promise(r => setTimeout(r, 30)); setupGame(); G.r.shadowMap.autoUpdate = true; shots(); G.r.shadowMap.autoUpdate = false; applyGfx(); $('load').remove(); menu(); Net.init(G, HOOK); fromArtifact(); draw(); addEventListener('resize', layout); let last = performance.now(); const loop = n => { requestAnimationFrame(loop); const raw = (n - last) / 1000, d = Math.min(.25, raw); last = n; G.tune(raw); if (!G.paused) runTimers(d); G.update(d); Net.tick(d); if (screen === 'fight') drawHud(); }; requestAnimationFrame(loop);
}
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ cfg })); if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
}
