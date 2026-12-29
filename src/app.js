const $ = s => document.querySelector(s), main = $('#main'), root = document.documentElement, { ENGINES, byId } = FO;
const mem = {}; // used when the browser blocks storage
const store = { get(k, d) { let v = null; try { v = JSON.parse(localStorage.getItem('fo.' + k)); } catch { } return v ?? mem[k] ?? d; }, set(k, v) { mem[k] = v; try { localStorage.setItem('fo.' + k, JSON.stringify(v)); } catch { } } };
const params = new URLSearchParams(location.search);
const today = FO.dayNumber(new Date());
/* A challenge link is ?c=game-round-score-rounds. The round is a day number, or x plus a seed for a friend match.
   "rounds" holds the friend's result for each question, so you play against them step by step. Old links without it still work. */
const MILES = [0, 25, 50, 75, 100];
const RND = { haul: { n: 5, w: 1, dec: x => MILES[parseInt(x, 36)] }, shift: { n: 5, w: 2, dec: x => parseInt(x, 36) }, dyno: { n: 8, w: 1, dec: x => parseInt(x, 36) <= 1 ? +x : NaN }, listen: { n: 5, w: 1, dec: x => parseInt(x, 36) <= 3 ? +x : NaN } };
const ch = /^(?:(haul|shift|plate|dyno|listen)-)?(\d{1,5}|x[0-9a-z]{1,6})-(\d{1,4})(?:-([0-9a-z]{1,10}))?$/.exec(params.get('c') || ''), C = { mode: null, day: today, seed: 0, foe: null, rounds: null };
if (ch) {
  const m = ch[1] || 'listen', seed = ch[2][0] === 'x' ? parseInt(ch[2].slice(1), 36) : 0, top = { haul: 500, shift: 5000, plate: 7, dyno: 8, listen: 15 }, o = RND[m];
  if (+ch[3] <= top[m] && (seed ? m !== 'listen' : +ch[2] >= 1 && +ch[2] <= today + 1)) {
    Object.assign(C, { mode: m, day: seed ? null : +ch[2], seed, foe: +ch[3] });
    if (o && ch[4] && ch[4].length === o.n * o.w) { const v = Array.from({ length: o.n }, (_, i) => o.dec(ch[4].slice(i * o.w, i * o.w + o.w))); if (v.reduce((a, b) => a + b, 0) === C.foe) C.rounds = v; }
  }
}
let keyHandler = null;
const SITE = window.FO_SITE ?? (location.protocol.startsWith('http') ? location.origin + location.pathname : '');

/* ---------- audio ---------- */
let ac, now = null; // now: {start, clip, def, slow}
function audio() {
  if (!ac) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { } ac = new (window.AudioContext || window.webkitAudioContext)(); }
  if (ac.state !== 'running') ac.resume(); return ac;
}
const clips = {};
function clip(def, seed) { const k = def.id + seed; return clips[k] || (clips[k] = Object.assign(FO.renderClue(def, 44100, seed), { def })); }
function stop() { if (now) { const n = now; now = null; try { n.src.stop(); } catch { } n.done && n.done(); } }
function play(def, seed, done) {
  const a = audio(); stop(); const c = clip(def, seed), b = a.createBuffer(2, c.L.length, 44100); b.getChannelData(0).set(c.L); b.getChannelData(1).set(c.R);
  const src = a.createBufferSource(); src.buffer = b; src.connect(a.destination); const me = now = { src, c, def, start: a.currentTime + .03, done };
  src.start(me.start); src.onended = () => { if (now === me) { now = null; done && done(); } };
}
/* Live engine for the garage: short buffers queued slightly ahead of the clock. */
const live = {
  on: false, throttle: 0, rpm: 0, ld: 0, phase: 0, fires: [],
  async start(def) {
    this.stop(); const a = audio(); this.def = def; this.v = new FO.Voice(def, 44100, 5); this.rpm = def.idle; this.ld = .2;
    const L = new Float32Array(22050), R = new Float32Array(22050), t = new FO.Voice(def, 44100, 5); t.run(L, R, () => (def.idle + def.red) / 2, () => .9); this.level = FO.levelled(L, R, .16);
    this.g = a.createGain(); this.g.gain.value = 0; this.g.gain.linearRampToValueAtTime(this.level, a.currentTime + .25); this.lim = a.createDynamicsCompressor(); this.g.connect(this.lim).connect(a.destination);
    this.next = 0; this.fires = []; this.cut = false; this.on = true; this.timer = setInterval(() => this.fill(), 25); this.fill();
  },
  fill() {
    if (!this.on || ac.state !== 'running') return; if (this.next < ac.currentTime + .01) this.next = ac.currentTime + .04;
    while (this.next < ac.currentTime + .13) {
      const n = 1024, dt = n / 44100, d = this.def, b = ac.createBuffer(2, n, 44100), r0 = this.rpm, l0 = this.ld;
      if (r0 > d.red * .985) this.cut = true; if (r0 < d.red * .945) this.cut = false;
      const th = this.cut ? 0 : this.throttle, want = th ? d.idle + (d.red * 1.22 - d.idle) * th : d.idle;
      this.rpm += (want - r0) * Math.min(1, dt / (want > r0 ? .62 : this.cut ? .12 : .5)); this.ld += ((th ? th : r0 > d.idle * 1.25 ? .05 : .2) - l0) * Math.min(1, dt / .05);
      const t0 = this.next; this.v.run(b.getChannelData(0), b.getChannelData(1), i => r0 + (this.rpm - r0) * i / n, i => l0 + (this.ld - l0) * i / n, (c, i) => this.fires.push([t0 + i / 44100, c]));
      const s = ac.createBufferSource(); s.buffer = b; s.connect(this.g); s.start(this.next); this.next += dt;
    }
    while (this.fires.length > 400) this.fires.shift();
  },
  stop() { if (!this.on) return; this.on = false; this.throttle = 0; clearInterval(this.timer); const g = this.g; g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => g.disconnect(), 400); }
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stop(); if (live.on) { live.stop(); if (view === 'engines') engines(); } }
  else if (FO.dayNumber(new Date()) !== today && (view === 'games' || view === 'result')) location.reload(); // left open past midnight
});

