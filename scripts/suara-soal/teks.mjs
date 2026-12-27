// teks.mjs: kumpulkan semua teks soal dan pilihan (ujian 2021-2026 dan soal acak) ke teks.json.
//   node scripts/suara-soal/teks.mjs <folder kerja>
import fs from 'fs';import path from 'path';
const kerja=process.argv[2]||'/tmp/suara-soal';fs.mkdirSync(kerja,{recursive:true});
const {default:ujian}=await import('../../src/content/final/index.js'),{sections}=await import('../../src/data.js');
const semua=new Set();
for(const y of Object.keys(ujian).sort().reverse())for(const q of ujian[y].questions)for(const t of [q.prompt.ja,...q.options.map(o=>o.text.ja)])if(t)semua.add(t);
for(const s of sections)for(const l of s.levels)for(const q of l.questions)for(const t of [q.questionJa,...q.choices])semua.add(t);
fs.writeFileSync(path.join(kerja,'teks.json'),JSON.stringify([...semua]));console.log(semua.size,'teks');
