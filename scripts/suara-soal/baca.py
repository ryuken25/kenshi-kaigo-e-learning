#!/usr/bin/env python3
"""baca.py: tentukan cara baca tiap kalimat, hasilnya <kerja>/baca.json.

  python3 baca.py <folder kerja>      (setelah teks.mjs, 4 engine Nemo jalan di port 50131-50134)

Engine membaca kanji supaya nadanya wajar, lalu dibandingkan dengan furigana. Kata yang beda diganti
kana. Furigana yang terbukti salah diabaikan (daftar SALAH di kamus.py), kata yang tetap salah dibaca
engine dipaksa lewat TETAP. Kalimat yang sudah ada di baca.json tidak dihitung ulang; hapus
berkas itu setelah mengubah kamus.py."""
import json,re,sys,os,itertools,difflib,urllib.request as u,urllib.parse as p
from concurrent.futures import ThreadPoolExecutor
KERJA=sys.argv[1] if len(sys.argv)>1 else '/tmp/suara-soal'
# Samakan は/へ/を dan vokal panjang supaya cuma beda bacaan yang ketahuan.
V={}
for v,r in zip('アイウエオ',['アカガサザタダナハバパマヤラワャァ','イキギシジチヂニヒビピミリィ','ウクグスズツヅヌフブプムユルュゥ','エケゲセゼテデネヘベペメレェ','オコゴソゾトドノホボポモヨロヲョォ']):V.update({c:v for c in r})
KC=str.maketrans('ャュョァィゥェォッ','ヤユヨアイウエオツ')
def fold(k):
    k=k.translate(KC);k=re.sub(r"[^ァ-ヶー]",'',''.join(chr(ord(c)+96) if 'ぁ'<=c<='ゖ' else c for c in k)).replace('ハ','ワ').replace('ヘ','エ').replace('ヲ','オ').replace('ヅ','ズ').replace('ヂ','ジ');o=''
    for c in k:
        pv=V.get(o[-1:],'')
        if c=='ー':c=pv
        elif c=='ウ' and pv=='オ':c='オ'
        elif c=='イ' and pv=='エ':c='エ'
        o+=c
    return o
PORT=itertools.cycle([50131,50132,50133,50134]);op=u.build_opener(u.ProxyHandler({}));SP=10004
def tanya(t):return json.loads(op.open(u.Request(f'http://127.0.0.1:{next(PORT)}/audio_query?'+p.urlencode(dict(text=t,speaker=SP)),method='POST')).read())
RUBY=re.compile(r'([一-鿿々〆ヶ]+)\[([ぁ-ゟァ-ーー]+)\]')
kata=lambda s:''.join(chr(ord(c)+96) if 'ぁ'<=c<='ゖ' else c for c in s)
LAT=r"[A-Za-zＡ-Ｚａ-ｚ0-9 ,.'’\-－/]"
SAT=[('mL','ミリリットル'),('ml','ミリリットル'),('mg','ミリグラム'),('kg','キログラム'),('kcal','キロカロリー'),('cm','センチメートル'),('mm','ミリメートル'),('km','キロメートル'),('dB','デシベル'),('mmHg','ミリエイチジー'),('g','グラム'),('m','メートル'),('L','リットル')]
def bersih(t):
    # padanan Latin di dalam kurung tidak diucapkan; keterangan berbahasa Jepang tetap
    t=re.sub(r'（'+LAT+r'+：',r'（',t)
    t=re.sub(r'（('+LAT+r'+)）',lambda m:m[0] if re.fullmatch(r'[A-Za-z]{1,3}\d+',m[1]) else '',t)
    for a,b in sorted(SAT,key=lambda x:-len(x[0])):t=re.sub(r'(?<=[0-9０-９])\s*'+a+r'(?![A-Za-z])',b,t)
    t=re.sub(r'(?<=[0-9])\s*℃','度',t).replace('℃','度').replace('％','パーセント').replace('β','ベータ')
    t=re.sub(r'[～〜](?=\d)','から',t);t=re.sub('[～〜→…]','、',t)
    for a,b in zip('ⅠⅡⅢⅣⅤ','12345'):t=t.replace(a,b)
    t=re.sub(r'\s*\n\s*',lambda m:'。',t)
    t=re.sub(r'[（〔]','、',t);t=re.sub(r'[）〕](?=[，。、」]|$)','',t);t=re.sub(r'[）〕]','、',t)
    t=t.replace('，','、').replace('：','、').replace('－','').replace(' ',' ')
    t=re.sub('。+','。',t);t=re.sub('、+','、',t);t=t.replace('。、','。').replace('、。','。').strip('、 ')
    return t
