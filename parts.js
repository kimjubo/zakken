// 부품: 몸통 8종, 팔다리 8종, 휘두를 잡동사니. 무게(g)는 실제 물건 기준.
const T = THREE;
T.ColorManagement.legacyMode = false; // 색을 sRGB 로 정확히 다룬다
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

const LIMIT = 800;   // 총중량 한도
const TAPE_G = 8;    // 관절 테이프 4곳 x 2g

// src: 'ref' 자료로 확인한 무게, 'est' 치수와 비슷한 제품으로 계산한 무게
const BODIES = [
  { id: 'cup',    name: '종이컵',   g: 7,   src: 'ref', hp: 146, hard: .55, soft: 1,   mat: 'paper',  desc: '깃털처럼 가볍고 잘 날아간다. 한 대만 맞아도 구겨진다.' },
  { id: 'can',    name: '빈 캔',    g: 14,  src: 'ref', hp: 139,  hard: .8,  soft: .85, mat: 'metal',  desc: '빠르지만 찌그러지는 소리가 요란하다.' },
  { id: 'duck',   name: '고무 오리', g: 23,  src: 'ref', hp: 168, hard: .6,  soft: .5,  mat: 'rubber', bounce: .55, desc: '맞으면 탱탱 튄다. 바닥에서도 튀어 올라 빨리 일어난다.' },
  { id: 'spoon',  name: '숟가락',   g: 50,  src: 'est', hp: 143, hard: 1.2, soft: .45, mat: 'metal',  desc: '얇아서 맞히기 어렵고 단단하다. 대신 휜다.' },
  { id: 'cube',   name: '퍼즐 큐브', g: 88,  src: 'ref', hp: 154, hard: 1,   soft: .5,  mat: 'plastic', pieces: true, desc: '무난한 무게. 맞을수록 조각이 어긋난다.' },
  { id: 'dcell',  name: '왕건전지', g: 138, src: 'ref', hp: 161, hard: 1.3, soft: .22, mat: 'metal',  desc: '묵직한 쇳덩이. 때린 쪽 팔이 먼저 상한다.' },
  { id: 'tissue', name: '휴지곽',   g: 150, src: 'est', hp: 170, hard: .55, soft: 1,   mat: 'paper',  desc: '100장 남은 휴지곽. 푹신하게 충격을 먹는다.' },
  { id: 'tape',   name: '박스테이프', g: 205, src: 'est', hp: 175, hard: 1.05, soft: .3, mat: 'plastic', desc: '80m 새 롤. 가장 튼튼하고 가장 굼뜨다.' },
];
// len 길이(닿는 거리), th 굵기. 물건마다 크기가 다르다
const LIMBS = [
  { id: 'straw',  name: '빨대 묶음',  g: 5,  src: 'ref', len: 1.6, th: 1,  hp: 42,  hard: .55,  mat: 'plastic', sharp: 1.14, desc: '빨대 10개. 제일 빠르지만 금방 꺾인다.' },
  { id: 'pencil', name: '몽당연필',   g: 4,  src: 'est', len: 1.3, th: 1.15, hp: 54,  hard: .9, mat: 'wood',  sharp: 1.36, desc: '짧고 통통하다. 바짝 붙어 뾰족한 끝으로 찌른다.' },
  { id: 'chop',   name: '나무젓가락', g: 8,  src: 'ref', len: 2.15, th: .85, hp: 46,  hard: .75, mat: 'wood',  desc: '가장 길고 가늘다. 멀리서 콕콕 찌른다.' },
  { id: 'clip',   name: '왕클립 사슬', g: 24, src: 'est', len: 1.85, th: 1.35, hp: 66,  hard: .85,  mat: 'metal', loose: .55, desc: '큰 클립 12개. 긴 채찍처럼 늦게 따라와 휘감긴다.' },
  { id: 'spring', name: '굵은 스프링', g: 60, src: 'est', len: 1.35, th: 1.5, hp: 95, hard: .8,  mat: 'metal', sharp: .8, stretch: 1.4, loose: .4, desc: '때릴 때 1.4배로 늘어난다. 점프도 높다.' },
  { id: 'binder', name: '왕집게',     g: 45, src: 'est', len: 1.15, th: 1.5, hp: 110,  hard: 1.2, sharp: 1.46, mat: 'metal', desc: '가장 짧고 옆으로 넓다. 붙으면 무섭게 물어뜯는다.' },
  { id: 'aa',     name: 'AA 건전지 2개', g: 46, src: 'ref', len: 1.45, th: 1.1, sharp: 1.08, hp: 118, hard: 1.2, mat: 'metal', desc: '중간 크기의 묵직한 한 방.' },
  { id: 'bolt',   name: '대형 볼트',  g: 180, src: 'est', len: 1.7, th: 1.6, hp: 175, hard: 1.5, quick: 1.1, mat: 'metal', desc: 'M16×100. 길고 굵은 쇳덩이. 느리지만 맞으면 날아간다.' },
];
const BY = {}; [...BODIES, ...LIMBS].forEach(p => BY[p.id] = p);
const weigh = b => BY[b.body].g + 2 * BY[b.arm].g + 2 * BY[b.leg].g + TAPE_G;
function randomBuild() {
  for (;;) { const b = { body: pick(BODIES).id, arm: pick(LIMBS).id, leg: pick(LIMBS).id }; if (weigh(b) <= LIMIT) return b; }
}
// 무게 -> 성능
const AIR = .8;      // 점프에서 착지까지 걸리는 시간(초). 높이는 부품마다 다르다
// 데미지는 부품 무게로 정한다. 가장 무거운 부품이 같은 종류 평균의 heavy배, 가장 가벼운 쪽은 light배쯤이고
// 그 사이는 무게 순서대로다. 곡선의 휘는 정도는 전체 평균이 딱 1이 되도록 찾는다
const HEAVY = 1.9, BAL = { chop: [.8, 1.12], clip: [.9, 1], spring: [.94, 1], straw: [1.1, 1], aa: [1.1, 1.05], pencil: [1.38, 1.1], binder: [1.58, 1] }; // BAL: 길이 차이를 메우는 [팔, 다리] 보정. 길면 깎고 짧으면 더한다
function damageBy(list, heavy, light) {
  const top = Math.max(...list.map(p => p.g)), at = (g, p) => light + (heavy - light) * Math.pow(g / top, p); let a = .1, b = 9;
  for (let i = 0; i < 40; i++) { const p = (a + b) / 2; if (list.reduce((s, x) => s + at(x.g, p), 0) / list.length > 1) a = p; else b = p; }
  return Object.fromEntries(list.map(x => [x.id, at(x.g, a)]));
}
const LIMB_DMG = damageBy(LIMBS, HEAVY, .75), BODY_DMG = damageBy(BODIES, 1.6, .8), LIMB_AVG = 1.4, BODY_AVG = 1.4;
function statsOf(b) {
  const W = weigh(b), k = W / LIMIT, a = BY[b.arm], l = BY[b.leg];
  const pow = p => (.8 + 1.08 * Math.pow(p.g / 180, .42)) * (p.sharp || 1);
  const slow = p => (.66 + .95 * Math.pow(p.g / 180, .5)) / (p.quick || 1);
  return {
    W, speed: lerp(7.8, 3.5, Math.pow(k, .75)), accel: lerp(16, 6.5, k),
    // 몸이 무거우면 낮게, 다리가 단단하면 높게 뛴다 (스프링은 덤)
    jumpH: clamp((1.35 + 2.55 * (1 - k)) * (.68 + .46 * l.hard) * (b.leg === 'spring' ? 1.22 : 1), 1.25, 4.6),
    armPow: pow(a), legPow: pow(l), armSlow: slow(a) * (1 + .15 * k), legSlow: slow(l) * (1 + .15 * k),
    armDmg: LIMB_AVG * LIMB_DMG[b.arm] * (BAL[b.arm] || [1])[0], legDmg: LIMB_AVG * LIMB_DMG[b.leg] * (BAL[b.leg] || [1, 1])[1], bodyDmg: BODY_AVG * BODY_DMG[b.body], // pow는 밀치는 힘, Dmg는 깎는 체력
    light: clamp(Math.pow(230 / W, .42), .62, 1.5),  // 1보다 크면 잘 날아감
    hp: BY[b.body].hp,
  };
}

