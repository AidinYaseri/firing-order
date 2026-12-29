const F=require('../src/engine.js'),fs=require('fs'),A=require('assert');const sr=44100;
const wav=(f,L,R)=>{const n=L.length,b=Buffer.alloc(44+n*4);b.write('RIFF',0);b.writeUInt32LE(36+n*4,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*4,40);for(let i=0;i<n;i++){b.writeInt16LE(L[i]*32767|0,44+i*4);b.writeInt16LE(R[i]*32767|0,46+i*4)}fs.writeFileSync(f,b)};
if(require.main===module){const out=process.argv[2];const feats={};
for(const e of F.ENGINES){
  A.equal(new Set(e.fire).size,e.fire.length,e.id+' duplicate firing angles');A.equal(e.bank.length,e.fire.length);
  e.near.forEach(n=>A(F.byId[n],n));
  const n=sr*2,L=new Float32Array(n),R=new Float32Array(n),v=new F.Voice(e,sr,3);v.run(L,R,()=>3000,()=>.8);
  const mag=o=>{const w=2*Math.PI*o*50/sr;let a=0,b=0;for(let i=sr/2|0;i<n;i++){a+=L[i]*Math.cos(w*i);b+=L[i]*Math.sin(w*i)}return Math.hypot(a,b)/n};
  const o=[];for(let k=.5;k<=16;k+=.5)o.push([k,mag(k)]);const tot=Math.hypot(...o.map(x=>x[1]));feats[e.id]=o.map(x=>x[1]/tot);
  const t0=Date.now(),c=F.renderClue(e,sr,42),ms=Date.now()-t0;let pk=0,s=0;for(const x of c.L){A(Number.isFinite(x),e.id+' NaN');pk=Math.max(pk,Math.abs(x));s+=x*x}
  A(pk<=1);const top=o.slice().sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x[0]);
  console.log(e.id.padEnd(8),'orders',top.join(' ').padEnd(22),'peak',pk.toFixed(2),'rms',Math.sqrt(s/c.L.length).toFixed(3),'maxrpm',Math.max(...Array.from({length:720},(_,i)=>c.clue.rpm(i/100)))|0,'/',e.red,ms+'ms');
  if(out)wav(out+'/'+e.id+'.wav',c.L,c.R)}
const ids=Object.keys(feats),d=[];ids.forEach((a,i)=>ids.slice(i+1).forEach(b=>d.push([Math.hypot(...feats[a].map((x,k)=>x-feats[b][k])),a,b])));d.sort((x,y)=>x[0]-y[0]);
console.log('closest pairs at same rpm:',d.slice(0,6).map(x=>x[1]+'/'+x[2]+' '+x[0].toFixed(2)).join(', '));
for(let k=1;k<400;k++){const q=F.daily(k);A.equal(new Set(q.map(x=>x.id)).size,5);q.forEach(x=>{A.equal(new Set(x.options).size,4);A(x.options.includes(x.id))})}
A.deepEqual(F.daily(9),F.daily(9));A.equal(F.dayNumber(new Date(2026,11,28)),1);console.log('daily puzzles ok')}
module.exports={wav};
