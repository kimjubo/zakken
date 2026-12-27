// 소리(합성음)와 종이 조각, 만화 글자 효과
const SFX = (() => {
  let ac, out, mus, hits, bus, nb, on = true, timer, next = 0;
  try { on = localStorage.getItem('junk-mute') !== '1'; } catch (e) {}
  function init() {
    if (ac) { ac.resume && ac.resume().catch(() => {}); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = on ? .55 : 0; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); bus = out;
    // 타격음은 음악과 따로 눌러서 그 뒤에 1.4배로 키운다. 같이 누르면 키운 만큼 다시 줄어든다
    hits = ac.createGain(); hits.gain.value = out.gain.value; const hc = ac.createDynamicsCompressor(), up = ac.createGain(); up.gain.value = HIT; hits.connect(hc); hc.connect(up); up.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .32; mus.connect(out);
    nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; if (now) music(now);
  }
  function tone(f, t, vol, type = 'sine', f2 = f, at = ac.currentTime, dst = bus) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), at + t); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + t); o.connect(g); g.connect(dst); o.start(at); o.stop(at + t + .02); }
  function noise(t, vol, f, q = 1, type = 'bandpass', at = ac.currentTime, dst = bus) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + t); s.connect(b); b.connect(g); g.connect(dst); s.start(at, Math.random() * .5); s.stop(at + t); }
  const HIT = 1.4, loud = f => (...a) => { bus = hits; try { f(...a); } finally { bus = out; } };
  const mats = {
    paper: v => { noise(.13, v * .9, 2600, .7); noise(.07, v * .6, 900, .8); }, metal: v => { for (const f of [820, 1370, 2210]) tone(f * rnd(.93, 1.07), .3, v * .16, 'triangle'); noise(.05, v * .5, 4200, 1); },
    plastic: v => { tone(rnd(330, 420), .09, v * .4, 'square', 160); noise(.05, v * .5, 1900, 1); }, rubber: v => { tone(520, .16, v * .3, 'sawtooth', 1250); tone(1250, .2, v * .16, 'sawtooth', 480, ac.currentTime + .13); },
    wood: v => { tone(rnd(420, 520), .08, v * .5, 'triangle', 230); noise(.04, v * .6, 1400, 2); }, stone: v => { tone(210, .06, v * .5, 'square', 90); noise(.06, v * .5, 700, 1); },
  };
  const S = {
    hit(m, v) { tone(150, .16, v * .9, 'sine', 45); mats[m](v); }, swing(v) { noise(.13, v * .3, 850, 1.2); }, block() { noise(.09, .5, 1200, 3); tone(240, .08, .35, 'square', 180); },
    snap() { noise(.05, 1, 3200, .8); tone(900, .07, .5, 'square', 130); noise(.2, .5, 1700, 1, 'bandpass', ac.currentTime + .05); }, crumple() { for (let i = 0; i < 5; i++) noise(.05, .5, rnd(1800, 4200), 1, 'bandpass', ac.currentTime + i * .035); },
    jump() { tone(260, .13, .2, 'triangle', 520); }, land(v) { tone(110, .1, v, 'sine', 50); noise(.05, v * .5, 500, 1); }, grab() { tone(600, .06, .22, 'triangle', 900); }, ui() { tone(720, .05, .16, 'triangle', 940); }, no() { tone(170, .14, .25, 'square', 120); },
    charge(u) { tone(180 + 420 * u, .13, .13 + .1 * u, 'sawtooth', 230 + 520 * u); }, full() { tone(880, .35, .3, 'triangle', 1760); tone(1320, .4, .18, 'sine', 2640); },
    key(n) { const f = 440 * Math.pow(2, (n - 69) / 12); tone(f, .7, .34, 'triangle'); tone(f * 2, .4, .1, 'sine'); },
    bell() { for (const f of [880, 1320, 1760]) tone(f, .8, .16); }, ko() { tone(90, .9, .9, 'sine', 32); noise(.6, .6, 500, .6); for (const f of [440, 587, 740]) tone(f, 1.2, .14, 'triangle'); },
  };
  for (const k of ['hit', 'block', 'snap']) S[k] = loud(S[k]);
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  // 대기실 음악: 150BPM 신디사이저 곡(자작). 드럼 + 16분 베이스 + 아르페지오 + 멜로디, 16마디 반복
  const ROOT = [40, 40, 36, 38, 40, 40, 43, 35], THIRD = [3, 3, 4, 4, 3, 3, 4, 3]; // Em Em C D Em Em G Bm
  const BASS = [0, 0, 12, 0, 0, 12, 0, 10, 0, 0, 12, 0, 7, 0, 10, 12], ARP = [0, 1, 2, 3, 2, 1, 3, 2];
  const LEAD = [[0,76,3],[3,79,3],[6,83,4],[10,81,2],[12,79,2],[14,78,2],[16,76,6],[22,74,2],[24,71,6],[32,72,3],[35,76,3],[38,79,4],[42,78,2],[44,76,2],[46,74,2],[48,78,6],[54,81,2],[56,78,6],[64,76,3],[67,79,3],[70,83,4],[74,86,2],[76,83,2],[78,81,2],[80,83,6],[86,79,2],[88,76,6],[96,79,3],[99,83,3],[102,86,4],[106,83,2],[108,81,2],[110,79,2],[112,78,4],[116,81,4],[120,83,8]];
  function lobby() {
    const st = 60 / 150 / 4, dry = ac.createGain(), lp = ac.createBiquadFilter(), pump = ac.createGain(), dl = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(); dry.connect(mus); lp.type = 'lowpass'; lp.Q.value = 9; lp.connect(pump); pump.connect(mus); dl.delayTime.value = st * 3; fb.gain.value = .36; wet.gain.value = .34; dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(mus);
    const saw = (n, at, len, vol, dst, det = 0, type = 'sawtooth') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = hz(n); o.detune.value = det; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .006); g.gain.setValueAtTime(vol, at + len * .6); g.gain.linearRampToValueAtTime(0, at + len); o.connect(g); g.connect(dst); o.start(at); o.stop(at + len + .02); };
    next = ac.currentTime + .1; let k = 0;
    const run = () => {
      if (next < ac.currentTime - .3) next = ac.currentTime + .05;
      while (next < ac.currentTime + 1.1) {
        const i = k % 16, bar = Math.floor(k / 16) % 16, c = bar % 8, r = ROOT[c], t = next, chord = [0, THIRD[c], 7, 12], full = bar >= 4;
        if (i % 4 === 0) { tone(150, .16, .95, 'sine', 42, t, dry); pump.gain.setValueAtTime(.3, t); pump.gain.linearRampToValueAtTime(1, t + st * 3); }
        if (i % 8 === 4) { noise(.14, .6, 1900, .7, 'bandpass', t, dry); noise(.05, .4, 5200, .7, 'highpass', t, dry); }
        noise(i % 4 === 2 ? .07 : .025, i % 4 === 2 ? .3 : .13, 8500, .8, 'highpass', t, dry);
        if (bar % 4 === 3 && i > 11) noise(.06, .3 + (i - 12) * .1, 1500 + i * 60, 1, 'bandpass', t, dry);
        lp.frequency.setValueAtTime(420 + 1500 * (.5 - .5 * Math.cos((k % 128) / 128 * 6.283)) + (i % 4 === 2 ? 700 : 0), t);
        saw(r + BASS[i], t, st * .92, .34, lp); saw(r - 12 + (BASS[i] > 9 ? 12 : 0), t, st * .92, .2, lp, 0, 'square');
        const a = r + 36 + chord[ARP[k % 8]]; saw(a, t, st * .7, .055, dry, 0, 'square'); saw(a, t, st * .7, .05, dl, 0, 'square');
        if (full && (i === 0 || i === 3 || i === 6 || i === 10)) for (const x of [0, 1, 2]) for (const d of [-11, 11]) saw(r + 24 + chord[x], t, st * 1.7, .06, pump, d);
        if (bar >= 8) for (const [p, n, l] of LEAD) if (p === k % 128) { for (const d of [-8, 8]) saw(n, t, l * st * .95, .1, dry, d); saw(n, t, l * st * .8, .09, dl); }
        next += st; k++;
      }
    };
    run(); timer = setInterval(run, 180);
  }
  const VOL = { lobby: .85, playground: .62, living: .62, school: .85, snack: .7, piano: .5, win: .8 };
  let now = null; function music(go) {
    now = go; clearInterval(timer); if (!ac) return; if (mus) { mus.disconnect(); mus = ac.createGain(); mus.gain.value = VOL[go] || .6; mus.connect(out); } if (!go) return; if (go === 'lobby') return lobby();
    const tr = TRACKS[go]({ ac, tone, noise, hz }, mus); let k = 0; next = ac.currentTime + .1; const run = () => { if (next < ac.currentTime - .3) next = ac.currentTime + .05; while (next < ac.currentTime + .9) { tr.step(k++, next); next += tr.st; } }; run(); timer = setInterval(run, 150);
  }
  const api = { init, music, get on() { return on; }, toggle() { on = !on; if (out) out.gain.value = hits.gain.value = on ? .55 : 0; try { localStorage.setItem('junk-mute', on ? '0' : '1'); } catch (e) {} return on; } };
  for (const k in S) api[k] = (...a) => { if (api.tap) api.tap(k, a); if (ac && on && ac.state === 'running') try { S[k](...a); } catch (e) {} };
  return api;
})();

