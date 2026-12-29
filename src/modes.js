/* Home screen, covers, results and the silent games. Joined to app.js by the build. */
const { ZONES, scene } = Draw;
const MODES = {
  haul: { name: 'Haul', paint: '#FF7A1A', line: 'Name something with wheels. The rarer your answer, the further you drive.', how: ['Everyone says Toyota. Toyota gets you 25 miles.', 'Five questions, 20 seconds each. A rare one gets you 100 miles.'], fmt: s => `${s} miles`, better: (a, b) => a > b },
  shift: { name: 'Shift', paint: '#FF4B50', line: 'Hold to rev, then let go at the mark. The needle disappears on the way.', how: ['Good drivers watch the needle. We take it away.', 'Hold to rev, let go at the mark. Five shifts, 10 points each.'], fmt: s => `${(s / 100).toFixed(2)}/50`, better: (a, b) => a > b },
  plate: { name: 'Plate', paint: '#5B95FF', line: 'One five-letter car word. Six tries. Real words only.', how: ['One five-letter word about cars.', 'Six tries, real words only. You get a hint after three.'], fmt: s => s > 6 ? 'X/6' : `${s}/6`, better: (a, b) => a < b },
  dyno: { name: 'Dyno', paint: '#FFC61A', line: 'Pick the car with the most horsepower. Looks will lie to you.', how: ['A minivan can beat a Ferrari. This is where you find out which one.', 'Eight rounds. Pick the most factory horsepower. From round six, it’s three cars.'], fmt: s => `${s}/8`, better: (a, b) => a > b },
  listen: { name: 'Listen', paint: '#2FCB78', line: 'Hear an engine rev. Say which one it is. Needs sound.', how: ['You can hear a V8 from two streets away. Can you name it?', 'Five engines, four choices each. This one needs sound.'], fmt: s => `${s}/15`, better: (a, b) => a > b }
};
const ORDER = Object.keys(MODES);
const keyFor = (m, d) => m === 'listen' ? 'day.' + d : `day.${m}.${d}`; // the first version's Listen saves still load
/* c is one game being played: {m, day} for a daily, {m, day: null, seed} for practice, plus duel for a match with a friend. */
const target = m => C.mode === m ? C.seed ? { m, day: null, seed: C.seed, duel: true } : { m, day: C.day } : { m, day: today };
const rival = c => C.mode === c.m && (C.seed ? c.seed === C.seed : c.day != null && c.day === C.day) ? C : null;
const slot = c => c.day != null ? keyFor(c.m, c.day) : c.duel ? `duel.${c.m}.${c.seed}` : null;
const theirs = (c, n) => { const f = rival(c); return f && f.rounds ? f.rounds.slice(0, n).reduce((a, b) => a + b, 0) : null; }; // the friend's total after n rounds
const soFar = (c, n) => { const t = theirs(c, n); return t == null ? '' : `, friend ${t}`; };
const scoreOf = (m, d) => { const s = store.get(keyFor(m, d), null); if (!s) return null; if (m === 'listen') return s.length >= 5 ? s.reduce((a, r) => a + r.p, 0) : null; return s.done ? s.score : null; };
const begun = (m, d) => { const s = store.get(keyFor(m, d), null); return !!s && (m === 'listen' ? s.length > 0 : s.rows.length > 0 || !!s.at); };
function played(d) { if (d !== today) return; const s = store.get('streak', { n: 0, last: 0 }); store.set('streak', { n: s.last === today - 1 ? s.n + 1 : s.last === today ? s.n : 1, last: today }); }
const streak = () => { const s = store.get('streak', { n: 0, last: 0 }); return s.last >= today - 1 ? s.n : 0; };
const num = n => n.toLocaleString('en-US'), low = m => MODES[m].name.toLowerCase();
const dateOf = d => new Date(2026, 11, 27 + d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/* ---------- pictures ---------- */
const T = (g, s, x, y, z, c, al, w) => { g.font = `${w || 500} ${z}px "Inter Tight"`; g.letterSpacing = -z * (z < 24 ? .02 : .05) + 'px'; g.fillStyle = c; g.textAlign = al || 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); g.letterSpacing = '0px'; };
const TC = ['#2B2B2E', '#FFC61A', '#2FCB78'];
/* Front card of each fan on the home screen: a small piece of the real game. */
const art = {
  haul(g, w, h) { scene(g, w, h, 268, 0); T(g, '268', 16, 50, 46, '#111'); T(g, 'miles', 16 + 78, 50, 16, 'rgba(0,0,0,.6)'); },
  shift(g, w, h) { T(g, '7,400', 16, 50, 46, '#fff'); T(g, 'shift at', 18, 70, 14, 'rgba(255,255,255,.6)'); Draw.tach(g, w * .62, h * 1.08, w * .5, 6100, '#fff', '#000', 10); },
  plate(g, w, h) { const p = 6, s = (w - 32 - p * 4) / 5; [['CIVIC', [0, 1, 0, 0, 0]], ['RIVAL', [1, 0, 0, 1, 0]], ['SUPRA', [2, 2, 2, 2, 2]]].forEach(([t, m], r) => [...t].forEach((c, i) => { const x = 16 + i * (s + p), y = 16 + r * (s + p); g.fillStyle = TC[m[i]]; g.beginPath(); g.roundRect(x, y, s, s, 6); g.fill(); T(g, c, x + s / 2, y + s * .7, s * .56, m[i] ? '#000' : '#fff', 'center', 600); })); },
  dyno(g, w, h) { [['#C8102E', '#fff', 'F40', '478'], ['#F4F4F0', '#111', 'Supra', '320']].forEach(([b, i, n, p], k) => { g.fillStyle = b; g.fillRect(0, k * h / 2, w, h / 2 + 1); T(g, n, 16, k * h / 2 + 40, 30, i); T(g, p + ' hp', w - 14, k * h / 2 + 40, 30, i, 'right'); }); },
  listen(g, w, h) { const d = byId.v8cross; g.fillStyle = d.paint; g.fillRect(0, 0, w, h); T(g, d.name.split(',')[0], 16, 42, 28, d.ink); Draw.bores(g, d, 14, 56, w - 28, h * .46, d.ink, d.paint, [1, 0, 0, .35, 0, 0, 0, .7], 0); }
};
/* Faint moving line art behind each cover. */
const lines = {
  haul(g, w, h, t) { const y = h * .34; for (let i = -9; i <= 9; i++) { g.beginPath(); g.moveTo(w * .62 + i * 7, y); g.lineTo(w * .62 + i * 150, h); g.stroke(); } for (let i = 0; i < 12; i++) { const k = ((i + t * .35) % 12) / 12, q = y + (h - y) * k ** 2.6; g.beginPath(); g.moveTo(0, q); g.lineTo(w, q); g.stroke(); } },
  shift(g, w, h, t) { for (let r = 0; r < 9; r++) { const R = w * (.18 + r * .085), a = t * .08 * (r % 2 ? -1 : 1) + r; g.beginPath(); g.arc(w * .6, h * .42, R, a, a + 4.4); g.stroke(); for (let i = 0; i < 24; i += 2) { const q = a + i * .183; g.beginPath(); g.moveTo(w * .6 + Math.cos(q) * R, h * .42 + Math.sin(q) * R); g.lineTo(w * .6 + Math.cos(q) * (R - 8), h * .42 + Math.sin(q) * (R - 8)); g.stroke(); } } },
  plate(g, w, h, t) { const s = w / 5.6; for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) { const k = .5 + .5 * Math.sin(t * .5 + r * .8 + c * 1.1); g.globalAlpha = .1 + .4 * k; g.beginPath(); g.roundRect(c * (s + 8) + 6, h * .13 + r * (s + 8), s, s, 10); g.stroke(); } },
  dyno(g, w, h, t) { for (let i = 0; i < 15; i++) { g.beginPath(); for (let x = 0; x <= 40; x++) { const u = x / 40, y = h * .78 - h * (.16 + i * .032) * Math.sin(u * (2 + i * .03) + .15) * (1 + .05 * Math.sin(t * .6 + i * .5 + u * 3)); x ? g.lineTo(u * w, y) : g.moveTo(0, y); } g.stroke(); } },
  listen(g, w, h, t) { for (let i = 0; i < 22; i++) { g.beginPath(); for (let x = 0; x <= 80; x++) { const u = x / 80, e = Math.exp(-(((u - .55) / .2) ** 2)), y = h * (.2 + i * .023) - e * h * .06 * Math.abs(Math.sin(u * 34 + i * 1.7 + t * .8) + .5 * Math.sin(u * 61 - i + t * .5)); x ? g.lineTo(u * w, y) : g.moveTo(0, y); } g.stroke(); } }
};

