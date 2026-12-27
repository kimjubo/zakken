// 스테이지: 놀이터 / 거실 / 교실 / 과자 판 / 피아노 + 조립대. 각각 방해 요소가 하나씩 있다.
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
// 로고 뒤 휘광. 화면 좌표에 바로 그리되 깊이는 캐릭터 바로 뒤에 두어서 캐릭터를 덮지 않는다
function logoGlow() {
  const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new T.Vector2() }, s: { value: new T.Vector2() }, z: { value: .9 }, t: { value: 0 } },
    vertexShader: 'uniform vec2 c,s;uniform float z;varying vec2 q;void main(){q=position.xy*1.4;gl_Position=vec4(c+q*s,z,1.);}',
    fragmentShader: `varying vec2 q;uniform float t;vec4 o;
      void lay(vec3 c,float a){a=clamp(a,0.,1.);float n=a+o.a*(1.-a);o=vec4((c*a+o.rgb*o.a*(1.-a))/max(n,1e-4),n);}
      float ray(vec2 p,float a,float k){float x=fract((atan(p.y,p.x)+a)/6.2832*k);return smoothstep(.0,.06,x)*(1.-smoothstep(.1,.26,x));}
      void main(){o=vec4(0.);float b=.5+.5*sin(t*.92);float h=length(q/vec2(.95,.56))/(.93+.14*b);
        vec3 hc=mix(vec3(1.,.93,.7),vec3(1.,.55,.24),smoothstep(0.,.26,h));hc=mix(hc,vec3(1.,.27,.75),smoothstep(.26,.52,h));hc=mix(hc,vec3(.35,.86,1.),smoothstep(.52,.76,h));
        float ha=h<.26?mix(.95,.6,h/.26):h<.52?mix(.6,.32,(h-.26)/.26):h<.76?mix(.32,.12,(h-.52)/.24):mix(.12,0.,min(1.,(h-.76)/.24));lay(hc,ha*(.84+.16*b));
        float r=length(q),f1=(1.-smoothstep(.2,1.,r))*.85,f2=(1.-smoothstep(.16,.82,r))*.65;
        lay(vec3(1.,.94,.75),ray(q,t*.137,9.)*f1);lay(vec3(1.,.6,.85),ray(q,t*.137+.36,9.)*f1*.75);lay(vec3(1.,.94,.75),ray(q,-t*.2,7.)*f2);
        float w=.8+.24*sin(t*1.5),e=length(q/vec2(1.35*w,.026));lay(mix(vec3(1.),vec3(.4,.8,1.),smoothstep(0.,.5,e)),(1.-smoothstep(0.,1.,e))*w);
        for(int i=0;i<3;i++){float k=float(i);vec2 p=i==0?vec2(-.445,.235):i==1?vec2(.415,.195):vec2(.485,-.165);float g=.5+.5*sin(t*2.17+k*2.4),d=length(q-p)/(.02+.07*g);lay(vec3(1.,.95,.75),(1.-smoothstep(0.,1.,d))*g);}
        gl_FragColor=o;}` })); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; const v = V();
  m.onBeforeRender = (r, sc, cam) => { const d = cam.position.distanceTo(v.set(0, 1.4, 0)) + 2; m.material.uniforms.z.value = v.set(0, 0, -d).applyMatrix4(cam.projectionMatrix).z; }; return m;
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
      S.hole = wormhole(); S.hole.position.set(0, .012, -27); g.add(S.hole); S.glow = logoGlow(); g.add(S.glow);
    },
    update(dt, S, game) { if (!game.calm) { S.hole.material.uniforms.t.value += dt; S.glow.material.uniforms.t.value += dt; } },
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
  snack: {
    name: '과자 판', note: '가장자리부터 부서져 우유에 빠진다', plates: [], fall: true, splash: -6.3, items: 6, sun: ['#fff1d6', 2.4, [7, 16, 8]], hemi: ['#e6f6ff', '#c9a072', .78], fog: ['#cfeee6', 45, 105],
    junk: ['cap', 'marble', 'dice', 'acorn', 'comb'], big: ['mug', 'pan', 'water'],
    build(g, S) {
      // 크래커 8 x 5 장. 상태 S.tile: 0 멀쩡, 1 흔들림, 2 떨어짐
      S.cell = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) S.cell.push({ x: (c - 3.5) * 2.6, z: (r - 2) * 2.5, w: 2.6, d: 2.5, y: 0, i: S.cell.length, c, r }); S.tile = S.cell.map(() => 0); S.fallT = S.cell.map(() => 0);
      const top = tex('cracker', () => ctex(256, 256, (c, w, h) => { c.fillStyle = '#eab65f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = ['rgba(190,120,40,.22)', 'rgba(255,226,150,.3)', 'rgba(160,90,25,.16)'][i % 3]; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, rnd(2, 9), 0, 7); c.fill(); } c.strokeStyle = 'rgba(150,84,24,.75)'; c.lineWidth = 15; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = 'rgba(120,66,18,.8)'; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { c.beginPath(); c.arc(56 + x * 72, 56 + y * 72, 7, 0, 7); c.fill(); } c.fillStyle = '#fffdf4'; for (let i = 0; i < 26; i++) c.fillRect(rnd(24, 226), rnd(24, 226), 6, 6); }));
      const side = M('#c98a3a', .9), im = S.mesh = new T.InstancedMesh(box(2.54, .6, 2.44), [side, side, M('#fff', .8, 0, top), side, side, side], 40); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; for (let i = 0; i < 40; i++) im.setColorAt(i, new T.Color('#fff')); g.add(im);
      // 가운데를 받치는 과자 통
      const band = tex('tin', () => ctex(512, 256, c => { c.fillStyle = '#e2413a'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#ffd23c'; c.fillRect(0, 26, 512, 16); c.fillRect(0, 214, 512, 16); c.fillStyle = '#fff'; c.font = '104px ' + FONT; c.textAlign = 'center'; for (const x of [128, 384]) c.fillText('크래커', x, 164); }));
      g.add(mesh(cyl(3.6, 3.6, 8, 36), M('#fff', .4, 0, band), 0, -4.7, 0), mesh(cyl(3.75, 3.75, .4, 36), M('#d7dbe2', .3, .8), 0, -.8, 0));
      // 우유 그릇과 시리얼
      const milk = flat(mesh(new T.CircleGeometry(18.6, 56), M('#fffaf0', .25), 0, -6.4, 0)); milk.rotation.x = -Math.PI / 2; g.add(milk);
      g.add(mesh(new T.CylinderGeometry(19.4, 11, 8, 56, 1, true), M('#2f7ff0', .35, 0, null, { side: T.DoubleSide }), 0, -9, 0)); const rim = mesh(new T.TorusGeometry(19.2, .5, 12, 64), M('#ffffff', .3), 0, -5, 0); rim.rotation.x = Math.PI / 2; g.add(rim);
      for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 5.5 + (i * 3.7) % 12, m = mesh(new T.TorusGeometry(.62, .27, 8, 16), M(['#ffb03b', '#ff6f7d', '#7fc8f8', '#9bd770'][i % 4], .8), Math.cos(a) * r, -6.25, Math.sin(a) * r); m.rotation.set(Math.PI / 2 + rnd(-.3, .3), rnd(-.3, .3), 0); g.add(m); }
      // 식탁, 벽, 우유갑, 과자 단지
      const cloth = tex('cloth', () => ctex(256, 256, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); c.fillStyle = 'rgba(255,120,90,.5)'; c.fillRect(0, 0, 128, 256); c.fillRect(0, 0, 256, 128); }, [16, 12]));
      const tb = flat(mesh(new T.PlaneGeometry(130, 90), M('#fff', .9, 0, cloth), 0, -13, 0)); tb.rotation.x = -Math.PI / 2; g.add(tb);
      const wt = tex('ktile', () => ctex(256, 256, c => { c.fillStyle = '#e9fbf6'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#bfe8dd'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) c.fillRect(i * 128 + 5, j * 128 + 5, 118, 118); }, [14, 7])); g.add(flat(mesh(new T.PlaneGeometry(140, 70), M('#fff', .35, 0, wt), 0, 18, -38)));
      const label = tex('carton', () => ctex(256, 384, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 384); c.fillStyle = '#1f6fe5'; c.fillRect(0, 250, 256, 134); c.beginPath(); c.arc(70, 256, 52, 0, 7); c.arc(170, 262, 66, 0, 7); c.fill(); c.font = '110px ' + FONT; c.textAlign = 'center'; c.fillText('우유', 128, 150); }));
      const mk = new T.Group(); mk.position.set(-17, -13, -26); mk.rotation.y = .35; const wh = M('#fff', .6); mk.add(mesh(box(10, 20, 10), [wh, wh, wh, wh, M('#fff', .6, 0, label), wh], 0, 10, 0)); const rf = mesh(new T.CylinderGeometry(5.8, 5.8, 10, 3), M('#1f6fe5', .6), 0, 21.8, 0); rf.rotation.set(0, 0, Math.PI / 2); mk.add(rf); g.add(mk);
      g.add(mesh(cyl(6, 6, 13, 28), M('#ff9fb8', .35), 18, -6.5, -27), mesh(cyl(6.4, 6.4, 1.6, 28), M('#fff4e2', .4), 18, .8, -27), mesh(new T.SphereGeometry(1.4, 16, 12), M('#e2413a', .4), 18, 2.8, -27)); for (let i = 0; i < 6; i++) { const m = mesh(cyl(4, 4, 1.3, 24), M(i % 2 ? '#8a5228' : '#fff1d8', .9), 3 + (i % 3) * .3, -12.3 + i * 1.3, -28); g.add(m); }
    },
    reset(S) {
      S.tile.fill(0); S.fallT.fill(0); S.sig = ''; S.t = 9; S.said = false; const rank = p => (p.c % 7 === 0 && p.r % 4 === 0 ? 0 : p.c % 7 === 0 || p.r % 4 === 0 ? 1 : p.c === 1 || p.c === 6 ? 2 : 9) + Math.random() * .9; // 모서리, 바깥 줄, 그 안쪽 순서. 가운데 12장은 끝까지 남는다
      S.order = S.cell.map(p => [rank(p), p.i]).filter(a => a[0] < 9).sort((a, b) => a[0] - b[0]).map(a => a[1]); S.warn = []; STAGES.snack.sync(S); STAGES.snack.look(0, S);
    },
    sync(S) { const k = S.tile.map(v => +(v > 1)).join(''); if (k === S.sig) return; S.sig = k; S.on = S.cell.filter(p => S.tile[p.i] < 2).sort((a, b) => a.x * a.x + a.z * a.z - b.x * b.x - b.z * b.z); STAGES.snack.plates = S.on; STAGES.snack.live = S; },
    unsafe(x, z) { const S = STAGES.snack.live, c = Math.floor(x / 2.6 + 4), r = Math.floor(z / 2.5 + 2.5); return !!S && c >= 0 && c < 8 && r >= 0 && r < 5 && S.tile[r * 8 + c] > 0; },
    update(dt, S, game) {
      if (!game.live) return; if ((S.t -= dt) < 0 && S.order.length) { const i = S.order.shift(); S.t = 1.5; S.tile[i] = 1; S.warn.push({ i, t: 1.6 }); SFX.crumple(); if (!S.said) { S.said = true; game.toast('가장자리가 부서진다!'); } }
      for (const w of S.warn) if ((w.t -= dt) < 0) {
        const p = S.cell[w.i]; S.tile[w.i] = 2; STAGES.snack.sync(S); SFX.snap(); game.fx.scraps(V(p.x, .1, p.z), ['#eab65f', '#c98a3a', '#ffe2a0'], 14, 5); game.fx.word('뽀각', V(p.x, .6, p.z), 1.1, '#ffffff');
        for (const o of [...game.fighters, ...game.props]) if (!game.inside(o.pos.x, o.pos.z)) o.sink = true; // 딛고 있던 바닥이 사라지면 같이 떨어진다
      } S.warn = S.warn.filter(w => w.t >= 0);
    },
    look(dt, S) {
      STAGES.snack.sync(S); S.clock = (S.clock || 0) + dt; const m = S.m4 = S.m4 || new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color(), v = V(), one = V(1, 1, 1);
      S.cell.forEach((p, i) => { const s = S.tile[i], f = S.fallT[i] = s > 1 ? S.fallT[i] + dt : 0, sh = s === 1 ? 1 : 0, y = -.3 - 9.5 * f * f - sh * .05; v.set(p.x + sh * Math.sin(S.clock * 47 + i) * .05, Math.max(-20, y), p.z + sh * Math.cos(S.clock * 41 + i) * .05); q.setFromEuler(e.set(f * (i % 3 - 1) * 1.6 + sh * Math.sin(S.clock * 33) * .02, 0, f * (i % 2 ? 1.9 : -1.9))); m.compose(v, q, one); S.mesh.setMatrixAt(i, m); S.mesh.setColorAt(i, c.set(sh ? (Math.sin(S.clock * 16) > 0 ? '#ff8a6a' : '#ffd0b0') : '#fff')); });
      S.mesh.instanceMatrix.needsUpdate = S.mesh.instanceColor.needsUpdate = true;
    },
  },
  piano: {
    name: '피아노', note: '밟으면 소리 나는 건반', fall: true, items: 7, sun: ['#ffe9c8', 2.5, [-6, 16, 9]], hemi: ['#ffd9d0', '#5a2a33', .8], fog: ['#4a1626', 40, 110],
    // 흰 건반 8개, 그 위로 올라온 검은 건반 5개, 뒤쪽 악보대 턱
    plates: [{ x: 0, z: 0, w: 20.8, d: 11.6, y: 0 }, ...[-7.8, -5.2, 0, 2.6, 5.2].map(x => ({ x, z: -3.75, w: 1.5, d: 4.1, y: .55, k: 1 })), { x: 0, z: -7.1, w: 20.8, d: 2.6, y: 1 }],
    junk: ['ruler', 'eraser', 'chalk', 'brush', 'key', 'remote'], big: ['dict', 'pcase', 'flask'],
    build(g, S) {
      const ivory = M('#efe8d8', .32), side = M('#e6dcc8', .6), ebony = M('#1b1b22', .25), lac = M('#121218', .22, .1), gold = M('#e0b04a', .3, .85), PL = STAGES.piano.plates; S.keys = [];
      for (let i = 0; i < 8; i++) { const k = mesh(box(2.52, .7, 11.6), [side, side, ivory, side, ivory, side], (i - 3.5) * 2.6, -.35, 0); k.userData = { y: -.35, n: [60, 62, 64, 65, 67, 69, 71, 72][i] }; S.keys.push(k); g.add(k); }
      PL.filter(p => p.k).forEach((p, i) => { const k = mesh(box(p.w, .85, p.d), ebony, p.x, p.y - .425, p.z); k.userData = { y: p.y - .425, n: [61, 63, 66, 68, 70][i] }; S.keys.push(k); g.add(k); });
      const L = PL[PL.length - 1]; g.add(mesh(box(L.w, 5, L.d), lac, 0, L.y - 2.5, L.z), mesh(box(L.w, .1, .22), gold, 0, L.y, L.z + L.d / 2 - .1), mesh(box(20.8, .25, 11), M('#c2263a', 1), 0, -.85, .1), mesh(box(22, 3.2, 13), lac, 0, -2.6, -.9), mesh(box(22.6, .16, 13.4), gold, 0, -4.2, -.9));
      for (const x of [-9.4, 9.4]) g.add(mesh(cyl(.7, .5, 11, 18), lac, x, -9.6, 3.6), mesh(cyl(.72, .72, .5, 18), gold, x, -14.6, 3.6)); g.add(mesh(box(26, 20, 6), lac, 0, -5, -12)); g.add(mesh(box(26, 9.6, .8), lac, 0, 7.6, -11.6), mesh(box(26.6, .5, 1.6), gold, 0, 12.6, -11.6));
      const sheet = tex('sheet', () => ctex(1024, 512, c => { c.fillStyle = '#fffdf3'; c.fillRect(0, 0, 1024, 512); c.strokeStyle = '#c9bfa8'; c.lineWidth = 4; c.beginPath(); c.moveTo(512, 0); c.lineTo(512, 512); c.stroke(); c.strokeStyle = c.fillStyle = '#22222b'; c.lineWidth = 2; c.font = '44px ' + FONT; c.textAlign = 'center'; c.fillText('난투 행진곡', 256, 62); c.fillText('아주 세게', 768, 62); for (const X of [40, 552]) for (let s = 0; s < 4; s++) { const y0 = 112 + s * 98; for (let l = 0; l < 5; l++) { c.beginPath(); c.moveTo(X, y0 + l * 11); c.lineTo(X + 432, y0 + l * 11); c.stroke(); } for (let n = 0; n < 9; n++) { const x = X + 40 + n * 45, y = y0 + 44 - ((n * 5 + s * 3) % 8) * 5.5; c.beginPath(); c.ellipse(x, y, 8, 6, -.4, 0, 7); c.fill(); c.fillRect(x + 6, y - 34, 2.6, 34); if (n % 3 === 0) c.fillRect(x + 6, y - 34, 45, 5); } } }));
      const sm = mesh(box(15, 7.5, .16), [ivory, ivory, ivory, ivory, M('#fff', .85, 0, sheet), ivory], 0, 5.2, -10.6); sm.rotation.x = -.14; g.add(sm);
      // 메트로놈, 촛대
      const mt = new T.Group(); mt.position.set(-10.4, 1.4, -10.4); mt.add(mesh(new T.CylinderGeometry(.6, 1.7, 5, 4), M('#8a4b25', .5), 0, 2.4, 0)); mt.children[0].rotation.y = Math.PI / 4; g.add(mt); S.arm = new T.Group(); S.arm.position.set(-10.4, 2.2, -9); S.arm.add(mesh(cyl(.06, .06, 4.4, 8), gold, 0, 2.2, 0), mesh(box(.6, .5, .2), gold, 0, 3.1, 0)); g.add(S.arm);
      for (const [dx, h] of [[-1, 2.2], [0, 3.2], [1, 2.2]]) g.add(mesh(cyl(.26, .26, h, 12), M('#fff4e2', .7), 10.6 + dx, 2.6 + h / 2, -10.4), flat(mesh(new T.SphereGeometry(.24, 10, 8), new T.MeshBasicMaterial({ color: '#ffd76b' }), 10.6 + dx, 2.95 + h, -10.4))); g.add(mesh(box(3, .3, .5), gold, 10.6, 2.5, -10.4), mesh(cyl(.2, .5, 1.6, 12), gold, 10.6, 1.7, -10.4));
      // 무대: 마루, 붉은 커튼, 조명 줄
      const fl = flat(mesh(new T.PlaneGeometry(130, 90), M('#fff', .5, 0, woodTex('stagefl', '#8a4f2c', '#7c4526', 8, [6, 4])), 0, -15, 0)); fl.rotation.x = -Math.PI / 2; g.add(fl);
      const cg = new T.PlaneGeometry(130, 62, 180, 1), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 1.15) * 1.1 + Math.sin(cp.getX(i) * .37) * .8); cg.computeVertexNormals(); g.add(flat(mesh(cg, M('#b3182f', .85), 0, 14, -34)));
      for (let i = 0; i < 9; i++) { const b = flat(mesh(new T.SphereGeometry(4.6, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(i % 2 ? '#d22a40' : '#c01f36', .8, 0, null, { side: T.DoubleSide }), -32 + i * 8, 31, -31)); b.scale.set(1, 1.1, .5); g.add(b); } g.add(mesh(box(80, 1, 1), gold, 0, 31.4, -30));
      for (const s of [-1, 1]) for (let k = 0; k < 7; k++) g.add(flat(mesh(new T.SphereGeometry(.7, 12, 8), new T.MeshBasicMaterial({ color: '#ffe7a8' }), s * 27, -8 + k * 5.4, -30)));
    },
    reset(S) { S.was = {}; S.quiet = {}; },
    on(S, f) { if (!f.alive || !f.grounded || f.state === 'out') return -1; const p = f.pos, P = STAGES.piano.plates; for (let i = 0; i < 5; i++) { const b = P[i + 1]; if (Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.z - b.z) < b.d / 2) return 8 + i; } return Math.abs(p.z) > 5.8 ? -1 : clamp(Math.floor(p.x / 2.6 + 4), 0, 7); },
    update(dt, S, game) {
      if (!game.live) return; for (const f of game.fighters) { const k = STAGES.piano.on(S, f), n = f.slot; S.quiet[n] = (S.quiet[n] || 0) - dt; if (k !== S.was[n]) { S.was[n] = k; if (k >= 0 && S.quiet[n] < 0) { S.quiet[n] = .16; SFX.key(S.keys[k].userData.n); if (Math.random() < .45) game.fx.word('♪', V(f.pos.x, f.pos.y - f.standY() + .5, f.pos.z + .9), .8, k > 7 ? '#ffd23c' : '#ffffff'); } } }
    },
    look(dt, S, game) { const down = new Set(game.fighters.map(f => STAGES.piano.on(S, f))), k = 1 - Math.exp(-dt * 26); S.keys.forEach((m, i) => { m.position.y += (m.userData.y - (down.has(i) ? .13 : 0) - m.position.y) * k; }); S.t = (S.t || 0) + dt; S.arm.rotation.z = Math.sin(S.t * 5.7) * .42; },
  },
};
const STAGE_IDS = ['playground', 'living', 'school', 'snack', 'piano'];