const WORD_CHARS = '퍽빡쾅뻥쿵콰앙빠각따악명중박치기직위잉쾅뚝챙강뽀각막음구깃찌그덕휘청꺾어';
class FX {
  constructor(scene) {
    this.N = 260; this.i = 0; const geo = new T.PlaneGeometry(.17, .13); this.m = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .8 }), this.N); this.m.frustumCulled = false; this.m.castShadow = true;
    this.p = []; for (let i = 0; i < this.N; i++) { this.p.push({ p: V(0, -99, 0), v: V(), r: new T.Euler(), w: V(), t: 0, s: 1 }); this.m.setColorAt(i, new T.Color('#fff')); } scene.add(this.m); this.o = new T.Object3D();
    this.sprites = []; for (let i = 0; i < 16; i++) { const s = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false })); s.visible = false; s.renderOrder = 9; scene.add(s); this.sprites.push(s); }
    this.glow = ctex(128, 128, c => { const l = c.createRadialGradient(64, 64, 2, 64, 64, 63); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(.3, 'rgba(255,255,255,.55)'); l.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = l; c.fillRect(0, 0, 128, 128); });
    this.words = {}; this.star = ctex(256, 256, c => { const spk = (r1, r2, f) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, r = i % 2 ? r2 : r1 * (i % 4 ? .82 : 1); c.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.fill(); }; spk(126, 62, '#ff4b2b'); spk(100, 50, '#ffd23c'); spk(66, 34, '#fff'); });
  }
  gather(f, col) { const i = this.i = (this.i + 1) % this.N, q = this.p[i], a = rnd(6.28), r = rnd(1.2, 2.2), c = f.chargeAt(V()); q.p.set(c.x + Math.cos(a) * r, c.y + rnd(-.9, 1.3), c.z + Math.sin(a) * r); q.to = f; q.t = .42; q.s = rnd(.5, 1.1); q.w.set(rnd(-14, 14), rnd(-14, 14), 0); this.m.setColorAt(i, new T.Color(col)); this.m.instanceColor.needsUpdate = true; }
  scraps(at, colors, n, sp = 5) { if (this.tap) this.tap('s', [at, colors, n, sp]); for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % this.N, q = this.p[i]; q.to = null; q.p.copy(at); q.v.set(rnd(-1, 1), rnd(.2, 1.5), rnd(-1, 1)).multiplyScalar(sp * rnd(.4, 1)); q.w.set(rnd(-14, 14), rnd(-14, 14), rnd(-14, 14)); q.t = rnd(.9, 1.7); q.s = rnd(.6, 1.7); this.m.setColorAt(i, new T.Color(pick(colors))); } this.m.instanceColor.needsUpdate = true; }
  sprite(map, at, size, life, rise) { const s = this.sprites.shift(); this.sprites.push(s); s.material.map = map; s.material.needsUpdate = true; s.material.rotation = rnd(-.25, .25); s.position.copy(at); s.visible = true; s.userData = { t: 0, life, size, rise }; const a = map.image.width / map.image.height; s.userData.a = a; s.scale.set(.01, .01, 1); }
  burst(at, size) { if (this.tap) this.tap('b', [at, size]); this.sprite(this.star, at, size, .16, 0); }
  // 의성어: 테두리 글자를 왼쪽이나 오른쪽으로 20도 돌려서 띄운다
  word(w, at, size = 1.5, col = '#ffd23c') { if (this.tap) this.tap('w', [w, at, size, col]); w = tr(w); const m = this.words[w + col] || (this.words[w + col] = ctex([...w].reduce((a, c) => a + (c.charCodeAt(0) < 256 ? 78 : 112), 60), 170, (c, W, H) => { c.font = '112px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 26; c.strokeStyle = '#15151a'; c.strokeText(w, W / 2, H / 2 + 6); c.fillStyle = col; c.fillText(w, W / 2, H / 2 + 6); })); this.sprite(m, at.clone().add(V(rnd(-.4, .4), .7, 0)), size, .75, 1.3); this.sprites[this.sprites.length - 1].material.rotation = pick([-1, 1]) * Math.PI / 9; }
  update(dt, floor) {
    for (let i = 0; i < this.N; i++) { const q = this.p[i]; if (q.t <= 0) { if (q.t > -9) { q.t = -10; this.o.position.set(0, -99, 0); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); } continue; } q.t -= dt; if (q.to) { if (q.to.state !== 'charge') q.t = 0; else q.p.lerp(q.to.chargeAt(q.v), Math.min(1, dt * 9)); q.v.set(0, 0, 0); } else q.v.y -= 9 * dt; q.v.multiplyScalar(1 - 1.6 * dt); q.p.addScaledVector(q.v, dt); const f = floor(q.p.x, q.p.z) + .03; if (q.p.y < f && q.p.y > f - .6) { q.p.y = f; q.v.set(0, 0, 0); q.w.set(0, 0, 0); q.r.x = Math.PI / 2; } q.r.x += q.w.x * dt; q.r.y += q.w.y * dt; q.r.z += q.w.z * dt; this.o.position.copy(q.p); this.o.rotation.copy(q.r); this.o.scale.setScalar(q.s * Math.min(1, q.t * 3)); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); } this.m.instanceMatrix.needsUpdate = true;
    for (const s of this.sprites) if (s.visible) { const u = s.userData; u.t += dt; const k = u.t / u.life; if (k >= 1) { s.visible = false; continue; } const g = u.size * (k < .18 ? k / .18 * 1.25 : lerp(1.25, 1, Math.min(1, (k - .18) * 5))); s.scale.set(g * u.a, g, 1); s.position.y += u.rise * dt; s.material.opacity = k > .7 ? (1 - k) / .3 : 1; }
  }
}
