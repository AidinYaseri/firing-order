// Renders Reels to reels/out/*.mp4 (1080x1920, 30 fps).
//   node tools/render-reels.js            all of them
//   node tools/render-reels.js 3-         just the one whose name starts with "3-"
//   node tools/render-reels.js 3- --still 1.5,6 folder    a few still frames instead of video
const pp = require('puppeteer-core'), fs = require('fs'), p = require('path'), { spawn } = require('child_process');
const Re = require('../reels/scenes.js'), { wav } = require('./test-engine.js');
const R = p.join(__dirname, '..'), out = p.join(R, 'reels/out'), FPS = 30, chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const args = process.argv.slice(2), si = args.indexOf('--still'), stills = si >= 0 ? args[si + 1].split(',').map(Number) : null, dirS = si >= 0 ? args[si + 2] : null, want = si === 0 ? '' : args[0] || '';
const site = JSON.parse(fs.readFileSync(p.join(R, 'site.config.json'))).url.replace(/^https?:\/\/|\/$/g, ''); // shown on the end card once the game is online
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await pp.launch({ executablePath: chrome, headless: true });
  const font = fs.readFileSync(p.join(R, 'node_modules/@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2')).toString('base64');
  for (const name of Object.keys(Re.list).filter(k => k.startsWith(want))) {
    const s = Re.list[name](), a = Re.build(s.segs, s.dur, 44100), pg = await b.newPage(); let bad = null; pg.on('pageerror', e => bad = e);
    await pg.setContent(`<style>@font-face{font-family:"Inter Tight";src:url(data:font/woff2;base64,${font});font-weight:100 900}</style><p style="font:500 20px 'Inter Tight'">x</p><canvas id=c width=1080 height=1920></canvas>`);
    for (const f of ['src/engine.js', 'src/draw.js', 'src/words.js', 'src/games.js', 'reels/scenes.js']) await pg.addScriptTag({ content: fs.readFileSync(p.join(R, f), 'utf8') });
    await pg.evaluate(u => window.REEL_URL = u, site);
    await pg.evaluate(async (n, f) => {
      await document.fonts.load('500 20px "Inter Tight"'); await document.fonts.ready;
      const s = Reels.list[n](), c = document.querySelector('canvas'), g = c.getContext('2d', { willReadFrequently: true });
      window.shot = t => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; s.draw(g, t, f); return c.toDataURL('image/jpeg', .93).slice(23); };
    }, name, a.fires);
    if (bad) throw bad;
    const frame = async t => Buffer.from(await pg.evaluate(t => shot(t), t), 'base64');
    if (stills) { for (const t of stills) if (t < s.dur) fs.writeFileSync(p.join(dirS, `${name.split('-')[0].padStart(2, '0')}-${t.toFixed(1).padStart(4, '0')}.jpg`), await frame(t)); await pg.close(); continue; }
    const w = p.join(out, name + '.wav'), mp = p.join(out, name + '.mp4'); wav(w, a.L, a.R);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', FPS, '-i', '-', '-i', w, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-threads', '3', '-preset', 'fast', '-crf', '18', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', '-f', 'mp4', mp + '.part'].map(String), { stdio: ['pipe', 'inherit', 'inherit'] });
    const n = Math.floor(s.dur * FPS);
    for (let i = 0; i < n; i++) if (!ff.stdin.write(await frame(i / FPS))) await new Promise(r => ff.stdin.once('drain', r));
    ff.stdin.end(); const code = await new Promise(r => ff.on('close', r)); if (code) throw Error('ffmpeg ' + code);
    fs.unlinkSync(w); fs.renameSync(mp + '.part', mp); console.log(name, s.dur.toFixed(1) + 's', (fs.statSync(mp).size / 1e6).toFixed(1) + 'MB'); await pg.close();
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
