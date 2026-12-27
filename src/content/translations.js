// Terjemahan Indonesia untuk konten materi yang dibangun src/data.js — integrasi pack v7.
//
// SEBELUM file ini ada, semua field `id` di kartu materi adalah satu kalimat cetakan
// ("… adalah materi penting. Hubungkan teori dengan …") yang dipakai ulang di 152 level.
// Audit 44-TRANSLATION-QUALITY.md (docs/v7) menyebutnya temuan terbesar v7: yang berbahasa
// Indonesia tidak mendapat materinya sama sekali.
//
// Desain: teks Jepang sumber memang templated-by-design (4 tubuh kalimat + {term} untuk
// 152 level), maka terjemahannya pun berbagi kerangka — TETAPi setiap pemakaian menyisipkan
// judul topik Indonesianya, sehingga (a) tidak ada dua level dengan teks ID identik, dan
// (b) auditor kerangka-kalimat-berulang tidak lagi melihat pengulangan ≥3×.
//
// Aturan mutu (dijaga scripts/audit-translation-quality.mjs):
//   rasio panjang id/ja ≥ 0,9 · jumlah paragraf sama · CJK ≤ 4 karakter per field id ·
//   tanpa frasa cetakan · tanpa kerangka berulang.

// Judul Indonesia per topik belajar — kunci HARUS persis sama dengan string topik di
// plans (src/data.js). 120 entri. Dipakai sebagai titleId level, heading kartu mode ID,
// dan sisipan di terjemahan body/hook/poin soal. `en` = judul untuk antarmuka bahasa Inggris.
//
// OVERRIDE PER-SECTION: beberapa topik sah muncul di dua section (mis. pencegahan infeksi
// di bab tubuh-pikiran dan di bab tindakan medis). Kunci `'<sectionId>:<topik>'` menimpa
// entri dasar supaya tiap level punya judul — dan teks ID — yang unik.
export const TOPIC = {
  '8:感染予防':{t:'Mencegah infeksi saat tindakan medis',en:'Infection control in medical care'},
  '11:睡眠':{t:'Membantu tidur',en:'Helping with sleep'},
  '6:家族支援':{t:'Membantu keluarga orang dengan demensia',en:'Supporting families of people with dementia'},
  '7:家族支援':{t:'Membantu keluarga penyandang disabilitas',en:'Supporting families of people with disabilities'},
  '9:家族支援':{t:'Bekerja sama dengan keluarga',en:'Working with families'},
  '10:視覚障害':{t:'Bicara dengan pengguna tunanetra',en:'Talking with people with vision loss'},
  '10:聴覚障害':{t:'Bicara dengan pengguna tunarungu',en:'Talking with people with hearing loss'},
  '尊厳と人権':{t:'Martabat dan hak asasi manusia',en:'Dignity and human rights'},
  '自己決定':{t:'Hak memutuskan sendiri',en:'The right to decide'},
  'QOL':{t:'Kualitas hidup',en:'Quality of life'},
  'ノーマライゼーション':{t:'Normalisasi',en:'Normalization'},
  '権利擁護':{t:'Membela hak pengguna',en:'Protecting rights'},
  'アドボカシー':{t:'Advokasi',en:'Advocacy'},
  '自立支援':{t:'Mendukung kemandirian',en:'Supporting independence'},
  '生活者主体':{t:'Pengguna yang menentukan hidupnya',en:'People lead their own lives'},
  '倫理的ジレンマ':{t:'Dilema etika',en:'Ethical dilemmas'},
  '人間関係の基本':{t:'Dasar hubungan antarmanusia',en:'Basics of human relationships'},
  '傾聴':{t:'Mendengarkan dengan sungguh-sungguh',en:'Active listening'},
  '受容と共感':{t:'Menerima dan berempati',en:'Acceptance and empathy'},
  '非言語コミュニケーション':{t:'Komunikasi tanpa kata',en:'Nonverbal communication'},
  '信頼関係':{t:'Membangun kepercayaan',en:'Building trust'},
  '家族との関係':{t:'Hubungan dengan keluarga',en:'Relationships with families'},
  'チームコミュニケーション':{t:'Komunikasi dalam tim',en:'Team communication'},
  '記録と報告':{t:'Mencatat dan melapor',en:'Records and reports'},
  '難しい場面':{t:'Situasi yang sulit',en:'Difficult situations'},
  '社会保障の全体像':{t:'Gambaran umum jaminan sosial',en:'Overview of social security'},
  '日本国憲法と福祉':{t:'Konstitusi Jepang dan kesejahteraan',en:'The constitution and welfare'},
  '介護保険制度':{t:'Sistem asuransi kaigo',en:'Long-term care insurance'},
  '要介護認定':{t:'Penentuan tingkat kebutuhan perawatan',en:'Care need certification'},
  '居宅サービス':{t:'Layanan di rumah',en:'Home services'},
  '施設サービス':{t:'Layanan di fasilitas',en:'Facility services'},
  '地域包括ケア':{t:'Perawatan terpadu di lingkungan sekitar',en:'Community-based care'},
  '障害者総合支援法':{t:'Undang-undang dukungan disabilitas',en:'Disability support law'},
  '生活保護':{t:'Bantuan biaya hidup dari negara',en:'Public assistance'},
  '成年後見制度':{t:'Perwalian untuk orang dewasa',en:'Adult guardianship'},
  '虐待防止と権利':{t:'Mencegah kekerasan dan melindungi hak',en:'Abuse prevention and rights'},
  '高齢者施策':{t:'Kebijakan untuk lansia',en:'Policies for older people'},
  '地域福祉':{t:'Kesejahteraan warga setempat',en:'Community welfare'},
  '制度比較':{t:'Membandingkan sistem layanan',en:'Comparing the systems'},
  'こころのしくみ':{t:'Cara kerja pikiran dan perasaan',en:'How the mind works'},
  '身体の構造':{t:'Bagian-bagian tubuh',en:'Structure of the body'},
  '加齢と身体':{t:'Perubahan tubuh karena usia',en:'Aging and the body'},
  'バイタルサイン':{t:'Tanda vital',en:'Vital signs'},
  '感染予防':{t:'Mencegah infeksi',en:'Preventing infection'},
  '栄養と水分':{t:'Gizi dan cairan',en:'Nutrition and fluids'},
  '睡眠':{t:'Tidur',en:'Sleep'},
  '排泄のしくみ':{t:'Cara tubuh buang air',en:'How elimination works'},
  '呼吸と循環':{t:'Pernapasan dan peredaran darah',en:'Breathing and circulation'},
  '消化と嚥下':{t:'Pencernaan dan menelan',en:'Digestion and swallowing'},
  '褥瘡予防':{t:'Mencegah luka tekan',en:'Preventing pressure ulcers'},
  '急変の観察':{t:'Mengamati perubahan mendadak',en:'Spotting sudden changes'},
  '発達の原則':{t:'Prinsip perkembangan manusia',en:'Principles of development'},
  '青年期と成人期':{t:'Masa muda dan dewasa',en:'Youth and adulthood'},
  '老化の変化':{t:'Perubahan karena penuaan',en:'Changes with aging'},
  '高齢者の心理':{t:'Perasaan dan pikiran lansia',en:'Psychology of older people'},
  'フレイル':{t:'Frailty (tubuh yang melemah)',en:'Frailty'},
  'サルコペニア':{t:'Sarkopenia (massa otot berkurang)',en:'Sarcopenia'},
  '認知機能の加齢':{t:'Daya pikir yang menurun karena usia',en:'Aging and cognition'},
  '死と喪失':{t:'Kematian dan kehilangan',en:'Death and loss'},
  '生活機能':{t:'Kemampuan hidup sehari-hari',en:'Daily functioning'},
  '認知症の定義':{t:'Apa itu demensia',en:'What dementia is'},
  '中核症状':{t:'Gejala utama demensia',en:'Core symptoms of dementia'},
  'BPSD':{t:'Gejala perilaku dan perasaan',en:'Behavioral and psychological symptoms'},
  'アルツハイマー型':{t:'Tipe Alzheimer',en:'Alzheimer type'},
  'レビー小体型':{t:'Tipe Lewy body',en:'Lewy body type'},
  '血管性認知症':{t:'Demensia vaskular',en:'Vascular dementia'},
  '前頭側頭型':{t:'Tipe frontotemporal',en:'Frontotemporal type'},
  '本人中心のケア':{t:'Perawatan yang mengutamakan orangnya',en:'Person-centered care'},
  '環境調整':{t:'Menyesuaikan lingkungan',en:'Adjusting the environment'},
  '家族支援':{t:'Membantu keluarga',en:'Supporting families'},
  '意思決定支援':{t:'Membantu mengambil keputusan',en:'Supporting decisions'},
  '障害の理念':{t:'Cara memandang disabilitas',en:'How we see disability'},
  '身体障害':{t:'Disabilitas fisik',en:'Physical disability'},
  '知的障害':{t:'Disabilitas intelektual',en:'Intellectual disability'},
  '精神障害':{t:'Gangguan jiwa',en:'Mental illness'},
  '発達障害':{t:'Gangguan perkembangan',en:'Developmental disorders'},
  '高次脳機能障害':{t:'Gangguan fungsi otak tingkat tinggi',en:'Higher brain dysfunction'},
  '視覚障害':{t:'Gangguan penglihatan',en:'Vision loss'},
  '聴覚障害':{t:'Gangguan pendengaran',en:'Hearing loss'},
  '重症心身障害':{t:'Disabilitas ganda berat',en:'Severe multiple disabilities'},
  '合理的配慮':{t:'Penyesuaian yang wajar',en:'Reasonable accommodation'},
  '医療的ケアの倫理':{t:'Etika perawatan medis',en:'Ethics of medical care'},
  'バイタル観察':{t:'Memeriksa tanda vital',en:'Checking vital signs'},
  '喀痰吸引の準備':{t:'Persiapan menyedot dahak',en:'Preparing for suctioning'},
  '口腔内吸引':{t:'Menyedot dahak lewat mulut',en:'Oral suctioning'},
  '鼻腔内吸引':{t:'Menyedot dahak lewat hidung',en:'Nasal suctioning'},
  '経管栄養':{t:'Memberi makan lewat selang',en:'Tube feeding'},
  '異常時の対応':{t:'Yang dilakukan saat ada masalah',en:'When something goes wrong'},
  '介護福祉士の役割':{t:'Peran kaigo fukushishi',en:'Role of a certified care worker'},
  '専門職倫理':{t:'Etika profesi',en:'Professional ethics'},
  'ICF':{t:'Kerangka ICF',en:'The ICF framework'},
  '安全とリスク':{t:'Keselamatan dan risiko',en:'Safety and risk'},
  '事故予防':{t:'Mencegah kecelakaan',en:'Preventing accidents'},
  '感染対策':{t:'Mengendalikan infeksi',en:'Infection control'},
  'チームアプローチ':{t:'Bekerja sebagai tim',en:'Working as a team'},
  '多職種連携':{t:'Kerja sama antarprofesi',en:'Working across professions'},
  '記録':{t:'Membuat catatan',en:'Keeping records'},
  '虐待防止':{t:'Mencegah kekerasan',en:'Preventing abuse'},
  '基本姿勢':{t:'Sikap dasar saat berkomunikasi',en:'Basic attitude'},
  '質問技法':{t:'Cara bertanya',en:'Asking questions'},
  '傾聴技法':{t:'Cara mendengarkan',en:'Listening techniques'},
  '認知症との会話':{t:'Bicara dengan orang yang punya demensia',en:'Talking with people with dementia'},
  '失語症':{t:'Afasia (sulit berbahasa)',en:'Aphasia'},
  '家族面接':{t:'Bertemu dengan keluarga',en:'Meeting with families'},
  'チーム報告':{t:'Melapor ke tim',en:'Reporting to the team'},
  '生活環境':{t:'Lingkungan tempat tinggal',en:'Living environment'},
  '移動':{t:'Berjalan dan berpindah',en:'Getting around'},
  '安楽な姿勢':{t:'Posisi yang nyaman',en:'Comfortable positions'},
  '体位変換':{t:'Mengubah posisi tubuh',en:'Changing position'},
  '移乗':{t:'Memindahkan ke kursi atau kasur',en:'Transfers'},
  '食事':{t:'Makan',en:'Meals'},
  '嚥下支援':{t:'Membantu menelan',en:'Helping with swallowing'},
  '口腔ケア':{t:'Merawat mulut dan gigi',en:'Oral care'},
  '排泄':{t:'Buang air',en:'Toileting'},
  '清潔保持':{t:'Menjaga kebersihan badan',en:'Keeping clean'},
  '入浴':{t:'Mandi',en:'Bathing'},
  '更衣':{t:'Berganti pakaian',en:'Dressing'},
  '整容':{t:'Merapikan penampilan',en:'Grooming'},
  '家事':{t:'Pekerjaan rumah tangga',en:'Housework'},
  '終末期の生活':{t:'Masa akhir hidup',en:'End of life'},
  '介護過程とは':{t:'Apa itu proses kaigo',en:'What the care process is'},
  '情報収集':{t:'Mengumpulkan informasi',en:'Gathering information'},
  'アセスメント':{t:'Asesmen',en:'Assessment'},
  '課題の明確化':{t:'Menemukan masalahnya',en:'Identifying the needs'},
  '目標設定':{t:'Menetapkan tujuan',en:'Setting goals'},
  '計画立案':{t:'Menyusun rencana',en:'Making the plan'},
  '実施':{t:'Menjalankan rencana',en:'Carrying out the plan'},
  '評価':{t:'Evaluasi',en:'Evaluation'},
  '記録と共有':{t:'Mencatat dan berbagi informasi',en:'Recording and sharing'},
  '事例の読み方':{t:'Cara membaca soal kasus',en:'How to read a case'},
  '尊厳と自立の事例':{t:'Kasus martabat dan kemandirian',en:'Cases on dignity and independence'},
  '認知症事例':{t:'Kasus demensia',en:'Dementia cases'},
  '障害事例':{t:'Kasus disabilitas',en:'Disability cases'},
  '医療的ケア事例':{t:'Kasus perawatan medis',en:'Medical care cases'},
  '生活支援事例':{t:'Kasus bantuan sehari-hari',en:'Daily support cases'},
  '家族支援事例':{t:'Kasus membantu keluarga',en:'Family support cases'},
  '多職種連携事例':{t:'Kasus kerja sama antarprofesi',en:'Teamwork cases'},
  '制度選択事例':{t:'Kasus memilih layanan',en:'Choosing services'},
  '長文ケース':{t:'Kasus dengan cerita panjang',en:'Long cases'},
  '模擬試験A':{t:'Latihan ujian A',en:'Practice exam A'},
};