// ---------- 재질 ----------
function ctex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const matCache = {}, GFX = { low: false }, lowMats = new WeakMap();
// 저화질에서 쓰는 가벼운 재질
function cheap(m) { if (!m.isMeshStandardMaterial) return m; let l = lowMats.get(m); if (!l) { l = new T.MeshLambertMaterial({ color: m.color, map: m.map, side: m.side, transparent: m.transparent, opacity: m.opacity, flatShading: m.flatShading, vertexColors: m.vertexColors }); l.userData.full = m; lowMats.set(m, l); } return l; }
function M(color, rough = .75, metal = 0, map = null, extra = {}) {
  const key = map ? null : [color, rough, metal, JSON.stringify(extra)].join();
  if (key && matCache[key]) return GFX.low ? cheap(matCache[key]) : matCache[key];
  const m = new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, map, envMapIntensity: metal > .5 ? 1 : .32, ...extra });
  if (key) matCache[key] = m; return GFX.low ? cheap(m) : m;
}
// 움직이지 않는 조각들을 재질별로 한 덩어리로 합쳐 그리기 횟수를 줄인다. 단색은 정점 색으로 바꿔 더 크게 묶는다
function fuse(root, keep = new Set()) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), B = new Map(), gone = [], mx = new T.Matrix4(), nm = new T.Matrix3(), v = V();
  (function walk(o) {
    if (keep.has(o)) return; for (const c of o.children) walk(c); const g = o.geometry; if (!o.isMesh || o.isInstancedMesh || !g.attributes.normal || !g.attributes.uv) return; const L = [].concat(o.material).map(m => m.userData.full || m); if (L.some(m => !m.isMeshStandardMaterial || m.transparent)) return;
    mx.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mx); const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index, n = I ? I.count : P.count;
    for (const r of Array.isArray(o.material) ? g.groups : [{ start: 0, count: n, materialIndex: 0 }]) {
      const m = L[r.materialIndex], mt = m.metalness > .5, ro = Math.round(m.roughness * 4) / 4, key = (m.map ? m.uuid : [mt, ro, m.side, m.flatShading].join()) + o.castShadow; let b = B.get(key); if (!b) B.set(key, b = { p: [], n: [], u: [], c: [], i: [], cast: o.castShadow, m: m.map ? m : M('#fff', ro, mt ? .85 : 0, null, { vertexColors: true, side: m.side, flatShading: m.flatShading }), map: !!m.map });
      const at = new Map(); for (let k = r.start; k < Math.min(n, r.start + r.count); k++) { const j = I ? I.getX(k) : k; let t = at.get(j); if (t === undefined) { t = b.p.length / 3; at.set(j, t); v.fromBufferAttribute(P, j).applyMatrix4(mx); b.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, j).applyMatrix3(nm).normalize(); b.n.push(v.x, v.y, v.z); b.u.push(U.getX(j), U.getY(j)); if (!b.map) b.c.push(m.color.r, m.color.g, m.color.b); } b.i.push(t); }
    }
    gone.push(o);
  })(root);
  for (const o of gone) if (o !== root) o.parent.remove(o);
  for (const b of B.values()) { const g = new T.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)); f('position', b.p, 3); f('normal', b.n, 3); f('uv', b.u, 2); if (!b.map) f('color', b.c, 3); g.setIndex(b.i); const o = mesh(g, GFX.low ? cheap(b.m) : b.m); o.castShadow = b.cast; o.matrixAutoUpdate = false; root.add(o); }
  return root;
}
function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
}
const box = (w, h, d, s = 1) => new T.BoxGeometry(w, h, d, s, s, s);
const cyl = (a, b, h, r = 24, s = 1, open = false) => new T.CylinderGeometry(a, b, h, r, s, open);
const FONT = '"Black Han Sans","Malgun Gothic",sans-serif';
const TEX = {};
const tex = (k, f) => TEX[k] || (TEX[k] = f());

