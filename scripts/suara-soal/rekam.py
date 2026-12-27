#!/usr/bin/env python3
"""rekam.py: buat mp3 semua soal dan pilihan ke <kerja>/mp3/<suara>/. Bisa dihentikan dan dilanjutkan.

  python3 rekam.py <folder kerja> cewek|cowok      (setelah baca.py, butuh ffmpeg)

Suara VOICEVOX Nemo, wajib kredit di footer: https://voicevox.hiroshiba.jp/nemo/term/
Nama berkas harus sama dengan namaBerkas() di src/lib/suaraSoal.js."""
import sys,json,os,io,wave,hashlib,subprocess,time;import baca as b
from concurrent.futures import ThreadPoolExecutor
KERJA,NAMA=sys.argv[1],sys.argv[2];SPK={'cewek':10004,'cowok':10001}[NAMA];CEPAT,NADA,NAIK=.96,0,1.05
D=[(t,) for t in json.load(open(f'{KERJA}/teks.json'))]
T={h['raw']:h['teks'] for h in json.load(open(f'{KERJA}/baca.json'))}
C=f'{KERJA}/pcm-{NAMA}';O=f'{KERJA}/mp3/{NAMA}';os.makedirs(C,exist_ok=True);os.makedirs(O,exist_ok=True)
polos=lambda t:b.RUBY.sub(r'\1',t)
kunci=lambda t:hashlib.sha256(polos(t).encode()).hexdigest()[:20]
def kal(a):
    i,t=a;f=f"{C}/{hashlib.sha1(t.encode()).hexdigest()}"
    if os.path.exists(f):return f
    P=50131+i%4;q=json.loads(b.op.open(b.u.Request(f'http://127.0.0.1:{P}/audio_query?'+b.p.urlencode(dict(text=t,speaker=SPK)),method='POST')).read())
    q.update(speedScale=CEPAT,pitchScale=NADA,intonationScale=NAIK,prePhonemeLength=.05,postPhonemeLength=.05,pauseLengthScale=.9)
    r=b.op.open(b.u.Request(f'http://127.0.0.1:{P}/synthesis?speaker={SPK}',data=json.dumps(q).encode(),headers={'Content-Type':'application/json'})).read()
    w=wave.open(io.BytesIO(r));assert w.getframerate()==24000
    open(f+'.x','wb').write(w.readframes(w.getnframes()));os.rename(f+'.x',f);return f
def mp3(p,f):
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar','24000','-ac','1','-i','-','-af','highpass=f=80,equalizer=f=6800:t=q:w=1.2:g=-3,loudnorm=I=-19:TP=-3:LRA=7','-ar','24000','-ac','1','-b:a','48k','-map_metadata','-1',f+'.x.mp3'],input=p,check=True);os.rename(f+'.x.mp3',f)
def teks(x):
    f=f'{O}/{kunci(x)}.mp3'
    if os.path.exists(f):return
    p=(b'\0'*int(24000*.42)*2).join(open(f"{C}/{hashlib.sha1(T[k].encode()).hexdigest()}",'rb').read() for k in b.kalimat(x))
    mp3(p,f)
if __name__=='__main__':
    t=time.time();N=len(D)
    for i in range(0,N,120):
        B=D[i:i+120];K=list(dict.fromkeys(T[k] for x in B for k in b.kalimat(x[0])))
        with ThreadPoolExecutor(4) as e:list(e.map(kal,enumerate(K)));list(e.map(teks,[x[0] for x in B]))
        print(i+len(B),'/',N,round(time.time()-t),'s',flush=True)
    for i,x in enumerate(['いち。','に。','さん。','よん。','ご。'],1):
        w=open(kal((i,x)),'rb').read();mp3(w,f'{O}/nomor-{i}.mp3')
    print('SELESAI',flush=True)