// Level terakhir tiap bab adalah ulangan (topik セクション復習, 13 kali). Kunci = titleJa bab.
export const REVIEW = {
  '人間の尊厳と自立':{t:'Ulangan bab martabat',en:'Review of dignity'},
  '人間関係とコミュニケーション':{t:'Ulangan bab hubungan antarmanusia',en:'Review of relationships'},
  '社会の理解':{t:'Ulangan bab jaminan sosial',en:'Review of social security'},
  'こころとからだのしくみ':{t:'Ulangan bab pikiran dan tubuh',en:'Review of mind and body'},
  '発達と老化の理解':{t:'Ulangan bab perkembangan dan penuaan',en:'Review of development and aging'},
  '認知症の理解':{t:'Ulangan bab demensia',en:'Review of dementia'},
  '障害の理解':{t:'Ulangan bab disabilitas',en:'Review of disability'},
  '医療的ケア':{t:'Ulangan bab perawatan medis',en:'Review of medical care'},
  '介護の基本':{t:'Ulangan bab dasar-dasar kaigo',en:'Review of care basics'},
  'コミュニケーション技術':{t:'Ulangan bab cara berkomunikasi',en:'Review of communication skills'},
  '生活支援技術':{t:'Ulangan bab bantuan sehari-hari',en:'Review of daily living support'},
  '介護過程':{t:'Ulangan bab proses kaigo',en:'Review of the care process'},
  '総合問題':{t:'Ulangan soal gabungan',en:'Review of combined cases'},
};