/* ---------- drawing loop ---------- */
let frame = null, view = 'games';
const calm = matchMedia('(prefers-reduced-motion:reduce)');
/* fn(g,w,h). A still picture is only redrawn when its size or the font changes. */
function canvas(el, ratio, fn, still) {
  const g = el.getContext('2d'); let done = '';
  return () => {
    const w = el.clientWidth, h = ratio ? w * ratio : el.clientHeight, p = Math.min(3, devicePixelRatio || 1); if (!w || !h) return;
    if (still) { const k = [w, h, p, document.fonts && document.fonts.status, ready].join(); if (k === done) return; done = k; }
    if (el.width !== Math.round(w * p) || el.height !== Math.round(h * p)) { el.width = Math.round(w * p); el.height = Math.round(h * p); if (ratio) el.style.height = h + 'px'; }
    g.setTransform(p, 0, 0, p, 0, 0); g.clearRect(0, 0, w, h); g.save(); fn(g, w, h); g.restore();
  };
}
let ready = 0; if (document.fonts) document.fonts.load('500 20px "Inter Tight"').then(() => ready = 1, () => { });
const tick = () => { if (frame) frame(); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
function litFrom(fires, t, n, hold) { const lit = new Array(n).fill(0); for (let i = fires.length - 1; i >= 0; i--) { const d = t - fires[i][0]; if (d < 0) continue; if (d > hold * 4) break; const c = fires[i][1]; lit[c] = Math.max(lit[c], Math.exp(-d / hold)); } return lit; }

/* ---------- screens ---------- */
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  haul: svg('M8 4 4.5 20M16 4l3.500 16M12 5v2.500M12 11v2.500M12 17v2.500'), shift: svg('M4.500 17.500a9 9 0 1 1 15 0M12 13.500l4-5'), plate: svg('M5 7h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM8 12h.01M12 12h.01M16 12h.01'),
  dyno: svg('M5 20v-7M12 20V4M19 20V9'), listen: svg('M4 10.500v3M8 7.500v9M12 4v16M16 8v8M20 10.500v3'), day: svg('M6 5.500h12a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7.500a2 2 0 0 1 2-2zM4 10h16M8 3v4M16 3v4'), loop: svg('M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5'),
  duel: svg('M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20a6.500 6.500 0 0 1 13 0M16 4.300a3.500 3.500 0 0 1 0 6.400M18 14.200a6.500 6.500 0 0 1 3.500 5.800'), engine: svg('M11 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM11 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'), go: svg('M5 12h14M13 6l6 6-6 6'), back: svg('M19 12H5M11 6l-6 6 6 6'), check: svg('M5 12.500l4.500 4.500L19 7.500'), image: svg('M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM4 16l5-5 6 6 2.500-2.500L20 17M15.500 9h.01')
};
function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 2200); }
const buzz = n => { try { if (navigator.vibrate) navigator.vibrate(n); } catch { } };
function show(html, focus) { stop(); live.stop(); frame = keyHandler = null; main.innerHTML = html; window.scrollTo(0, 0); $('#toast').hidden = true; const h = main.querySelector('h1'); if (focus && h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
/* A game screen: full screen on a phone, a card on a computer. o: {cls, bg, ink, focus} */
function stage(m, html, o = {}) {
  const bg = o.bg || '#000', a = m && MODES[m] ? MODES[m].paint : '#fff'; document.body.classList.add('in'); root.style.setProperty('--stage', bg); const t = $('meta[name=theme-color]'); if (t) t.content = matchMedia('(min-width:700px)').matches ? '#FFFFFF' : bg;
  show(`<section class="stage ${o.cls || ''}" style="--a:${a};background:${bg};color:${o.ink || '#fff'}">${html}</section>`, o.focus);
  const b = $('#back'); if (b) b.onclick = () => o.back ? o.back() : go('games');
  document.querySelectorAll('#nav button').forEach(x => x.dataset.m === m ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')); return main.firstElementChild;
}
const hud = (left, big, small) => `<div class="hud"><button id="back" class="ib" aria-label="Back to games">${I.back}</button><span class="cnt">${left || ''}</span>${big == null ? '' : `<div class="top"><b id="num">${big}</b><small id="cap">${small || ''}</small></div>`}</div>`;
const fit = () => { const v = window.visualViewport; root.style.setProperty('--vh', (v ? v.height : innerHeight) + 'px'); if (document.body.classList.contains('in') && main.querySelector('.fix')) window.scrollTo(0, 0); }; // keeps a game above the phone keyboard
if (window.visualViewport) visualViewport.addEventListener('resize', fit); addEventListener('resize', fit); fit();
/* Runs a number up to its final value. */
function count(el, to, fmt, ms = 800) { if (calm.matches || !el) { if (el) el.textContent = fmt(to); return; } const t0 = performance.now(), f = () => { if (!el.isConnected) return; const k = Math.min(1, (performance.now() - t0) / ms); el.textContent = fmt(k < 1 ? to * (1 - (1 - k) ** 4) : to); if (k < 1) requestAnimationFrame(f); }; f(); }
const pattern = def => { const s = def.fire.slice().sort((a, b) => a - b), g = s.map((f, i) => ((s[i + 1] ?? 720 + s[0]) - f)); return new Set(g.map(Math.round)).size === 1 ? `one bang every ${Math.round(g[0])} degrees of crank` : `bangs spaced ${g.join(', ')} degrees apart`; };
const DIAL = '#141414';

/* ---------- listen: one engine ---------- */
function round(q, o) { // o:{title, left, onDone(points, guess), next}
  view = 'play'; const def = byId[q.id]; let hint = false, played = false;
  const st = stage('listen', `${hud(o.left, o.big, o.small)}<h1 class="q">${o.title}</h1>
  <div class="dial"><canvas id="dial" role="img" aria-label="Rev counter"></canvas><button id="play" class="pill">start the engine</button></div>
  <div id="hint" hidden><canvas id="strip" role="img"></canvas><p class="note">Two turns of the crank. Each mark is one bang.</p></div>
  <div class="opts">${q.options.map(id => `<button data-id="${id}">${byId[id].name}</button>`).join('')}</div>
  <button class="text" id="hintb">show the firing pattern${o.daily ? ', costs 1 point' : ''}</button>`, { cls: 'fix', focus: o.focus });
  const dial = canvas($('#dial'), 1, (g, w) => { const t = now ? ac.currentTime - now.start : -1; Draw.tach(g, w / 2, w / 2, w / 2 - 2, t >= 0 ? now.c.clue.rpm(t) : 0, '#fff', DIAL); });
  const strip = canvas($('#strip'), .16, (g, w, h) => Draw.strip(g, def, 0, 0, w, h, '#fff', null));
  frame = () => { dial(); if (hint) strip(); };
  const pb = $('#play');
  pb.onclick = () => {
    if (now) return stop(); if (!store.get('heard')) { store.set('heard', 1); setTimeout(() => toast('Sound up. Check your silent switch.'), 60); }
    played = true; pb.textContent = 'starting'; audio(); setTimeout(() => { if (!pb.isConnected) return; play(def, q.seed, () => { if (pb.isConnected) pb.textContent = 'play it again'; }); pb.textContent = 'stop'; }, 20);
  };
  $('#hintb').onclick = e => { hint = true; $('#hint').hidden = false; st.classList.add('hinted'); $('#strip').setAttribute('aria-label', 'Firing pattern: ' + pattern(def)); e.target.remove(); };
  main.querySelectorAll('.opts button').forEach(b => b.onclick = e => {
    if (!played) { toast('Start the engine first'); pb.focus(); return; }
    const ok = b.dataset.id === q.id, pts = ok ? (hint ? 2 : 3) : 0; buzz(ok ? 12 : [20, 40, 20]); o.onDone(pts, b.dataset.id); reveal(q, b.dataset.id, pts, o, b);
  });
}
function reveal(q, guess, pts, o, el) {
  const def = byId[q.id], ok = guess === q.id, r = el.getBoundingClientRect(), box = main.getBoundingClientRect(), x = r.left - box.left + r.width / 2, y = r.top - box.top + r.height / 2;
  const st = stage('listen', `${hud(o.left, o.daily ? '+' + pts : '', o.daily ? 'points' : '')}
  <p class="verdict">${ok ? 'Correct.' : `Not quite. You said ${byId[guess].name}.`}</p>
  <h1 class="name">${def.name}</h1>
  <canvas id="bores" role="img" aria-label="Top view of the engine, cylinders lighting up in firing order"></canvas>
  <canvas id="strip" role="img" aria-label="Firing pattern: ${pattern(def)}"></canvas>
  <p class="tell">${def.tell}</p><p class="note">Found in ${def.cars}</p>
  <div class="acts"><button class="ghost" id="again">hear it again</button>${ok ? '' : `<button class="ghost" id="yours">hear your pick</button>`}<button class="circ" id="next" aria-label="${o.nextLabel}">${I.go}</button></div>`, { cls: 'flood', bg: def.paint, ink: def.ink, focus: true });
  st.style.setProperty('--x', x + 'px'); st.style.setProperty('--y', y + 'px');
  const n = def.fire.length, t0 = performance.now(), pose = () => { const deg = calm.matches ? 0 : (performance.now() - t0) / 1000 * 240 % 720; return { deg, lit: def.fire.map(f => Math.exp(-((deg - f + 720) % 720) / 70)) }; };
  const a = canvas($('#bores'), def.rows.length > 1 && n > 2 ? .44 : .36, (g, w, h) => { const p = pose(); Draw.bores(g, def, 0, 0, w, h, def.ink, def.paint, p.lit, p.deg); });
  const b = canvas($('#strip'), .14, (g, w, h) => Draw.strip(g, def, 0, 0, w, h, def.ink, pose().deg));
  frame = () => { a(); b(); };
  $('#again').onclick = () => play(def, q.seed); if (!ok) $('#yours').onclick = () => play(byId[guess], q.seed);
  $('#next').onclick = o.next;
}
function listen(c) {
  if (c.day == null) return practice(true);
  const day = c.day, qs = FO.daily(day), key = keyFor('listen', day), res = store.get(key, []), i = res.length; if (i >= 5) return summary(res, day);
  round(qs[i], { daily: true, focus: true, title: 'name this engine', left: `${i + 1} / 5`, big: res.reduce((a, r) => a + r.p, 0), small: 'points' + soFar(c, i), nextLabel: i === 4 ? 'See your score' : 'Next engine',
    onDone(p, g) { res.push({ id: qs[i].id, g, p }); store.set(key, res); if (res.length === 5) played(day); }, next: () => listen(c) });
}
function summary(res, day) {
  const s = res.reduce((a, r) => a + r.p, 0);
  result({ m: 'listen', day }, { score: s, val: s, show: x => String(Math.round(x)), small: '/15', verdict: s === 15 ? 'Perfect. Your neighbours must love you.' : s >= 12 ? 'You have stood too close to a few exhausts.' : s >= 8 ? 'Decent ear. The rest was confidence.' : s >= 4 ? 'You heard an engine. That much is certain.' : 'Stalled. It happens to everyone, mostly to you.',
    swatches: res.map(r => ({ bg: r.p ? byId[r.id].paint : '#2A2A2A', ink: r.p ? byId[r.id].ink : '#fff', top: r.p, name: byId[r.id].name.replace(', unequal headers', '') })), rounds: res.map(r => r.p).join(''), them: p => `friend ${p}`, emoji: res.map(r => r.p === 3 ? '🟩' : r.p ? '🟨' : '🟥').join('') });
}
let run = 0, lastId = '';
function practice(focus) {
  let def; do def = ENGINES[Math.random() * ENGINES.length | 0]; while (def.id === lastId); lastId = def.id;
  round({ id: def.id, seed: 1 + Math.random() * 1e6 | 0, options: FO.options(def, Math.random, run < 3) }, {
    focus, title: 'name this engine', left: 'practice', big: run, small: `in a row, best ${store.get('best', 0)}`, nextLabel: 'Next engine',
    onDone(p) { run = p ? run + 1 : 0; if (run > store.get('best', 0)) store.set('best', run); }, next: () => practice(true)
  });
}

/* ---------- engines: a study page inside Listen ---------- */
const g0 = /^([a-z0-9]+)-([01])([01])$/.exec(params.get('g') || ''); let G = store.get('garage', { id: 'v8cross', t: 0, q: 0 });
if (g0 && byId[g0[1]]) G = { id: g0[1], t: +g0[2], q: +g0[3] }; if (!byId[G.id]) G.id = 'v8cross';
function engines(focus) {
  view = 'engines'; const base = byId[G.id]; store.set('garage', G); const def = { ...base, turbo: !!G.t, quiet: G.q ? .38 : 1 };
  stage('listen', `${hud('engines')}<div class="chipsrow" role="group" aria-label="Engine">${ENGINES.map(e => `<button data-id="${e.id}" aria-pressed="${e.id === G.id}">${e.name}</button>`).join('')}</div>
  <h1 class="name sm">${base.name}</h1><canvas id="bores" role="img" aria-label="Cylinders lighting up as they fire"></canvas>
  <div class="dial"><canvas id="dial" role="img" aria-label="Rev counter"></canvas></div><p class="note">${base.tell}</p>
  <div class="chipsrow sw"><button id="turbo" aria-pressed="${!!G.t}">turbo</button><button id="quiet" aria-pressed="${!!G.q}">muffler</button><button id="send">share</button></div>
  <button class="pedal" id="pedal">start the engine</button>`, { bg: base.paint, ink: base.ink, cls: 'eng', focus, back: () => go('listen') }); $('#back').setAttribute('aria-label', 'Back to Listen');
  const sel = main.querySelector('[aria-pressed=true]'), pk = main.querySelector('.chipsrow'); pk.scrollLeft = sel.offsetLeft - pk.clientWidth / 2 + sel.clientWidth / 2;
  const keep = live.wasOn; live.wasOn = false; let phase = 0, prev = performance.now(), rpmS = 0;
  const d1 = canvas($('#dial'), 1, (g, w) => { rpmS += ((live.on ? live.rpm : 0) - rpmS) * .35; Draw.tach(g, w / 2, w / 2, w / 2 - 2, rpmS, '#fff', '#000'); });
  const d2 = canvas($('#bores'), base.rows.length > 1 && base.fire.length > 2 ? .34 : .26, (g, w, h) => { const t = performance.now(), dt = Math.min(.05, (t - prev) / 1000); prev = t; if (live.on) phase = (phase + Math.min(live.rpm, 1500) * 6 * dt * .4) % 720; Draw.bores(g, base, 0, 0, w, h, base.ink, base.paint, live.on ? litFrom(live.fires, ac.currentTime, base.fire.length, .03) : base.fire.map(() => 0), phase); });
  frame = () => { d1(); d2(); };
  const pedal = $('#pedal'), press = () => { if (!live.on) { live.start(def); pedal.textContent = 'hold to rev'; } else live.throttle = 1; }, off = () => live.throttle = 0;
  if (keep) { live.start(def); pedal.textContent = 'hold to rev'; }
  pedal.onpointerdown = e => { audio(); if (live.on) try { pedal.setPointerCapture(e.pointerId); } catch { } press(); }; pedal.onpointerup = pedal.onpointercancel = pedal.onlostpointercapture = off; pedal.oncontextmenu = e => e.preventDefault();
  pedal.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) press(); } }; pedal.onkeyup = pedal.onblur = off;
  const change = f => { const on = live.on; f(); live.wasOn = on; engines(); };
  pk.querySelectorAll('button').forEach(b => b.onclick = () => change(() => G.id = b.dataset.id));
  $('#turbo').onclick = () => change(() => G.t = +!G.t); $('#quiet').onclick = () => change(() => G.q = +!G.q);
  $('#send').onclick = () => copy(`Rev my ${base.name}${G.t ? ' turbo' : ''}` + (SITE ? `\n${SITE}?g=${G.id}-${G.t}${G.q}` : ''));
}