/* ---------- home ---------- */
function home(focus) {
  view = 'games'; if (C.mode && (C.seed || C.day !== today || scoreOf(C.mode, C.day) != null)) C.mode = null; // a finished or older challenge must not hide today's game
  document.body.classList.remove('in'); const t = $('meta[name=theme-color]'); if (t) t.content = '#FFFFFF'; document.querySelectorAll('#nav button').forEach(x => x.removeAttribute('aria-current'));
  const n = ORDER.filter(m => scoreOf(m, today) != null).length, st = streak();
  show(`<div class="home"><h1>Five small car games, new every day. <span>${n === 5 ? 'You finished today’s. Go outside.' : n ? `${n} of 5 done.` : 'Four need no sound.'}${st > 1 ? ` ${st} days in a row.` : ''}</span></h1>
  <div class="today">${ORDER.map(m => { const d = scoreOf(m, today) != null; return `<button data-m="${m}" aria-label="${MODES[m].name}${d ? ', done' : ''}"><span class="ico${d ? ' did' : ''}" style="--a:${MODES[m].paint}">${I[m]}${d ? `<i>${I.check}</i>` : ''}</span>${low(m)}</button>`; }).join('')}</div>
  <div class="cards">${ORDER.map(m => { const o = MODES[m], s = scoreOf(m, today); return `<article class="card" data-m="${m}" style="--a:${o.paint}"><div class="ttl"><span class="ico">${I[m]}</span><h2>${low(m)}</h2>${s != null ? `<span class="tag">${o.fmt(s)}</span>` : begun(m, today) ? '<span class="tag">in progress</span>' : ''}</div><p>${o.line}</p><button class="pill" data-m="${m}">${s != null ? 'see result' : begun(m, today) ? 'keep going' : `play ${low(m)}`}</button><div class="fan" aria-hidden="true"><i></i><i></i><canvas></canvas></div></article>`; }).join('')}</div></div>`, focus);
  main.querySelectorAll('[data-m]').forEach(b => b.onclick = e => { e.stopPropagation(); go(b.dataset.m); });
  const ds = [...main.querySelectorAll('.card')].map(b => canvas(b.querySelector('canvas'), null, art[b.dataset.m], true)); frame = () => ds.forEach(d => d());
}
/* ---------- cover ---------- */
const newSeed = () => 1 + Math.random() * 1e9 | 0;
function cover(m, start) {
  const o = MODES[m], c = target(m), f = rival(c), d = c.day; view = 'cover'; const on = d != null ? begun(m, d) : !!store.get(slot(c), null);
  stage(m, `<canvas class="lines" aria-hidden="true"></canvas>${hud('')}<h1 class="title">${low(m)}</h1>
  <div class="how">${o.how.map(x => `<p>${x}</p>`).join('')}${f ? `<p class="foe">Your friend got ${o.fmt(f.foe)}. Same questions, your turn.</p>` : ''}</div>
  <div class="circles"><button id="start"><span class="circ ring">${f ? I.duel : I.day}</span>${on ? 'keep going' : f ? 'beat them' : 'today’s game'}</button><button id="prac"><span class="circ">${I.loop}</span>practice</button>${m === 'listen' ? `<button id="study"><span class="circ">${I.engine}</span>study engines</button>` : f ? '' : `<button id="duel"><span class="circ">${I.duel}</span>play a friend</button>`}</div>`, { cls: 'cover', focus: true });
  const t0 = performance.now(); frame = canvas(main.querySelector('.lines'), null, (g, w, h) => { g.strokeStyle = o.paint; g.lineWidth = 1.5; g.globalAlpha = .34; lines[m](g, w, h, calm.matches ? 3 : 3 + (performance.now() - t0) / 1000); });
  $('#start').onclick = () => start(c); $('#prac').onclick = () => { run = 0; start({ m, day: null, seed: newSeed() }); }; if ($('#study')) $('#study').onclick = () => go('garage');
  if ($('#duel')) $('#duel').onclick = () => { start({ m, day: null, seed: newSeed(), duel: true }); toast('Play your round, then send it'); };
}
const load = c => { const k = slot(c); return k ? store.get(k, { rows: [] }) : { rows: [] }; };
const save = (c, s) => { const k = slot(c); if (k) store.set(k, s); };
function open(m) { const o = GAMES[m], c = target(m); if (m === 'listen') { if (scoreOf(m, c.day) != null) return summary(store.get(slot(c), []), c.day); } else { const s = load(c); if (s.done) return o.end(c, s); } cover(m, o.play); }
function finish(c, s, score) { s.done = true; s.score = score; delete s.at; save(c, s); if (c.day != null) played(c.day); }
const leftOf = (c, i, n) => c.duel ? `match ${i + 1} / ${n}` : c.day == null ? `practice ${i + 1} / ${n}` : `${i + 1} / ${n}`;