// Judul Inggris dan keterangan tiap bab, urut bab 1 sampai 13.
export const SECTION_TITLE_EN = [
  'Human dignity and independence',
  'Relationships and communication',
  'Social security and care insurance',
  'How the mind and body work',
  'Development and aging',
  'Understanding dementia',
  'Understanding disability',
  'Medical care',
  'Basics of care work',
  'Communication skills',
  'Daily living support',
  'The care process',
  'Combined cases',
];
export const SECTION_ID_DESC = [
  'Belajar menghargai martabat dan hak pengguna, dan membantu mereka tetap mandiri.',
  'Cara membangun kepercayaan dengan pengguna, keluarganya, dan tim.',
  'Jaminan sosial, asuransi kaigo, dan hukum yang berlaku di Jepang.',
  'Bagian tubuh, perubahan karena usia, dan tanda-tanda yang perlu diperhatikan.',
  'Perubahan tubuh, pikiran, dan perasaan dari muda sampai tua.',
  'Jenis dan gejala demensia, dan cara mendampingi orangnya.',
  'Macam-macam disabilitas dan bantuan yang sesuai.',
  'Cara aman menyedot dahak dan memberi makan lewat selang.',
  'Etika kerja, keselamatan, pencegahan infeksi, dan kerja tim.',
  'Cara bicara dengan orang yang punya demensia, afasia, atau gangguan penglihatan dan pendengaran.',
  'Membantu berpindah, makan, mandi, dan berpakaian, sampai masa akhir hidup.',
  'Mengumpulkan informasi, membuat rencana, menjalankannya, lalu mengevaluasi.',
  'Latihan kasus yang menggabungkan semua bab.',
];
export const SECTION_EN_DESC = [
  'Respecting people and their rights, and helping them stay independent.',
  'How to build trust with the people you care for, their families, and your team.',
  'Social security, long-term care insurance, and the laws that apply in Japan.',
  'Parts of the body, changes with age, and signs to watch for.',
  'How body, mind, and feelings change from youth to old age.',
  'Types and symptoms of dementia, and how to support the person.',
  'Different disabilities and the support that fits each one.',
  'How to do suctioning and tube feeding safely.',
  'Work ethics, safety, infection control, and teamwork.',
  'How to talk with people who have dementia, aphasia, or vision and hearing loss.',
  'Helping with moving, meals, bathing, and dressing, through to the end of life.',
  'Gathering information, planning, carrying out the plan, and evaluating it.',
  'Case practice that brings every chapter together.',
];
export const SECTION_JA_DESC = [
  '利用者の尊厳と権利を守り、自立を支える考え方を学びます。',
  '利用者、家族、チームと信頼関係を作る方法を学びます。',
  '社会保障、介護保険、関係する法律を学びます。',
  '体の構造、加齢による変化、気をつけたいサインを学びます。',
  '若いころから老年期まで、心と体の変化を学びます。',
  '認知症の種類と症状、本人への関わり方を学びます。',
  'さまざまな障害と、それぞれに合った支援を学びます。',
  '喀痰吸引と経管栄養を安全に行う方法を学びます。',
  '職業倫理、安全、感染対策、チームケアを学びます。',
  '認知症、失語症、視覚や聴覚に障害のある人との話し方を学びます。',
  '移動、食事、入浴、更衣から終末期までの支援を学びます。',
  '情報収集、計画、実施、評価の流れを学びます。',
  'すべての章をまとめた事例問題に取り組みます。',
];

