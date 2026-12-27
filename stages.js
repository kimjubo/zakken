// 스테이지: 놀이터 / 거실 / 교실 + 조립대. 각각 방해 요소가 하나씩 있다.
const noiseTex = (key, base, dots, rep, n = 9000, sz = 2) => tex(key, () => ctex(512, 512, (c, w, h) => {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { c.fillStyle = dots[i % dots.length]; c.globalAlpha = .35; c.fillRect(Math.random() * w, Math.random() * h, sz, sz); } c.globalAlpha = 1;
}, rep));
const woodTex = (key, a, b, planks, rep) => tex(key, () => ctex(512, 512, (c, w, h) => {
  const ph = h / planks;
  for (let i = 0; i < planks; i++) {
    c.fillStyle = i % 2 ? a : b; c.fillRect(0, i * ph, w, ph); c.strokeStyle = 'rgba(70,35,10,.16)'; c.lineWidth = 1.5;
    for (let k = 0; k < 90 / planks + 4; k++) { const y = i * ph + Math.random() * ph; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + rnd(-6, 6), w * .6, y + rnd(-6, 6), w, y); c.stroke(); }
    if (planks > 1) { c.fillStyle = 'rgba(50,25,5,.5)'; c.fillRect(0, i * ph, w, 2); c.fillRect((i * 197) % w, i * ph, 2, ph); }
  }
}, rep));
const flat = m => { m.castShadow = false; return m; };
const add = (g, ...a) => { g.add(...a); return a[0]; };
function skyDome(g, top, bot) {
  const t = ctex(16, 256, (c, w, h) => { const l = c.createLinearGradient(0, 0, 0, h); l.addColorStop(0, top); l.addColorStop(.52, bot); l.addColorStop(1, bot); c.fillStyle = l; c.fillRect(0, 0, w, h); });
  g.add(new T.Mesh(new T.SphereGeometry(95, 24, 16), new T.MeshBasicMaterial({ map: t, side: T.BackSide, fog: false })));
}
const roundBox = (w, h, d, r) => { // 쿠션용
  const g = new T.BoxGeometry(w, h, d, 14, 8, 10), p = g.attributes.position, v = V(), c = V();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(clamp(v.x, -w / 2 + r, w / 2 - r), clamp(v.y, -h / 2 + r, h / 2 - r), clamp(v.z, -d / 2 + r, d / 2 - r)); v.sub(c); if (v.lengthSq()) v.setLength(r); v.add(c); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
};

// 판: x, z 중심 / w, d 크기 / y 높이. 첫 번째가 바닥 판이고 나머지는 뛰어 올라간다
const slab = (g, p, col, top, tk) => { const t = tk || p.y; g.add(mesh(box(p.w, t, p.d), [col, col, top || col, col, col, col], p.x, p.y - t / 2, p.z)); };