const labels = {
  cup: () => ctex(512, 256, (c, w, h) => {
    c.fillStyle = '#fbfbf8'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff5a36'; c.fillRect(0, 168, w, 44);
    c.fillStyle = '#1f4fd8'; for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(i * 32 + 16, 142, 9, 0, 7); c.fill(); }
  }),
  can: () => ctex(512, 256, (c, w, h) => {
    c.fillStyle = '#e2231a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff';
    c.beginPath(); c.moveTo(0, 170); for (let x = 0; x <= w; x += 8) c.lineTo(x, 176 + Math.sin(x / w * 25.13) * 20);
    for (let x = w; x >= 0; x -= 8) c.lineTo(x, 214 + Math.sin(x / w * 25.13) * 20); c.fill();
    c.font = '54px ' + FONT; c.textAlign = 'center'; c.fillText('톡톡', 256, 60); c.fillText('톡톡', 8, 60); c.fillText('톡톡', 504, 60);
  }),
  dcell: () => ctex(512, 256, (c, w, h) => {
    c.fillStyle = '#17181c'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8a11c'; c.fillRect(0, 0, w, 62);
    c.fillStyle = '#17181c'; c.font = '44px ' + FONT; c.textAlign = 'center'; for (const x of [128, 384]) c.fillText('+ 힘센전지', x, 47);
    c.fillStyle = '#fff'; c.font = '34px ' + FONT; for (const x of [128, 384]) c.fillText('D 1.5V', x, 230);
  }),
  aa: () => ctex(256, 128, (c, w, h) => {
    c.fillStyle = '#20407a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23c'; c.fillRect(0, 0, w, 38);
    c.fillStyle = '#fff'; c.font = '34px ' + FONT; c.textAlign = 'center'; c.fillText('AA', 64, 92); c.fillText('AA', 192, 92);
  }),
  tissue: () => ctex(512, 256, (c, w, h) => {
    c.fillStyle = '#38b6b0'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff';
    for (let i = 0; i < 34; i++) { const x = (i * 97) % w, y = (i * 61) % h, r = 8 + (i % 3) * 5; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.257) * r, y + Math.sin(k * 1.257) * r, r * .55, 0, 7); c.fill(); } }
    c.fillStyle = '#ffd23c'; for (let i = 0; i < 34; i++) { c.beginPath(); c.arc((i * 97) % w, (i * 61) % h, 5 + (i % 3) * 2, 0, 7); c.fill(); }
  }),
};
const steel = () => M('#cfd4da', .28, .9);
const tapeMat = c => M(c, .7);