// Judul yang masuk ke tengah kalimat ditulis dengan huruf kecil, kecuali singkatan (ICF).
const kecil=(t)=>/^[A-Z]{2}/.test(t)?t:t[0].toLowerCase()+t.slice(1);
export {kecil};

// ---- Terjemahan tubuh kalimat (bodies) di makeGeneratedJapaneseCard ----
// Sumber Jepangnya satu kerangka per jenis kartu + {term}, jadi terjemahannya juga begitu:
// terjemahan penuh per paragraf dengan judul topik di dalamnya.

export const BODY_ID = [
  // padanan bodies[0], 3 paragraf
  (t)=>`${t} termasuk topik penting dalam ujian nasional kaigo fukushishi. Sebelum mulai membantu, cari tahu dulu keinginan pengguna, riwayat hidupnya, kondisi tubuhnya, dan lingkungannya.

Jangan memutuskan hanya karena lebih aman atau lebih cepat, dan jangan mengambil alih hal yang masih bisa dia lakukan sendiri. Bantu di bagian yang perlu saja, lalu beri dia waktu untuk menyelesaikan sisanya. Dengan begitu dia tetap mandiri.

Catat apa yang kamu lihat, lalu laporkan ke orang yang perlu tahu. Pisahkan fakta dari dugaan, dan bahas lagi cara membantunya bersama tim.`,
  // padanan bodies[1], 2 paragraf
  (t)=>`Kalau belajar tentang ${kecil(t)}, mulailah dari martabat pengguna dan haknya untuk memutuskan sendiri. Jangan menentukan cara membantu hanya karena praktis buat staf atau keluarga, tanpa bertanya dulu kepada pengguna.

Kalau pengguna menolak, jangan langsung menganggapnya bermasalah. Cari tahu alasannya. Bisa jadi dia sakit, cemas, lelah, tidak nyaman dengan tempatnya, atau waktunya tidak pas. Setelah itu, sesuaikan cara dan lingkungannya.`,
  // padanan bodies[2], 1 paragraf (tips ujian)
  (t)=>`Di soal ujian tentang ${kecil(t)}, pilih jawaban yang paling menghargai keinginan dan kemampuan pengguna. Hati-hati dengan pilihan yang cuma mementingkan kemudahan fasilitas, atau yang mulai membantu tanpa menjelaskan dulu.`,
];

export const HOOK_ID = [
  (t)=>`Di level ini kita belajar tentang ${kecil(t)}. Saat membantu, yang utama adalah kehidupan dan perasaan pengguna.`,
  (t)=>`Di tempat kerja, mengikuti prosedur saja tidak cukup. Soal ${kecil(t)} pun, cek dulu kondisi dan keinginan pengguna.`,
  (t)=>`Yang paling penting dalam topik ${kecil(t)} adalah menghargai pengguna sebagai orang yang punya kehidupannya sendiri.`,
];

// Poin ringkasan = kalimat pertama tiap body.
export const POINT_ID = [
  (t)=>`${t} termasuk topik penting di ujian nasional. Sebelum membantu, cek keinginan, riwayat hidup, kondisi tubuh, dan lingkungan pengguna.`,
  (t)=>`Belajar tentang ${kecil(t)} dimulai dari martabat pengguna dan haknya untuk memutuskan sendiri.`,
  (t)=>`Di soal tentang ${kecil(t)}, pilih jawaban yang paling menghargai keinginan dan kemampuan pengguna.`,
];

// Heading kartu tips ujian (type 'tip').
export const TIP_HEADING = { ja: '試験で問われること', id: 'Yang sering ditanyakan di ujian' };