// 지평선의 웜홀: 바닥과 하늘의 격자가 한 목으로 빨려 들어가는 80년대식 네온 곡면
function wormhole() {
  const C = 1.7, R = 62, H = C * Math.acosh(R / C), P = [], Z = C * Math.acosh(19 / C), n = 80; for (let i = 0; i <= n; i++) { const y = -H + 2 * H * i / n, r = C * Math.cosh(y / C), h = y + Z; P.push(new T.Vector2(r, y < 0 ? (h + Math.sqrt(h * h + .04)) / 2 : h)); } // 아래쪽은 r 19 바깥에서 평평한 바닥이 된다
  const m = new T.Mesh(new T.LatheGeometry(P, 96), new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, side: T.DoubleSide, blending: T.AdditiveBlending, extensions: { derivatives: true }, uniforms: { t: { value: 0 }, H: { value: H }, C: { value: C } },
    vertexShader: 'varying vec3 p;varying vec2 q;void main(){p=position;q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;varying vec2 q;uniform float t,H,C;
      float line(float x,float w){float f=fwidth(x);float d=abs(fract(x-.5)-.5);return (1.-smoothstep(f*w,f*(w+1.),d))*clamp(1.3-f*1.6,0.,1.)+.35*(1.-smoothstep(0.,f*w*4.,d))*clamp(1.-f*2.,0.,1.);}
      void main(){float y=q.y*2.-1.,r=length(p.xz);float s=y*H/C;
        float g=max(line(q.x*56.+s*.55,.9),line(s*4.5+t*.9,.9));
        float throat=exp(-abs(s)*.75);vec3 lo=vec3(.1,.85,1.),mi=vec3(1.,.18,.72),hi=vec3(.62,.25,1.);
        vec3 c=mix(mix(mi,lo,smoothstep(0.,.55,-y)),hi,smoothstep(0.,.6,y));
        float fade=y>0.?1.-smoothstep(.2,1.5,s):(1.-.45*smoothstep(8.,24.,r))*(1.-smoothstep(38.,58.,r))*(1.-smoothstep(3.,16.,-p.z));float a=(g*(.55+.9*throat)+throat*.22)*fade;
        gl_FragColor=vec4(c*a,a);}` })); m.frustumCulled = false; m.renderOrder = 2; // 앞면에 가린 뒤쪽 선이 비치지 않게, 색 없이 깊이만 먼저 그린다
  const d = new T.Mesh(m.geometry, new T.MeshBasicMaterial({ colorWrite: false, transparent: true, side: T.DoubleSide })); d.frustumCulled = false; d.renderOrder = 1; m.add(d); return m;
}
const PG = 1.6; // 놀이터 가로세로 배율
const STAGES = {
  bench: {
    name: '조립대', ax: 40, az: 40, sun: ['#fff4e2', 2.1, [6, 14, 9]], hemi: ['#dfe8ff', '#33508f', .75], fog: ['#1b45bd', 14, 46], junk: [],
    build(g, S) {
      const f = flat(mesh(new T.PlaneGeometry(160, 160), M('#2253d6', .9))); f.rotation.x = -Math.PI / 2; g.add(f);
      const put = (o, x, y, z, ry, rx = Math.PI / 2) => { o.position.set(x, y, z); o.rotation.set(rx, 0, ry); g.add(o); };
      const J = k => { const o = new T.Group(); JUNK[k].make(o); o.scale.setScalar(1.6); return o; };
      put(J('ruler'), -3.4, .06, -2.2, .7); put(J('brush'), 3.3, .12, -2.7, -.6); put(J('sharp'), -2.7, .26, 1.3, .4); put(J('eraser'), 2.6, .22, .9, -.9); put(J('key'), -4.6, .08, .6, 1.9);
      put(J('brick'), 4.3, .3, -.6, .5, 0); put(J('dice'), 1.9, .34, 2.1, .4, 0);
      const tp = buildBody('tape').g; tp.children.filter(c => c.type === 'Group').forEach(c => tp.remove(c)); tp.children.splice(-2); tp.scale.setScalar(1.5); put(tp, -5.6, .5, -4.5, 0);
      S.hole = wormhole(); S.hole.position.set(0, .012, -27); g.add(S.hole);
    },
    update(dt, S, game) { if (!game.calm) S.hole.material.uniforms.t.value += dt; },
  },
  playground: {
    name: '놀이터', note: '축구공이 굴러온다', plates: [{ x: 0, z: 0, w: 19.4, d: 12.4, y: 0 }, { x: -6.7, z: -3.3, w: 6, d: 5.8, y: .85 }, { x: 5.4, z: -3.6, w: 8.6, d: 5.2, y: .95 }, { x: 8, z: -4.5, w: 3.4, d: 3.4, y: 1.85 }].map(p => ({ x: p.x * PG, z: p.z * PG, w: p.w * PG, d: p.d * PG, y: p.y })), items: 11, half: 23, sun: ['#fff0d2', 2.5, [9, 16, 8]], hemi: ['#bfe3ff', '#b48a55', .7], fog: ['#c9ecff', 46, 105],
    junk: ['twig', 'stone', 'cap', 'shovel', 'acorn', 'marble'], big: ['log', 'rock', 'water'],
    build(g, S) {
      skyDome(g, '#2f95ea', '#d8f1ff');
      const grass = flat(mesh(new T.CircleGeometry(95, 40), M('#fff', 1, 0, noiseTex('grass', '#69b545', ['#4f9a33', '#86cf5c', '#5aa53b'], [26, 26])), 0, -.12, 0)); grass.rotation.x = -Math.PI / 2; g.add(grass);
      const sg = new T.PlaneGeometry(22 * PG, 15 * PG, 60, 42), p = sg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.random() * .07 - .05); sg.computeVertexNormals();
      const sand = flat(mesh(sg, M('#fff', 1, 0, noiseTex('sand', '#ecc583', ['#d3a65f', '#f8dda9', '#c4954f'], [5, 3], 16000)))); sand.rotation.x = -Math.PI / 2; g.add(sand);
      const wd = M('#fff', .85, 0, woodTex('log', '#b97b45', '#b97b45', 1, [3, 1]));
      for (const [l, x, z, r] of [[34.6, 0, -10.9, 0], [34.6, 0, 10.9, 0], [22, -16.5, 0, 1], [22, 16.5, 0, 1]]) { const m = mesh(cyl(.55, .55, l, 18), wd, x, .3, z); m.rotation.set(0, 0, Math.PI / 2); if (r) m.rotation.set(Math.PI / 2, 0, 0); g.add(m); }
      const PL = STAGES.playground.plates; { // 나무 데크, 고무 발판, 놀이 블록
        const p = PL[1], n = 9, u = p.d / n; for (let i = 0; i < n; i++) g.add(mesh(box(p.w, .16, u - .06), M(i % 2 ? '#d59a5c' : '#c78a4c', .85), p.x, p.y - .08, p.z - p.d / 2 + (i + .5) * u)); g.add(mesh(box(p.w - .3, p.y - .16, p.d - .3), M('#8a5a30', .95), p.x, (p.y - .16) / 2, p.z));
        slab(g, PL[2], M('#e2413a', .7), M('#fff', .85, 0, noiseTex('rub1', '#f05a45', ['#ff8a6a', '#c93a2c', '#ffd0a0'], [2, 1.2], 5000, 4))); slab(g, PL[3], M('#1f6fe5', .6), M('#fff', .8, 0, noiseTex('rub2', '#2f7ff0', ['#6fb0ff', '#1a58bf', '#bfe0ff'], [1, 1], 4000, 5)), .9); }
      // 미끄럼틀
      const sl = new T.Group(); sl.position.set(-17, 0, -15); sl.rotation.y = .5; g.add(sl);
      const red = M('#ff4b2b', .35), yel = M('#ffd21f', .35), blu = M('#1f6fe5', .35);
      const pts = [[0, 11, -4], [0, 10.6, -1.5], [0, 7.5, 2], [0, 4, 5.5], [0, 1.4, 8.4], [0, .9, 10.6]].map(a => V(...a)), cv = new T.CatmullRomCurve3(pts);
      const sh = new T.Shape(); sh.moveTo(-1.9, 1.1); sh.lineTo(-1.6, 1.1); sh.lineTo(-1.5, .1); sh.lineTo(1.5, .1); sh.lineTo(1.6, 1.1); sh.lineTo(1.9, 1.1); sh.lineTo(1.8, -.2); sh.lineTo(-1.8, -.2);
      const n = 30, W = 3.2, strip = new T.BufferGeometry(), vs = [], ix = []; const prof = [[-1, 1.1], [-.92, 0], [.92, 0], [1, 1.1]];
      for (let i = 0; i <= n; i++) { const c = cv.getPoint(i / n); prof.forEach(q => vs.push(q[0] * W / 2, c.y + q[1], c.z)); } for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k; ix.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }
      strip.setAttribute('position', new T.Float32BufferAttribute(vs, 3)); strip.setIndex(ix); strip.computeVertexNormals(); sl.add(mesh(strip, M('#ffd21f', .3, 0, null, { side: T.DoubleSide })));
      for (const x of [-1.9, 1.9]) for (const z of [-7.5, -3.6]) sl.add(mesh(cyl(.28, .28, 16, 12), red, x, 8, z)); sl.add(mesh(box(4.4, .4, 4.4), blu, 0, 10.6, -5.5));
      const roof = mesh(new T.ConeGeometry(4, 3, 4), red, 0, 17, -5.5); roof.rotation.y = .785; sl.add(roof); for (let i = 0; i < 7; i++) sl.add(mesh(box(3.6, .25, .4), blu, 0, 1.3 + i * 1.4, -8));
      // 그네
      const sw = new T.Group(); sw.position.set(14, 0, -20); g.add(sw); for (const s of [-1, 1]) for (const z of [-3, 3]) { const m = mesh(cyl(.25, .25, 15.4, 10), blu, s * 6.4, 7.4, z * .55); m.rotation.x = -z * .07; sw.add(m); }
      const bar = mesh(cyl(.27, .27, 13.6, 10), red, 0, 14.8, 0); bar.rotation.z = Math.PI / 2; sw.add(bar);
      S.swings = [-3, 3].map(x => { const s = new T.Group(); s.position.set(x, 14.8, 0); for (const k of [-1, 1]) s.add(mesh(cyl(.05, .05, 11.6, 5), M('#8b939c', .4, .7), k * 1.2, -5.8, 0)); s.add(mesh(box(3, .3, 1.3), yel, 0, -11.6, 0)); sw.add(s); return s; });
      // 나무와 구름
      for (const [x, z, s] of [[-30, -34, 1.3], [-14, -40, 1.6], [3, -36, 1.2], [22, -38, 1.7], [38, -30, 1.4], [-34, -8, 1.2], [33, -6, 1.3]]) { g.add(mesh(cyl(.9 * s, 1.2 * s, 9 * s, 9), M('#7b5333', 1), x, 4.5 * s, z)); for (let i = 0; i < 4; i++) g.add(mesh(new T.IcosahedronGeometry(rnd(3.4, 4.8) * s, 1), M(pick(['#4c9e3f', '#5cb04a', '#3f8c3a']), 1, 0, null, { flatShading: true }), x + rnd(-3, 3) * s, (10 + rnd(0, 4)) * s, z + rnd(-2, 2) * s)); }
      const cl = new T.MeshBasicMaterial({ color: '#fff', fog: false }); for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) { const m = new T.Mesh(new T.SphereGeometry(rnd(3, 5), 12, 8), cl); m.scale.y = .55; m.position.set(-60 + i * 20 + k * 4.5, 30 + (i % 3) * 6 + rnd(1.5), -72); g.add(m); }
      // 양동이
      const bk = mesh(cyl(1.5, 1.1, 2.4, 24, 1, true), M('#ff6fa3', .4, 0, null, { side: T.DoubleSide }), 11, 1.1, -13.4); g.add(bk); const cone = mesh(cyl(1, 1.4, 1.9, 20), M('#e0b46c', 1), -3.5, .9, -13.2); g.add(cone);
      // 굴러오는 축구공
      const bt = ctex(256, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#16171b'; for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { c.beginPath(); for (let a = 0; a < 5; a++) c.lineTo((k + (r % 2) / 2 + .25) * 43 + Math.cos(a * 1.257) * 12, 16 + r * 32 + Math.sin(a * 1.257) * 9); c.fill(); } });
      const b = S.ball = mesh(new T.SphereGeometry(1.7, 28, 20), M('#fff', .45, 0, bt)); b.visible = false; g.add(b); S.v = V();
    },
    reset(S) { S.ball.visible = false; S.next = 9; },
    update(dt, S, game) {
      S.t = (S.t || 0) + dt; S.swings.forEach((s, i) => s.rotation.x = Math.sin(S.t * 1.05 + i * 1.9) * .42);
      const b = S.ball;
      if (!b.visible) { if (game.live && (S.next -= dt) < 0) { const s = pick([-1, 1]); b.position.set(-s * 26, 3, game.duel ? rnd(0, .8) : rnd(2.5, 7)); S.v.set(s * rnd(8.5, 11), 0, 0); S.d = s; b.visible = true; S.hit = new Map(); game.toast('공 굴러온다!'); } return; }
      S.v.y -= 18 * dt; b.position.addScaledVector(S.v, dt); if (b.position.y < 1.7) { b.position.y = 1.7; S.v.y = Math.abs(S.v.y) > 1.5 ? -S.v.y * .5 : 0; }
      b.rotateOnWorldAxis(V(S.v.z, 0, -S.v.x).normalize(), S.v.length() / 1.7 * dt);
      game.hazard(b.position, 1.7, S.v, S.hit, 11, dt); if (b.position.x * S.d > 28) { b.visible = false; S.next = rnd(9, 15); }
    },
  },
  living: {
    name: '거실', note: '로봇 청소기가 돌아다닌다', plates: [{ x: 0, z: 0, w: 19.4, d: 12.4, y: 0 }, { x: -7.1, z: -1.2, w: 5.2, d: 8.6, y: .8 }, { x: 6.5, z: -2.7, w: 6.4, d: 7, y: 1 }, { x: 7.8, z: -4.4, w: 3.8, d: 3.6, y: 1.95 }], sun: ['#ffe0b0', 2.3, [-9, 14, 8]], hemi: ['#fff1df', '#8b5c3b', .72], fog: ['#f0c99e', 40, 100],
    junk: ['remote', 'brick', 'key', 'comb', 'dice', 'marble'], big: ['dumb', 'pan', 'mug'],
    build(g, S) {
      const fl = flat(mesh(new T.PlaneGeometry(90, 60), M('#fff', .5, 0, woodTex('floor', '#c98d55', '#bd7f49', 6, [5, 3.4])))); fl.rotation.x = -Math.PI / 2; fl.position.y = -.1; g.add(fl);
      const rug = tex('rug', () => ctex(1024, 700, (c, w, h) => { c.fillStyle = '#c8362b'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffe9c4'; c.lineWidth = 14; c.strokeRect(34, 34, w - 68, h - 68); c.lineWidth = 5; c.strokeRect(62, 62, w - 124, h - 124); for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) { const X = 130 + x * 109, Y = 130 + y * 110; c.fillStyle = (x + y) % 2 ? '#ffb83f' : '#174a7c'; c.beginPath(); c.moveTo(X, Y - 34); c.lineTo(X + 34, Y); c.lineTo(X, Y + 34); c.lineTo(X - 34, Y); c.fill(); c.fillStyle = '#ffe9c4'; c.beginPath(); c.arc(X, Y, 9, 0, 7); c.fill(); } for (let i = 0; i < 26000; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.06)'; c.fillRect(Math.random() * w, Math.random() * h, 2, 4); } }));
      g.add(flat(mesh(box(21, .1, 14), M('#fff', 1, 0, rug), 0, -.05, 0)));
      const wall = flat(mesh(new T.PlaneGeometry(110, 50), M('#3f7f86', .95), 0, 24, -24)); g.add(wall); g.add(mesh(box(110, 2.4, .6), M('#fff4e2', .7), 0, 1.1, -23.8));
      // 소파
      const so = M('#f2a03d', .95), so2 = M('#e58f2a', .95); g.add(mesh(roundBox(30, 5, 8, 1), so2, -3, 3.4, -13.5)); for (let i = 0; i < 3; i++) g.add(mesh(roundBox(9.4, 2.6, 8.4, 1.1), so, -12.5 + i * 9.5, 6.4, -12.9), mesh(roundBox(9.4, 9, 3, 1.3), so, -12.5 + i * 9.5, 11, -16.6)); for (const s of [-1, 1]) g.add(mesh(roundBox(3.4, 9, 9, 1.4), so2, -3 + s * 16.2, 5.2, -13.2));
      const cu = mesh(roundBox(6, 6, 2.2, 1), M('#174a7c', 1), 6, 10, -13.8); cu.rotation.set(-.3, 0, .3); g.add(cu); const c2 = mesh(roundBox(5.4, 5.4, 2.2, 1), M('#fff4e2', 1), -13, 10, -13.8); c2.rotation.set(-.3, 0, -.2); g.add(c2);
      const PL = STAGES.living.plates; { // 그림책 더미, 방석, 신발 상자
        const p = PL[1], cv = tex('cover', () => ctex(300, 512, c => { c.fillStyle = '#ffd23c'; c.fillRect(0, 0, 300, 512); c.fillStyle = '#ff6f4b'; c.beginPath(); c.arc(150, 300, 95, 0, 7); c.fill(); c.fillStyle = '#fff'; for (const x of [118, 182]) { c.beginPath(); c.arc(x, 280, 22, 0, 7); c.fill(); } c.fillStyle = '#14161f'; for (const x of [122, 186]) { c.beginPath(); c.arc(x, 283, 10, 0, 7); c.fill(); } c.font = '56px ' + FONT; c.textAlign = 'center'; c.fillText('자는 토마토', 150, 110, 270); }));
        g.add(mesh(box(p.w - .15, .28, p.d - .2), M('#fffaf0', .95), p.x, .2, p.z), mesh(box(p.w, .07, p.d), M('#2f9e83', .6), p.x, .37, p.z), mesh(box(p.w - .15, .3, p.d - .2), M('#fffaf0', .95), p.x, .55, p.z)); slab(g, p, M('#ffd23c', .6), M('#fff', .6, 0, cv), .09);
        const q = PL[2]; g.add(mesh(roundBox(q.w + .3, q.y, q.d + .3, .42), M('#174a7c', 1), q.x, q.y / 2, q.z)); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(flat(mesh(cyl(.16, .16, .05, 14), M('#ffb83f', .8), q.x + x * 1.5, q.y + .01, q.z + z * 1.7)));
        const b = PL[3]; slab(g, { ...b, y: b.y - .3 }, M('#e6d3b3', .9), null, .66); g.add(mesh(box(b.w + .16, .32, b.d + .16), M('#ff5a36', .8), b.x, b.y - .16, b.z)); }
      // 책과 쿠션으로 두른 벽
      const bc = ['#e2413a', '#174a7c', '#ffd23c', '#2f9e83', '#fff4e2', '#7b4ba0']; let x = -10; let i = 0;
      const book = (w, x, z, ry) => { const b = new T.Group(); b.add(mesh(box(w, 1.1, 1.2), M('#fffaf0', .95)), mesh(box(w + .1, .12, 1.35), M(bc[i % 6], .6), 0, .58, 0), mesh(box(w + .1, .12, 1.35), M(bc[i % 6], .6), 0, -.58, 0), mesh(box(w + .1, 1.2, .12), M(bc[i % 6], .6), 0, 0, .64)); b.position.set(x, .62, z); b.rotation.y = ry; g.add(b); i++; };
      while (x < 9.5) { const w = [3.4, 4.2, 3.8][i % 3]; book(w, x + w / 2, -7, rnd(-.04, .04)); x += w + .15; } for (const s of [-1, 1]) for (let z = -4.4; z < 6; z += 4) book(3.8, s * 10.8, z, Math.PI / 2 * s);
      // 스탠드, 화분, 액자, 창문
      g.add(mesh(cyl(.25, .25, 24, 10), M('#c9a24a', .3, .8), 20, 12, -17), mesh(cyl(2.4, 2.8, .6, 24), M('#c9a24a', .3, .8), 20, .3, -17), mesh(cyl(2.4, 4, 5, 28, 1, true), M('#fff0c4', .9, 0, null, { side: T.DoubleSide, emissive: '#ffc766', emissiveIntensity: .75 }), 20, 24.5, -17));
      g.add(mesh(cyl(3, 2.2, 5, 24), M('#e8e2d8', .7), -27, 2.5, -15)); for (let k = 0; k < 13; k++) { const l = mesh(new T.SphereGeometry(1, 12, 8), M(k % 2 ? '#2f8a4c' : '#43a35e', .7), -27 + Math.cos(k * 2.4) * (2 + k * .22), 8 + k * .8, -15 + Math.sin(k * 2.4) * (2 + k * .12)); l.scale.set(2.6, .16, 1.2); l.rotation.set(rnd(-.5, .5), -k * 2.4, .5); g.add(l); }
      const win = tex('win', () => ctex(256, 256, c => { const l = c.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#ff9d5c'); l.addColorStop(.6, '#ffe0a3'); l.addColorStop(1, '#ffcf8a'); c.fillStyle = l; c.fillRect(0, 0, 256, 256); c.fillStyle = '#8a5a6b'; for (let i = 0; i < 9; i++) c.fillRect(i * 30, 170 + (i * 37) % 50, 26, 100); c.fillStyle = '#fff4e2'; c.fillRect(123, 0, 10, 256); c.fillRect(0, 118, 256, 10); }));
      g.add(new T.Mesh(new T.PlaneGeometry(17, 15), new T.MeshBasicMaterial({ map: win }))); g.children[g.children.length - 1].position.set(-22, 25, -23.6); g.add(mesh(box(18.6, 1, 1.4), M('#fff4e2', .7), -22, 17, -23.2));
      const art = tex('art', () => ctex(256, 200, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 200); c.lineWidth = 7; c.lineCap = 'round'; c.strokeStyle = '#1f4fd8'; c.strokeRect(70, 60, 60, 50); c.strokeStyle = '#ff4b2b'; c.beginPath(); c.moveTo(70, 80); c.lineTo(30, 50); c.moveTo(130, 80); c.lineTo(185, 70); c.moveTo(85, 110); c.lineTo(70, 165); c.moveTo(115, 110); c.lineTo(140, 160); c.stroke(); c.fillStyle = '#ffd23c'; c.beginPath(); c.arc(215, 40, 22, 0, 7); c.fill(); }));
      g.add(mesh(box(13, 10.4, .5), M('#5a3a22', .7), 4, 24.5, -23.6), flat(mesh(new T.PlaneGeometry(11.6, 9), M('#fff', .9, 0, art), 4, 24.5, -23.3)));
      // 로봇 청소기
      const r = S.bot = new T.Group(); r.add(mesh(cyl(1.55, 1.6, .7, 40), M('#f4f5f7', .35), 0, .42, 0), mesh(cyl(1.6, 1.6, .22, 40), M('#23252b', .5), 0, .34, 0), mesh(cyl(.42, .46, .2, 24), M('#23252b', .4), 0, .85, .3)); S.led = mesh(new T.SphereGeometry(.1, 10, 8), new T.MeshBasicMaterial({ color: '#2cf08a' }), 0, .8, 1.1); r.add(S.led); g.add(r);
    },
    reset(S) { S.bot.position.set(-1, 0, -4); S.a = .6; S.hit = new Map(); S.turn = 0; S.rush = 8; },
    update(dt, S, game) {
      const b = S.bot, p = b.position; if (!game.live) return; S.rush -= dt; if (S.rush < -3.5) S.rush = rnd(7, 12); const fast = S.rush < 0;
      if (fast && !S.was) game.toast('청소기 터보 모드!'); S.was = fast; S.led.material.color.set(fast ? '#ff2f2f' : '#2cf08a');
      const sp = fast ? 6.5 : 2; const v = V(Math.sin(S.a) * sp, 0, Math.cos(S.a) * sp); p.addScaledVector(v, dt);
      const x0 = p.z > 4.9 ? -7.6 : -2.8, x1 = p.z > 2.5 ? 7.6 : 1.6; if (p.x < x0 || p.x > x1 || Math.abs(p.z) > 4.5) { p.x = clamp(p.x, x0, x1); p.z = clamp(p.z, -4.5, 4.5); S.a = Math.atan2(-.6 - p.x, 1 - p.z) + rnd(-.9, .9); }
      b.rotation.y += Math.atan2(Math.sin(S.a - b.rotation.y), Math.cos(S.a - b.rotation.y)) * Math.min(1, dt * 7); game.hazard(V(p.x, .4, p.z), 1.6, v, S.hit, fast ? 9 : 3, dt, true);
    },
  },
  school: {
    name: '교실', note: '높이가 다른 책상 네 개', plates: [{ x: -4.7, z: 1.6, w: 12.4, d: 11.6, y: 0 }, { x: 6.2, z: 1.7, w: 9.4, d: 9.4, y: .9 }, { x: -3.6, z: -6.9, w: 10, d: 5.4, y: .8 }, { x: 4.9, z: -6, w: 7, d: 6, y: 1.8 }], fall: true, sun: ['#fffbe8', 2.3, [8, 15, 9]], hemi: ['#e3f3ff', '#a98a5f', .75], fog: ['#dfeedd', 45, 105],
    junk: ['eraser', 'chalk', 'ruler', 'sharp', 'brush', 'cap'], big: ['dict', 'flask', 'pcase'],
    build(g, S) {
      const top = M('#fff', .5, 0, woodTex('desk', '#e3b777', '#e3b777', 1, [2, 1.4])), leg = M('#5b6470', .4, .6);
      const desk = (x, z, y = 0) => { const d = new T.Group(); d.position.set(x, y, z); d.add(mesh(box(18.4, .7, 11.6), top, 0, -.36, 0), mesh(box(16.4, 2.4, 9.6), leg, 0, -1.9, 0)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) d.add(mesh(cyl(.35, .35, 15, 10), leg, sx * 8, -8, sz * 4.6)); g.add(d); return d; };
      const PL = STAGES.school.plates, rim = ['#2f9e83', '#e2413a', '#1f6fe5', '#ffc21a']; PL.forEach((p, i) => { const e = M(rim[i], .6), d = new T.Group(); d.position.set(p.x, p.y, p.z); d.add(mesh(box(p.w, .7, p.d), [e, e, top, e, e, e], 0, -.35, 0), mesh(box(p.w - 1.6, 2.4, p.d - 1.6), leg, 0, -1.9, 0)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) d.add(mesh(cyl(.3, .3, 15 + p.y, 10), leg, sx * (p.w / 2 - .9), -8 - p.y / 2, sz * (p.d / 2 - .9))); g.add(d); }); // 책상 낙서
      const doo = tex('doodle', () => ctex(1024, 640, c => { c.clearRect(0, 0, 1024, 640); c.strokeStyle = c.fillStyle = 'rgba(52,54,66,.62)'; c.lineWidth = 5; c.font = '52px ' + FONT; c.save(); c.translate(120, 520); c.rotate(-.12); c.fillText('졸지 말자', 0, 0); c.restore(); c.save(); c.translate(690, 150); c.rotate(.1); c.fillText('여기까지 내 자리', 0, 0); c.restore(); c.strokeStyle = 'rgba(214,52,40,.6)'; c.setLineDash([20, 14]); c.beginPath(); c.moveTo(512, 40); c.lineTo(512, 600); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(512, 320, 110, 0, 7); c.stroke(); c.strokeStyle = 'rgba(52,54,66,.5)'; c.strokeRect(130, 100, 120, 120); for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(130 + i * 40, 100); c.lineTo(130 + i * 40, 220); c.moveTo(130, 100 + i * 40); c.lineTo(250, 100 + i * 40); c.stroke(); } c.font = '34px ' + FONT; c.fillText('O X O', 132, 134); c.fillText('X O', 172, 174); }));
      const dm = flat(mesh(new T.PlaneGeometry(11.6, 7.25), M('#fff', .8, 0, doo, { transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }), PL[0].x, .004, PL[0].z + .6)); dm.rotation.x = -Math.PI / 2; g.add(dm);
      const pc = ['#ff4b2b', '#ffc21a', '#1f6fe5', '#19955b', '#ff6fa3', '#7b4ba0']; let pi = 0; const pencil = (l, x, z, ry, y = 0) => { const p = new T.Group(), c = M(pc[pi++ % 6], .5); p.add(mesh(cyl(.2, .2, l - 1, 6), c), mesh(cyl(.06, .2, .55, 6), M('#e7c08d', .9), 0, (l - 1) / 2 + .27, 0), mesh(cyl(.01, .06, .16, 6), M('#222', .5), 0, (l - 1) / 2 + .62, 0), mesh(cyl(.2, .2, .28, 12), M('#ff7f93', .9), 0, -(l - 1) / 2 - .14, 0)); p.rotation.set(Math.PI / 2, 0, ry, 'YXZ'); p.rotation.set(0, 0, Math.PI / 2); const o = new T.Group(); o.add(p); o.position.set(x, y + .2, z); o.rotation.y = ry; g.add(o); };
      // 바깥 가장자리에만 연필 울타리
      for (const p of PL) for (const [ax, sg] of [['z', 1], ['z', -1], ['x', 1], ['x', -1]]) { const along = ax === 'z' ? 'x' : 'z', len = ax === 'z' ? p.w : p.d, off = (ax === 'z' ? p.d : p.w) / 2, n = Math.max(1, Math.round(len / 5)), L = len / n; for (let i = 0; i < n; i++) { const q = { [along]: p[along] - len / 2 + (i + .5) * L, [ax]: p[ax] + sg * (off + .3) }; if (PL.some(r => r !== p && Math.abs(q.x - r.x) < r.w / 2 - .2 && Math.abs(q.z - r.z) < r.d / 2 - .2)) continue; q[ax] -= sg * .5; pencil(L - .15, q.x, q.z, ax === 'z' ? 0 : Math.PI / 2, p.y); } }
      desk(-23, -14, -.6); desk(0, -21, -1.4); desk(24, -14, -.6);
      const f = flat(mesh(new T.PlaneGeometry(130, 90), M('#fff', .55, 0, woodTex('sfloor', '#b98a57', '#a97a48', 8, [6, 4])), 0, -15.5, 0)); f.rotation.x = -Math.PI / 2; g.add(f);
      g.add(flat(mesh(new T.PlaneGeometry(130, 60), M('#f3ecd2', .95), 0, 10, -36))); g.add(mesh(box(130, 8, .6), M('#7fb7a4', .8), 0, -11.5, -35.8));
      const bd = tex('board', () => ctex(1024, 420, (c, w, h) => { c.fillStyle = '#1e5a45'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,.025)'; c.fillRect(rnd(w), rnd(h), rnd(100, 340), rnd(12, 50)); } c.fillStyle = '#fdfdf6'; c.font = '70px ' + FONT; c.textAlign = 'center'; c.fillText('오늘의 수업: 격투', 512, 130); c.textAlign = 'left'; c.font = '40px ' + FONT; c.fillStyle = '#ffd76b'; c.fillText('떠든 사람: 휴지곽, 스프링', 60, 240); c.fillStyle = '#fdfdf6'; c.fillText('힘 = 질량 × 가속도', 60, 320); c.fillStyle = '#ff9d9d'; c.fillText('당번: 지우개', 720, 320); c.strokeStyle = '#ffffffbb'; c.lineWidth = 5; c.strokeRect(700, 190, 60, 60); c.beginPath(); c.arc(840, 220, 32, 0, 7); c.stroke(); }));
      g.add(mesh(box(48, 20.4, .8), M('#b98a57', .7), 0, 13, -35.6), flat(mesh(new T.PlaneGeometry(46, 18.6), M('#fff', .95, 0, bd), 0, 13, -35.1)), mesh(box(46, .6, 1.4), M('#b98a57', .7), 0, 2.7, -34.8));
      const clock = tex('clock', () => ctex(128, 128, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.lineWidth = 6; c.strokeStyle = '#222'; c.stroke(); for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(64 + Math.cos(i * .5236) * 48, 64 + Math.sin(i * .5236) * 48, 3, 0, 7); c.fillStyle = '#222'; c.fill(); } c.beginPath(); c.moveTo(64, 64); c.lineTo(64, 28); c.moveTo(64, 64); c.lineTo(88, 74); c.stroke(); }));
      g.add(flat(mesh(new T.CircleGeometry(3.4, 32), M('#fff', .8, 0, clock), 32, 19, -35)));
      const sk = new T.MeshBasicMaterial({ color: '#bfe6ff' }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const w = new T.Group(); w.position.set(s * 48, 10, -28 + i * 17); w.rotation.y = -s * Math.PI / 2; w.add(new T.Mesh(new T.PlaneGeometry(13, 20), sk), mesh(box(14, .8, .8), M('#fff', .7), 0, 10, .2), mesh(box(14, .8, .8), M('#fff', .7), 0, -10, .2), mesh(box(.8, 20, .6), M('#fff', .7), 0, 0, .2), mesh(box(.8, 20, .6), M('#fff', .7), -6.8, 0, .2), mesh(box(.8, 20, .6), M('#fff', .7), 6.8, 0, .2)); g.add(w); }
      // 필통과 교과서 더미 (책상 밖 풍경)
      for (const [x, z, y] of [[-20, -14, -.6], [2, -20, -1.4], [25, -13, -.6]]) for (let k = 0; k < 3; k++) { const b = mesh(box(7, .9, 5), M(['#ff6f4b', '#1f6fe5', '#ffd23c'][(k + Math.abs(x)) % 3 | 0], .6), x + k * .3, y + .5 + k * .92, z); b.rotation.y = k * .22; g.add(b); }
    },
    reset() {}, update() {},
  },
};
const STAGE_IDS = ['playground', 'living', 'school'];
