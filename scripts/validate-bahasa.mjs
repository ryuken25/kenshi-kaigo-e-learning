// validate-bahasa.mjs: tiap kalimat T('...') / Tj('...') / kata('...') harus punya terjemahan
// Inggris dan Jepang, isian {nama}-nya sama, dan tidak ada terjemahan yatim. Sekalian menjaga
// aturan tulisan: tanpa tanda pisah panjang. Judul bab/level dan pencapaian ikut diperiksa.
import fs from 'node:fs';
import en from '../src/bahasa/en.js';
import ja from '../src/bahasa/ja.js';
import {CAPAIAN} from '../src/bahasa/pencapaian.js';
import {sections} from '../src/data.js';
const galat=[],kunci=new Map();
for(const d of ['src','src/lib','src/data'])for(const f of fs.readdirSync(d).filter(x=>/\.jsx?$/.test(x)&&x!=='bahasa.js'))
  for(const m of fs.readFileSync(`${d}/${f}`,'utf8').matchAll(/(?<![\w.$])(?:Tj?|kata)\(\s*'((?:[^'\\]|\\.)*)'/g))kunci.set(m[1].replace(/\\'/g,"'"),`${d}/${f}`);
const isian=s=>[...s.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort().join();
const periksa=(t,di)=>{if(typeof t!=='string'||!t.trim())galat.push(`${di}: kosong`);else if(/[—–]/.test(t))galat.push(`${di}: ada tanda pisah panjang: ${t}`)};
for(const [n,k] of [['en',en],['ja',ja]]){
  for(const [x,f] of kunci){if(!(x in k)){galat.push(`${n}.js belum ada: '${x}' (${f})`);continue}periksa(k[x],n);if(isian(x)!==isian(k[x]))galat.push(`${n}.js isian beda: ${x}`)}
  for(const x of Object.keys(k))if(!kunci.has(x))galat.push(`${n}.js tidak dipakai lagi: '${x}'`);
}
for(const x of kunci.keys())periksa(x,'id');
for(const s of sections){for(const x of [s,...s.levels])if(!x.titleEn)galat.push(`judul Inggris belum ada: ${x.titleId}`);if(!s.descriptionEn||!s.descriptionJa)galat.push(`keterangan bab ${s.id} belum lengkap`)}
for(const [i,a] of Object.entries(CAPAIAN))for(const b of ['id','en','ja']){if(a[b]?.length!==2)galat.push(`pencapaian ${i} ${b}`);else a[b].forEach(t=>periksa(t,i))}
if(galat.length){console.error(galat.join('\n'));console.error(`\nBahasa: GAGAL, ${galat.length} masalah`);process.exit(1)}
console.log(`Bahasa     : ${kunci.size} kalimat antarmuka, Inggris dan Jepang lengkap`);
