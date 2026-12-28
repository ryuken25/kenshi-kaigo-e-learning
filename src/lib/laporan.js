// laporan.js: pencapaian yang hitungannya ada di perangkat (istilah yang pernah dibuka, soal bebas).
// Dilaporkan sampai server mengiyakan, jadi internet putus tepat di angka 100 tidak menghilangkannya.
const DILIHAT='kk_istilah_dilihat',DIAKUI='kk_laporan_diakui';
const baca=k=>{try{const a=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(a)?a:[]}catch{return []}};
const tulis=(k,a)=>{try{localStorage.setItem(k,JSON.stringify(a))}catch{}};
let sibuk=false;
/** Lapor id pencapaian yang belum diakui server. Hasilnya daftar pencapaian baru. */
export async function lapor(ids){
  const baru=ids.filter(id=>!baca(DIAKUI).includes(id));
  if(sibuk||!baru.length)return [];
  sibuk=true;
  try{
    const r=await fetch('/api/achievements',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids:baru})});
    if(!r.ok)return [];
    tulis(DIAKUI,[...baca(DIAKUI),...baru]);
    return (await r.json()).newAchievements||[];
  }catch{return []}finally{sibuk=false}
}
/** Catat satu istilah sudah dibuka. */
export function lihatIstilah(slug,semua){
  const a=baca(DILIHAT);if(!a.includes(slug)){a.push(slug);tulis(DILIHAT,a)}
  return lapor([a.length>=10&&'glossary-10',a.length>=50&&'glossary-50',a.length>=semua&&'glossary-all'].filter(Boolean));
}