/* ---------- results ---------- */
/* How today's score compares with everyone else's. Sends the game, day and score, nothing about the player.
   A finished score is counted once per browser. Without a database address, or offline, none of this shows. */
const CROWD = 20; // an average of a handful of people says nothing
const near = { haul: a => `${Math.round(a)} miles`, shift: a => `${(a / 100).toFixed(1)}/50`, plate: a => `${a.toFixed(1)}/6`, dyno: a => `${a.toFixed(1)}/8`, listen: a => `${a.toFixed(1)}/15` };
async function crowd(c, score) {
  const el = $('#crowd'), db = window.FO_DB; if (!el || !db) return; const k = 'sent.' + keyFor(c.m, c.day), add = !store.get(k, 0), stop = new AbortController(), t = setTimeout(() => stop.abort(), 8000);
  try {
    if (add) store.set(k, 1); // marked first, so a slow answer can never count someone twice
    const q = await fetch(db.url + '/rest/v1/rpc/daily_score', { method: 'POST', signal: stop.signal, headers: { apikey: db.key, 'content-type': 'application/json' }, body: JSON.stringify({ p_game: c.m, p_day: c.day, p_score: score, p_add: add }) });
    if (!q.ok) throw 0; const d = await q.json(); if (!el.isConnected) return;
    el.innerHTML = d.n >= CROWD && Number.isFinite(d.avg) && Number.isFinite(d.beat) ? `<span>${c.day === today ? 'today’s' : 'that day’s'} average <b>${near[c.m](d.avg)}</b></span><b>${d.beat ? `you beat ${Math.min(100, d.beat)}%` : 'nobody beaten yet'}</b>` : `<span>${c.day === today ? `The average shows up after ${CROWD} players` : 'Too few players that day for an average'}</span>`;
  } catch { if (el.isConnected) el.innerHTML = '<span>No average right now</span>'; } finally { clearTimeout(t); }
}
function result(c, r) { // r: {score, val, show(x), small, verdict, swatches or grid, emoji}
  const o = MODES[c.m], rv = rival(c), foe = rv ? rv.foe : null, daily = c.day != null, send = daily || c.seed; view = 'result';
  const vs = foe == null ? '' : r.score === foe ? `A tie at ${o.fmt(foe)}.` : o.better(r.score, foe) ? `You beat their ${o.fmt(foe)}.` : `They still have you with ${o.fmt(foe)}.`;
  const next = ORDER.find(m => m !== c.m && scoreOf(m, today) == null), sw = r.swatches;
  stage(c.m, `${hud('')}<h1 class="score" ${r.small.length > 3 ? "data-long" : ""} aria-label="${r.show(r.val)}${r.small}"><b id="big">${r.show(r.val)}</b><span>${r.small}</span></h1><p class="verdict">${r.verdict}</p>${vs ? `<p class="vs">${vs}</p>` : ''}
  <div class="panel"><div class="row"><b>${low(c.m)}</b><span>${daily ? dateOf(c.day) : c.duel ? 'friend match' : 'practice'}</span></div>${sw ? `<div class="sw n${sw.length}">${sw.map((x, i) => `<div style="--i:${i}"><i style="background:${x.bg};color:${x.ink}">${x.top}</i><small>${x.name}</small>${rv && rv.rounds ? `<small class="them">${r.them(rv.rounds[i])}</small>` : ''}</div>`).join('')}</div>` : r.grid}${r.extra || ''}${daily && window.FO_DB ? '<div class="crowd" id="crowd" aria-live="polite"><span>Checking today’s average</span></div>' : ''}</div>
  <div class="foot">${send ? `<button class="pill wide" id="share">${rv ? 'send your score back' : 'challenge a friend'}</button>` : ''}<div class="two"><button class="ghost" id="again">${c.duel ? 'new match' : daily ? 'practice' : 'again'}</button>${daily && window.FO_SITE !== '' ? `<button class="ghost" id="story">save image</button>` : ''}<button class="ghost next" id="next" style="--n:${next ? MODES[next].paint : '#fff'}">${next ? `play ${low(next)}` : 'all games'}</button></div>${daily ? `<p class="note" id="left"></p>` : ''}</div>`, { cls: 'end', focus: true });
  count($('#big'), r.val, r.show);
  if (r.bind) r.bind();
  if (daily) crowd(c, r.score);
  if (send) {
    const url = SITE ? `${SITE}?c=${c.m}-${daily ? c.day : 'x' + c.seed.toString(36)}-${r.score}${r.rounds ? '-' + r.rounds : ''}` : '', mine = o.fmt(r.score), text = `${foe != null ? (r.score === foe ? `We tied at ${mine}.` : `I got ${mine}, you got ${o.fmt(foe)}.`) + (daily ? '' : ' Your go again?') : daily ? `Firing Order ${o.name} #${c.day}: ${mine}` : `I got ${mine} on ${o.name}. Same questions, your turn.`}\n${r.emoji}`;
    $('#share').onclick = async () => { if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share(url ? { text, url } : { text }); return; } catch (e) { if (e.name === 'AbortError') return; } } copy(text + (url ? '\n' + url : '')); };
  }
  if (daily) {
    if ($('#story')) $('#story').onclick = () => story(c, r);
    const left = $('#left'), upd = () => { if (!left.isConnected) return clearInterval(iv); const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n; left.textContent = FO.dayNumber(n) !== today ? 'New games are ready' : c.day === today ? `New games in ${m / 36e5 | 0}h ${m / 6e4 % 60 | 0}m` : `This was day ${c.day}`; }, iv = setInterval(upd, 2e4); upd();
  }
  $('#again').onclick = () => { run = 0; GAMES[c.m].play({ m: c.m, day: null, seed: newSeed(), duel: c.duel }); };
  $('#next').onclick = () => go(next || 'games');
}
async function copy(t) {
  const yes = SITE ? 'Copied. Paste it to a friend.' : 'Copied. The link works once the game is online.';
  try { await navigator.clipboard.writeText(t); toast(yes); }
  catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } a.remove(); toast(ok ? yes : 'Copying is blocked in this browser'); }
}
function storyCanvas(c, r) {
  const o = MODES[c.m], k = document.createElement('canvas'); k.width = 1080; k.height = 1920; const g = k.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1080, 1920);
  g.save(); g.strokeStyle = o.paint; g.lineWidth = 3; g.globalAlpha = .3; lines[c.m](g, 1080, 1920, 3); g.restore();
  T(g, low(c.m), 72, 400, 210, '#fff'); T(g, `day ${c.day}`, 84, 480, 46, 'rgba(255,255,255,.6)');
  const big = r.show(r.val); let z = 300; g.font = `500 ${z}px "Inter Tight"`; while (g.measureText(big).width > 620) g.font = `500 ${z -= 10}px "Inter Tight"`; T(g, big, 70, 880, z, '#fff'); g.font = `500 ${z}px "Inter Tight"`; g.letterSpacing = -z * .05 + 'px'; const w = g.measureText(big).width; T(g, r.small, 78 + w, 880, r.small.length > 3 ? z * .45 : z, 'rgba(255,255,255,.42)');
  const rows = r.marks ? r.marks.map(m => m.map(x => TC[x])) : [r.swatches.map(x => x.bg)], cols = rows[0].length, s = Math.min(172, (936 - (cols - 1) * 16) / cols, (420 - (rows.length - 1) * 16) / rows.length);
  rows.forEach((row, y) => row.forEach((b, x) => { g.fillStyle = b; g.beginPath(); g.roundRect(76 + x * (s + 16), 980 + y * (s + 16), s, s, s * .16); g.fill(); }));
  if (c.m === 'haul') { g.save(); g.beginPath(); g.roundRect(76, 1190, 928, 220, 28); g.clip(); g.translate(76, 1190); Draw.scene(g, 928, 220, r.val, 4); g.restore(); }
  T(g, 'Beat me.', 74, 1530, 110, '#fff'); T(g, SITE ? SITE.replace(/^https?:\/\/|\/$/g, '') : 'Firing Order', 80, 1604, 46, 'rgba(255,255,255,.6)'); return k;
}
function story(c, r) {
  storyCanvas(c, r).toBlob(async b => { const f = new File([b], `firing-order-${c.m}-${c.day}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Image saved'); }, 'image/png');
}
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const good = p => p >= 8 ? '#2FCB78' : p >= 5 ? '#FFC61A' : '#FF4B50';

/* ---------- Haul ---------- */
const milesOf = s => s.rows.reduce((a, r) => a + r.p, 0), TIERC = ['#2A2A2A', '#E9E9E4', '#FFD98A', '#FF7A1A', '#2FCB78'];
const drive = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
/* a road sign at the end of each leg, and a barn for every barn find */
const trail = s => { let at = 0; const signs = [], barns = []; for (const r of s.rows) { at += r.p; if (r.p) signs.push({ at, text: r.a }); if (r.t === 3) barns.push(at); } return { signs, barns }; };
const odo = m => { const e = $('#miles'); e.textContent = `${Math.round(m)} miles`; e.classList.toggle('night', m > 345); const z = $('#zone'); if (z) z.textContent = ZONES[Math.min(5, m / 100 | 0)][0]; };
/* The full drive, start to finish, before the score. */
function trip(c, s, again) {
  const total = milesOf(s), f = rival(c), end = () => haulEnd(c, s); if (!total || calm.matches && !again) return end(); view = 'play';
  stage('haul', `<canvas class="lines" id="scene" role="img" aria-label="Your whole drive, ${total} miles"></canvas>${hud('')}<div class="odo"><b id="miles"></b><i id="zone"></i></div><div class="tripfoot"><canvas id="map" aria-hidden="true"></canvas><button class="pill wide" id="skip">${again ? 'back to score' : 'see your score'}</button></div>`, { cls: 'fix trip' });
  const t0 = performance.now(), ms = 1400 + total * 9, tr = trail(s); let m = 0, k = 0;
  const a = canvas($('#scene'), null, (g, w, h) => scene(g, w, h, m, m * 1.3, { v: k < 1 && !calm.matches ? Math.sin(Math.PI * k) : 0, ...tr, ghost: f ? f.foe * drive(k) : null })), b = canvas($('#map'), null, (g, w, h) => Draw.map(g, w, h, m, { stops: tr.signs.map(x => x.at), ghost: f ? f.foe * drive(k) : null }));
  frame = () => { const t = performance.now() - t0; k = Math.min(1, t / ms); m = total * drive(k); a(); b(); odo(m); if (t > ms + 1100 && !again) end(); }; $('#skip').onclick = end;
}
function haul(c) {
  const qs = Games.haul(c.day, c.seed), s = load(c), LIMIT = 20; view = 'play'; let i = s.rows.length; if (i >= 5) return trip(c, s);
  let shown = milesOf(s), from = shown, t0 = 0, ms = 1, asking = false, settled = 0, v = 0, foe0 = theirs(c, i), foe1 = foe0;
  const st = stage('haul', `${hud('', LIMIT, 'seconds left')}<div class="road"><canvas id="scene" role="img" aria-label="A car on a road trip"></canvas><b id="miles"></b><i id="zone"></i></div><canvas id="map" role="img" aria-label="Your progress on the 500 mile road"></canvas>
  <h1 class="q" id="q" aria-live="polite"></h1><form id="f"><input id="a" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-labelledby="q" maxlength="40"><button class="circ" id="go" aria-label="Submit">${I.go}</button></form><div id="say" aria-live="polite"></div>`, { cls: 'fix' });
  const inp = $('#a'), say = $('#say'), big = $('#num'), cap = $('#cap');
  const ask = () => {
    st.classList.remove('drive'); foe0 = foe1;
    if (s.at == null) { s.at = Date.now(); save(c, s); } // the clock keeps running if the page is reloaded
    asking = true; $('#q').textContent = qs[i].q; main.querySelector('.cnt').textContent = leftOf(c, i, 5); cap.textContent = 'seconds left'; big.className = ''; inp.value = ''; inp.readOnly = false; $('#go').setAttribute('aria-label', 'Submit'); say.innerHTML = ''; inp.focus({ preventScroll: true });
  };
  const settle = e => {
    asking = false; settled = performance.now(); delete s.at; inp.readOnly = true; from = shown; const tier = e && Games.TIERS[e.t], p = e ? tier.miles : 0; s.rows.push({ a: e ? e.name : '', t: e ? e.t : -1, p }); if (s.rows.length === 5) finish(c, s, milesOf(s)); else save(c, s); t0 = performance.now(); ms = 900 + p * 24; buzz(e ? 12 : [20, 40, 20]); foe1 = theirs(c, s.rows.length); st.classList.add('drive'); $('#go').focus({ preventScroll: true }); // puts the phone keyboard away
    big.textContent = '+' + p; big.className = e ? 'hit' : ''; cap.textContent = 'miles';
    const rare = FO.shuffle(qs[i].list.filter(x => x.t === 3 && x !== e), Math.random).slice(0, 3).map(x => esc(x.name)); say.innerHTML = `<p class="big">${e ? `${esc(e.name)}. ${['Everyone says that.', 'Solid.', 'Rare.', 'Barn find.'][e.t]}` : 'Out of gas.'}</p>${rare.length ? `<p class="note">Worth 100: ${rare.join(', ')}</p>` : ''}`; $('#go').setAttribute('aria-label', i === 4 ? 'See your trip' : 'Next question'); i++;
  };
  const draw = canvas($('#scene'), null, (g, w, h) => scene(g, w, h, shown, shown * 1.3, { v, ...trail(s), ghost: foe1 == null ? null : foe0 + (foe1 - foe0) * drive((performance.now() - t0) / 1800) }));
  const map = canvas($('#map'), null, (g, w, h) => Draw.map(g, w, h, shown, { stops: trail(s).signs.map(x => x.at), ghost: foe1 }));
  frame = () => {
    const goal = milesOf(s), k = Math.min(1, (performance.now() - t0) / ms); if (shown !== goal) shown = k >= 1 ? goal : from + (goal - from) * drive(k); v = shown === goal || calm.matches ? 0 : Math.sin(Math.PI * k); draw(); map(); odo(shown);
    if (asking) { const u = LIMIT - (Date.now() - s.at) / 1000; big.textContent = Math.max(0, Math.min(LIMIT, Math.ceil(u))); big.className = u < 5 ? 'low' : ''; if (u <= 0) settle(Games.answer(qs[i], inp.value)); }
  };
  inp.onkeydown = e => { if (e.key === 'Enter' && e.repeat) e.preventDefault(); };
  $('#f').onsubmit = ev => {
    ev.preventDefault(); if (!asking) { if (performance.now() - settled < 350) return; return i >= 5 ? trip(c, s) : ask(); }
    if (!inp.value.trim()) return inp.focus(); const e = Games.answer(qs[i], inp.value); if (e) return settle(e);
    say.innerHTML = `<p class="big">${esc(inp.value.trim())} is not on our list.</p><p class="note">No penalty. Try another.</p>`; const f = $('#f'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); inp.focus(); inp.select();
  };
  ask();
}
function haulEnd(c, s) {
  const m = milesOf(s); result(c, { score: m, val: m, show: x => String(Math.round(x)), small: ' miles', verdict: m >= 450 ? 'Coast to coast. Nobody asked, but you did it.' : m >= 300 ? `You made the ${ZONES[Math.min(5, m / 100 | 0)][0].toLowerCase()}. Respectable.` : m >= 100 ? `Broke down in the ${ZONES[m / 100 | 0][0].toLowerCase()}. Very normal answers.` : 'You never left the city.',
    swatches: s.rows.map(r => ({ bg: TIERC[r.t + 1], ink: r.t < 0 ? '#fff' : '#000', top: r.p, name: r.a ? esc(r.a) : 'No answer' })), rounds: s.rows.map(r => r.t + 1).join(''), them: p => `friend ${p}`,
    extra: m ? '<button class="ghost wide" id="replay">watch the drive</button>' : '', bind: () => { if ($('#replay')) $('#replay').onclick = () => trip(c, s, true); }, emoji: s.rows.map(r => ['⬛', '⬜', '🟨', '🟧', '🟩'][r.t + 1]).join('') });
}

/* ---------- Shift ---------- */
const angle = v => Math.PI * .78 + Math.PI * 1.44 * Math.min(v, 10000) / 10000;
let dropShift = null; // set while a rev is in progress
addEventListener('blur', () => dropShift && dropShift()); document.addEventListener('visibilitychange', () => document.hidden && dropShift && dropShift());
const missed = e => e ? `${num(Math.abs(e))} ${e > 0 ? 'late' : 'early'}` : 'dead on';
function shift(c) {
  const rs = Games.shift(c.day, c.seed), s = load(c); view = 'play'; let i = s.rows.length; if (i >= 5) return shiftEnd(c, s);
  const turn = () => {
    const r = rs[i]; let t0 = 0, state = 'wait', rpm = 1000, pid = null; dropShift = null;
    const st = stage('shift', `${hud(leftOf(c, i, 5), num(r.target), 'shift at')}<h1 class="sr">Shift at ${num(r.target)}</h1><div class="dial"><canvas id="dial" role="img" aria-label="Rev counter"></canvas></div><div id="say" aria-live="polite">${i ? '' : '<p class="note">Hold the button. Let go when you reach the red mark.</p>'}</div><button class="pedal" id="pedal">hold to rev</button>`, { cls: 'fix' });
    const at = n => 1000 + (n - t0) / 1000 * r.rate, hideAt = 1000 + (r.target - 1000) * r.hide, pedal = $('#pedal');
    frame = canvas($('#dial'), 1, (g, w) => {
      const R = w / 2 - 2, M = w / 2; if (state === 'rev') rpm = at(performance.now()); const hid = state === 'rev' && rpm > hideAt; Draw.tach(g, M, M, R, hid ? null : Math.min(rpm, 10000), '#fff', DIAL, 10);
      const a = angle(r.target); if (state === 'done' || state === 'next') { const b = angle(rpm); g.strokeStyle = good(Games.shiftScore(rpm - r.target)); g.globalAlpha = .9; g.lineWidth = R * .07; g.beginPath(); g.arc(M, M, R * .92, Math.min(a, b), Math.max(a, b) + .001); g.stroke(); g.globalAlpha = 1; }
      g.strokeStyle = '#FF4B50'; g.lineWidth = R * .045; g.lineCap = 'round'; g.beginPath(); g.moveTo(M + Math.cos(a) * R * .97, M + Math.sin(a) * R * .97); g.lineTo(M + Math.cos(a) * R * .82, M + Math.sin(a) * R * .82); g.stroke();
      if (hid) T(g, 'you’re on your own', M, M + R * .04, R * .125, '#fff', 'center'); if (state === 'rev' && rpm > 10400) end(performance.now());
    });
    const reset = msg => { state = 'wait'; rpm = 1000; pid = null; dropShift = null; st.classList.remove('rev'); pedal.textContent = 'hold to rev'; if (msg) toast(msg); };
    const start = n => { if (state !== 'wait') return; state = 'rev'; t0 = n; buzz(8); st.classList.add('rev'); pedal.textContent = 'let go to shift'; dropShift = () => state === 'rev' && reset('Interrupted. That one did not count.'); };
    const end = n => {
      if (state !== 'rev') return; if (n - t0 < 250) return reset('Keep holding until you want to shift');
      rpm = Math.round(Math.min(10000, at(n))); state = 'done'; dropShift = null; st.classList.remove('rev'); const e = rpm - r.target, p = Games.shiftScore(e); s.rows.push({ rpm, e, p }); if (s.rows.length === 5) finish(c, s, Math.round(s.rows.reduce((a, x) => a + x.p, 0) * 100)); else save(c, s); buzz(20);
      $('#say').innerHTML = `<p class="pts" style="color:${good(p)}">${p.toFixed(2)}</p><p class="note">${num(rpm)} rpm, ${missed(e)}${rival(c) && rival(c).rounds ? `. Friend got ${(rival(c).rounds[i] / 100).toFixed(2)}` : ''}</p>`; count(main.querySelector('.pts'), p, x => x.toFixed(2), 500); pedal.textContent = i === 4 ? 'see your score' : 'next shift'; pedal.classList.add('go'); setTimeout(() => state = 'next', 350);
    };
    const press = n => { if (state === 'next') { i++; i >= 5 ? shiftEnd(c, s) : turn(); return true; } start(n); };
    pedal.onpointerdown = e => { if (state === 'wait') { pid = e.pointerId; try { pedal.setPointerCapture(pid); } catch { } start(e.timeStamp); } };
    pedal.onpointerup = e => { if (e.pointerId === pid) end(e.timeStamp); }; pedal.onpointercancel = e => { if (e.pointerId === pid && dropShift) dropShift(); };
    pedal.onclick = () => { if (state === 'next') press(); }; pedal.oncontextmenu = e => e.preventDefault();
    pedal.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(e.timeStamp); } }; pedal.onkeyup = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); end(e.timeStamp); } }; pedal.focus({ preventScroll: true });
  }; turn();
}
function shiftEnd(c, s) {
  const t = s.rows.reduce((a, x) => a + x.p, 0); result(c, { score: Math.round(t * 100), val: t, show: x => x.toFixed(2), small: '/50', verdict: t >= 45 ? 'Annoyingly smooth. Do you race, or just say you do?' : t >= 38 ? 'Smooth hands. Your passengers stayed awake.' : t >= 28 ? 'A bit crunchy. It will probably be fine.' : t >= 15 ? 'The gearbox would like a word.' : 'That was the clutch you could smell.',
    swatches: s.rows.map(r => ({ bg: good(r.p), ink: '#000', top: r.p.toFixed(2), name: missed(r.e) })), rounds: s.rows.map(r => Math.round(r.p * 100).toString(36).padStart(2, '0')).join(''), them: p => `friend ${(p / 100).toFixed(1)}`, emoji: s.rows.map(r => r.p >= 8 ? '🟩' : r.p >= 5 ? '🟨' : '🟥').join('') });
}

/* ---------- Plate ---------- */
const TILE = ['no', 'near', 'yes'], SAID = ['not in it', 'wrong place', 'right'];
const tell = (g, w) => Games.mark(g, w).map((m, i) => `${g[i]} ${SAID[m]}`).join(', ');
function plate(c) {
  const w = Games.plate(c.day, c.seed), s = load(c); view = 'play'; if (s.done) return plateEnd(c, s); let cur = '', lock = false;
  const st = stage('plate', `${hud('')}<h1 class="q" id="cat"></h1><div class="grid" role="img" id="grid"></div><p class="sr" id="say" aria-live="polite"></p><div class="keys">${['QWERTYUIOP', 'ASDFGHJKL', '>ZXCVBNM<'].map(r => `<div>${[...r].map(k => k === '>' ? '<button data-k="Enter" class="w">enter</button>' : k === '<' ? `<button data-k="Backspace" class="w" aria-label="Delete">${I.back}</button>` : `<button data-k="${k}">${k}</button>`).join('')}</div>`).join('')}</div>`, { cls: 'fix' });
  const draw = fresh => {
    const best = {}; s.rows.forEach(g => Games.mark(g, w.word).forEach((m, i) => best[g[i]] = Math.max(best[g[i]] ?? -1, m)));
    main.querySelector('.cnt').textContent = leftOf(c, Math.min(s.rows.length, 5), 6);
    $('#grid').innerHTML = Array.from({ length: 6 }, (_, r) => { const g = s.rows[r] || (r === s.rows.length ? cur : ''), m = s.rows[r] && Games.mark(g, w.word); return `<div>${Array.from({ length: 5 }, (_, i) => `<i class="${m ? TILE[m[i]] : g[i] ? 'typed' : ''}${m && r === fresh ? ' flip' : ''}" style="--i:${i}">${g[i] || ''}</i>`).join('')}</div>`; }).join('');
    const paint = () => main.querySelectorAll('.keys button').forEach(b => { const m = best[b.dataset.k]; b.classList.remove(...TILE); if (m != null) b.classList.add(TILE[m]); }); fresh != null && !calm.matches ? setTimeout(() => st.isConnected && paint(), 950) : paint();
    const hint = s.rows.length >= 3 ? 'hint: ' + w.cat.toLowerCase() : 'a word about cars', q = $('#cat'); if (q.textContent !== hint) { q.textContent = hint; }
    $('#grid').setAttribute('aria-label', `${s.rows.length} of 6 guesses used. ${s.rows.map(g => `${g}: ${tell(g, w.word)}`).join('. ')}`);
  };
  const no = t => { toast(t); buzz([15, 40, 15]); const r = $('#grid').children[s.rows.length]; r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake'); };
  const key = k => {
    if (lock) return; if (k === 'Backspace') { if (!cur) return; cur = cur.slice(0, -1); } else if (/^[A-Za-z]$/.test(k)) { if (cur.length === 5) return; cur += k.toUpperCase(); buzz(5); }
    else if (k === 'Enter') {
      if (cur.length < 5) return no('Five letters'); if (!Games.isWord(cur)) return no(`${cur} is not a word we know`); if (s.rows.includes(cur)) return no('You already tried that');
      const g = cur; cur = ''; s.rows.push(g); $('#say').textContent = tell(g, w.word);
      if (g === w.word || s.rows.length === 6) { lock = true; finish(c, s, g === w.word ? s.rows.length : 7); draw(s.rows.length - 1); setTimeout(() => { if (st.isConnected) plateEnd(c, s); }, 1700); return; } save(c, s); draw(s.rows.length - 1); return;
    } else return; draw();
  };
  main.querySelectorAll('.keys button').forEach(b => b.onclick = () => key(b.dataset.k));
  keyHandler = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const on = e.target.closest && e.target.closest('button'); if (on && (e.key === 'Enter' || e.key === ' ')) { if (!on.dataset.k || e.key === ' ') return; e.preventDefault(); } if (e.key === 'Enter' && e.repeat) return; key(e.key); }; draw();
}
function plateEnd(c, s) {
  const w = Games.plate(c.day, c.seed), n = s.score, marks = s.rows.map(g => Games.mark(g, w.word)); result(c, { score: n, val: n, show: x => n > 6 ? 'X' : String(Math.max(1, Math.round(x))), small: '/6', verdict: n > 6 ? `It was ${w.word}. You will see it everywhere now.` : ['', 'First try. We are choosing to believe you.', 'Two. Barely warmed up.', 'Clean run.', 'Solid. No complaints.', 'Cutting it close.', 'On the last drop of fuel.'][n], marks,
    grid: `<div class="grid done" role="img" aria-label="The word was ${w.word}">${s.rows.map((g, r) => `<div>${[...g].map((l, i) => `<i class="${TILE[marks[r][i]]}">${l}</i>`).join('')}</div>`).join('')}</div>`, emoji: marks.map(m => m.map(x => ['⬛', '🟨', '🟩'][x]).join('')).join('\n') });
}

/* ---------- Dyno ---------- */
function dyno(c) {
  const ps = Games.dyno(c.day, c.seed), s = load(c); view = 'play'; let i = s.rows.length; if (i >= 8) return dynoEnd(c, s);
  const turn = () => {
    const p = ps[i], win = Games.best(p), got = () => s.rows.filter(r => r.ok).length;
    stage('dyno', `${hud(leftOf(c, i, 8), got(), 'right' + (soFar(c, i) || ' so far'))}<h1 class="q">${p.length > 2 ? 'most' : 'more'} horsepower?</h1><div class="duel n${p.length}">${p.map((x, k) => `<button data-i="${k}" style="background:${x.paint};color:${x.ink}"><b>${x.name.slice(5)}</b><span>${x.name.slice(0, 4)}</span><em></em></button>`).join('')}<button class="circ" id="next" hidden>${I.go}</button></div><p class="sr" id="say" aria-live="polite"></p>`, { cls: 'fix', focus: i > 0 });
    const bs = [...main.querySelectorAll('.duel button[data-i]')]; bs.forEach((b, k) => b.onclick = () => {
      if (s.rows.length > i) return; const ok = p[k] === win, t = performance.now(); s.rows.push({ ok, k }); if (s.rows.length === 8) finish(c, s, got()); else save(c, s); buzz(ok ? 12 : [20, 40, 20]);
      bs.forEach((x, j) => { count(x.querySelector('em'), p[j].hp, v => `${num(Math.round(v))} hp`, 600); x.classList.toggle('lost', p[j] !== win); x.setAttribute('aria-disabled', 'true'); }); b.classList.add(ok ? 'right' : 'wrong'); b.querySelector('span').insertAdjacentHTML('beforeend', `<u>${ok ? 'right' : 'wrong'}</u>`);
      $('#num').textContent = got(); $('#cap').textContent = 'right' + (soFar(c, i + 1) || ' so far'); $('#say').textContent = `${ok ? 'Right' : 'Wrong'}. ${p.map(x => `${x.name}, ${x.hp} horsepower`).join('. ')}`; const n = $('#next'); n.hidden = false; n.setAttribute('aria-label', i === 7 ? 'See your score' : 'Next pair'); n.focus({ preventScroll: true });
      n.onclick = () => { if (performance.now() - t < 300) return; i++; i >= 8 ? dynoEnd(c, s) : turn(); };
    });
  }; turn();
}
function dynoEnd(c, s) {
  const ps = Games.dyno(c.day, c.seed), n = s.rows.filter(r => r.ok).length; result(c, { score: n, val: n, show: x => String(Math.round(x)), small: '/8', verdict: n === 8 ? 'All eight. You read spec sheets for fun.' : n >= 6 ? 'You know your numbers.' : n >= 4 ? 'About half. The badges fooled you.' : n >= 3 ? 'Guessing would have done about the same.' : 'Guessing would have done better.',
    swatches: s.rows.map((r, i) => { const a = Games.best(ps[i]); return { bg: r.ok ? '#2FCB78' : '#FF4B50', ink: '#000', top: num(a.hp), name: a.name.slice(5) }; }), rounds: s.rows.map(r => r.ok ? 1 : 0).join(''), them: p => p ? 'they got it' : 'they missed', emoji: s.rows.map(r => r.ok ? '🟩' : '🟥').join('') });
}

/* ---------- visitor totals ---------- */
/* Adds one to a daily total: a visit (and which site it came from), a player, a game started. Nothing about the person.
   Counted once per browser per day. Open the site with ?me to leave your own browser out. */
const from = (() => {
  if (C.mode || params.has('g')) return 'friend'; const u = navigator.userAgent, r = (params.get('utm_source') || document.referrer).toLowerCase();
  if (/tiktok/.test(r) || /tiktok|musical_ly|bytedance/i.test(u)) return 'tiktok'; if (/instagram/.test(r) || /instagram/i.test(u)) return 'instagram';
  return /\/\/([a-z-]+\.)*(google|bing|duckduckgo|yahoo|ecosia)\./.test(r) ? 'search' : r && !r.startsWith(location.origin) ? 'other' : 'direct';
})();
if (params.has('me')) { store.set('me', 1); setTimeout(() => toast('Your visits are not counted here'), 300); }
function tally(kind, detail) {
  const db = window.FO_DB; if (!db || navigator.webdriver || store.get('me', 0)) return;
  const t = store.get('tally', {}), d = t.day === today ? t : { day: today, did: [] }, k = kind === 'play' ? detail : kind === 'player' ? kind : 'visit';
  if (d.did.includes(k)) return; d.did.push(k); store.set('tally', d);
  try { if (localStorage.getItem('fo.tally') == null) return; } catch { return; } // nothing can be saved, so every load would look like a new person
  fetch(db.url + '/rest/v1/rpc/count_visit', { method: 'POST', keepalive: true, headers: { apikey: db.key, 'content-type': 'application/json' }, body: JSON.stringify({ p_kind: kind, p_detail: detail }) }).catch(() => { });
}
tally(store.get('tally', null) || store.get('streak', null) ? 'back' : 'new', from);

/* ---------- routing ---------- */
const GAMES = { haul: { play: haul, end: haulEnd }, shift: { play: shift, end: shiftEnd }, plate: { play: plate, end: plateEnd }, dyno: { play: dyno, end: dynoEnd }, listen: { play: listen } };
for (const m of ORDER) { const p = GAMES[m].play; GAMES[m].play = c => { tally('player', ''); tally('play', m); p(c); }; }
function route(focus) { dropShift = null; const v = location.hash.slice(1); if (v === 'garage') engines(focus); else if (GAMES[v]) open(v); else home(focus); }
function go(v) { if (location.hash.slice(1) === v) route(true); else location.hash = v; }
addEventListener('hashchange', () => route(true)); addEventListener('keydown', e => { if (keyHandler) keyHandler(e); });
$('#home').onclick = () => go('games'); document.querySelectorAll('#nav button').forEach(b => b.onclick = () => go(b.dataset.m));
window.__fo = { storyCanvas, live, MODES };
if ('serviceWorker' in navigator && window.FO_SITE) navigator.serviceWorker.register('sw.js').catch(() => { });
if (g0) { try { history.replaceState(null, '', '#garage'); } catch { } engines(); } else if (C.mode) { try { history.replaceState(null, '', '#' + C.mode); } catch { } open(C.mode); } else route();
