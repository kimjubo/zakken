// 스테이지별 전투 음악 (모두 자작곡). 각 곡은 16분음표 한 칸마다 step(k, t)를 부른다
const TRACKS = (() => {
  const at16 = (L, k) => L.filter(n => n[0] === k);
  // 소리 도구. o: 오실레이터 한 음, 어택/릴리즈와 비브라토를 줄 수 있다
  const kit = ({ ac, tone, noise, hz }) => ({
    ac, tone, noise, hz,
    o(n, t, len, vol, dst, { type = 'sawtooth', det = 0, a = .006, r = .04, vib = 0, from = 0 } = {}) {
      const s = ac.createOscillator(), g = ac.createGain(), f = hz(n); s.type = type; s.detune.value = det; s.frequency.setValueAtTime(from ? hz(from) : f, t); if (from) s.frequency.exponentialRampToValueAtTime(f, t + .06);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, Math.max(t + a, t + len - r)); g.gain.linearRampToValueAtTime(0, t + len + r); s.connect(g); g.connect(dst);
      if (vib) { const l = ac.createOscillator(), d = ac.createGain(); l.frequency.value = 5.6; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(vib, t + Math.min(.35, len * .5)); l.connect(d); d.connect(s.detune); l.start(t); l.stop(t + len + r); }
      s.start(t); s.stop(t + len + r + .02);
    },
    gain(v, dst) { const g = ac.createGain(); g.gain.value = v; g.connect(dst); return g; },
    filt(type, f, q, dst) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dst); return b; },
    hall(sec, wet, dst) { const n = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); } const v = ac.createConvolver(); v.buffer = b; const g = ac.createGain(); g.gain.value = wet; v.connect(g); g.connect(dst); return v; },
  });

  // 놀이터: 168BPM 다장조. 엇박 기타와 뜀뛰는 베이스, 장난감 리드
  const PC = [[60,64,67],[57,60,64],[53,57,60],[55,59,62],[60,64,67],[57,60,64],[50,53,57],[55,59,62],[53,57,60],[55,59,62],[52,55,59],[57,60,64],[53,57,60],[55,59,62],[60,64,67],[60,64,67]];
  const PM = [[[0,72,2],[2,76,2],[4,79,4],[8,76,2],[10,79,2],[12,84,4]],[[0,81,3],[3,79,3],[6,76,2],[8,72,6]],[[0,77,2],[2,81,2],[4,84,4],[8,81,2],[10,77,2],[12,81,4]],[[0,79,6],[6,74,2],[8,79,2],[10,83,2],[12,86,4]],[[0,88,2],[2,86,2],[4,84,4],[8,79,2],[10,84,2],[12,88,4]],[[0,84,3],[3,81,3],[6,76,2],[8,81,6]],[[0,77,2],[2,81,2],[4,86,2],[6,84,2],[8,81,2],[10,79,2],[12,77,4]],[[0,79,2],[2,83,2],[4,86,4],[8,83,4],[12,79,4]],
    [[0,81,6],[6,84,2],[8,81,4],[12,77,4]],[[0,83,6],[6,86,2],[8,83,8]],[[0,79,2],[2,83,2],[4,88,4],[8,86,2],[10,83,2],[12,79,4]],[[0,81,8],[8,84,4],[12,88,4]],[[0,89,4],[4,88,2],[6,86,2],[8,84,4],[12,81,4]],[[0,86,4],[4,84,2],[6,83,2],[8,79,4],[12,83,4]],[[0,84,2],[4,84,2],[6,88,2],[8,91,6]],[[0,96,4],[8,84,2],[10,79,2],[12,84,4]]];
  const playground = (K, out) => { const st = 60 / 168 / 4, lp = K.filt('lowpass', 3600, .7, out), room = K.hall(.7, .3, out); return { st, step(k, t) {
    const i = k % 16, bar = Math.floor(k / 16) % 16, c = PC[bar], B = bar > 7, calm = bar === 8 || bar === 9;
    if (i % 8 === 0) K.tone(150, .13, .8, 'sine', 45, t, out); if (i % 8 === 4) { K.noise(.11, .5, 1900, .7, 'bandpass', t, out); K.noise(.04, .3, 5200, .8, 'highpass', t, out); }
    if (i % 2 === 0) K.noise(i % 4 === 2 ? .05 : .02, i % 4 === 2 ? .24 : .12, 8000, 1, 'highpass', t, out);
    if (i % 4 === 2 && !calm) for (const n of c) K.o(n, t, st * .8, .075, lp, { type: 'square' }); // 엇박 쿵짝
    const b = [c[0], 0, 0, 0, c[2], 0, 0, 0, c[0], 0, 0, 0, c[1], 0, c[2], 0][i]; if (b) K.o(b - 24 + (i === 8 ? 12 : 0), t, st * 2.4, .36, out, { type: 'triangle' });
    for (const [, n, l] of at16(PM[bar], i)) { K.o(n, t, l * st * .8, .085, lp, { type: 'square', vib: l > 3 ? 14 : 0 }); K.o(n + (B ? -12 : 12), t, l * st * .6, B ? .07 : .03, room, { type: B ? 'sawtooth' : 'triangle' }); }
    if (calm || bar === 7) K.tone(K.hz([c[0], c[1], c[2], c[1]][i % 4] + 24), .16, .1, 'sine', K.hz([c[0], c[1], c[2], c[1]][i % 4] + 24), t, room); // 실로폰
    if (bar % 8 === 7 && i > 9) K.tone(300 - i * 10, .1, .4, 'sine', 90, t, out);
  } }; };

  // 거실: 116BPM 라단조 펑크. 튕기는 베이스, 와우 건반, 브라스 찌르기. 16분을 살짝 절뚝이게
  const LC = [[50,53,57,60],[50,53,57,60],[55,59,62,65],[55,59,62,65],[50,53,57,60],[50,53,57,60],[58,62,65,69],[57,61,64,67]];
  const LB = [[0,0,2],[3,12,1],[6,0,1],[7,10,1],[8,12,1],[10,7,2],[13,10,1],[14,12,1]], LB2 = [[0,0,2],[2,0,1],[5,12,1],[6,10,1],[8,7,2],[11,5,1],[12,3,1],[14,5,1],[15,7,1]];
  const LM = [[[0,74,2],[3,77,1],[4,79,2],[7,81,3],[12,79,1],[14,77,2]],[[0,74,3],[6,72,1],[7,74,5]],[[0,79,2],[3,81,1],[4,83,2],[7,86,3],[12,83,2],[14,81,2]],[[0,79,6],[10,77,2],[12,79,2],[14,81,2]],[[0,86,2],[3,84,1],[4,81,2],[7,84,3],[12,81,1],[14,79,2]],[[0,81,3],[4,79,1],[6,77,1],[7,74,6]],[[0,82,3],[4,81,2],[7,77,3],[12,82,2],[14,86,2]],[[0,85,4],[6,88,2],[8,85,2],[10,81,2],[12,79,4]]];
  const living = (K, out) => { const st = 60 / 116 / 4, bs = K.filt('lowpass', 900, 5, out), wah = K.filt('bandpass', 1200, 3.5, out), br = K.filt('lowpass', 2600, .8, out), room = K.hall(1, .22, out); br.connect(room); return { st, step(k, t0) {
    const i = k % 16, bar = Math.floor(k / 16) % 16, c = LC[bar % 8], t = t0 + (i % 2 ? st * .24 : 0), solo = bar >= 8;
    if ([0, 6, 10].includes(i)) K.tone(140, .15, .85, 'sine', 44, t, out); if (i === 4 || i === 12) { K.noise(.15, .55, 1700, .7, 'bandpass', t, out); K.tone(210, .09, .3, 'triangle', 130, t, out); } if ([7, 9, 15].includes(i)) K.noise(.04, .13, 1900, .8, 'bandpass', t, out);
    K.noise(i % 8 === 6 ? .16 : .03, i % 2 ? .1 : .22, 8200, .9, 'highpass', t, out);
    for (const [, n, l] of at16(bar % 4 === 3 ? LB2 : LB, i)) { bs.frequency.setValueAtTime(n > 9 ? 2600 : 1500, t); bs.frequency.exponentialRampToValueAtTime(260, t + st * 1.6); K.o(c[0] - 24 + n, t, l * st * .8, .42, bs); K.o(c[0] - 24 + n, t, l * st * .7, .2, out, { type: 'triangle' }); }
    if ([2, 5, 8, 11, 14].includes(i)) { wah.frequency.setValueAtTime(500, t); wah.frequency.exponentialRampToValueAtTime(2300, t + st * .8); for (const n of c) K.o(n + 12, t, st * .7, .13, wah); }
    if (bar % 2 && (i === 0 || i === 3) || bar % 8 === 7 && i % 4 === 0) for (const n of c) for (const d of [-9, 9]) K.o(n + 12, t, st * 1.3, .05, br, { det: d, a: .012 });
    if (solo) for (const [, n, l] of at16(LM[bar % 8], i)) { for (const d of [-7, 7]) K.o(n, t, l * st * .9, .085, br, { det: d, vib: l > 2 ? 22 : 0, a: .015, from: l > 2 ? n - 1 : 0 }); }
    else if (bar > 3) for (const [, n] of at16(LM[bar % 8], i)) K.tone(K.hz(n), .35, .16, 'sine', K.hz(n), t, room);
  } }; };

  // 교실: 보스전 오페라. 138BPM 라단조. 현악 오스티나토, 팀파니, 합창, 오르간, 후반엔 소프라노
  const SC = [[38,50,53,57],[38,50,53,57],[34,50,53,58],[33,49,52,57],[38,50,53,57],[31,50,55,58],[34,50,53,58],[33,49,52,57],[29,53,57,60],[36,52,55,60],[31,50,55,58],[38,50,53,57],[34,50,53,58],[31,50,55,58],[33,49,52,57],[33,49,55,57]];
  const CHANT = [[0,3],[4,3],[8,1.6],[10,1.6],[12,3.6]], CTOP = [69,69,70,69,74,74,74,73];
  const ARIA = { 8: [[0,77,6],[6,76,2],[8,77,4],[12,81,4]], 9: [[0,79,8],[8,76,4],[12,72,4]], 10: [[0,74,4],[4,79,4],[8,82,6],[14,81,2]], 11: [[0,81,12],[12,77,4]], 12: [[0,82,6],[6,81,2],[8,79,4],[12,77,4]], 13: [[0,79,4],[4,82,4],[8,86,8]], 14: [[0,85,8],[8,88,8]], 15: [[0,88,3],[3,86,1],[4,85,4],[8,81,2],[10,85,2],[12,88,4]] };
  const school = (K, out) => {
    const st = 60 / 138 / 4, hall = K.hall(2.6, .55, out), dry = K.gain(.75, out), bus = K.gain(1, dry); bus.connect(hall);
    const ah = K.gain(1, K.filt('lowpass', 5200, .5, bus)), form = [[640, 5, 1.5], [1150, 7, 1.1], [2700, 8, .5]].map(([f, q, g]) => K.filt('bandpass', f, q, K.gain(g, ah))); // 모음 '아' 포먼트
    const sing = (n, t, len, v) => { for (const F of form) for (const d of [-13, 4, 12]) K.o(n, t, len, v, F, { det: d, a: .05, r: .1, vib: 13 }); };
    const str = K.filt('lowpass', 3000, .8, bus), brass = K.filt('lowpass', 1300, 1, bus), organ = K.gain(1, bus), sop = K.filt('peaking', 2900, 1.6, bus); sop.gain.value = 9;
    const timp = (n, t, v) => { K.tone(K.hz(n) * 1.3, .5, v, 'sine', K.hz(n), t, bus); K.noise(.05, v * .4, 320, .8, 'lowpass', t, bus); };
    return { st, step(k, t) {
      const i = k % 16, bar = Math.floor(k / 16) % 16, c = SC[bar], aria = bar > 7, end = bar % 8 === 7;
      const O = [c[1], c[1], c[3], c[1], c[2], c[1], c[3], c[2]][i % 8] + 12; for (const d of [-8, 8]) K.o(O, t, st * .55, i % 4 ? .055 : .085, str, { det: d, r: .02 }); // 현악
      if ([0, 6, 8, 14].includes(i) || end && i > 9) timp(c[0] + (i === 8 ? 7 : 0), t, i ? .5 : .85); if (i === 0) K.noise(1.3, bar % 4 ? .12 : .4, 5200, .5, 'highpass', t, bus);
      if (i % 8 === 4 || end && i % 2 === 0) K.noise(.12, .3, 1700, .7, 'bandpass', t, bus); if (i % 4 === 0) K.tone(110, .12, .5, 'sine', 42, t, dry);
      if (i === 0) for (const [n, v] of [[c[0], .16], [c[0] + 12, .1], [c[1] + 12, .035], [c[2] + 12, .035], [c[3] + 12, .035]]) K.o(n, t, st * 15.5, v, organ, { type: 'triangle', a: .03 }); // 오르간
      if (i === 0 || i === 6 || i === 8) for (const d of [-9, 9]) { K.o(c[0] + 12, t, st * (i === 8 ? 6 : 2.6), .1, brass, { det: d, a: .03 }); K.o(c[0] + 19, t, st * 2.2, .05, brass, { det: d, a: .03 }); }
      if (!aria) { for (const [p, l] of CHANT) if (p === i) { sing(CTOP[bar], t, l * st, .1); sing(CTOP[bar] - 12, t, l * st, .09); sing(c[2], t, l * st, .07); } }
      else { if (i % 8 === 0) for (const n of [c[1], c[2], c[3]]) sing(n + 12, t, st * 7.4, .05); for (const [, n, l] of at16(ARIA[bar], i)) { K.o(n, t, l * st * .97, .17, sop, { type: 'triangle', a: .06, r: .08, vib: l > 3 ? 48 : 18 }); K.o(n, t, l * st * .97, .05, sop, { a: .06, r: .08, vib: l > 3 ? 48 : 18 }); } }
      if (bar % 8 === 0 && i === 0) for (const [m, v] of [[1, .22], [2.4, .12], [3.9, .07]]) K.tone(293.7 * m, 3, v, 'sine', 293.7 * m, t, hall); // 종
    } };
  };
  // 과자 판: 144BPM 가단조. 마림바 물결과 라틴 베이스, 뒤로 갈수록 급해지는 북
  const NC = [[45,57,60,64],[41,57,60,65],[38,57,62,65],[40,56,59,64],[45,57,60,64],[43,55,59,62],[41,57,60,65],[40,56,59,64]];
  const NM = [[[0,76,3],[3,74,3],[6,72,2],[8,69,6]],[[0,72,3],[3,74,3],[6,76,2],[8,77,6]],[[0,81,3],[3,77,3],[6,74,2],[8,77,4],[12,74,4]],[[0,76,4],[4,80,4],[8,83,8]],[[0,84,3],[3,83,3],[6,81,2],[8,76,6]],[[0,79,3],[3,78,3],[6,79,2],[8,83,4],[12,79,4]],[[0,81,3],[3,77,3],[6,72,2],[8,77,2],[10,81,2],[12,84,4]],[[0,83,4],[4,80,4],[8,76,4],[12,80,4]]];
  const snack = (K, out) => {
    const st = 60 / 144 / 4, room = K.hall(.8, .28, out), lead = K.filt('lowpass', 2600, .9, out), bs = K.filt('lowpass', 900, 1, out); lead.connect(room);
    const mar = (n, t, v) => { K.tone(K.hz(n), .26, v, 'sine', K.hz(n), t, room); K.tone(K.hz(n), .22, v, 'sine', K.hz(n), t, out); K.tone(K.hz(n) * 3.9, .05, v * .4, 'sine', K.hz(n) * 3.9, t, out); };
    return { st, step(k, t) {
      const i = k % 16, bar = Math.floor(k / 16) % 32, c = NC[bar % 8], hot = bar > 15;
      mar(c[1 + [0, 1, 2, 1, 0, 2, 1, 2][i % 8]] + (i % 16 > 7 ? 12 : 0), t, i % 3 ? .13 : .24);
      if ([0, 6, 8, 14].includes(i)) K.o(c[0] + (i === 6 || i === 14 ? 7 : 0) - (c[0] > 43 ? 12 : 0), t, st * 1.8, .42, bs, { type: 'sawtooth' });
      if ([0, 3, 6, 10, 12].includes(i)) K.noise(.035, .32, 2500, 6, 'bandpass', t, room); K.noise(.03, i % 4 === 2 ? .17 : .08, 8000, .9, 'highpass', t, out);
      if (i % 8 === 0 || hot && i % 4 === 0) K.tone(130, .14, .7, 'sine', 46, t, out); if (i % 8 === 4) K.noise(.1, .36, 1900, .8, 'bandpass', t, out);
      if ([7, 11, 14, 15].includes(i)) K.tone(i > 11 ? 330 : 250, .1, .22, 'sine', i > 11 ? 250 : 190, t, room); if (hot && bar % 4 === 3 && i > 7) K.tone(300 - i * 10, .08, .3, 'sine', 120, t, out);
      if (bar > 3) for (const [, n, l] of at16(NM[bar % 8], i)) { K.o(n, t, l * st * .85, .09, lead, { det: -6, a: .012, vib: l > 3 ? 18 : 0 }); K.o(n - 12, t, l * st * .85, .07, lead, { type: 'square', a: .012 }); if (hot) K.o(n + (n % 12 === 9 ? 3 : 4), t, l * st * .8, .04, lead, { a: .012 }); }
    } };
  };
  // 피아노: 172BPM 다장조 부기우기, 12마디 블루스
  const BR = [0,0,0,0,5,5,0,0,7,5,0,7], BL = [0,4,7,9,10,9,7,4], BLICK = [[[0,75],[1,76],[4,79],[6,81],[8,84],[12,82],[14,79]],[[0,84],[2,82],[4,79],[6,78],[8,77],[10,75],[12,72]],[[2,79],[4,82],[6,84],[10,87],[12,88],[14,84]],[[0,72],[2,75],[3,76],[6,79],[8,81],[10,82],[12,84]]];
  const piano = (K, out) => {
    const st = 60 / 172 / 4, room = K.hall(1, .22, out), cut = K.filt('lowpass', 4200, .6, out); cut.connect(room);
    const key = (n, t, v, len = .4) => { const f = K.hz(n); K.tone(f, len, v, 'triangle', f, t, cut); K.tone(f * 2.003, len * .6, v * .4, 'sine', f * 2.003, t, cut); K.tone(f * 1.003, len * .8, v * .28, 'sawtooth', f * 1.003, t, cut); };
    return { st, step(k, t) {
      const i = k % 16, bar = Math.floor(k / 16) % 24, r = BR[bar % 12], root = 36 + r, solo = bar > 11; if (i % 4 === 2) t += st * .55; // 통통 튀는 박자
      if (i % 2 === 0) { key(root + BL[i / 2], t, .4, .3); key(root + 12 + BL[i / 2], t, .2, .25); }
      if (solo || bar % 4 === 3) { for (const [p, n] of BLICK[(bar + (r ? 1 : 0)) % 4]) if (p === i) { key(n + (r === 5 ? 5 : r === 7 ? -5 : 0), t, .32, .35); key(n - 12 + (r === 5 ? 5 : r === 7 ? -5 : 0), t, .1, .3); } }
      if (!solo && [0, 6, 10].includes(i) || solo && i === 6) for (const n of [4, 7, 10]) key(60 + (r > 5 ? r - 12 : r) + n, t, .15, .22);
      if (i % 8 === 0) K.tone(120, .13, .6, 'sine', 46, t, out); if (i % 8 === 4) { K.noise(.1, .3, 2000, .7, 'bandpass', t, out); K.noise(.05, .2, 1300, 1.4, 'bandpass', t, room); } if (i % 4 === 0 || i % 4 === 2) K.noise(.04, i % 8 === 4 ? .16 : .1, 7600, .9, 'highpass', t, out);
      if (bar % 12 === 0 && i === 0) K.noise(1, .26, 5200, .5, 'highpass', t, out);
    } };
  };
  // 승리: 132BPM 라장조. 두 마디 팡파르 뒤에 손뼉과 작은북이 붙는 금관 행진곡, 16마디 반복
  const FAN = [[[0,69,2],[2,69,1],[3,69,1],[4,74,4],[8,78,2],[10,76,2],[12,78,4]],[[0,81,8],[8,76,2],[10,78,2],[12,81,4]]];
  const WC = [[50,54,57],[43,47,50],[45,49,52],[50,54,57],[47,50,54],[43,47,50],[45,49,52],[50,54,57],[43,47,50],[45,49,52],[42,45,49],[47,50,54],[43,47,50],[45,49,52],[50,54,57],[50,54,57]];
  const WM = [[[0,78,3],[3,78,1],[4,81,4],[8,78,2],[10,76,2],[12,74,4]],[[0,79,3],[3,79,1],[4,83,4],[8,81,2],[10,79,2],[12,83,4]],[[0,81,6],[6,79,2],[8,76,4],[12,73,4]],[[0,74,2],[2,76,2],[4,78,2],[6,79,2],[8,81,8]],[[0,83,3],[3,83,1],[4,86,4],[8,83,2],[10,81,2],[12,78,4]],[[0,79,4],[4,83,4],[8,86,6],[14,83,2]],[[0,85,4],[4,83,2],[6,81,2],[8,79,4],[12,76,4]],[[0,74,4],[4,78,2],[6,81,2],[8,86,8]],
    [[0,83,6],[6,81,2],[8,79,4],[12,83,4]],[[0,85,6],[6,83,2],[8,81,8]],[[0,81,3],[3,78,1],[4,85,4],[8,81,4],[12,78,4]],[[0,86,6],[6,85,2],[8,83,8]],[[0,83,2],[2,86,2],[4,88,4],[8,86,2],[10,83,2],[12,79,4]],[[0,81,2],[2,83,2],[4,85,4],[8,88,6],[14,85,2]],[[0,86,3],[3,86,1],[4,90,4],[8,86,4],[12,81,4]],[[0,86,2],[3,86,1],[4,86,8],[12,81,4]]];
  const win = (K, out) => {
    const st = 60 / 132 / 4, room = K.hall(1.3, .3, out), lead = K.filt('lowpass', 3400, .8, out), horn = K.filt('lowpass', 1700, .8, out); lead.connect(room); horn.connect(room);
    const brass = (n, t, len, v, dst) => { for (const d of [-7, 7]) K.o(n, t, len, v, dst, { det: d, a: .02, r: .05, vib: len > .5 ? 14 : 0 }); };
    const snare = (t, v) => { K.noise(.1, v, 2100, .7, 'bandpass', t, out); K.noise(.05, v * .6, 5600, .8, 'highpass', t, out); };
    return { st, step(k, t) {
      const i = k % 16, intro = k < 32, bar = intro ? k >> 4 : ((k - 32) >> 4) % 16, c = intro ? [[50,54,57],[45,49,52]][bar] : WC[bar], B = !intro && bar > 7;
      for (const [, n, l] of at16((intro ? FAN : WM)[bar], i)) { brass(n, t, l * st * .88, .12, lead); brass(n - 12, t, l * st * .88, intro ? .1 : .055, horn); if (!intro) K.o(n + 12, t, l * st * .5, .05, room, { type: 'triangle', a: .004, r: .12 }); }
      if (intro) { if (i === 0) { K.tone(120, .4, .8, 'sine', 48, t, out); K.noise(1.1, .32, 5200, .5, 'highpass', t, out); for (const n of c) brass(n + 12, t, st * 14, .05, horn); } if (bar && i > 7) snare(t, .16 + (i - 8) * .045); return; }
      if (i % 4 === 0) { K.tone(140, .13, .75, 'sine', 45, t, out); K.o(c[0] - (i % 8 ? 5 : 0), t, st * 2.6, .3, out, { type: 'triangle' }); K.o(c[0] - (i % 8 ? 5 : 0), t, st * 2.2, .07, horn, { type: 'square' }); }
      if (i % 8 === 4) { snare(t, .42); for (const d of [0, .012, .025]) K.noise(.07, .26, 1300, 1.4, 'bandpass', t + d, out); } else if (bar % 4 === 3 && i > 11 || i === 7 || i === 15) snare(t, .2);
      if (i % 4 === 2) for (const n of c) brass(n + 12, t, st * 1.1, .05, horn); K.noise(i % 2 ? .018 : .035, i % 4 === 2 ? .2 : .09, 8200, .9, 'highpass', t, out);
      if (B && i % 2 === 0) K.o(c[(i / 2) % 3] + 36, t, st * .8, .05, room, { type: 'triangle', a: .003, r: .1 }); if (bar % 8 === 0 && i === 0) K.noise(1.2, .3, 5200, .5, 'highpass', t, out);
    } };
  };
  const mk = f => (tools, out) => f(kit(tools), out);
  return { playground: mk(playground), living: mk(living), school: mk(school), snack: mk(snack), piano: mk(piano), win: mk(win) };
})();
