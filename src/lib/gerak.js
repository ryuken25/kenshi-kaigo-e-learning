// gerak.js: dua pilihan kenyamanan di Profil, disimpan per perangkat.
//   Gerak: mati berarti maskot dan ruangan diam, sama seperti "kurangi gerakan" di pengaturan HP.
//   Tombol angka: tombol 1 sampai 5 di keyboard untuk menjawab (WCAG 2.1.4 minta bisa dimatikan).
const baca=k=>{try{return localStorage.getItem(k)!=='0'}catch{return true}},tulis=(k,v)=>{try{localStorage.setItem(k,v?'1':'0')}catch{}};
export const gerakAktif=()=>baca('kk_gerak'),tombolAngkaAktif=()=>baca('kk_tombol_angka');
export const pasangGerak=()=>document.documentElement.toggleAttribute('data-diam',!gerakAktif());
export const setGerak=v=>{tulis('kk_gerak',v);pasangGerak()},setTombolAngka=v=>tulis('kk_tombol_angka',v);
/** Cara menggulir yang menghormati pilihan itu. */
export const caraGulir=()=>!gerakAktif()||matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
