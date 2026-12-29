// Makes src/words.js: every five-letter English word, packed small. Source: npm an-array-of-english-words (MIT).
const fs=require('fs'),p=require('path'),w=[...new Set(require('an-array-of-english-words').filter(x=>/^[a-z]{5}$/.test(x)))].sort(),g={};
w.forEach(x=>(g[x.slice(0,2)]=g[x.slice(0,2)]||[]).push(x.slice(2)));
const pack=Object.entries(g).map(([k,v])=>k+v.join('')).join(' ');
fs.writeFileSync(p.join(__dirname,'../src/words.js'),`/* Made by tools/make-words.js. ${w.length} five-letter words from an-array-of-english-words (MIT). */
(function(root,v){if(typeof module==='object')module.exports=v;else root.Words=v})(this,(function(){const s=new Set();'${pack}'.split(' ').forEach(b=>{for(let i=2;i<b.length;i+=3)s.add(b.slice(0,2)+b.slice(i,i+3))});return s})());
`);console.log(w.length,'words');
