// gen-characters.mjs: SVG diam dari src/Maskot.jsx, dipakai avatar kecil dan favicon.
//   node scripts/gen-characters.mjs
// Output: public/assets/characters/<skin>/muka.svg dan public/favicon.svg.
// Gambarnya satu sumber dengan maskot yang bergerak: ubah Maskot.jsx, jalankan lagi ini.
import {build} from 'vite';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const out=await build({logLevel:'error',configFile:false,build:{write:false,ssr:'src/Maskot.jsx',rollupOptions:{output:{format:'es'}}}});
const kode=out.output[0].code,{default:Maskot,MASKOT_SKINS}=await impor(kode);
async function impor(k){const f=new URL('../node_modules/.maskot-gen.mjs',import.meta.url);writeFileSync(f,k);return import(f.href)}
// Bersihkan class & style: di berkas SVG terpisah keduanya tidak berguna.
const muka=(skin)=>renderToStaticMarkup(h(Maskot,{skin,face:true,still:true})).replace(/ class="[^"]*"/g,'').replace(/ style="[^"]*"/g,'').replace(/ aria-hidden="true"/,'');
for(const s of MASKOT_SKINS){mkdirSync(`public/assets/characters/${s}`,{recursive:true});writeFileSync(`public/assets/characters/${s}/muka.svg`,muka(s))}
writeFileSync('public/favicon.svg',muka('momo'));
console.log(MASKOT_SKINS.length+' avatar + favicon');