def tok0(t):
    """potongan [teks, bacaan|None, sesudahAngka]"""
    o=[];e=0
    for m in RUBY.finditer(t):
        if m.start()>e:o.append([t[e:m.start()],None,False])
        o.append([m[1],m[2],bool(re.search(r'[0-9０-９]$',t[:m.start()]))]);e=m.end()
    if e<len(t):o.append([t[e:],None,False])
    return o
from kamus import TETAP,salah
def tok(t):
    T=tok0(t);pl=''.join(x[0] for x in T);pos=[];p=0
    for x in T:pos.append(p);p+=len(x[0])
    CAT=CATAT
    buang=set()
    for i,x in enumerate(T):
        if x[1] and salah(x[0],x[1],pl[:pos[i]],pl[pos[i]+len(x[0]):]):CAT[(x[0],x[1],pl[max(0,pos[i]-4):pos[i]]+'【'+x[0]+'】'+pl[pos[i]+len(x[0]):][:4])]=1;buang|={i-1,i,i+1}
    for i in buang:
        if 0<=i<len(T):T[i][1]=None
    # TETAP: bagi token di batasnya lalu ganti
    R=[];cuts=[(m.start(),m.end(),v) for k,v in TETAP.items() for m in re.finditer(k,pl)]
    for a,b,v in sorted(cuts):
        if R and a<R[-1][1]:continue
        R.append((a,b,v))
    if not R:return T
    o=[]
    for i,x in enumerate(T):
        a,b=pos[i],pos[i]+len(x[0]);kena=[r for r in R if r[0]<b and r[1]>a]
        if not kena:o.append(x);continue
        q=a
        for r in kena:
            if r[0]>q:o.append([pl[q:r[0]],None,False])
            if r[0]>=a:o.append([r[2],None,False])
            q=max(q,min(r[1],b))
        if q<b:o.append([pl[q:b],None,False])
    return o
CATAT={}
def susun(T,idx):return ''.join((kata(r) if idx[i]==1 else r) if r and i in idx else a for i,(a,r,_) in enumerate(T))
def olah(kal):
    T=tok(kal);raw=kal;qa=tanya(susun(T,{}));
    semua={i for i,x in enumerate(T) if x[1] and not x[2]}
    harap=fold(tanya(susun(T,{i:1 for i in semua}))['kana'])
    sel=lambda q:1 if fold(q['kana'])==harap else difflib.SequenceMatcher(None,fold(q['kana']),harap,autojunk=False).ratio()
    best=sel(qa);pakai={};q=qa
    while best<1:
        calon=[]
        for i in sorted(semua-set(pakai)):
            for m in (2,1):   # 2=hiragana, 1=katakana
                d={**pakai,i:m};q2=tanya(susun(T,d));s=sel(q2);calon.append((s,-i,d,q2))
                if s==1:break
            if s==1:break
        if not calon:break
        c=max(calon,key=lambda x:(x[0],x[1]))
        if c[0]<=best+1e-9:break
        best,pakai,q=c[0],c[2],c[3]
    return dict(raw=raw,teks=susun(T,pakai),kana=q['kana'],asli=qa['kana'],harap=harap,ganti=[(T[i][0],T[i][1],''.join(x[0] for x in T[max(0,i-2):i])[-8:],''.join(x[0] for x in T[i+1:i+3])[:8]) for i in sorted(pakai)],sisa=round(1-best,4))
PISAH=re.compile(r'[^。？]*[。？][」』]?|[^。？]+$')
def kalimat(raw):return [k.strip('、 ') for k in PISAH.findall(bersih(raw)) if k.strip('、。 」』')]
if __name__=='__main__':
    F=f'{KERJA}/baca.json';H={h['raw']:h for h in json.load(open(F))} if os.path.exists(F) else {}
    K=[k for k in dict.fromkeys(k for t in json.load(open(f'{KERJA}/teks.json')) for k in kalimat(t)) if k not in H]
    with ThreadPoolExecutor(8) as ex:H.update({h['raw']:h for h in ex.map(olah,K)})
    json.dump(list(H.values()),open(F,'w'),ensure_ascii=False)
    print(len(K),'kalimat baru, belum cocok:',[h['teks'] for h in H.values() if h['sisa']])
