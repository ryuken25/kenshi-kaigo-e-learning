#!/usr/bin/env python3
"""Buat potongan suara announcer di public/assets/suara/<skin>/ dengan VOICEVOX Nemo.

  python3 scripts/gen-suara.py          (engine Nemo harus jalan di 127.0.0.1:50121, butuh ffmpeg)

Syarat pakai: https://voicevox.hiroshiba.jp/nemo/term/ , boleh komersial dengan kredit
"VOICEVOX Nemo" (sudah tampil di halaman /tema). Jumlah variasi tiap kalimat harus sama
dengan KALIMAT di src/lib/suara.js. Karakter baru: tambah satu entri SUARA dan satu kolom TEKS."""
import json,os,subprocess,pathlib,urllib.request as u,urllib.parse as p
B='http://127.0.0.1:50121';op=u.build_opener(u.ProxyHandler({}))
root=pathlib.Path(__file__).resolve().parent.parent/'public/assets/suara'
# skin: (gaya suara, kecepatan, tinggi nada, naik-turun nada)
SUARA={'momo':(10005,.98,.02,1.12),'yuki':(10001,.94,-.01,1.0),'luna':(10004,.96,.0,1.08)}
TEKS={
 'momo':{'halo':['モモだよ。いっしょにがんばろうね。','おかえりなさい。'],'mulai':['はじめましょう。','ゆっくりでいいよ。'],'benar':['せいかい！','そのとおり！','いいかんじ！','すごいね！'],'salah':['おしい。','だいじょうぶ、つぎいこう。','もういちど、よんでみよう。'],'selesai':['レベルクリア！おつかれさま。','よくがんばりました。'],'sempurna':['ぜんもんせいかい！すごい！'],'gagal':['だいじょうぶ。もういちど、いっしょにやろう。'],'lampu':['あかりがついたよ。']},
 'yuki':{'halo':['ユキです。のんびりいきましょう。','やあ、待ってたよ。'],'mulai':['さあ、はじめよう。','あせらず、いこう。'],'benar':['せいかい。','うん、そのとおり。','いいね。','さすがだね。'],'salah':['おしいね。','だいじょうぶ。おちついて。','解説を、読んでみよう。'],'selesai':['おつかれさま。いい調子だね。','クリアだよ。よくやったね。'],'sempurna':['全問正解。見事だね。'],'gagal':['だいじょうぶ。もう一回やってみよう。'],'lampu':['明かりが、ついたよ。']},
 'luna':{'halo':['ルナよ。今夜も、はじめましょ。','あら、来たのね。'],'mulai':['じゃあ、いくわよ。','準備は、いい？'],'benar':['せいかい。','あら、やるじゃない。','ふふ、そのとおり。','かんたんだった？'],'salah':['ふふ、ざんねん。','おしかったわね。','ひっかかったわね。'],'selesai':['クリアね。おつかれさま。','なかなか、やるわね。'],'sempurna':['全問正解。完璧ね。'],'gagal':['もう一回、挑戦してみる？'],'lampu':['明かりが、ついたわ。']},
}
def post(path,q,data=b'',h={}):return op.open(u.Request(f'{B}/{path}?'+p.urlencode(q),data=data,headers=h,method='POST')).read()
for skin,(sp,cepat,nada,naik) in SUARA.items():
    (root/skin).mkdir(parents=True,exist_ok=True)
    for nama,baris in TEKS[skin].items():
        for i,t in enumerate(baris,1):
            q=json.loads(post('audio_query',{'text':t,'speaker':sp}));q.update(speedScale=cepat,pitchScale=nada,intonationScale=naik,prePhonemeLength=.04,postPhonemeLength=.12)
            w=post('synthesis',{'speaker':sp},json.dumps(q).encode(),{'Content-Type':'application/json'})
            # hangat dan dekat: buang dengung bawah, lunakkan desis, samakan kerasnya
            subprocess.run(['ffmpeg','-v','error','-y','-i','-','-af','highpass=f=90,equalizer=f=220:t=q:w=1:g=1.5,equalizer=f=6800:t=q:w=1.2:g=-4,loudnorm=I=-19:TP=-3:LRA=7,afade=t=in:d=0.01','-ar','44100','-ac','1','-b:a','64k','-map_metadata','-1',str(root/skin/f'{nama}-{i}.mp3')],input=w,check=True)
    print(skin,sum(len(b) for b in TEKS[skin].values()),'berkas')
