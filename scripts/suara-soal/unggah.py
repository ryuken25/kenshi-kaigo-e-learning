#!/usr/bin/env python3
"""unggah.py: kirim mp3 baru ke Cloudflare R2, bucket kaigo-media, folder suara-soal/v1/.

  R2_ENDPOINT=... R2_ACCESS_KEY_ID=... R2_SECRET_ACCESS_KEY=... python3 unggah.py <folder kerja>

Berkasnya di-cache browser selama setahun. Kalau rekaman lama diganti, naikkan v1 jadi v2 di sini dan
di DASAR (src/lib/suaraSoal.js)."""
import os,re,sys,json,boto3
from concurrent.futures import ThreadPoolExecutor
KERJA=sys.argv[1];E=os.environ
c=boto3.client('s3',endpoint_url=E['R2_ENDPOINT'],aws_access_key_id=E['R2_ACCESS_KEY_ID'],aws_secret_access_key=E['R2_SECRET_ACCESS_KEY'],region_name='auto')
M=f'{KERJA}/terunggah.json';U=set(json.load(open(M)) if os.path.exists(M) else [])
F=[f'{n}/{f}' for n in ('cewek','cowok') if os.path.isdir(f'{KERJA}/mp3/{n}') for f in os.listdir(f'{KERJA}/mp3/{n}') if re.fullmatch(r'[\w-]+\.mp3',f)];F=[f for f in F if f not in U]
def up(f):c.upload_file(f'{KERJA}/mp3/{f}','kaigo-media',f'suara-soal/v1/{f}',ExtraArgs=dict(ContentType='audio/mpeg',CacheControl='public, max-age=31536000, immutable'));return f
with ThreadPoolExecutor(8) as e:
    for f in e.map(up,F):U.add(f)
json.dump(sorted(U),open(M,'w'));print('naik',len(F),'total',len(U))
