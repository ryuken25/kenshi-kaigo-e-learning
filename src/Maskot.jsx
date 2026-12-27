/* Maskot.jsx: Momo, Yuki, dan Luna sebagai SVG bersendi.
   Semua bagian tubuh (telinga, ekor, lengan, kelopak mata) punya <g> sendiri dengan
   kelas mk-*, dan geraknya ada di maskot.css. Tidak ada berkas gambar dan tidak ada
   pustaka animasi: satu karakter sekitar 3 KB dan hanya menggerakkan transform.

   MENAMBAH KARAKTER BARU: tambah satu entri di RIG (warna, kepala, telinga, mata,
   hiasan), lalu daftarkan skin-nya di lib/social.jsx. Badan, lengan, celemek, mulut,
   dan semua gerak dipakai bersama, jadi tidak perlu digambar ulang.
   `node scripts/gen-characters.mjs` membuat SVG diam untuk avatar dari berkas ini. */
import React from 'react';

/* Tinta wajah sama untuk semua karakter supaya terbaca di latar terang dan malam. */
const INK='#3b2436';

const RIG={
  // Kepala melebar dengan lekuk di puncak seperti buah persik, daun di atasnya.
  momo:{
    fur:'#fff4e8',shade:'#f6d9c6',mark:'#ff9d86',inner:'#ffcdbd',cheek:'#ff8f8f',apron:'#e23d6d',apron2:'#b92653',pocket:'#ffd1dc',pad:'#ff9d9d',nose:'#d9576b',
    head:'M120 47C132 33 160 34 177 54C194 74 196 108 182 130C168 151 144 157 120 157C96 157 72 151 58 130C44 108 46 74 63 54C80 34 108 33 120 47Z',
    ears:r=><>
      <g className="mk-ear mk-earL"><path d="M52 78C44 52 45 34 52 26C57 21 78 32 92 46Z" fill={r.mark}/><path d="M60 66C55 51 55 42 58 38C64 39 73 45 79 51Z" fill={r.inner}/></g>
      <g className="mk-ear mk-earR"><path d="M188 78C196 52 195 34 188 26C183 21 162 32 148 46Z" fill={r.fur}/><path d="M180 66C185 51 185 42 182 38C176 39 167 45 161 51Z" fill={r.inner}/></g></>,
    marks:r=><><path d="M120 47C108 33 80 34 63 54C50 70 46 92 50 111C66 112 88 101 97 84C104 71 112 57 120 47Z" fill={r.mark}/></>,
    top:()=><g className="mk-top"><path d="M119 50C118 41 119 33 123 26" stroke="#7a5236" strokeWidth="5" strokeLinecap="round" fill="none"/><path d="M123 33C132 15 152 12 166 19C158 33 139 40 123 33Z" fill="#4f9d62"/><path d="M121 36C112 25 99 24 91 29C97 39 110 43 121 36Z" fill="#79bd77"/><path d="M127 31C137 25 148 21 158 20" stroke="#357a49" strokeWidth="2.4" strokeLinecap="round" fill="none"/></g>,
    tail:r=><g className="mk-tail"><path d="M160 226C196 232 214 209 203 186C198 175 187 178 189 188C193 204 180 212 160 208Z" fill={r.fur}/><path d="M203 186C198 175 187 178 189 188C190 192 190 195 189 198L206 199C206 195 205 190 203 186Z" fill={r.mark}/></g>,
    whisker:true,
  },
  // Kepala bulat pejal seperti bola salju, telinga besar jatuh ke samping, syal rajut.
  yuki:{
    fur:'#ffffff',shade:'#cfe1f4',mark:'#6fa9e6',inner:'#a9cdf3',cheek:'#ffb3a7',apron:'#22508f',apron2:'#173c70',pocket:'#bfdcfa',pad:'#8fb8e6',nose:'#2b3552',
    head:'M120 38C163 38 187 66 187 99C187 135 160 157 120 157C80 157 53 135 53 99C53 66 77 38 120 38Z',
    ears:r=><>
      <g className="mk-ear mk-earL"><path d="M76 52C50 44 27 64 22 98C18 126 27 146 41 146C57 146 63 124 66 104C69 85 74 68 76 52Z" fill={r.mark}/><path d="M22 98C18 126 27 146 41 146C50 146 56 139 60 129C46 131 32 121 22 98Z" fill="#4c88cb"/></g>
      <g className="mk-ear mk-earR"><path d="M164 52C190 44 213 64 218 98C222 126 213 146 199 146C183 146 177 124 174 104C171 85 166 68 164 52Z" fill={r.mark}/><path d="M218 98C222 126 213 146 199 146C190 146 184 139 180 129C194 131 208 121 218 98Z" fill="#4c88cb"/></g></>,
    marks:r=><path d="M187 99C187 66 163 38 120 38C143 48 137 84 152 96C164 106 178 108 187 99Z" fill="#dcebfa"/>,
    top:r=><g className="mk-top"><path d="M104 42C101 27 110 17 118 25C120 13 134 13 133 27C143 22 147 33 136 43Z" fill={r.fur}/></g>,
    tail:r=><g className="mk-tail"><circle cx="180" cy="209" r="17" fill={r.fur}/><path d="M168 221C178 229 194 224 197 210C199 220 192 230 180 229C174 229 170 226 168 221Z" fill={r.shade}/></g>,
    brow:true,
    neck:()=><g><path d="M146 160C160 170 166 190 160 208L141 204C146 190 142 177 132 168Z" fill="#e9a91c" className="mk-scarfEnd"/><path d="M72 146C98 155 142 155 168 146C176 152 176 164 168 170C140 184 100 184 72 170C64 164 64 152 72 146Z" fill="#ffc53d"/><path d="M88 156L85 173M104 161L102 178M120 162V180M136 161L138 178M152 156L155 173" stroke="#e9a91c" strokeWidth="4" strokeLinecap="round"/></g>,
  },
  // Seluruh badan ungu muda, satu telinga terlipat, mata setengah terpejam, gigi satu.
  luna:{
    fur:'#c7b0f3',shade:'#a98de2',mark:'#efe5ff',inner:'#8560d0',cheek:'#ff9dc0',apron:'#ffd257',apron2:'#e5ae28',pocket:'#fff1c4',pad:'#f3a9cf',nose:'#7a4fc4',
    head:'M120 50C156 50 184 70 187 104C189 137 160 157 120 157C80 157 51 137 53 104C56 70 84 50 120 50Z',
    ears:r=><>
      <g className="mk-ear mk-earL"><path d="M106 60C108 28 98 -2 82 -6C64 -9 57 24 72 68Z" fill={r.fur}/><path d="M95 54C96 32 91 11 83 8C74 8 73 32 81 58Z" fill={r.inner}/></g>
      <g className="mk-ear mk-earR"><path d="M134 60C132 34 138 14 150 5C160 -2 172 4 174 16C176 34 174 52 168 68Z" fill={r.fur}/><path d="M145 56C144 40 148 28 155 22C162 24 163 40 160 60Z" fill={r.inner}/><g className="mk-earFold"><path d="M147 8C160 -9 188 -2 201 20C209 34 206 48 196 48C185 48 180 32 164 28C150 25 141 17 147 8Z" fill={r.shade}/></g></g></>,
    marks:r=><path d="M120 157C152 157 174 145 183 124C172 112 150 109 120 109C90 109 68 112 57 124C66 145 88 157 120 157Z" fill={r.mark}/>,
    top:()=><g className="mk-top"><path d="M127 57A15 15 0 1 0 134 83A19 19 0 0 1 127 57Z" fill="#ffd257"/></g>,
    tail:r=><g className="mk-tail"><circle cx="177" cy="214" r="15" fill={r.mark}/></g>,
    lid:true,tooth:true,
  },
};
export const MASKOT_SKINS=Object.keys(RIG);
export const MASKOT_MOODS=['idle','happy','sad','sleepy','surprised','clap'];

