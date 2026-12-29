#!/usr/bin/env python3
"""Potong huruf jadi berkas kecil di src/fonts/ (butuh: pip install fonttools brotli).

  python3 scripts/gen-fonts.py <folder berisi TTF asli>

TTF asli dari github.com/google/fonts (lisensi OFL):
  MochiyPopOne-Regular, ZenMaruGothic-{Medium,Bold,Black}, BIZUDPGothic-{Regular,Bold}

- Mochiy Pop One: judul pendek. Latin, kana, dan kanji yang dipakai judul bab & level,
  plus berkas kecil untuk judul antarmuka berbahasa Jepang.
- Zen Maru Gothic: tulisan antarmuka. Latin saja.
- BIZ UDPGothic: teks Jepang materi & soal. Dipecah dua: huruf yang sering muncul (inti)
  dan sisanya (jarang). Browser cuma mengunduh pecahan yang hurufnya ada di layar.
Jalankan lagi kalau materi bertambah kanji baru; tanpa itu hurufnya jatuh ke font sistem."""
import sys,re,json,subprocess,collections,pathlib
from fontTools import subset
src=pathlib.Path(sys.argv[1]);root=pathlib.Path(__file__).resolve().parent.parent;out=root/'src/fonts';out.mkdir(exist_ok=True)
latin=''.join(map(chr,range(0x20,0x7f)))+'éèàçñöüāīūēōĀĪŪĒŌ·–…“”‘’×→←↑↓✓°½'
kana=''.join(map(chr,range(0x3041,0x3097)))+''.join(map(chr,range(0x30a0,0x3100)))+'、。・「」『』（）！？ー〜々〆％：；　'
kode="import {sections} from './src/data.js';console.log(JSON.stringify(sections.map(s=>[s.titleJa,...s.levels.map(l=>l.titleJa)])))"
judul=''.join(sum(json.loads(subprocess.check_output(['node','--input-type=module','-e',kode],cwd=root)),[]))+'介護福祉士剣士今日目標完璧惜受付済家'
# Kanji menu dan judul berbahasa Jepang: berkas sendiri, cuma diunduh kalau hurufnya muncul.
antar=set(''.join((root/'src/bahasa'/f).read_text() for f in('ja.js','pencapaian.js')))
menu=''.join(sorted(c for c in antar if ord(c)>0x2e7f and c not in latin+kana+judul))
teks=''.join(p.read_text() for p in [*root.glob('src/**/*.js*'),*root.glob('src/**/*.json')])
def simpan(ttf,nama,huruf):
    o=subset.Options();o.flavor='woff2';o.layout_features=['kern','palt','liga','ccmp','locl','mark','mkmk'];o.hinting=False
    f=subset.load_font(str(src/ttf),o);s=subset.Subsetter(o);s.populate(text=huruf);s.subset(f);subset.save_font(f,str(out/nama),o)
    print(nama,(out/nama).stat().st_size//1024,'KB')
    return sorted(set(map(ord,huruf)))
def rentang(cs):
    r=[];
    for c in cs:
        if r and c==r[-1][1]+1:r[-1][1]=c
        else:r.append([c,c])
    return ','.join(f'U+{a:x}' if a==b else f'U+{a:x}-{b:x}' for a,b in r)
simpan('MochiyPopOne-Regular.ttf','judul.woff2',latin+kana+judul)
menu_cs=simpan('MochiyPopOne-Regular.ttf','judul-menu.woff2',menu)
for w,n in(('Medium',500),('Bold',700),('Black',900)):simpan(f'ZenMaruGothic-{w}.ttf',f'antarmuka-{n}.woff2',latin)
hit=collections.Counter(c for c in teks if '\u4e00'<=c<='\u9fff')
kanji=[c for c,_ in hit.most_common()];wide=''.join(sorted({c for c in teks if '\u3000'<=c<='\u30ff' or '\u2000'<=c<='\u2bff' or '\uff00'<=c<='\uffef'}))
# Kanji di menu, peribahasa, dan judul selalu masuk inti. Kalau tidak, satu huruf seperti 済 menarik berkas 'jarang' di beranda.
layar=''.join(p.read_text() for p in [*root.glob('src/*.jsx'),root/'src/data/quotes.js'])+judul
wajib=[c for c in kanji if c in layar];sisa=[c for c in kanji if c not in layar];n=max(0,420-len(wajib))
inti=kana+wide+''.join(wajib+sisa[:n]);jarang=''.join(sisa[n:]);print(len(wajib),'kanji layar,',end=' ');print(len(kanji),'kanji')
css=["/* Dibuat oleh scripts/gen-fonts.py, jangan disunting langsung. */",
"@font-face{font-family:'Judul';src:url(./fonts/judul.woff2) format('woff2');font-weight:400 900;font-display:swap}",
f"@font-face{{font-family:'Judul';src:url(./fonts/judul-menu.woff2) format('woff2');font-weight:400 900;font-display:swap;unicode-range:{rentang(menu_cs)}}}"]
css+=[f"@font-face{{font-family:'Antarmuka';src:url(./fonts/antarmuka-{n}.woff2) format('woff2');font-weight:{n};font-display:swap}}" for n in(500,700,900)]
for w,n in(('Regular','400 500'),('Bold','600 900')):
    for k,h in(('inti',inti),('jarang',jarang)):
        f=f'jepang-{w.lower()}-{k}.woff2';cs=simpan(f'BIZUDPGothic-{w}.ttf',f,h)
        css.append(f"@font-face{{font-family:'Jepang';src:url(./fonts/{f}) format('woff2');font-weight:{n};font-display:swap;unicode-range:{rentang(cs)}}}")
(root/'src/huruf.css').write_text('\n'.join(css)+'\n')
