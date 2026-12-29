// How hard is each game? Plays them with simulated players. Usage: node tools/difficulty.js
const G=require('../src/games.js'),F=require('../src/engine.js'),W=[...require('../src/words.js')];
const r=F.rng(42),gauss=()=>Math.sqrt(-2*Math.log(r()||1e-9))*Math.cos(2*Math.PI*r()),avg=a=>a.reduce((x,y)=>x+y,0)/a.length,f=x=>x.toFixed(2),DAYS=400;
// Dyno: what a player believes a car makes = its reputation, blurred. look = reputation when it differs from the real figure.
const dyno=(know,blur)=>avg(Array.from({length:DAYS},(_,d)=>G.dyno(d+1).filter(p=>{const g=p.map(c=>Math.exp((know*Math.log(c.hp)+(1-know)*Math.log(c.look||c.hp))+gauss()*blur)),k=g.indexOf(Math.max(...g));return p[k].hp===Math.max(...p.map(c=>c.hp))}).length));
console.log('dyno /8   guessing',f(avg(Array.from({length:DAYS},(_,d)=>G.dyno(d+1).reduce((a,p)=>a+1/p.length,0)))),' casual',f(dyno(0,.35)),' car fan',f(dyno(.5,.2)),' expert',f(dyno(.9,.07)));
// Shift: people judge a hidden interval with roughly 6 to 12% error.
const shift=cv=>avg(Array.from({length:DAYS},(_,d)=>G.shift(d+1).reduce((a,x)=>{const T=(x.target-1000)/x.rate,hid=T*(1-x.hide),e=gauss()*Math.hypot(hid*cv,.03);return a+G.shiftScore(e*x.rate)},0)));
console.log('shift /50 careful',f(shift(.08)),' average',f(shift(.15)),' sloppy',f(shift(.3)));
// Plate: guesses at random among words that still fit.
const plate=(pool,n=1)=>{const t=[];for(let k=0;k<n;k++)for(const p of G.PLATES){let c=pool(p),i=0;while(++i<=6){const g=c[r()*c.length|0];if(g===p.word)break;const m=G.mark(g,p.word).join();c=c.filter(w=>w!==g&&G.mark(g,w).join()===m)}t.push(i)}return `avg ${f(avg(t))}, lost ${Math.round(100*t.filter(x=>x>6).length/t.length)}%`};
const all=G.PLATES.map(p=>p.word),dict=[...new Set([...W.map(w=>w.toUpperCase()),...all])],some=dict.filter(()=>r()<.2);
console.log('plate /6  knows the category list',plate(p=>all.filter(w=>G.PLATES.find(x=>x.word===w).cat===p.cat),10),'| knows 2,500 words, ignores the hint',plate(p=>[...new Set([...some,p.word])]),'| whole dictionary',plate(()=>dict));
// Haul: how many everyday answers each question has
const thin=G.PROMPTS.map(p=>[p.list.filter(e=>e.t<2).length,p.list.length,p.q]).sort((a,b)=>a[0]-b[0]);
console.log('haul thinnest questions',thin.slice(0,8).map(x=>`${x[2]} (${x[0]} easy of ${x[1]})`).join('; '));
const near=avg(Array.from({length:DAYS},(_,d)=>avg(F.daily(d+1).map(q=>q.options.filter(o=>F.byId[q.id].near.includes(o)).length))));console.log('listen    sound-alike wrong answers per question',f(near));