function Eye({x,mood,r,skin}){
  const y=108,sq=skin==='yuki'?.78:1;
  if(mood==='happy'||mood==='clap')return <path d={`M${x-11} ${y+3}Q${x} ${y-13} ${x+11} ${y+3}`} stroke={INK} strokeWidth="5.5" strokeLinecap="round" fill="none"/>;
  if(mood==='sleepy')return <path d={`M${x-11} ${y}Q${x} ${y+9} ${x+11} ${y}`} stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none"/>;
  const big=mood==='surprised'?1.18:1;
  return <g className="mk-eye" style={{transformOrigin:`${x}px ${y}px`}}>
    <g className="mk-look"><ellipse cx={x} cy={y} rx={9.5*sq*big} ry={12*sq*big} fill={INK}/>
      <circle cx={x+3} cy={y-4.5*sq*big} r={3.4*sq*big} fill="#fff"/><circle cx={x-3} cy={y+4.5*sq} r={1.7*sq} fill="#fff" opacity=".75"/></g>
    {r.lid&&mood==='idle'&&<><path d={`M${x-13} ${y-15}H${x+13}V${y-8}Q${x} ${y-12} ${x-13} ${y-8}Z`} fill={r.fur}/><path d={x<120?`M${x-14} ${y-5}Q${x-6} ${y-11} ${x+11} ${y-10}`:`M${x+14} ${y-5}Q${x+6} ${y-11} ${x-11} ${y-10}`} stroke={INK} strokeWidth="4.4" strokeLinecap="round" fill="none"/></>}
  </g>;
}
function Mouth({mood,r}){
  if(mood==='happy'||mood==='clap')return <g><path d="M108 127Q120 131 132 127Q131 144 120 144Q109 144 108 127Z" fill="#8f2745"/><path d="M112 139Q120 133 128 139Q125 144 120 144Q115 144 112 139Z" fill="#ff8c9f"/>{r.tooth&&<path d="M116 129H124L123 135H117Z" fill="#fff"/>}</g>;
  if(mood==='surprised')return <ellipse cx="120" cy="134" rx="5.5" ry="7" fill="#8f2745"/>;
  if(mood==='sad')return <path d="M111 137Q120 128 129 137" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none"/>;
  if(mood==='sleepy')return <path d="M115 130Q120 134 125 130" stroke={INK} strokeWidth="3.6" strokeLinecap="round" fill="none"/>;
  if(r.tooth)return <g><path d="M108 129Q122 141 134 126" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none"/><path d="M121 135L129 132L127 140Z" fill="#fff"/></g>;
  return <path d="M109 127Q109 135 115 135Q120 135 120 129Q120 135 125 135Q131 135 131 127" stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>;
}

