/* Canvas pictures shared by the game and the Reels renderer. */
(function (root, make) { const m = make(); if (typeof module === 'object') module.exports = m; else root.Draw = m; })(this, function () {
  const TAU = Math.PI * 2;
  function rotor(g, x, y, R, shaft, ink, lit) {
    const e = R / 7.5; g.beginPath();
    for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, px = x + e * Math.cos(3 * a) + R * .9 * Math.cos(a), py = y + e * Math.sin(3 * a) + R * .9 * Math.sin(a); i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.closePath(); g.stroke();
    const cx = x + e * Math.cos(shaft), cy = y + e * Math.sin(shaft), t = shaft / 3, q = R * .88; g.beginPath();
    for (let k = 0; k < 3; k++) { const a = t + k * TAU / 3, b = a + TAU / 3, m = a + TAU / 6; if (!k) g.moveTo(cx + q * Math.cos(a), cy + q * Math.sin(a)); g.quadraticCurveTo(cx + q * .84 * Math.cos(m), cy + q * .84 * Math.sin(m), cx + q * Math.cos(b), cy + q * Math.sin(b)); }
    g.closePath(); g.globalAlpha = .18 + .82 * lit; g.fill(); g.globalAlpha = 1; g.stroke();
  }
  /* Top view of the engine. lit[c] is 0..1, phase is crank degrees 0..720. */
  function bores(g, def, x, y, w, h, ink, paint, lit, phase) {
    g.save(); g.strokeStyle = g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (def.rotor) {
      const R = Math.min(w / 4.3, h / 2.2); g.lineWidth = Math.max(2, R * .045);
      const s = phase * Math.PI / 180;
      rotor(g, x + w / 2 - R * 1.1, y + h / 2, R, s, ink, Math.max(lit[0], lit[2])); rotor(g, x + w / 2 + R * 1.1, y + h / 2, R, s + Math.PI, ink, Math.max(lit[1], lit[3]));
    } else {
      const cols = Math.max(...def.rows.map(r => r.length)), nr = def.rows.length, R = Math.min(w / (cols * 2.25 + (nr > 1 ? .5 : 0)), h / (nr * 2.35), h / 3), sp = R * 2.25;
      g.lineWidth = Math.max(2, R * .09);
      def.rows.forEach((row, ri) => row.forEach((c, ci) => {
        const px = x + w / 2 + (ci - (row.length - 1) / 2) * sp + (nr > 1 ? (ri ? 1 : -1) * R * .22 : 0), py = y + h / 2 + (ri - (nr - 1) / 2) * R * 2.35, v = lit[c - 1] || 0;
        g.beginPath(); g.arc(px, py, R, 0, TAU); g.globalAlpha = v; g.fill(); g.globalAlpha = 1; g.stroke();
        g.font = `600 ${R * .72}px "Inter Tight"`; g.fillStyle = v > .5 ? paint : ink; g.fillText(c, px, py + R * .05); g.fillStyle = ink;
      }));
    }
    g.restore();
  }
  /* Two crank turns laid flat, one mark per bang. */
  function strip(g, def, x, y, w, h, ink, phase) {
    g.save(); g.fillStyle = ink; const b = Math.max(3, h * .06); g.fillRect(x, y + h - b, w, b);
    const m = Math.max(5, w * .016);
    def.fire.forEach(f => { const px = x + f / 720 * w, d = phase == null ? 999 : (phase - f + 720) % 720, k = Math.max(0, 1 - d / 60); g.fillRect(px, y + h * (.28 - .28 * k), m, h * (.72 + .28 * k)); });
    if (phase != null) { g.globalAlpha = .55; g.fillRect(x + phase / 720 * w, y, Math.max(2, m * .3), h); }
    g.restore();
  }
  function tach(g, cx, cy, r, rpm, ink, face, max) {
    max = max || 14; const A = Math.PI * .78, B = Math.PI * 2.22, at = v => A + (B - A) * v / max;
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fillStyle = face; g.fill();
    g.strokeStyle = g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i <= max * 5; i++) { const a = at(i / 5), big = i % 5 === 0; g.lineWidth = r * (big ? .02 : .008); g.beginPath(); g.moveTo(cx + Math.cos(a) * r * .95, cy + Math.sin(a) * r * .95); g.lineTo(cx + Math.cos(a) * r * (big ? .85 : .9), cy + Math.sin(a) * r * (big ? .85 : .9)); g.stroke(); }
    g.font = `600 ${r * .125}px "Inter Tight"`; for (let i = 0; i <= max; i++) { const a = at(i); g.fillText(i, cx + Math.cos(a) * r * .73, cy + Math.sin(a) * r * .73); }
    if (rpm == null) { g.restore(); return; } const a = at(Math.min(max, rpm / 1000)); g.fillStyle = '#FF3B41'; g.beginPath();
    g.moveTo(cx + Math.cos(a) * r * .88, cy + Math.sin(a) * r * .88); g.lineTo(cx + Math.cos(a + 1.57) * r * .035, cy + Math.sin(a + 1.57) * r * .035); g.lineTo(cx - Math.cos(a) * r * .2, cy - Math.sin(a) * r * .2); g.lineTo(cx + Math.cos(a - 1.57) * r * .035, cy + Math.sin(a - 1.57) * r * .035); g.fill();
    g.restore();
  }
  /* The road trip in Haul: miles 0 to 500 through six places. */
  const ZONES = [['City', '#9CC9DB', '#777C80'], ['Suburbs', '#B5DCE0', '#6FA05A'], ['Farmland', '#F7D488', '#C79A3B'], ['Desert', '#F9B26F', '#C4622D'], ['Mountains', '#6A5A9E', '#3A3560'], ['Salt flats', '#141B3C', '#D9DCE6']];
  const blend = (a, b, t) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`; };
  /* o: {v: speed 0..1, signs: [{at, text}], barns: [miles], ghost: miles, paint} */
  function scene(g, w, h, miles, spin, o = {}) {
    const z = Math.min(4.999, miles / 100), k = z | 0, t = Math.max(0, (z - k - .6) / .4), road = h * .8, px = w / 32, cam = miles * px, u = Math.min(h / 170, w / 185);
    g.fillStyle = blend(ZONES[k][1], ZONES[k + 1][1], t); g.fillRect(0, 0, w, h);
    if (miles > 380) { g.fillStyle = `rgba(255,255,255,${Math.min(.9, (miles - 380) / 80)})`; for (let i = 0; i < 40; i++) g.fillRect(i * 97 % 101 / 101 * w, i * 53 % 89 / 89 * h * .5, 2 * u, 2 * u); }
    else { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(w * .82, h * (h > w ? .36 + miles / 380 * .3 : .2 + miles / 380 * .38), 15 * u, 0, 7); g.fill(); }
    const ground = blend(ZONES[k][2], ZONES[k + 1][2], t); g.fillStyle = 'rgba(0,0,0,.14)'; g.beginPath(); g.moveTo(0, road); for (let i = 0; i <= 24; i++) { const q = i + cam * .15 / (w / 24), y = k >= 3 ? Math.abs((q % 7) - 3.5) * 13 * u : (Math.sin(q * .7) + 1) * 9 * u; g.lineTo((i - (cam * .15 / (w / 24)) % 1) * w / 22, road - 14 * u - y); } g.lineTo(w, road); g.fill();
    g.fillStyle = ground; g.fillRect(0, road - 9 * u, w, h);
    const gap = 78 * u, first = Math.floor((cam * .6 - gap) / gap); g.textAlign = 'center';
    for (let i = first; i * gap < cam * .6 + w + gap; i++) {
      const x = i * gap - cam * .6, at = (i * gap - w * .3) / (.6 * px), Z = Math.max(0, Math.min(5, Math.floor(at / 100))), r = Math.abs(i * 7919 % 13) / 13, b = road - 9 * u, box = (c, X, Y, W, H) => { g.fillStyle = c; g.fillRect(x + X * u, b - Y * u, W * u, H * u); }, tri = (c, X, W, H) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + X * u, b); g.lineTo(x + (X + W / 2) * u, b - H * u); g.lineTo(x + (X + W) * u, b); g.fill(); };
      if (Z === 0) { const H = 48 + r * 52; box(r > .5 ? '#3F4A54' : '#56646F', 0, H, 40, H); for (let a = 0; a < 3; a++) for (let c = 0; c < 4; c++) if ((a + c + i) % 3) box('#F7D488', 6 + a * 11, H - 8 - c * 13, 6, 7); box('#46525C', 43, H * .6, 28, H * .6); }
      else if (Z === 1) { box('#F2F2EE', 4, 24, 36, 24); tri('#B5442E', 0, 44, 0); g.fillStyle = '#B5442E'; g.beginPath(); g.moveTo(x, b - 24 * u); g.lineTo(x + 22 * u, b - 41 * u); g.lineTo(x + 44 * u, b - 24 * u); g.fill(); box('#4A3524', 17, 15, 9, 15); box('#4A3524', 58, 16, 4, 16); g.fillStyle = '#3E7A46'; g.beginPath(); g.arc(x + 60 * u, b - 25 * u, 13 * u, 0, 7); g.fill(); }
      else if (Z === 2) { if (r > .5) { box('#A5261E', 4, 28, 38, 28); g.beginPath(); g.moveTo(x + 2 * u, b - 28 * u); g.lineTo(x + 23 * u, b - 44 * u); g.lineTo(x + 44 * u, b - 28 * u); g.fill(); box('#F2F2EE', 17, 17, 12, 17); box('#D8DADB', 48, 46, 13, 46); } else [6, 40].forEach(X => { g.fillStyle = '#E3B94F'; g.beginPath(); g.arc(x + X * u, b - 6 * u, 9 * u, 0, 7); g.fill(); }); }
      else if (Z === 3) { const X = 12 + r * 30; box('#3E7A46', X, 36, 8, 36); box('#3E7A46', X - 11, 26, 11, 6); box('#3E7A46', X - 11, 34, 5, 12); box('#3E7A46', X + 8, 20, 11, 6); box('#3E7A46', X + 14, 30, 5, 13); }
      else if (Z === 4) { const H = 52 + r * 34; tri('#2A2547', -14, 92, H); g.fillStyle = '#F2F2EE'; g.beginPath(); g.moveTo(x + 32 * u, b - H * u); g.lineTo(x + 41 * u, b - (H - 16) * u); g.lineTo(x + 32 * u, b - (H - 11) * u); g.lineTo(x + 23 * u, b - (H - 16) * u); g.fill(); }
    }
    g.fillStyle = '#2B2D30'; g.fillRect(0, road, w, h - road); g.fillStyle = '#EDD68C'; const d = 44 * u; for (let x = -(cam % d); x < w; x += d) g.fillRect(x, road + (h - road) * .44, 22 * u, 3 * u);
    for (let m = 100; m <= 500; m += 100) { const x = (m - miles) * px + w * .3 + 46 * u; if (x < -60 * u || x > w + 60 * u) continue; g.fillStyle = '#ddd'; g.fillRect(x - 1.5 * u, road - 36 * u, 3 * u, 38 * u); g.fillStyle = '#0B6B3A'; g.fillRect(x - 24 * u, road - 60 * u, 48 * u, 26 * u); g.fillStyle = '#fff'; g.font = `600 ${15 * u}px "Inter Tight"`; g.textBaseline = 'middle'; g.fillText(m, x, road - 46 * u); }
    const spot = m => (m - miles) * px + w * .3, seen = (x, pad) => x > -pad * u && x < w + pad * u;
    for (const m of o.barns || []) { const x = spot(m) + 66 * u, b = road - 4 * u; if (!seen(x, 90)) continue; const box = (c, X, Y, W, H) => { g.fillStyle = c; g.fillRect(x + X * u, b - Y * u, W * u, H * u); }; box('#8E1F1A', 0, 40, 62, 40); g.beginPath(); g.moveTo(x - 4 * u, b - 39 * u); g.lineTo(x + 10 * u, b - 58 * u); g.lineTo(x + 31 * u, b - 68 * u); g.lineTo(x + 52 * u, b - 58 * u); g.lineTo(x + 66 * u, b - 39 * u); g.fill(); box('#F2F2EE', 14, 32, 34, 32); box('#1B1210', 17, 29, 28, 29); g.fillStyle = '#FFE9A8';[23, 39].forEach(X => { g.beginPath(); g.arc(x + X * u, b - 9 * u, 3 * u, 0, 7); g.fill(); }); }
    for (const s of o.signs || []) { const x = spot(s.at) + 46 * u; if (!seen(x, 120)) continue; g.font = `600 ${14 * u}px "Inter Tight"`; const tw = g.measureText(s.text).width + 18 * u, y = road - 92 * u; g.fillStyle = '#ddd'; g.fillRect(x - 1.5 * u, y, 3 * u, 92 * u); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - tw / 2, y - 13 * u, tw, 26 * u, 6 * u); g.fill(); g.fillStyle = '#000'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(s.text, x, y + u); }
    if (o.v > .02) { g.fillStyle = '#fff'; for (let i = 0; i < 14; i++) { const L = (30 + i * 29 % 50) * u * o.v, x = w - ((cam * (1.5 + i % 3 * .5) + i * 173 * u) % (w + 160 * u)), y = i % 2 ? road + (h - road) * (.12 + (i * 37 % 83) / 100) : h * (.12 + (i * 41 % 60) / 100); g.globalAlpha = (i % 2 ? .3 : .22) * o.v; g.fillRect(x, y, L, 1.6 * u); } g.globalAlpha = 1; }
    const cx = w * .3; car(g, cx, road + 9 * u, u, spin, o.paint || '#C8102E', o.v || 0);
    if (o.ghost != null) { const x = spot(o.ghost); if (seen(x, 40)) { g.globalAlpha = .5; car(g, x, road + 25 * u, u, spin, '#fff', 0); g.globalAlpha = 1; } }
  }
  function car(g, cx, cy, u, spin, paint, v) {
    if (v > .05) { g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const k = (spin * .35 + i / 5) % 1; g.globalAlpha = .5 * v * (1 - k); g.beginPath(); g.arc(cx - (40 + k * 46) * u, cy - (8 + k * 9) * u, (2 + k * 7) * u, 0, 7); g.fill(); } g.globalAlpha = 1; cy += Math.sin(spin * 1.7) * .7 * u * v; }
    const P = (...p) => { g.beginPath(); p.forEach(([X, Y], i) => i ? g.lineTo(cx + X * u, cy + Y * u) : g.moveTo(cx + X * u, cy + Y * u)); g.closePath(); g.fill(); };
    g.fillStyle = paint; P([-36, -6], [-36, -19], [-29, -21], [-20, -33], [6, -33], [17, -21], [33, -18], [36, -6]); g.fillStyle = '#BFE3EE'; P([-24, -21], [-17, -30], [-7, -30], [-7, -21]); P([-4, -21], [-4, -30], [4, -30], [12, -21]);
    g.fillStyle = '#F7D488'; P([31, -16], [35, -15], [35, -11], [31, -12]);[-21, 21].forEach(X => { g.fillStyle = '#111'; g.beginPath(); g.arc(cx + X * u, cy - 5 * u, 8 * u, 0, 7); g.fill(); g.strokeStyle = '#D8DADB'; g.lineWidth = 2 * u; g.beginPath(); for (let a = 0; a < 3; a++) { const q = spin + a * 2.09; g.moveTo(cx + X * u, cy - 5 * u); g.lineTo(cx + X * u + Math.cos(q) * 5 * u, cy - 5 * u + Math.sin(q) * 5 * u); } g.stroke(); });
  }
  /* The whole 500 miles as one line. o: {stops: [miles], ghost} */
  function map(g, w, h, miles, o = {}) {
    const a = 12, X = m => a + (w - a * 2) * m / 500, Y = m => h * .42 + Math.sin(m / 500 * 13) * h * .13; g.lineCap = 'round';
    for (let k = 0; k < 5; k++) for (const [on, lo, hi] of [[0, k * 100, k * 100 + 100], [1, k * 100, Math.min(k * 100 + 100, miles)]]) { if (hi <= lo) continue; g.beginPath(); for (let i = 0; i <= 14; i++) { const m = lo + (hi - lo) * i / 14; i ? g.lineTo(X(m), Y(m)) : g.moveTo(X(m), Y(m)); } g.strokeStyle = on ? MAPC[k] : '#333336'; g.lineWidth = on ? 7 : 5; g.stroke(); }
    g.font = '500 12px "Inter Tight"'; g.textBaseline = 'alphabetic'; g.fillStyle = 'rgba(255,255,255,.6)'; [0, 100, 200, 300, 400, 500].forEach(m => { g.textAlign = m ? m === 500 ? 'right' : 'center' : 'left'; g.fillText(m, m === 500 ? w - 4 : m ? X(m) : 4, h - 2); });
    for (const m of o.stops || []) if (m <= miles + .5) { g.fillStyle = '#000'; g.beginPath(); g.arc(X(m), Y(m), 3.2, 0, 7); g.fill(); }
    if (o.ghost != null) { g.fillStyle = '#000'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(X(o.ghost), Y(o.ghost), 7, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 3; g.beginPath(); g.arc(X(miles), Y(miles), 9, 0, 7); g.fill(); g.stroke();
  }
  const MAPC = ['#9CC9DB', '#6FBF73', '#F7D488', '#F9B26F', '#A28BE0'];
  return { bores, strip, tach, scene, map, ZONES };
});
