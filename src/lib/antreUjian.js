// antreUjian.js: ujian yang dikerjakan tanpa internet atau saat sesi habis. Dikirim ulang apa adanya ke
// /api/final dengan attemptId yang sama, jadi XP-nya tetap dapat dan tidak pernah dihitung dua kali.
// Terpisah dari FinalTest.jsx supaya terkirim begitu aplikasi dibuka, bukan menunggu halaman Ujian dibuka.
const ANTRE='kk_ujian_antre',pendengar=new Set();
export const bacaAntreUjian=()=>{try{const a=JSON.parse(localStorage.getItem(ANTRE)||'[]');return Array.isArray(a)?a.filter(x=>x?.kirim?.attemptId):[]}catch{return []}};
const tulis=a=>{try{a.length?localStorage.setItem(ANTRE,JSON.stringify(a.slice(-30))):localStorage.removeItem(ANTRE)}catch{}};
export const buangAntreUjian=id=>tulis(bacaAntreUjian().filter(x=>x.kirim.attemptId!==id));
export const tambahAntreUjian=(user,kirim)=>{const a=bacaAntreUjian().filter(x=>x.kirim.attemptId!==kirim.attemptId);tulis([...a,{user,kirim}])};
/** Kirim satu ujian. `pemilik` membuat server menolak kalau yang sedang masuk ternyata akun lain. */
export const kirimUjian=(user,kirim)=>fetch('/api/final',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({...kirim,pemilik:user}),signal:AbortSignal.timeout?.(20000)});
/** f(kirim, jawabanServer) dipanggil tiap kali satu ujian dari antrean diterima. */
export const saatUjianTerkirim=f=>{pendengar.add(f);return ()=>pendengar.delete(f)};
let putaran=null;
/** Kosongkan antrean milik `user`. Hasilnya true kalau ada yang diterima server. */
export const kirimAntreUjian=user=>putaran??=(async()=>{
  let ada=false;
  for(const x of bacaAntreUjian().filter(x=>x.user===user)){
    const r=await kirimUjian(user,x.kirim).catch(()=>null);
    if(!r||r.status===401||r.status===429)break;
    if(r.status>=500)continue;
    const b=r.ok?await r.json().catch(()=>null):null;
    buangAntreUjian(x.kirim.attemptId);ada=true;
    if(b)pendengar.forEach(f=>f(x.kirim,b));
  }
  return ada;
})().finally(()=>{putaran=null});