function googly(s) { // 덜렁거리는 눈
  const g = new T.Group();
  const w = mesh(new T.SphereGeometry(s, 18, 12), M('#ffffff', .3)); w.scale.z = .42; g.add(w);
  const p = mesh(new T.SphereGeometry(s * .5, 14, 10), M('#101014', .25)); p.scale.z = .4; p.position.z = s * .34; g.add(p);
  g.userData.pupil = p; g.userData.s = s; return g;
}

// 몸통: 정면 +z. h = 반지름(x,y,z)
function buildBody(id) {
  const g = new T.Group(); let h, eye, sh, hip;
  if (id === 'cup') {
    h = [.56, .78, .56];
    g.add(mesh(cyl(.62, .45, 1.5, 32, 12, true), M('#fff', .85, 0, tex('cup', labels.cup), { side: T.DoubleSide })));
    const rim = mesh(new T.TorusGeometry(.62, .04, 8, 32), M('#fff', .8), 0, .75, 0); rim.rotation.x = Math.PI / 2; g.add(rim);
    g.add(mesh(cyl(.45, .45, .04, 28), M('#eee', .9), 0, -.7, 0)); eye = [.2, .55, .19, .2];
  } else if (id === 'can') {
    h = [.5, .84, .5];
    g.add(mesh(cyl(.5, .5, 1.36, 32, 12, true), M('#fff', .32, .55, tex('can', labels.can))));
    g.add(mesh(cyl(.4, .5, .14, 32), steel(), 0, .75, 0), mesh(cyl(.5, .4, .14, 32), steel(), 0, -.75, 0));
    const tab = mesh(new T.TorusGeometry(.1, .03, 6, 14), steel(), 0, .84, .08); tab.rotation.x = Math.PI / 2; g.add(tab); eye = [.16, .49, .19, .19];
  } else if (id === 'duck') {
    h = [.6, .86, .62]; const y = M('#ffcf1f', .45), o = M('#ff7a1a', .45);
    const b = mesh(new T.SphereGeometry(.62, 28, 20), y, 0, -.32, -.03); b.scale.set(1, .85, 1.06); g.add(b);
    g.add(mesh(new T.SphereGeometry(.45, 26, 18), y, 0, .42, .1));
    const k = mesh(new T.SphereGeometry(.2, 16, 10), o, 0, .33, .56); k.scale.set(1.15, .42, 1); g.add(k);
    const t = mesh(new T.ConeGeometry(.2, .45, 12), y, 0, -.12, -.68); t.rotation.x = -.9; g.add(t); eye = [.56, .5, .15, .17]; sh = [.56, -.05];
  } else if (id === 'spoon') {
    h = [.44, 1, .2];
    const bowl = mesh(new T.SphereGeometry(.5, 28, 20, 0, Math.PI * 2, 0, Math.PI / 2), M('#cfd4da', .22, .92, null, { side: T.DoubleSide }), 0, .45, .12);
    bowl.rotation.x = -Math.PI / 2; bowl.scale.set(.92, .42, 1.18); g.add(bowl);
    const neck = mesh(cyl(.09, .12, .5, 12, 5), steel(), 0, -.3, .02); g.add(neck);
    g.add(mesh(box(.28, .62, .09, 5), steel(), 0, -.72, 0)); eye = [.5, .06, .17, .19]; sh = [.17, -.22]; hip = [.17, -.92];
  } else if (id === 'cube') {
    h = [.6, .6, .6]; const C = ['#e2231a', '#ff8a1a', '#ffffff', '#ffd61f', '#1f9d4d', '#1f4fd8'];
    // 여섯 색 스티커와 검은 면을 그림 한 장에 모아 조각마다 한 번에 그린다
    const at = tex('cubeAtlas', () => ctex(512, 64, x => { x.fillStyle = '#141416'; x.fillRect(0, 0, 512, 64); C.forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.roundRect ? x.roundRect(i * 64 + 6, 6, 52, 52, 9) : x.rect(i * 64 + 6, 6, 52, 52); x.fill(); }); }));
    const cm = matCache.cube || (matCache.cube = M('#fff', .4, 0, at)), cmat = GFX.low ? cheap(cm.userData.full || cm) : cm.userData.full || cm;
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) {
      if (!x && !y && !z) continue; const b = box(.39, .39, .39), U = b.attributes.uv; b.clearGroups();
      [x > 0, x < 0, y > 0, y < 0, z > 0, z < 0].forEach((on, f) => { const k = on ? Math.floor(Math.random() * 6) : 6; for (let i = f * 4; i < f * 4 + 4; i++) U.setX(i, (k + .02 + U.getX(i) * .96) / 8); });
      g.add(mesh(b, cmat, x * .4, y * .4, z * .4));
    }
    eye = [.2, .61, .2, .22];
  } else if (id === 'dcell') {
    h = [.5, .8, .5];
    g.add(mesh(cyl(.5, .5, 1.4, 32, 12, true), M('#fff', .4, .3, tex('dcell', labels.dcell))));
    g.add(mesh(cyl(.47, .5, .06, 32), steel(), 0, .73, 0), mesh(cyl(.17, .17, .14, 20), steel(), 0, .8, 0), mesh(cyl(.5, .47, .06, 32), steel(), 0, -.73, 0)); eye = [.1, .49, .19, .2];
  } else if (id === 'tissue') {
    h = [.82, .5, .5];
    g.add(mesh(box(1.64, 1, 1, 12), M('#fff', .85, 0, tex('tissue', labels.tissue))));
    const slot = mesh(cyl(.3, .3, .02, 24), M('#1b6f6b', .9), 0, .505, 0); slot.scale.x = 1.8; g.add(slot);
    const geo = new T.PlaneGeometry(.8, .75, 8, 6), P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = P.getY(i) + .37; P.setXYZ(i, u * (.35 + v), v, Math.sin(u * 9) * .16 * (v + .2)); } geo.computeVertexNormals();
    const s = M('#ffffff', .95, 0, null, { side: T.DoubleSide }); g.add(mesh(geo, s, 0, .5, .05)); const g2 = mesh(geo.clone(), s, .05, .48, -.06); g2.rotation.y = .9; g.add(g2);
    eye = [.1, .51, .19, .24];
  } else {
    h = [.82, .82, .32];
    const r = [[.52, -.3], [.52, 0], [.52, .3], [.6, .31], [.7, .31], [.82, .3], [.82, .1], [.82, -.1], [.82, -.3], [.7, -.31], [.52, -.3]].map(p => new T.Vector2(...p));
    const ring = mesh(new T.LatheGeometry(r, 44), M('#c98f3f', .25, .05)); ring.rotation.x = Math.PI / 2; g.add(ring);
    const core = mesh(cyl(.525, .525, .63, 40, 1, true), M('#a98a63', .95, 0, null, { side: T.DoubleSide })); core.rotation.x = Math.PI / 2; g.add(core);
    const flap = mesh(box(.5, .03, .56, 3), M('#dba552', .25), .55, .72, 0); flap.rotation.z = -.35; g.add(flap); eye = [.62, .33, .19, .2];
  }
  sh = sh || [h[0] * 1.0, h[1] * .3]; hip = hip || [h[0] * .5, -h[1] * .88];
  const [ey, ez, es, gap] = eye, eyes = [-1, 1].map(s => { const e = googly(es * (s < 0 ? 1.08 : .95)); e.position.set(s * gap, ey, ez); g.add(e); return e; });
  const brow = [-1, 1].map(s => { const b = mesh(box(es * 1.5, es * .3, .05), M('#15151a', .8), s * gap, ey + es * 1.22, ez + .06); b.rotation.z = s * .38; g.add(b); return b; });
  return { g, h: V(...h), eyes, brow, sh, hip };
}

