// Builds docs/ (the website) from src/. Put the live address in site.config.json, then run: npm run build
const fs=require('fs'),p=require('path'),R=p.join(__dirname,'..'),rd=f=>fs.readFileSync(p.join(R,f),'utf8');
const url=(JSON.parse(rd('site.config.json')).url||'').replace(/\/?$/,m=>m||'/').replace(/^\/$/,'');
const font=fs.readFileSync(p.join(R,'node_modules/@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2')).toString('base64');
const face=`@font-face{font-family:"Inter Tight";src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 900;font-display:block}`;
const site=`<meta name="theme-color" content="#FFFFFF"><link rel="manifest" href="manifest.json"><link rel="icon" href="icon-512.png"><link rel="apple-touch-icon" href="icon-512.png">
<meta property="og:title" content="Firing Order: five car games a day"><meta property="og:description" content="New every day. Play a round, then send it to a friend to beat."><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">`+(url?`<meta property="og:url" content="${url}"><meta property="og:image" content="${url}og.png"><script>window.FO_SITE=${JSON.stringify(url)}</script>`:'');
const db=JSON.parse(rd('site.config.json')).supabase; // {url, key}: the public key, never the secret one
if(db&&db.key&&(/^sb_secret_/.test(db.key)||/service_role/.test(Buffer.from(db.key.split('.')[1]||'','base64').toString())))throw Error('site.config.json holds a SECRET Supabase key. Use the publishable one.');
const live=site+(db&&db.url&&db.key?`<script>window.FO_DB=${JSON.stringify({url:db.url.replace(/\/$/,''),key:db.key})}</script>`:'');
const make=head=>rd('src/index.html').replace('/*FONT*/',()=>face).replace('<!--SITE-->',()=>head).replace('/*ENGINE*/',()=>rd('src/engine.js')).replace('/*DRAW*/',()=>rd('src/draw.js')).replace('/*GAMES*/',()=>rd('src/words.js')+rd('src/games.js')).replace('/*APP*/',()=>rd('src/app.js')).replace('/*MODES*/',()=>rd('src/modes.js'));
fs.mkdirSync(p.join(R,'docs'),{recursive:true});const w=(f,s)=>fs.writeFileSync(p.join(R,'docs',f),s);
const html=make(live);w('index.html',html);w('.nojekyll','');
const host=url&&new URL(url).hostname;if(host&&!host.endsWith('github.io'))w('CNAME',host+'\n'); // tells GitHub Pages about our own address
w('manifest.json',JSON.stringify({name:'Firing Order',short_name:'Firing Order',start_url:'./',display:'standalone',background_color:'#FFFFFF',theme_color:'#FFFFFF',icons:[{src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}]}));
w('sw.js',`const C='fo-${Date.now()}';self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./'])).then(()=>skipWaiting())));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>caches.match('./')))});`);
if(process.argv[2])fs.writeFileSync(process.argv[2],make('<script>window.FO_SITE=""</script>'));
console.log('built docs/index.html',(html.length/1024|0)+'KB',url||'(no live address set)');