/* Kepala saja, dipakai juga sebagai avatar bulat. */
function Head({r,skin,mood}){
  return <g className="mk-head">
    {r.ears(r)}
    <path d={r.head} fill={r.fur}/>
    {r.marks(r)}
    {r.top(r)}
    <g className="mk-face">
      <ellipse cx="74" cy="126" rx="11" ry="7" fill={r.cheek} opacity=".6"/><ellipse cx="166" cy="126" rx="11" ry="7" fill={r.cheek} opacity=".6"/>
      <Eye x={91} mood={mood} r={r} skin={skin}/><Eye x={149} mood={mood} r={r} skin={skin}/>
      {(r.brow||mood==='sad')&&(mood==='sad'?<path d="M80 92L97 86M160 92L143 86" stroke={INK} strokeWidth="4.5" strokeLinecap="round"/>:<path d="M83 88Q90 83 98 86M157 88Q150 83 142 86" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none" className="mk-brow"/>)}
      <path d="M114 118Q120 115 126 118Q125 125 120 125Q115 125 114 118Z" fill={r.nose}/>
      <Mouth mood={mood} r={r}/>
      {r.whisker&&<path d="M44 116L58 118M45 131L59 129M196 116L182 118M195 131L181 129" stroke={r.shade} strokeWidth="3.4" strokeLinecap="round"/>}
      {mood==='sad'&&<path className="mk-tear" d="M85 124C81 131 79 134 79 137A6 6 0 0 0 91 137C91 134 89 131 85 124Z" fill="#7cc3f2"/>}
    </g>
  </g>;
}

/* Lengan digambar per pose, bukan satu bentuk yang diputar: lengannya kapsul empuk dari
   bahu ke pergelangan, ujungnya telapak bulat. Koordinat ditulis untuk lengan kiri dan
   dicerminkan untuk yang kanan (sumbu x=120). Isi: [jalur, telapak x, y, putaran, tampak bantalan]. */
const LENGAN={
  turun:['M88 179Q74 189 71 204',69,208,12],
  lambai:['M88 181Q60 188 50 160',47,148,-20,true],
  tepuk:['M87 181Q74 201 99 194',108,187,-150],
  pipi:['M87 181Q64 182 67 163',70,152,176],
  lipat:['M87 180Q74 202 100 209',109,210,-62],
};
const POSE={idle:['turun','turun'],happy:['turun','lambai'],sad:['lipat','lipat'],sleepy:['turun','turun'],surprised:['pipi','pipi'],clap:['tepuk','tepuk']};
const DEPAN=['lambai','pipi']; // lengan yang terangkat tampil di depan kepala
function Arm({side,r,pose}){
  const [d,x,y,putar,bantalan]=LENGAN[pose];
  const bentuk=(w,isi)=><g><path d={d} stroke={isi} strokeWidth={w} strokeLinecap="round" fill="none"/><circle cx={x} cy={y} r={w*.66} fill={isi}/></g>;
  return <g transform={side==='R'?'translate(240 0) scale(-1 1)':undefined}><g className={`mk-arm mk-arm${side}`} style={{transformOrigin:'88px 179px'}}>
    <g transform="translate(-.6 3)">{bentuk(18,r.shade)}</g>{bentuk(18,r.fur)}
    <g transform={`translate(${x} ${y}) rotate(${putar})`}>{bantalan
      ?<g fill={r.pad}><ellipse cx="0" cy="3.4" rx="5.4" ry="4.3"/><circle cx="-6.6" cy="-2.8" r="2.3"/><circle cx="0" cy="-6" r="2.5"/><circle cx="6.6" cy="-2.8" r="2.3"/></g>
      :<path d="M-3.6 6.4V11M3.6 6.4V11" stroke={r.shade} strokeWidth="2.6" strokeLinecap="round"/>}</g></g></g>;
}

export default function Maskot({skin='momo',mood='idle',className='',title,face=false,still=false,gaya=0,...rest}){
  const r=RIG[skin]||RIG.momo,m=MASKOT_MOODS.includes(mood)?mood:'idle';
  const [kiri,kanan]=POSE[m],lengan=depan=><>{DEPAN.includes(kiri)===depan&&<Arm side="L" r={r} pose={kiri}/>}{DEPAN.includes(kanan)===depan&&<Arm side="R" r={r} pose={kanan}/>}</>;
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox={face?'18 6 204 170':'10 -10 220 270'} className={`mk mk-${skin} is-${m} gaya${gaya%4} ${still?'mk-still':''} ${className}`} role={title?'img':undefined} aria-label={title} aria-hidden={title?undefined:true} {...rest}>
    {!face&&<ellipse className="mk-shadow" cx="120" cy="247" rx="58" ry="8" fill={INK} opacity=".14"/>}
    <g className="mk-all">
      {!face&&<g className="mk-body">
        {r.tail(r)}
        <path d="M80 236C80 226 112 226 112 238C112 250 80 250 80 236Z" fill={r.fur}/><path d="M160 236C160 226 128 226 128 238C128 250 160 250 160 236Z" fill={r.fur}/>
        <path d="M120 142C152 142 163 178 165 206C167 230 152 240 120 240C88 240 73 230 75 206C77 178 88 142 120 142Z" fill={r.fur}/>
        <path d="M91 172H149C156 184 160 199 160 214C160 230 146 235 120 235C94 235 80 230 80 214C80 199 84 184 91 172Z" fill={r.apron}/>
        <path d="M80 214C80 230 94 235 120 235C146 235 160 230 160 214C150 222 136 225 120 225C104 225 90 222 80 214Z" fill={r.apron2}/>
        <path d="M94 173C98 160 104 152 109 148M146 173C142 160 136 152 131 148" stroke={r.apron} strokeWidth="6" strokeLinecap="round" fill="none"/>
        <path d="M103 194H137V203C137 213 130 217 120 217C110 217 103 213 103 203Z" fill={r.pocket}/>
        {lengan(false)}
      </g>}
      {!face&&r.neck?.(r)}
      <Head r={r} skin={skin} mood={m}/>
      {!face&&lengan(true)}
      {m==='sleepy'&&!face&&<g className="mk-zzz" fill="none" stroke={r.apron2} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"><path d="M192 40H206L192 56H206"/><path d="M211 14H221L211 25H221"/></g>}
    </g>
  </svg>;
}