let clipGeo;
function clipGeometry() {
  if (clipGeo) return clipGeo;
  const P = []; const loop = (w, top, bot, a, b) => { for (let i = a; i <= b; i++) { const t = i / 6 * Math.PI; P.push(V(Math.cos(t) * w, (i <= 6 ? top : bot) + Math.sin(t) * w, 0)); } };
  loop(.1, .1, -.1, 0, 11); loop(.07, .06, -.06, 0, 9);
  return clipGeo = new T.TubeGeometry(new T.CatmullRomCurve3(P), 60, .017, 6);
}
// 팔다리: 위/아래 토막. 각 토막은 y=0 에서 -L/2 까지
function buildLimb(id) {
  const L = BY[id].len, H = L / 2, up = new T.Group(), lo = new T.Group();
  if (id === 'straw') {
    const C = ['#ff4b6e', '#fff', '#2fa8ff', '#ffd23c', '#fff', '#3ccf7c', '#ff8a2a'];
    [up, lo].forEach(g => {
      for (let i = 0; i < 7; i++) { const a = i * 1.047, r = i === 6 ? 0 : .085; g.add(mesh(cyl(.045, .045, H * rnd(.96, 1.06), 8, 4, true), M(C[i], .4, 0, null, { side: T.DoubleSide }), Math.cos(a) * r, -H / 2, Math.sin(a) * r)); }
      g.add(mesh(cyl(.14, .14, .1, 12), M('#f2e6b8', .8), 0, -H * .5, 0));
    });
  } else if (id === 'pencil') {
    const y = M('#ffb81c', .5);
    up.add(mesh(cyl(.09, .09, H * .74, 6, 4), y, 0, -H * .63, 0), mesh(cyl(.092, .092, H * .14, 14), steel(), 0, -H * .2, 0), mesh(cyl(.085, .085, H * .15, 14), M('#ff7f93', .9), 0, -H * .07, 0));
    lo.add(mesh(cyl(.09, .09, H * .68, 6, 4), y, 0, -H * .34, 0), mesh(cyl(.09, .03, H * .24, 12), M('#e7c08d', .9), 0, -H * .8, 0), mesh(cyl(.03, .004, H * .1, 8), M('#222', .5), 0, -H * .97, 0));
  } else if (id === 'chop') {
    const w = M('#e3bd83', .85); for (const s of [-1, 1]) { up.add(mesh(box(.085, H, .1, 3), w, s * .055, -H / 2, 0)); const m = mesh(cyl(.055, .03, H, 4, 4), w, s * .045, -H / 2, 0); m.rotation.y = .785; lo.add(m); }
  } else if (id === 'clip') {
    const C = [M('#d5d9de', .25, .9), M('#ff4b6e', .4, .3), M('#2fa8ff', .4, .3)];
    [up, lo].forEach((g, k) => { for (let i = 0; i < 3; i++) for (const o of [0, 1]) { const m = mesh(clipGeometry(), C[(i + k + o) % 3], o ? .05 : -.05, -H * (i + .5) / 3, o * .03); m.rotation.y = i % 2 ? 1.57 : .1; m.scale.set(1, 1.05, 1); g.add(m); } });
  } else if (id === 'spring') {
    [up, lo].forEach(g => { const P = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 12; P.push(V(Math.cos(a) * .14, -H * i / 90, Math.sin(a) * .14)); } g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P), 150, .026, 6), steel())); });
  } else if (id === 'binder') {
    const P = [[0, 0], [.13, -.1], [.1, -.5], [-.1, -.5], [-.13, -.1], [0, 0]].map(p => V(p[0], p[1] * H * 2, 0));
    up.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P), 50, .03, 6), steel()));
    const p2 = P.map(p => p.clone().multiplyScalar(.5)); lo.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p2), 40, .028, 6), steel()));
    const c = mesh(cyl(.25, .25, .36, 3, 3), M('#17171b', .35, .4), 0, -H * .72, 0); c.rotation.set(Math.PI / 2, 0, 0); c.rotation.z = Math.PI / 2; lo.add(c);
  } else if (id === 'aa') {
    [up, lo].forEach(g => g.add(mesh(cyl(.16, .16, H * .86, 20, 5), M('#fff', .4, .3, tex('aa', labels.aa)), 0, -H * .5, 0), mesh(cyl(.06, .06, H * .1, 12), steel(), 0, -H * .04, 0), mesh(cyl(.155, .155, H * .03, 20), steel(), 0, -H * .945, 0)));
  } else {
    const s = M('#9aa2ab', .35, .9); up.add(mesh(cyl(.105, .105, H, 14), s, 0, -H / 2, 0));
    for (let i = 0; i < 9; i++) { const r = mesh(new T.TorusGeometry(.108, .018, 5, 16), s, 0, -H * (i + .5) / 9, 0); r.rotation.x = 1.45; up.add(r); }
    lo.add(mesh(cyl(.115, .115, H * .8, 16), s, 0, -H * .4, 0), mesh(cyl(.25, .25, .2, 6), s, 0, -H * .86, 0));
  }
  fuse(up); fuse(lo); const th = BY[id].th; up.scale.set(th, 1, th); lo.scale.set(th, 1, th); return { up, lo, L, th };
}

