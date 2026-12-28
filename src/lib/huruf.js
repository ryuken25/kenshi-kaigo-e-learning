// Huruf Jepang diambil bersama isi pelajaran. Kalau menyusul sesudah layar tampil, teks dan pilihan
// jawaban bergeser di bawah jari. Paling lama ditunggu 1,5 detik, lalu layar tetap dibuka.
let janji;
export const hurufJepang=()=>janji??=Promise.race([Promise.all(['500','700'].map(b=>document.fonts.load(`${b} 20px Jepang`,'介護の'))).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
