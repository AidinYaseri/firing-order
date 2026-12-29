/* Firing Order sound engine. No samples: every engine is a list of crank angles
   turned into exhaust pulses, sent down simulated pipes. Runs in browser and Node. */
(function (root, make) { const m = make(); if (typeof module === 'object') module.exports = m; else root.FO = m; })(this, function () {
  const even = (n, order) => { const a = []; order.forEach((c, i) => a[c - 1] = i * 720 / n); return a; };
  /* fire: crank angle (0-720) at which each cylinder fires. rows: top view, cylinder numbers.
     bank: which exhaust pipe each cylinder feeds. head: header delay in ms per cylinder. */
  const ENGINES = [
    { id: 'single', name: 'Single', fire: [0], rows: [[1]], bank: [0], idle: 1250, red: 7000, pipe: 5.2, tone: 3200, decay: 3.6, lope: .1, paint: '#C9A877', ink: '#111111', cars: 'Dirt bikes, Royal Enfield, KTM 690', tell: 'One bang every two turns of the crank. You can almost count them.', near: ['vtwin', 'i3'] },
    { id: 'vtwin', name: '45° V-twin', fire: [0, 315], rows: [[1], [2]], bank: [0, 0], idle: 850, red: 5600, pipe: 8.6, tone: 2300, decay: 5, lope: .16, paint: '#19191B', ink: '#F2F2EE', cars: 'Harley-Davidson', tell: 'Two bangs close together, then a gap. That gap is the potato-potato.', near: ['single', 'rotary', 'cross4'] },
    { id: 'i3', name: 'Inline-3', fire: even(3, [1, 3, 2]), rows: [[1, 2, 3]], bank: [0, 0, 0], idle: 900, red: 7000, pipe: 6.2, tone: 3400, decay: 3, lope: .07, paint: '#EC6A9C', ink: '#111111', cars: 'GR Yaris, GR Corolla, Triumph Triple', tell: 'Even, but with a growl. It sounds like half of a straight-six because it is.', near: ['i4', 'i5', 'v6'] },
    { id: 'i4', name: 'Inline-4', fire: even(4, [1, 3, 4, 2]), rows: [[1, 2, 3, 4]], bank: [0, 0, 0, 0], idle: 850, red: 7400, pipe: 6, tone: 3300, decay: 2.7, lope: .05, paint: '#00A39B', ink: '#111111', cars: 'Civic Type R, Mazdaspeed 3, Golf GTI', tell: 'Smooth and even: a clean buzz with nothing hiding between the beats.', near: ['flat4', 'i3', 'cross4', 'rotary'] },
    { id: 'cross4', name: 'Crossplane inline-4', fire: [0, 450, 270, 540], rows: [[1, 2, 3, 4]], bank: [0, 0, 0, 0], idle: 1200, red: 13000, pipe: 3.6, tone: 5200, decay: 1.9, lope: .06, paint: '#2FA4E7', ink: '#111111', cars: 'Yamaha YZF-R1', tell: 'Four cylinders with uneven gaps. A superbike that growls like a small V8.', near: ['i4', 'v8cross', 'flat4'] },
    { id: 'flat4', name: 'Flat-4, unequal headers', fire: even(4, [1, 3, 2, 4]), rows: [[1, 3], [2, 4]], bank: [0, 0, 0, 0], head: [0, 4.6, 0, 4.6], hg: [1, .62, 1, .62], idle: 780, red: 7000, pipe: 8.2, tone: 2500, decay: 3.4, lope: .08, paint: '#0A3FA8', ink: '#FFFFFF', cars: 'Subaru WRX STI', tell: 'It fires evenly, but one side has longer pipes, so its pulses arrive late. That lopsided beat is the rumble.', near: ['i4', 'v8cross', 'i5'] },
    { id: 'i5', name: 'Inline-5', fire: even(5, [1, 2, 4, 5, 3]), rows: [[1, 2, 3, 4, 5]], bank: [0, 0, 0, 0, 0], hg: [1, .86, .8, .9, 1.06], idle: 830, red: 7600, pipe: 6.6, tone: 3600, decay: 2.8, lope: .06, paint: '#F4F4F0', ink: '#B3001B', cars: 'Audi RS3, Audi Quattro, Volvo 850', tell: 'Off-beat warble. Busier than a four, not as smooth as a six.', near: ['i4', 'v10', 'i6'] },
    { id: 'i6', name: 'Inline-6', fire: even(6, [1, 5, 3, 6, 2, 4]), rows: [[1, 2, 3, 4, 5, 6]], bank: [0, 0, 0, 0, 0, 0], idle: 800, red: 7400, pipe: 6.4, tone: 3700, decay: 2.5, lope: .03, paint: '#4C2A85', ink: '#FFFFFF', cars: 'Supra 2JZ, BMW M3, Skyline RB26', tell: 'Silky. One pure rising note with no lumps in it.', near: ['v6', 'v12', 'i5'] },
    { id: 'v6', name: 'V6', fire: even(6, [1, 2, 3, 4, 5, 6]), rows: [[1, 3, 5], [2, 4, 6]], bank: [0, 1, 0, 1, 0, 1], idle: 750, red: 7200, pipe: 7, tone: 2900, decay: 2.9, lope: .05, bg: [1, .78], paint: '#8E9499', ink: '#111111', cars: 'Nissan 350Z, GT-R, Camry TRD', tell: 'Like a straight-six with a raspy edge, because each side has its own pipe.', near: ['i6', 'i3', 'v8cross'] },
    { id: 'v8cross', name: 'Crossplane V8', fire: even(8, [1, 8, 4, 3, 6, 5, 7, 2]), rows: [[1, 3, 5, 7], [2, 4, 6, 8]], bank: [0, 1, 0, 1, 0, 1, 0, 1], idle: 680, red: 6600, pipe: 9.2, tone: 2500, decay: 4, lope: .13, bg: [1, .52], paint: '#F26A1B', ink: '#111111', cars: 'Mustang GT, Corvette, Charger', tell: 'The burble. Each side of the engine fires in an uneven rhythm: long, short, long.', near: ['v8flat', 'flat4', 'vtwin', 'v6'] },
    { id: 'v8flat', name: 'Flat-plane V8', fire: even(8, [1, 8, 3, 6, 7, 2, 5, 4]), rows: [[1, 3, 5, 7], [2, 4, 6, 8]], bank: [0, 1, 0, 1, 0, 1, 0, 1], idle: 950, red: 8800, pipe: 4.4, tone: 5200, decay: 2, lope: .03, bg: [1, .9], paint: '#C8102E', ink: '#FFFFFF', cars: 'Ferrari 458, Shelby GT350, Corvette Z06', tell: 'A V8 with no burble. It screams like two four-cylinders glued together.', near: ['v8cross', 'v10', 'i4'] },
    { id: 'v10', name: 'V10', fire: even(10, [1, 6, 5, 10, 2, 7, 3, 8, 4, 9]), rows: [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10]], bank: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1], idle: 950, red: 8900, pipe: 4.1, tone: 5600, decay: 1.8, lope: .03, bg: [1, .84], paint: '#7BC043', ink: '#111111', cars: 'Lamborghini Huracán, Lexus LFA, Audi R8', tell: 'A howl with a hard edge. Higher than a V8, rougher than a V12.', near: ['v12', 'v8flat', 'i5'] },
    { id: 'v12', name: 'V12', fire: even(12, [1, 7, 5, 11, 3, 9, 6, 12, 2, 8, 4, 10]), rows: [[1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12]], bank: [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1], idle: 900, red: 8900, pipe: 3.9, tone: 5800, decay: 1.6, lope: .015, bg: [1, .85], paint: '#0B5A3E', ink: '#FFFFFF', cars: 'Ferrari 812, Lamborghini Aventador, Pagani', tell: 'The highest, smoothest note here. Twelve pulses blur into one.', near: ['v10', 'i6', 'v8flat'] },
    { id: 'rotary', name: 'Two-rotor rotary', fire: [0, 180, 360, 540], rows: [[1, 2]], rotor: true, bank: [0, 0, 0, 0], idle: 1050, red: 9000, pipe: 5, tone: 6500, decay: 1.25, lope: .55, paint: '#F6C500', ink: '#111111', cars: 'Mazda RX-7, RX-8', tell: 'Brap. It stumbles at idle, then turns into a chainsaw. No pistons at all.', near: ['i4', 'vtwin', 'cross4'] }
  ];
  const byId = {}; ENGINES.forEach(e => byId[e.id] = e);
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  class Voice {
    constructor(def, sr, seed) {
      this.d = def; this.sr = sr; this.r = rng(seed || 7); this.phase = 0; this.fired = null;
      const n = def.fire.length;
      this.t = new Float64Array(n).fill(9); this.a = new Float64Array(n); this.last = 0;
      this.size = 4096; this.pipes = [0, 1].map(i => ({ buf: new Float32Array(4096), short: new Float32Array(4096), w: 0, lp: 0, ls: 0, D: def.pipe * (1 + i * .07) / 1000 * sr, S: 1.15 * (1 + i * .11) / 1000 * sr, dc: 0, prev: 0, m1: 0, m2: 0 }));
      this.nl = 0; this.pop = 0; this.boost = 0; this.wph = 0; this.bov = 0; this.pl = 0; this.gain = 1;
    }
    /* Fill L and R. rpm(i), load(i) give the state at each sample. */
    run(L, R, rpm, load, onFire) {
      const d = this.d, sr = this.sr, n = d.fire.length, dt = 1000 / sr, bg = d.bg || [1, 1], two = !!d.bg, turbo = d.turbo;
      for (let i = 0; i < L.length; i++) {
        const N = rpm(i), ld = load(i), hot = .35 + .65 * ld, slow = Math.max(0, 1 - (N - d.idle) / (d.idle * 1.6));
        const p0 = this.phase, p1 = p0 + N * 6 / sr;
        for (let c = 0; c < n; c++) {
          let f = d.fire[c]; if (f < p0) f += 720;
          if (f >= p0 && f < p1) {
            let amp = (hot + .12) * (d.hg ? d.hg[c] : 1) * (1 + (this.r() - .5) * (.1 + d.lope * slow * 2));
            if (d.rotor && this.r() < .34 * slow) amp *= .12;
            this.a[c] = amp; this.t[c] = -(d.head ? d.head[c] : 0) - this.r() * .08;
            if (onFire) onFire(c, i);
          }
        }
        this.phase = p1 >= 720 ? p1 - 720 : p1;
        const tauD = Math.min(d.decay, d.decay * .35 + 26000 / N * .22), tauA = .28 - .16 * ld;
        const x = [0, 0]; let envSum = 0;
        for (let c = 0; c < n; c++) {
          const t = this.t[c] += dt; if (t < 0 || t > tauD * 9) continue;
          const e = this.a[c] * (1 - Math.exp(-t / tauA)) * Math.exp(-t / tauD);
          x[d.bank[c]] += e; envSum += e;
        }
        const white = this.r() * 2 - 1; this.nl += (white - this.nl) * .35;
        if (ld < .12 && N > d.idle * 2 && this.r() < 9 / sr) this.pop = .8 + this.r() * .7;
        this.pop *= 1 - 1 / (.0035 * sr);
        const outs = [0, 0];
        for (let b = 0; b < (two ? 2 : 1); b++) {
          const P = this.pipes[b]; let v = x[b] + this.nl * x[b] * (.2 + .2 * ld) + this.pop * white * .5;
          const rd = (buf, D) => { const q = P.w - D, k = Math.floor(q), f = q - k; return buf[k & 4095] * (1 - f) + buf[k + 1 & 4095] * f; };
          P.ls += (rd(P.short, P.S) - P.ls) * .55; v = v - .45 * P.ls; P.short[P.w & 4095] = v;
          P.lp += (rd(P.buf, P.D) - P.lp) * .38; v = v - .62 * P.lp; P.buf[P.w & 4095] = v; P.w = P.w + 1;
          P.dc += (v - P.dc) * (2 * Math.PI * 38 / sr); let y = v - P.dc;
          const edge = y - P.prev; P.prev = y; y = y * .55 + edge * 2.6;
          const k = 1 - Math.exp(-2 * Math.PI * d.tone * (.45 + .75 * ld) * (d.quiet || 1) / sr);
          P.m1 += (y - P.m1) * k; P.m2 += (P.m1 - P.m2) * k; outs[b] = P.m2 * bg[b];
        }
        let w = 0;
        if (turbo) {
          const target = ld > .5 ? Math.min(1, N / d.red * 1.2) : 0;
          if (this.pl > .5 && ld <= .5 && this.boost > .35) this.bov = this.boost;
          this.pl = ld; this.boost += (target - this.boost) / (sr * (target > this.boost ? .5 : .12));
          this.wph += 2 * Math.PI * (2200 + 5200 * this.boost) / sr; this.bov *= 1 - 1 / (.13 * sr);
          w = Math.sin(this.wph) * .035 * this.boost ** 2 + (white - this.nl) * (.05 * this.boost ** 2 + .32 * this.bov * (.7 + .3 * Math.sin(this.last++ * 2 * Math.PI * 23 / sr)));
        }
        const mid = outs[0] + outs[1], side = (outs[0] - outs[1]) * (two ? .22 : 0), g = 1.5;
        L[i] = Math.tanh((mid + side) * g) * .8 + w; R[i] = Math.tanh((mid - side) * g) * .8 + w;
      }
    }
  }

  /* The clue every player hears: idle, two blips, one pull to redline. Returns rpm and load per time. */
  function clue(def, seed) {
    const r = rng(seed), b1 = .45 + r() * .15, b2 = .6 + r() * .15, dur = 7.2, step = .002, n = Math.ceil(dur / step), rp = new Float32Array(n + 2), lo = new Float32Array(n + 2);
    const span = def.red - def.idle; let N = def.idle, l = .25, cut = false;
    for (let i = 0; i < n + 2; i++) {
      const t = i * step; let target = def.idle, up = .16, th = .2;
      if (t > 1.5 && t < 1.78) { target = def.idle + span * b1 * 1.5; up = .26; th = .9; }
      else if (t > 2.45 && t < 2.8) { target = def.idle + span * b2 * 1.45; up = .27; th = 1; }
      else if (t > 3.6 && t < 6.1) { target = def.idle + span * 1.22; up = 1.35 - (t - 3.6) * .22; th = 1; }
      if (N > def.red * .985) cut = true; if (N < def.red * .945) cut = false; if (cut) { target = def.red * .85; th = .1; }
      N += (target - N) * step / (target > N ? up : (cut ? .12 : .42)); if (target === def.idle && t < 1.5) N = def.idle * (1 + .02 * Math.sin(t * 9));
      if (target === def.idle && N > def.idle * 1.25) th = .05;
      l += (th - l) * .06; rp[i] = N; lo[i] = l;
    }
    const at = (a, t) => { const q = Math.min(n, Math.max(0, t / step)), k = q | 0; return a[k] + (a[k + 1] - a[k]) * (q - k); };
    return { dur, rpm: t => at(rp, t), load: t => at(lo, t) };
  }
  const levelled = (L, R, target) => { // equal loudness, so volume is never the giveaway
    let s = 0, pk = 0; for (let i = 0; i < L.length; i++) { s += L[i] ** 2 + R[i] ** 2; pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); }
    const g = Math.min((target || .17) / Math.sqrt(s / L.length / 2 || 1), .97 / (pk || 1)); for (let i = 0; i < L.length; i++) { L[i] *= g; R[i] *= g; } return g;
  };
  function renderClue(def, sr, seed) {
    const c = clue(def, seed), n = Math.floor(c.dur * sr), L = new Float32Array(n), R = new Float32Array(n), fires = [];
    new Voice(def, sr, seed).run(L, R, i => c.rpm(i / sr), i => c.load(i / sr), (cyl, i) => fires.push([i / sr, cyl]));
    levelled(L, R); const f = sr * .25 | 0; for (let i = 0; i < f; i++) { const g = i / f; L[i] *= g; R[i] *= g; L[n - 1 - i] *= g; R[n - 1 - i] *= g; }
    return { L, R, clue: c, fires };
  }

  /* Same five engines for everyone on a given local date. */
  const LAUNCH = Date.UTC(2026, 11, 28);
  const dayNumber = d => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - LAUNCH) / 864e5) + 1;
  const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  function options(def, r, easy) {
    const near = shuffle(def.near, r), far = shuffle(ENGINES.filter(e => e !== def && !def.near.includes(e.id)).map(e => e.id), r);
    const pick = easy ? [near[0], far[0], far[1]] : [near[0], near[1], far[0]];
    return shuffle([def.id, ...pick], r);
  }
  function daily(day) {
    // Odd days avoid the engines used the day before and the day after, so at most one comes back.
    const all = ENGINES.map(e => e.id), draw = d => shuffle(all, rng(d * 7919 + 13)), r = rng(day * 7919 + 14); let ids = draw(day);
    if (day % 2) { const near = [...draw(day - 1).slice(0, 5), ...draw(day + 1).slice(0, 5)]; ids = [...ids.filter(x => !near.includes(x)), ...ids.filter(x => near.includes(x))]; }
    ids = shuffle(ids.slice(0, 5), r);
    return ids.map((id, i) => ({ id, seed: day * 100 + i + 1, options: options(byId[id], r, i < 2) }));
  }
  return { ENGINES, byId, Voice, clue, renderClue, levelled, daily, dayNumber, options, rng, shuffle };
});