// ---------- 스테이지 잡동사니 ---------- long: 손잡이에서 끝까지
const JUNK = {
  twig:   { name: '나뭇가지', g: 8,  h: [.09, .95, .09], hp: 4, mat: 'wood', make: g => { g.add(mesh(cyl(.06, .1, 1.9, 7, 4), M('#7a5230', .95))); const b = mesh(cyl(.03, .05, .5, 6), M('#7a5230', .95), .16, .35, 0); b.rotation.z = -.8; g.add(b); const l = mesh(new T.SphereGeometry(.13, 10, 6), M('#5aa83a', .8), .34, .55, 0); l.scale.set(1, .25, .6); g.add(l); } },
  stone:  { name: '조약돌', g: 60, h: [.3, .24, .28], hp: 9, mat: 'stone', make: g => { const m = mesh(new T.DodecahedronGeometry(.32, 1), M('#8d9096', .9, 0, null, { flatShading: true })); m.scale.set(1.05, .8, .95); g.add(m); } },
  cap:    { name: '병뚜껑', g: 2,  h: [.32, .09, .32], hp: 5, mat: 'metal', make: g => g.add(mesh(cyl(.29, .34, .16, 21), M('#1f4fd8', .35, .5)), mesh(cyl(.2, .2, .17, 20), M('#fff', .5))) },
  shovel: { name: '모래삽', g: 40, h: [.2, .8, .08], hp: 7, mat: 'plastic', make: g => { const r = M('#ff4b2b', .5); g.add(mesh(cyl(.06, .06, .95, 10), r, 0, -.3, 0), mesh(box(.42, .62, .07), r, 0, .48, 0)); const t = mesh(new T.TorusGeometry(.11, .04, 8, 16), r, 0, -.75, 0); g.add(t); } },
  acorn:  { name: '도토리', g: 4,  h: [.18, .22, .18], hp: 4, mat: 'wood', make: g => { const a = mesh(new T.SphereGeometry(.18, 16, 12), M('#b06a2c', .5)); a.scale.y = 1.2; const c = mesh(new T.SphereGeometry(.2, 16, 8, 0, 7, 0, 1.4), M('#6d4526', .95), 0, .05, 0); g.add(a, c, mesh(cyl(.025, .025, .12, 6), M('#6d4526', .9), 0, .27, 0)); } },
  marble: { name: '왕구슬', g: 20, h: [.24, .24, .24], hp: 8, ball: .24, mat: 'stone', make: g => g.add(mesh(new T.SphereGeometry(.24, 24, 16), M('#36c5e8', .08, .1, null, { transparent: true, opacity: .72 })), mesh(new T.TorusKnotGeometry(.09, .03, 40, 6), M('#ff5a36', .4))) },
  remote: { name: '리모컨', g: 90, h: [.22, .72, .1], hp: 8, mat: 'plastic', make: g => { g.add(mesh(box(.44, 1.44, .18), M('#25272d', .5))); for (let i = 0; i < 12; i++) g.add(mesh(cyl(.045, .045, .05, 10), M(i ? '#c9ccd2' : '#ff4b2b', .6), (i % 3 - 1) * .13, .5 - Math.floor(i / 3) * .2, .1)); g.children.forEach((c, i) => { if (i) c.rotation.x = Math.PI / 2; }); } },
  brick:  { name: '조립 블록', g: 3, h: [.38, .16, .2], hp: 6, mat: 'plastic', make: g => { const m = M('#ffd23c', .35); g.add(mesh(box(.76, .26, .4), m, 0, -.03, 0)); for (let i = 0; i < 8; i++) g.add(mesh(cyl(.06, .06, .08, 12), m, (i % 4 - 1.5) * .19, .13, i < 4 ? -.1 : .1)); } },
  key:    { name: '열쇠', g: 12, h: [.17, .5, .05], hp: 8, mat: 'metal', make: g => { const m = M('#d8b04a', .3, .85); g.add(mesh(box(.12, .72, .06), m, 0, .12, 0), mesh(box(.12, .08, .06), m, .1, .4, 0), mesh(box(.12, .08, .06), m, .1, .24, 0), mesh(new T.TorusGeometry(.15, .05, 8, 20), m, 0, -.36, 0)); } },
  comb:   { name: '머리빗', g: 20, h: [.17, .75, .05], hp: 5, mat: 'plastic', make: g => { const m = M('#ff6fa3', .4); g.add(mesh(box(.12, 1.5, .08), m, -.1, 0, 0)); for (let i = 0; i < 16; i++) g.add(mesh(box(.24, .035, .05), m, .06, -.25 + i * .063, 0)); } },
  dice:   { name: '주사위', g: 5,  h: [.21, .21, .21], hp: 7, mat: 'plastic', make: g => g.add(mesh(box(.42, .42, .42), M('#fff', .35, 0, tex('dice', () => ctex(64, 64, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#e2231a'; for (const [x, y] of [[16, 16], [48, 16], [32, 32], [16, 48], [48, 48]]) { c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); } }))))) },
  eraser: { name: '지우개', g: 20, h: [.24, .42, .13], hp: 7, mat: 'rubber', make: g => g.add(mesh(box(.44, .84, .24), M('#fafafa', .9)), mesh(box(.47, .52, .27), M('#1f4fd8', .8), 0, -.14, 0)) },
  chalk:  { name: '분필', g: 10, h: [.08, .5, .08], hp: 2, mat: 'stone', make: g => g.add(mesh(cyl(.075, .085, 1, 14), M('#fff7f0', 1))) },
  ruler:  { name: '15cm 자', g: 10, h: [.15, 1.05, .03], hp: 5, mat: 'plastic', make: g => g.add(mesh(box(.3, 2.1, .04), M('#fff', .3, 0, tex('ruler', () => ctex(64, 512, c => { c.fillStyle = '#ffe36b'; c.fillRect(0, 0, 64, 512); c.fillStyle = '#222'; for (let i = 0; i < 75; i++) c.fillRect(0, 8 + i * 6.6, i % 5 ? 14 : 28, 2); }))))) },
  sharp:  { name: '연필깎이', g: 15, h: [.2, .26, .15], hp: 8, mat: 'metal', make: g => { g.add(mesh(box(.38, .5, .26), M('#ff4b2b', .4))); const b = mesh(box(.3, .42, .03), steel(), 0, 0, .15); b.rotation.x = .12; g.add(b); } },
  brush:  { name: '붓', g: 14, h: [.08, .95, .08], hp: 5, mat: 'wood', make: g => g.add(mesh(cyl(.05, .035, 1.35, 10), M('#e2231a', .4), 0, -.27, 0), mesh(cyl(.07, .05, .2, 12), steel(), 0, .5, 0), mesh(cyl(.01, .08, .36, 12), M('#3a2a20', 1), 0, .77, 0)) },

  // ---- 두 배 크기의 큰 물건: 무거워서 휘두르면 몸이 끌려간다
  log:    { big: 1, name: '통나무', g: 260, h: [.21, .95, .21], hp: 9, mat: 'wood', make: g => { g.add(mesh(cyl(.2, .22, 1.9, 14, 4), M('#7a5230', 1)), mesh(cyl(.17, .17, 1.92, 14), M('#e0b77f', .9))); const b = mesh(cyl(.07, .09, .34, 8), M('#7a5230', 1), .24, .3, 0); b.rotation.z = -1; g.add(b); } },
  rock:   { big: 1, name: '바윗돌', g: 480, h: [.34, .32, .3], hp: 12, mat: 'stone', make: g => { const m = mesh(new T.DodecahedronGeometry(.36, 1), M('#7d828b', .95, 0, null, { flatShading: true })); m.scale.set(1.08, .95, .95); g.add(m); } },
  water:  { big: 1, name: '물뿌리개', g: 180, h: [.3, .5, .28], hp: 8, mat: 'plastic', make: g => { const c = M('#19955b', .4); g.add(mesh(cyl(.27, .3, .6, 22), c, 0, .15, 0)); const s = mesh(cyl(.05, .08, .62, 10), c, .42, .28, 0); s.rotation.z = -.8; g.add(s); const r = mesh(cyl(.14, .06, .12, 14), M('#ffc21a', .4), .68, .5, 0); r.rotation.z = -.8; g.add(r); const t = mesh(new T.TorusGeometry(.2, .045, 8, 20), c, 0, -.3, 0); g.add(t); } },
  dumb:   { big: 1, name: '아령', g: 1000, h: [.24, .52, .24], hp: 16, mat: 'metal', make: g => { const m = M('#e2413a', .45, .1); g.add(mesh(cyl(.075, .075, .8, 14), steel()), mesh(cyl(.24, .24, .26, 6), m, 0, .38, 0), mesh(cyl(.24, .24, .26, 6), m, 0, -.38, 0)); } },
  pan:    { big: 1, name: '프라이팬', g: 650, h: [.42, .92, .09], hp: 14, mat: 'metal', make: g => { const k = M('#2a2c33', .4, .5), p = mesh(cyl(.42, .34, .14, 32), k, 0, .5, 0); p.rotation.x = Math.PI / 2; const i = mesh(cyl(.36, .36, .02, 32), M('#4a4e59', .3, .6), 0, .5, .072); i.rotation.x = Math.PI / 2; g.add(p, i, mesh(box(.12, .85, .08), M('#7a4a2a', .7), 0, -.42, 0)); } },
  mug:    { big: 1, name: '머그컵', g: 340, h: [.32, .36, .32], hp: 7, mat: 'stone', make: g => { const w = M('#fff4e2', .3, 0, null, { side: T.DoubleSide }); g.add(mesh(cyl(.3, .28, .64, 28, 1, true), w), mesh(cyl(.28, .28, .04, 28), w, 0, -.3, 0), mesh(cyl(.27, .27, .02, 28), M('#5a3522', .3), 0, .18, 0), mesh(cyl(.305, .3, .1, 28, 1, true), M('#1f6fe5', .4), 0, .1, 0)); const t = mesh(new T.TorusGeometry(.17, .045, 10, 22, Math.PI), w, .28, 0, 0); t.rotation.z = -Math.PI / 2; g.add(t); } },
  dict:   { big: 1, name: '국어사전', g: 900, h: [.4, .55, .17], hp: 14, mat: 'paper', make: g => g.add(mesh(box(.72, 1.02, .28), M('#fbf3dd', .95)), mesh(box(.8, 1.1, .05), M('#fff', .6, 0, tex('dict', () => ctex(256, 352, c => { c.fillStyle = '#a3231b'; c.fillRect(0, 0, 256, 352); c.strokeStyle = '#ffd76b'; c.lineWidth = 6; c.strokeRect(16, 16, 224, 320); c.fillStyle = '#ffd76b'; c.font = '64px ' + FONT; c.textAlign = 'center'; c.fillText('국어', 128, 140); c.fillText('사전', 128, 215); }))), 0, 0, .15), mesh(box(.8, 1.1, .05), M('#a3231b', .6), 0, 0, -.15), mesh(box(.05, 1.1, .34), M('#a3231b', .6), -.39, 0, 0)) },
  flask:  { big: 1, name: '보온병', g: 320, h: [.2, .72, .2], hp: 11, mat: 'metal', make: g => g.add(mesh(cyl(.2, .2, 1.05, 26), M('#1f6fe5', .3, .4), 0, -.18, 0), mesh(cyl(.16, .2, .1, 26), steel(), 0, .4, 0), mesh(cyl(.16, .16, .26, 22), M('#f4f5f7', .4), 0, .58, 0)) },
  pcase:  { big: 1, name: '꽉 찬 필통', g: 210, h: [.24, .75, .15], hp: 10, mat: 'plastic', make: g => { g.add(mesh(roundBox(.46, 1.48, .28, .1), M('#ff6fa3', .6))); g.add(mesh(box(.03, 1.3, .02), steel(), .1, 0, .14)); for (const y of [-.35, .1]) { const h = mesh(new T.SphereGeometry(.09, 12, 8), M('#ffd23c', .5), -.07, y, .12); h.scale.z = .4; g.add(h); } } },
};
