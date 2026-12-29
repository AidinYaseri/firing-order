/* Every Reel as a timeline of sound segments plus a draw(t) function. Runs in Node (sound) and Chrome (pictures). */
(function (root, make) { if (typeof module === 'object') module.exports = make(require('../src/engine.js'), null, require('../src/games.js')); else root.Reels = make(root.FO, root.Draw, root.Games); })(this, function (FO, Draw, Games) {
  const W = 1080, H = 1920, PR = '#000000', INK = '#FFFFFF', TAPE = '#1E1E20', FACE = '#141414', E = FO.byId;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = x => 1 - (1 - clamp(x)) ** 3, mix = (a, b, x) => a + (b - a) * clamp(x);

  /* ---- sound ---- a segment is {at, dur, def, rpm(t), load(t)} */
  const pull = (d, o = {}) => {
    const { idle = .55, blip = true, up = 1.9 } = o, s = d.red - d.idle;
    return t => {
      if (t < idle) return d.idle;
      let u = t - idle;
      if (blip) {
        if (u < .22) return d.idle + s * .62 * ease(u / .22);
        if (u < .85) return d.idle + s * .62 * Math.exp(-(u - .22) * 3.4);
        u -= .85;
      }
      const from = blip ? d.idle + s * .62 * Math.exp(-.63 * 3.4) : d.idle;
      if (u < up) return mix(from, d.red * .985, 1 - Math.pow(1 - u / up, 1.7));
      return d.red * (.955 + .025 * Math.sin((u - up) * 75));
    };
  };
  const loadOf = rpm => t => { const d = rpm(t + .02) - rpm(t - .02); return d > 8 ? 1 : d < -8 ? .06 : .3; };
  function build(segs, dur, sr) {
    const L = new Float32Array(dur * sr | 0), R = new Float32Array(L.length), fires = [];
    segs.forEach((s, k) => {
      const n = s.dur * sr | 0, a = new Float32Array(n), b = new Float32Array(n), ld = s.load || loadOf(s.rpm), f = []; let l = .3;
      new FO.Voice(s.def, sr, 11 + k).run(a, b, i => s.rpm(i / sr), i => { if (i % 32 === 0) l += (ld(i / sr) - l) * .025; return l; }, (c, i) => f.push([s.at + i / sr, c]));
      FO.levelled(a, b, s.level || .17);
      const fi = sr * .012 | 0, fo = sr * (s.out || .05) | 0;
      for (let i = 0; i < n; i++) { const g = Math.min(1, i / fi, (n - i) / fo), j = i + Math.floor(s.at * sr); if (j < L.length) { L[j] += a[i] * g; R[j] += b[i] * g; } }
      fires.push(f);
    });
    return { L, R, fires };
  }

  /* ---- pictures ---- */
  const X = 80;
  const F = (g, z) => { g.font = `500 ${z * 1.1}px "Inter Tight"`; g.letterSpacing = `${-z * .05}px`; };
  const box = (g, c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const text = (g, lines, x, y, z, c, w, lh = 1.12, st) => { F(g, z, w, st); g.fillStyle = c; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; [].concat(lines).forEach((l, i) => g.fillText(l, x, y + i * z * lh)); };
  const fill = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
  const flood = (g, c, p, x, y) => { if (p <= 0) return; g.fillStyle = c; g.beginPath(); g.arc(x, y, ease(p) * 2100, 0, 7); g.fill(); };
  const lit = (fires, t, n, hold) => { const o = new Array(n).fill(0); for (const f of fires) { const d = t - f[0]; if (d < 0) break; if (d < hold * 5) o[f[1]] = Math.max(o[f[1]], Math.exp(-d / hold)); } return o; };
  const plain = (g, fn) => { g.save(); g.letterSpacing = '0px'; fn(); g.restore(); };
  const bores = (g, d, x, y, w, h, l, ph, ink, paint) => plain(g, () => Draw.bores(g, d, x, y, w, h, ink || d.ink, paint || d.paint, l, ph || 0));
  const tach = (g, x, y, r, rpm) => plain(g, () => Draw.tach(g, x, y, r, rpm, INK, FACE));
  const short = d => d.name.replace(', unequal headers', '');
  function wrap(g, s, w, z) { F(g, z, 700, 'normal'); const o = ['']; s.split(' ').forEach(x => { const n = (o[o.length - 1] + ' ' + x).trim(); if (g.measureText(n).width > w) o.push(x); else o[o.length - 1] = n; }); return o; }
  const end = (g, lines, p) => { flood(g, PR, p * 5, W / 2, H / 2); if (p < .09) return; text(g, lines, X, 620, 98, INK); text(g, ['Firing Order'], X, 1130, 66, INK); const url = typeof window !== 'undefined' && window.REEL_URL; text(g, ['Five car games a day. Free.', url || 'Link in bio.'], X, 1215, url && url.length > 28 ? 46 : 52, INK, 600, 1.3, 'normal'); };

  /* Quiz: three engines, guess before the paint hits. */
  function quiz(hook, rounds, close) {
    const A = 5.1, B = 2.1, T = A + B, segs = [];
    rounds.forEach((r, i) => { const d = E[r.id]; segs.push({ at: i * T, dur: A - .1, def: d, rpm: pull(d), out: .12 }, { at: i * T + A, dur: B - .05, def: d, rpm: () => d.idle * .8, load: () => .5, level: .13 }); });
    const last = rounds.length * T, dur = last + 3;
    return {
      dur, segs, draw(g, t, fires) {
        const i = Math.min(rounds.length - 1, t / T | 0), r = rounds[i], d = E[r.id], u = t - i * T; fill(g, PR);
        if (u < A) {
          text(g, i ? [`Engine ${i + 1} of ${rounds.length}`] : hook, X, i ? 400 : 330, 92, INK);
          tach(g, 540, 800, 315, segs[i * 2].rpm(u));
          box(g, 'rgba(255,255,255,.18)', X, 1164, 840, 12, 6); box(g, INK, X, 1164, Math.max(12, 840 * (1 - clamp(u / A))), 12, 6);
          r.opts.forEach((o, k) => { box(g, TAPE, X, 1205 + k * 112, 840, 98, 34); text(g, short(E[o]), X + 34, 1205 + k * 112 + 67, 54, INK, 800, 1, 'semi-expanded'); });
          if (i && u < .35) { g.save(); g.globalAlpha = 1 - ease(u / .35); fill(g, E[rounds[i - 1].id].paint); g.restore(); }
        } else {
          const v = u - A, k = r.opts.indexOf(r.id); flood(g, d.paint, v / .45, 300, 1250 + k * 112);
          if (v > .16) {
            const nm = short(d).split(' '); text(g, nm, X, 430, nm.length > 1 ? 124 : 150, d.ink);
            bores(g, d, X, 720, 920, 420, lit(fires[i * 2 + 1], t, d.fire.length, .05), t * 1500 % 720);
            text(g, wrap(g, d.cars, 820, 58), X, 1270, 58, d.ink, 700, 1.25, 'normal');
          }
        }
        if (t > last) end(g, close, (t - last) / 3);
      }
    };
  }

  /* No recordings: one pop becomes a V12. */
  function code() {
    const v12 = E.v12, one = { ...E.single, lope: 0 }, steps = ['single', 'vtwin', 'i4', 'v8cross', 'v12'], S = 1.5, t1 = 3, t2 = 5.6, t3 = 8.8, t4 = t3 + S * steps.length, t5 = t4 + 3.6, dur = t5 + 3.2;
    const fin = pull(v12, { idle: 0, blip: false, up: 2.6 });
    const segs = [
      { at: 0, dur: t1 - .1, def: v12, rpm: pull(v12, { idle: 0, blip: false, up: 2.1 }) },
      { at: t1, dur: t2 - t1, def: one, rpm: () => 185, load: () => .9 },
      { at: t2, dur: t3 - t2, def: one, rpm: t => 185 * Math.pow(16, clamp(t / 2.9)), load: () => .9 },
      ...steps.map((s, i) => ({ at: t3 + i * S, dur: S, def: E[s], rpm: () => 2960, load: () => .85, out: .02 })),
      { at: t4, dur: 3.7, def: v12, rpm: t => Math.max(2960, fin(t)), out: .4 }];
    return {
      dur, segs, draw(g, t, fires) {
        if (t < t1) {
          fill(g, v12.paint); text(g, ['This engine', 'does not exist'], X, 400, 100, v12.ink); bores(g, v12, X, 640, 920, 420, lit(fires[0], t, 12, .025));
          text(g, ['No recording. No samples.', 'Every sound here is code.'], X, 1240, 62, v12.ink, 700, 1.3, 'normal'); flood(g, PR, (t - t1 + .25) / .5, 540, 1700); return;
        }
        fill(g, PR);
        if (t < t3) {
          const slow = t < t2; text(g, slow ? ['It starts', 'as one pop'] : ['Now repeat', 'it faster'], X, 400, 120, INK);
          bores(g, one, X, 640, 920, 520, lit(slow ? fires[1] : fires[2], t, 1, slow ? .12 : .045), 0, INK, PR);
          if (!slow) text(g, `${Math.round(segs[2].rpm(t - t2) / 10) * 10} rpm`, X, 1360, 104, INK); return;
        }
        if (t < t4) {
          const i = (t - t3) / S | 0, d = E[steps[i]], u = t - t3 - i * S; if (i) fill(g, E[steps[i - 1]].paint); flood(g, d.paint, u / .3, 540, 900);
          text(g, ['Same speed,', 'more cylinders'], X, 400, 96, d.ink); bores(g, d, X, 620, 920, 460, lit(fires[3 + i], t, d.fire.length, .03));
          Draw.strip(g, d, X, 1140, 860, 130, d.ink, null); text(g, d.name, X, 1400, 84, d.ink); return;
        }
        fill(g, v12.paint); text(g, 'Now floor it', X, 400, 120, v12.ink); tach(g, 540, 830, 330, segs[segs.length - 1].rpm(t - t4)); bores(g, v12, X, 1210, 860, 270, lit(fires[fires.length - 1], t, 12, .025));
        if (t > t5) end(g, ['There are 14.', 'Can you name', 'them by ear?'], (t - t5) / 3.2);
      }
    };
  }

  /* Why one V8 burbles and the other screams. */
  function v8() {
    const c = E.v8cross, f = E.v8flat, bank = d => ({ ...d, fire: [d.fire[0], d.fire[2], d.fire[4], d.fire[6]], bank: [0, 0, 0, 0], bg: null, lope: 0 }), cb = bank(c), fb = bank(f), slow = 200;
    const a = 2.3, t1 = a * 2, t2 = t1 + 2.6, t3 = t2 + 4.4, t4 = t3 + 4.4, t5 = t4 + 2.6, t6 = t5 + 2.6, dur = t6 + 3.2, P = (d, up) => pull(d, { idle: .12, blip: true, up });
    const segs = [
      { at: 0, dur: a, def: c, rpm: P(c, 1) }, { at: a, dur: a, def: f, rpm: P(f, 1) },
      { at: t1, dur: 2.6, def: c, rpm: () => c.idle, load: () => .3, level: .1 },
      { at: t2, dur: 4.3, def: cb, rpm: () => slow, load: () => .9 }, { at: t3, dur: 4.3, def: fb, rpm: () => slow, load: () => .9 },
      { at: t4, dur: 2.6, def: c, rpm: P(c, 1.3) }, { at: t5, dur: 2.6, def: f, rpm: P(f, 1.3), out: .3 }];
    const half = (g, d, y, on, fi, t, label) => {
      g.fillStyle = d.paint; g.fillRect(0, y, W, H / 2); g.save(); if (!on) g.globalAlpha = .4; text(g, label, X, y + (y ? 150 : 380), 92, d.ink); g.restore();
      bores(g, d, X, y + (y ? 200 : 430), 860, 370, on ? lit(fi, t, 8, .03) : new Array(8).fill(0));
    };
    const gaps = (g, d, b, fi, t, s, head, body) => {
      fill(g, d.paint); text(g, head, X, 390, 104, d.ink); const l = lit(fi, t, 4, .14), full = new Array(8).fill(0); [0, 2, 4, 6].forEach((k, i) => full[k] = l[i]);
      bores(g, d, X, 580, 920, 420, full); Draw.strip(g, b, X, 1080, 860, 170, d.ink, (t - s) * slow * 6 % 720); text(g, body, X, 1370, 58, d.ink, 700, 1.25, 'normal');
    };
    return {
      dur, segs, draw(g, t, fires) {
        if (t < t1) { half(g, c, 0, t < a, fires[0], t, 'Mustang V8'); half(g, f, 960, t >= a, fires[1], t, 'Ferrari V8'); return; }
        if (t < t2) { fill(g, PR); text(g, ['Both have', '8 cylinders.', 'So why does', 'only one', 'burble?'], X, 560, 112, INK); return; }
        if (t < t3) return gaps(g, c, cb, fires[3], t, t2, ['Mustang:', 'one side only'], ['Hear the gaps? Long, medium,', 'short, medium. Uneven beats', 'make the burble.']);
        if (t < t4) return gaps(g, f, fb, fires[4], t, t3, ['Ferrari:', 'one side only'], ['Perfectly even beats.', 'Nothing to burble.']);
        if (t < t6) { half(g, c, 0, t < t5, fires[5], t, 'Burble'); half(g, f, 960, t >= t5, fires[6], t, 'Scream'); return; }
        end(g, ['Now guess', '5 engines by', 'sound alone'], (t - t6) / 3.2);
      }
    };
  }

  /* Shift: say "now" when the hidden needle hits the mark. */
  function blind() {
    const rs = [[7000, 2.4], [6000, 1.9], [8500, 1.7]], A = 1.3, T = 5.2, d = { ...E.i4, red: 9400 }, last = rs.length * T, rate = r => (r[0] - 1000) / r[1], rpm = r => t => t < A ? 1000 : Math.min(9000, 1000 + (t - A) * rate(r)), stopAt = r => A + r[1] + .22;
    const segs = rs.flatMap((r, i) => [{ at: i * T, dur: A, def: d, rpm: () => 1000, load: () => .3, level: .1 }, { at: i * T + stopAt(r), dur: T - stopAt(r) - .1, def: d, rpm: t => 1000 + (r[0] - 1000) * Math.exp(-t * 2.2), load: () => .1, out: .2 }]);
    return { dur: last + 3, segs, draw(g, t) {
      if (t >= last) return end(g, ['Now try it', 'with your', 'own thumb'], (t - last) / 3); const i = Math.min(rs.length - 1, t / T | 0), r = rs[i], u = t - i * T, v = rpm(r)(u), hideAt = 1000 + (r[0] - 1000) * .52, hit = u >= A + r[1]; fill(g, hit ? '#2FCB78' : PR); const ink = hit ? '#000000' : INK;
      text(g, i ? [`Round ${i + 1}: say NOW`, `at ${r[0].toLocaleString('en-US')} rpm`] : ['Say NOW when it', `hits ${r[0].toLocaleString('en-US')} rpm`], X, 350, 78, ink);
      const hid = !hit && v > hideAt; plain(g, () => { Draw.tach(g, 540, 930, 400, hid ? null : Math.min(v, r[0]), INK, FACE, 10); const a = Math.PI * .78 + Math.PI * 1.44 * r[0] / 10000; g.strokeStyle = '#FF4B50'; g.lineWidth = 20; g.lineCap = 'round'; g.beginPath(); g.moveTo(540 + Math.cos(a) * 392, 930 + Math.sin(a) * 392); g.lineTo(540 + Math.cos(a) * 320, 930 + Math.sin(a) * 320); g.stroke(); });
      text(g, hit ? 'Now!' : hid ? 'Wait for it' : u < A ? 'Get ready' : 'Watch it', X, 1500, 130, ink);
    } };
  }
  /* Dyno: which one makes more power, answer on screen. */
  function power(ps, ask, close) {
    ps = ps || [['2018 Toyota Camry V6', 'v6', '1987 Buick GNX', 'v6'], ['2007 Mazdaspeed 3', 'i4', '2000 Honda S2000', 'i4'], ['1994 McLaren F1', 'v12', '2021 Ram 1500 TRX', 'v8cross']], A = 3.8, T = 5.8, last = ps.length * T, car = n => Reels.cars.find(c => c.name === n);
    const segs = ps.flatMap((p, i) => [0, 1].map(k => ({ at: i * T + k * 1.9, dur: 1.85, def: E[p[k * 2 + 1]], rpm: pull(E[p[k * 2 + 1]], { idle: .1, blip: false, up: 1.3 }), out: .1 })).concat({ at: i * T + A, dur: T - A - .1, def: E.v8cross, rpm: () => 700, load: () => .3, level: .08, out: .2 }));
    return { dur: last + 3, segs, draw(g, t) {
      if (t >= last) return end(g, close || ['How many', 'did you get', 'out of 3?'], (t - last) / 3); const i = Math.min(ps.length - 1, t / T | 0), u = t - i * T, c = [car(ps[i][0]), car(ps[i][2])], show = u > A;
      c.forEach((x, k) => { const y = k * 960, win = x.hp > c[1 - k].hp; g.fillStyle = x.paint; g.fillRect(0, y, W, 960); g.save(); if (show && !win) g.globalAlpha = .45; const n = x.name.slice(5).split(' '), h = Math.ceil(n.length / 2), ls = n.length > 1 ? [n.slice(0, h).join(' '), n.slice(h).join(' ')] : n; text(g, ls, X, y + (k ? 250 : 480), 100, x.ink); text(g, x.name.slice(0, 4), X, y + (k ? 430 : 660), 54, x.ink, 700); if (show) text(g, `${x.hp} hp`, X, y + (k ? 620 : 850), 150, x.ink); g.restore(); });
      g.fillStyle = PR; g.fillRect(0, 0, W, 320); text(g, ask ? ask[i] : 'more horsepower?', X, 270, 92, INK); g.fillStyle = PR; g.fillRect(0, 948, W, 24); if (!show) { g.fillStyle = '#FFC61A'; g.fillRect(0, 948, W * (1 - u / A), 24); }
    } };
  }
  /* Haul: rarer answers, longer drive. */
  function trip() {
    const steps = [['BMW', 'Common', 25], ['Porsche', 'Solid', 50], ['Smart', 'Rare', 75], ['Trabant', 'Barn find', 100]], t0 = 2.4, T = 3.6, last = t0 + steps.length * T, ease2 = x => x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2; const at = t => { let m = 0; steps.forEach((s, i) => m += s[2] * ease2(clamp((t - t0 - i * T - 1) / 2.3))); return m; };
    const segs = [{ at: 0, dur: t0, def: E.i4, rpm: pull(E.i4, { idle: .3, blip: true, up: 1 }) }, ...steps.map((s, i) => ({ at: t0 + i * T, dur: T, def: E.i4, rpm: t => t < 1 ? 900 : 900 + (2200 + s[2] * 38) * Math.sin(Math.PI * clamp((t - 1) / 2.5)) ** .8, out: .06 }))];
    return { dur: last + 3.2, segs, draw(g, t) {
      if (t >= last) return end(g, ['Beat Trabant.', 'Comment your', 'rarest one'], (t - last) / 3.2); fill(g, PR); text(g, ['Name a German', 'car brand'], X, 350, 86, INK); g.save(); g.translate(0, 560); g.beginPath(); g.rect(0, 0, W, 520); g.clip(); plain(g, () => { const v = Math.max(0, Math.min(1, (at(t + .02) - at(t - .02)) * 1.1)); let q = 0; const signs = steps.map(s => ({ at: q += s[2], text: s[0] })).filter((s, i) => t > t0 + i * T + 1); Draw.scene(g, W, 520, at(t), at(t) * 1.3, { v, signs, barns: t > t0 + 3 * T + 1 ? [250] : [] }); }); g.restore();
      if (t < t0) return text(g, ['The rarer it is,', 'the further', 'you drive.'], X, 1240, 84, INK); const i = Math.min(steps.length - 1, (t - t0) / T | 0), u = t - t0 - i * T, s = steps[i], typed = s[0].slice(0, Math.ceil(u / .7 * s[0].length)); box(g, TAPE, X, 1150, 840, 140, 70); text(g, typed, X + 56, 1245, 78, INK, 800, 1, 'semi-expanded'); if (u > 1) { text(g, `+${s[2]} miles`, X, 1440, 130, '#FF7A1A'); text(g, s[1], X, 1530, 66, INK); }
    } };
  }

  /* Two cars, same questions: the match you can send to a friend. */
  function match() {
    const qs = [['a Toyota model', 'Corolla', 25, 'Cressida', 100], ['a Ford model', 'Mustang', 25, 'Festiva', 100], ['an Italian brand', 'Pagani', 75, 'Fiat', 50]], t0 = 2.6, T = 4.4, last = t0 + qs.length * T, sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
    const sum = (k, t) => qs.reduce((a, q, i) => a + q[k] * sm((t - t0 - i * T - 1.5) / 2.3), 0);
    const segs = [{ at: 0, dur: t0, def: E.i6, rpm: pull(E.i6, { idle: .3, blip: true, up: 1.1 }) }, ...qs.map((q, i) => ({ at: t0 + i * T, dur: T, def: i % 2 ? E.v8cross : E.i6, rpm: t => t < 1.5 ? 850 : 850 + 5200 * Math.sin(Math.PI * clamp((t - 1.5) / 2.6)) ** .8, out: .06 }))];
    return { dur: last + 3.2, segs, draw(g, t) {
      if (t >= last) return end(g, ['Send it to', 'someone you', 'can beat'], (t - last) / 3.2); fill(g, PR); const me = sum(2, t), you = sum(4, t), v = Math.max(0, Math.min(1, (sum(2, t + .02) - sum(2, t - .02)) * 1.1));
      const i = Math.max(0, Math.min(qs.length - 1, (t - t0) / T | 0)), q = qs[i], u = t - t0 - i * T; text(g, t < t0 ? ['Same questions.', 'Two cars.'] : ['Name', q[0]], X, 350, 86, INK);
      plain(g, () => { g.save(); g.translate(0, 540); g.beginPath(); g.rect(0, 0, W, 560); g.clip(); Draw.scene(g, W, 560, me, me * 1.3, { v, ghost: you }); g.restore(); g.save(); g.translate(X, 1110); g.scale(2.4, 2.4); Draw.map(g, 370, 46, me, { ghost: you }); g.restore(); });
      if (t < t0) return text(g, ['The rarer answer', 'drives further.'], X, 1340, 78, INK); const row = (y, c, who, a, m, n) => { box(g, TAPE, X, y, 860, 124, 62); text(g, u > .5 ? `${who}: ${a}` : who, X + 50, y + 82, 58, c); if (u > 1.5) { g.textAlign = 'right'; F(g, 58); g.fillStyle = c; g.fillText(`${Math.round(n)}`, X + 810, y + 82); } };
      row(1290, '#FF5A6E', 'you', q[1], q[2], me); row(1434, '#FFFFFF', 'friend', q[3], q[4], you);
    } };
  }

  const R = (id, ...opts) => ({ id, opts });
  const list = {
    '1-name-3-engines': () => quiz(['Name 3 engines', 'by sound only'], [R('v8cross', 'v6', 'v8cross', 'i6'), R('rotary', 'rotary', 'i4', 'vtwin'), R('v12', 'v10', 'i6', 'v12')], ['How many', 'did you get?']),
    '2-this-engine-does-not-exist': code,
    '3-why-v8s-burble': v8,
    '4-car-people-only': () => quiz(['Car people only:', 'name all 3'], [R('i5', 'i4', 'i6', 'i5'), R('flat4', 'flat4', 'v8cross', 'i4'), R('v10', 'v8flat', 'v10', 'v12')], ['Send this to', 'the car expert', 'you know']),
    '5-the-hard-one': () => quiz(['The hard one.', 'Get all 3?'], [R('v8flat', 'v10', 'i4', 'v8flat'), R('v6', 'i6', 'v6', 'i3'), R('cross4', 'v8cross', 'cross4', 'i4')], ['Comment your', 'score out of 3']),
    '6-say-now': blind,
    '7-more-horsepower': power,
    '8-rarest-german-car': trip,
    '9-ferrari-or-minivan': () => power([['1985 Ferrari 308 GTS', 'v8flat', '2021 Honda Odyssey', 'v6'], ['2023 Toyota Prius', 'i4', '1975 Chevrolet Corvette', 'v8cross'], ['2022 Hyundai Elantra N', 'i4', '1981 DeLorean DMC-12', 'v6']], ['Ferrari or minivan?', 'Prius or Corvette?', 'Hyundai or DeLorean?'], ['Which one', 'hurt the', 'most?']),
    '10-your-friend-is-winning': match,
    '11-sleepers': () => power([['1995 BMW M3', 'i6', '2021 Toyota RAV4 Prime', 'i4'], ['2021 Ford F-150 Hybrid', 'v6', '2003 Hummer H2', 'v8cross'], ['1997 Plymouth Prowler', 'v6', '2023 Toyota Sienna', 'i4']], ['M3 or RAV4?', 'F-150 or Hummer?', 'Prowler or Sienna?'], ['Send this to', 'an M3 owner']),
    '12-one-is-a-motorcycle': () => quiz(['One of these is', 'a motorcycle'], [R('i6', 'v6', 'i6', 'v12'), R('cross4', 'i4', 'v8cross', 'cross4'), R('i3', 'i3', 'i5', 'v6')], ['Did you', 'catch it?'])
  };
  const Reels = { list, build, quiz, R, cars: Games.CARS };
  return Reels;
});
