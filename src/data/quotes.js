// Pepatah harian di beranda. Semuanya pepatah Jepang sungguhan dengan arti yang gampang dimengerti.
// Dipilih tetap per tanggal + user lewat hash, tanpa Math.random().
export const quotes=[
 {text:'急がば回れ',id:'Kalau buru-buru, ambil jalan yang aman walaupun lebih jauh.',en:'When you are in a hurry, take the safe road even if it is longer.',ja:'急ぐときほど、遠回りでも確かな道を選ぶほうが早い。'},
 {text:'継続は力なり',id:'Dikerjakan terus, lama-lama jadi bisa.',en:'Keep at it and you will get good at it.',ja:'続けていれば、いつか自分の力になる。'},
 {text:'石の上にも三年',id:'Batu yang diduduki tiga tahun pun jadi hangat. Sabar, nanti ada hasilnya.',en:'Sit on a cold stone for three years and it gets warm. Be patient.',ja:'冷たい石も三年座れば暖まる。辛抱すれば報われる。'},
 {text:'七転び八起き',id:'Jatuh tujuh kali, bangun delapan kali.',en:'Fall down seven times, get up eight.',ja:'何度失敗しても、また立ち上がる。'},
 {text:'初心忘るべからず',id:'Jangan lupa semangat waktu pertama kali mulai.',en:'Remember how you felt when you first started.',ja:'始めたころの気持ちを忘れないこと。'},
 {text:'塵も積もれば山となる',id:'Debu pun kalau menumpuk bisa jadi gunung.',en:'Even dust becomes a mountain when it piles up.',ja:'小さなことも、積み重なれば大きくなる。'},
 {text:'千里の道も一歩から',id:'Perjalanan sejauh apa pun dimulai dari satu langkah.',en:'Even the longest trip starts with one step.',ja:'どんなに遠い道も、最初の一歩から始まる。'},
 {text:'習うより慣れよ',id:'Sering latihan lebih cepat bikin bisa daripada cuma diajari.',en:'You learn more by doing than by being taught.',ja:'教わるより、何度もやって慣れるほうが身につく。'},
 {text:'聞くは一時の恥、聞かぬは一生の恥',id:'Bertanya malunya sebentar. Tidak bertanya malunya seumur hidup.',en:'Asking is embarrassing for a moment. Not asking is embarrassing for life.',ja:'知らないことは、その場で聞いてしまうほうがいい。'},
 {text:'失敗は成功のもと',id:'Dari gagal, kamu jadi tahu cara yang benar.',en:'Getting it wrong is how you learn to get it right.',ja:'失敗から学べば、次はうまくいく。'},
 {text:'猿も木から落ちる',id:'Monyet pun bisa jatuh dari pohon. Yang jago juga pernah salah.',en:'Even monkeys fall from trees. Experts make mistakes too.',ja:'得意な人でも、失敗することはある。'},
 {text:'雨垂れ石を穿つ',id:'Tetesan air pun lama-lama bisa melubangi batu.',en:'Drops of water will wear a hole in stone in time.',ja:'小さな力でも、続ければ大きなことができる。'},
 {text:'笑う門には福来る',id:'Rezeki datang ke rumah yang penghuninya suka tertawa.',en:'Good luck comes to a home full of laughter.',ja:'いつも笑っている家には、幸せがやってくる。'},
];
export const dailyQuote=(seedKey)=>quotes[hashSeedFn(seedKey)%quotes.length];
const hashSeedFn=(s)=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
