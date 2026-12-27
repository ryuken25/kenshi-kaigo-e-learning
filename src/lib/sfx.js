/* Efek suara — semuanya DISINTESIS di browser lewat Web Audio. Tidak ada berkas
   audio, tidak ada unduhan, tidak ada lisensi.

   Arahnya ASMR: bunyi dekat, lembut, dan pendek. Tidak ada serangan tajam, tidak ada
   frekuensi tinggi yang menusuk (semua lewat penyaring 5,2 kHz), dan volumenya rendah.
   Tiap karakter punya bahan sendiri, jadi bunyi yang sama terasa beda di tiap tema:

     momo  kayu dan kain: ketukan bilah kayu berlapis kain    C pentatonik
     yuki  air dan kaca: tetes air di mangkuk kaca            D pentatonik
     luna  kalimba: petikan logam lembut dengan kayu kosong   A pentatonik

   Aturan yang dijaga:
   - AudioContext baru dibuat pada sentuhan pertama user (kebijakan autoplay).
   - Semua fungsi suara menerima (ctx, out, t, v) supaya bisa dirender di
     OfflineAudioContext oleh skrip QA — bunyi yang tidak bisa diukur tidak bisa diuji.
   - Tidak ada Math.random(). Supaya tidak monoton, bunyi yang sering keluar punya
     beberapa variasi yang dimainkan BERGILIRAN (v = 0, 1, 2, ...).
   - Bunyi "salah" sengaja paling pelan. Ini aplikasi belajar, bukan kuis berhadiah. */

const KEY = 'kk_sfx';
const SKINS = ['momo', 'yuki', 'luna'];
const ROOT = { momo: 72, yuki: 74, luna: 69 }; // nomor MIDI nada dasar tiap karakter
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

/* ---------- bahan dasar ---------- */

// Satu osilator dengan amplop: serang halus, luruh eksponensial. f2 = geser nada.
function tone(ctx, out, t, { f, f2, geser, d = 0.2, g = 0.1, type = 'sine', a = 0.008, lp }) {
  const o = ctx.createOscillator(), v = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + (geser || d * 0.9));
  v.gain.value = 0.0001; // nilai awal, kalau tidak satu sampel pertama bisa lolos di gain 1 (bunyi klik)
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(g, t + a);
  v.gain.exponentialRampToValueAtTime(0.0001, t + d);
  if (lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); fl.connect(v); } else o.connect(v);
  v.connect(out);
  o.start(t); o.stop(t + d + 0.02);
}

// Derau tersaring untuk gesekan kertas, kain, dan napas air. fc2 = penyaringnya bergeser.
let noiseBuf = null;
function noise(ctx, out, t, { d = 0.04, g = 0.05, fc = 1400, fc2, q = 0.7, kind = 'lowpass', a = 0.008 }) {
  if (!noiseBuf || noiseBuf.sampleRate !== ctx.sampleRate) {
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    let s = 22222, b = 0; // LCG berbenih tetap; dilembutkan jadi mendekati derau merah muda
    for (let i = 0; i < ch.length; i++) { s = (s * 16807) % 2147483647; const w = (s / 2147483647) * 2 - 1; b = 0.82 * b + 0.18 * w; ch[i] = b * 1.9 + w * 0.12; }
  }
  const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), v = ctx.createGain();
  src.buffer = noiseBuf; fl.type = kind; fl.Q.value = q;
  fl.frequency.setValueAtTime(fc, t);
  if (fc2) fl.frequency.exponentialRampToValueAtTime(fc2, t + d);
  v.gain.value = 0.0001;
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(g, t + a);
  v.gain.exponentialRampToValueAtTime(0.0001, t + d);
  src.connect(fl); fl.connect(v); v.connect(out);
  src.start(t); src.stop(t + d + 0.02);
}

/* ---------- tiga bahan bunyi: satu nada masing-masing ---------- */
const NADA = {
  // bilah kayu dipukul pemukul berlapis kain: badan bulat + "tok" kain di depan
  momo(ctx, out, t, m, { d = 0.34, g = 0.1 } = {}) {
    const f = hz(m);
    tone(ctx, out, t, { f, d, g, type: 'triangle', lp: 1900, a: 0.006 });
    tone(ctx, out, t, { f: f * 3.93, d: d * 0.2, g: g * 0.1 });
    noise(ctx, out, t, { d: 0.03, g: g * 0.5, fc: 900 });
  },
  // tetes air: nadanya naik cepat dari bawah lalu mengambang, ditambah satu dengung kaca tipis
  yuki(ctx, out, t, m, { d = 0.55, g = 0.1 } = {}) {
    const f = hz(m);
    tone(ctx, out, t, { f: f * 0.66, f2: f, geser: 0.045, d, g, a: 0.007 });
    tone(ctx, out, t + 0.03, { f: f * 2.01, d: d * 0.6, g: g * 0.14, a: 0.02 });
    noise(ctx, out, t, { d: 0.05, g: g * 0.22, fc: 1500, fc2: 2600, kind: 'bandpass' });
  },
  // kalimba: petikan dengan dengung kotak kayu satu oktaf di bawahnya
  luna(ctx, out, t, m, { d = 0.6, g = 0.1 } = {}) {
    const f = hz(m);
    tone(ctx, out, t, { f, d, g, a: 0.006 });
    tone(ctx, out, t, { f: f * 2.98, d: d * 0.22, g: g * 0.13 });
    tone(ctx, out, t, { f: f / 2, d: d * 0.7, g: g * 0.35, a: 0.014 });
    noise(ctx, out, t, { d: 0.018, g: g * 0.35, fc: 1900 });
  },
};
// Mainkan deret nada: [[selisih semiton dari nada dasar, detik, opsi?], ...]
const seq = (ctx, out, t, skin, notes, base = {}) => { for (const [st, at, o] of notes) NADA[skin](ctx, out, t + at, ROOT[skin] + st, { ...base, ...(o || {}) }); };

/* Sentuhan: bahan tiap karakter, empat tinggi nada yang bergiliran. */
const SENTUH = {
  momo: (c, o, t, v) => { tone(c, o, t, { f: [220, 236, 208, 247][v % 4], f2: 140, d: 0.075, g: 0.11, type: 'triangle', lp: 1200 }); noise(c, o, t, { d: 0.032, g: 0.055, fc: 1400 }); },
  yuki: (c, o, t, v) => { const f = [520, 585, 470, 640][v % 4]; tone(c, o, t, { f: f * 0.6, f2: f, geser: 0.035, d: 0.085, g: 0.075 }); noise(c, o, t, { d: 0.03, g: 0.03, fc: 1800 }); },
  luna: (c, o, t, v) => { tone(c, o, t, { f: [330, 294, 370, 311][v % 4], f2: 262, d: 0.1, g: 0.08 }); noise(c, o, t, { d: 0.02, g: 0.045, fc: 1700 }); },
};
/* Ujung melodi "benar": tiga akhiran bergiliran supaya sepuluh jawaban benar tidak terdengar seperti satu rekaman. */
const BENAR = [[[7, 0], [12, 0.095, { d: 0.6 }]], [[4, 0], [7, 0.085], [12, 0.17, { d: 0.6 }]], [[9, 0], [7, 0.08], [16, 0.17, { d: 0.62 }]]];

const BUNYI = {
  tap: (c, o, t, k, v) => SENTUH[k](c, o, t, v),
  select: (c, o, t, k, v) => seq(c, o, t, k, [[[7, 4, 9][v % 3], 0]], { d: 0.24, g: 0.075 }),
  // selembar kertas dibalik: dua gesekan bertumpuk, yang kedua jatuh di meja
  flip: (c, o, t, k, v) => { const n = [1, 1.12, 0.9][v % 3]; noise(c, o, t, { d: 0.12, g: 0.085, fc: 900 * n, fc2: 2200 * n, kind: 'bandpass', a: 0.03 }); noise(c, o, t + 0.095, { d: 0.05, g: 0.05, fc: 700 }); },
  // sakelar lampu: klik kecil di dinding, lalu kehangatan yang mekar
  lampu: (c, o, t, k, v) => { noise(c, o, t, { d: 0.016, g: 0.1, fc: 2100, a: 0.003 }); tone(c, o, t, { f: 180, f2: 120, d: 0.05, g: 0.09, type: 'triangle', lp: 900 }); seq(c, o, t + 0.05, k, [[[0, 4, 7, 2, 9][v % 5], 0], [[7, 12, 14, 9, 16][v % 5], 0.05, { g: 0.035 }]], { d: 0.7, g: 0.06 }); },
  on: (c, o, t, k) => seq(c, o, t, k, [[2, 0], [9, 0.075]], { d: 0.28, g: 0.07 }),
  off: (c, o, t, k) => seq(c, o, t, k, [[9, 0], [2, 0.075]], { d: 0.28, g: 0.07 }),
  correct: (c, o, t, k, v) => seq(c, o, t, k, BENAR[v % 3], { d: 0.34, g: 0.095 }),
  wrong: (c, o, t) => { tone(c, o, t, { f: 196, f2: 185, d: 0.2, g: 0.1, type: 'triangle', lp: 450, a: 0.014 }); tone(c, o, t + 0.13, { f: 156, f2: 147, d: 0.3, g: 0.1, type: 'triangle', lp: 450, a: 0.014 }); },
  complete: (c, o, t, k) => seq(c, o, t, k, [[2, 0], [4, 0.1], [7, 0.2], [9, 0.3, { d: 0.5 }], [12, 0.46, { d: 1 }], [4, 0.46, { d: 1, g: 0.05 }]], { d: 0.4, g: 0.085 }),
  perfect: (c, o, t, k, v) => { BUNYI.complete(c, o, t, k, v); seq(c, o, t + 0.8, k, [[16, 0], [19, 0.09], [21, 0.18], [24, 0.3, { d: 1.1, g: 0.045 }]], { d: 0.5, g: 0.05 }); },
  fail: (c, o, t, k) => seq(c, o, t, k, [[4, 0], [2, 0.16], [-3, 0.34, { d: 0.8 }]], { d: 0.42, g: 0.07 }),
  achieve: (c, o, t, k) => seq(c, o, t, k, [[7, 0], [12, 0.11], [16, 0.22, { d: 0.9 }], [9, 0.22, { g: 0.045, d: 0.9 }]], { d: 0.4, g: 0.085 }),
  pick: (c, o, t, k) => seq(c, o, t, k, [[0, 0], [7, 0.1], [4, 0.2], [12, 0.32, { d: 0.8 }]], { d: 0.36, g: 0.085 }),
};
export const SFX_NAMES = Object.keys(BUNYI);
export const SFX_SKINS = SKINS;

/* Render satu bunyi ke konteks mana pun (dipakai juga oleh QA lewat OfflineAudioContext).
   Semua lewat penyaring rendah dan ruang kecil (dua gema pendek) supaya terdengar dekat. */
export function renderSfx(ctx, out, t, skin, name, v = 0) {
  const k = SKINS.includes(skin) ? skin : 'momo', fn = BUNYI[name];
  if (!fn) return false;
  const bus = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.4;
  bus.connect(lp); lp.connect(out);
  if (name !== 'tap' && name !== 'flip') for (const [dt, g] of [[0.083, 0.16], [0.147, 0.09]]) {
    const dl = ctx.createDelay(0.3), gd = ctx.createGain(), f = ctx.createBiquadFilter();
    dl.delayTime.value = dt; gd.gain.value = g; f.type = 'lowpass'; f.frequency.value = 2200;
    bus.connect(dl); dl.connect(f); f.connect(gd); gd.connect(out);
  }
  fn(ctx, bus, t, k, v);
  return true;
}

/* ---------- pemutar langsung ---------- */
const PENUH = 1.5; // bahan di atas sengaja pelan; ini penguat akhirnya, puncaknya tetap di bawah 0,4
let actx = null, master = null;
const giliran = {};
const read = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
let enabled = typeof window === 'undefined' ? false : read();
const listeners = new Set();

function live() {
  if (typeof window === 'undefined') return null;
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    actx = new AC();
    const comp = actx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4;
    master = actx.createGain(); master.gain.value = PENUH;
    master.connect(comp); comp.connect(actx.destination);
  }
  if (actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
const skinNow = () => { const v = document.documentElement.getAttribute('data-char'); return SKINS.includes(v) ? v : 'momo'; };

/** Mainkan bunyi `name` dengan alat musik karakter yang sedang dipakai. */
export function sfx(name, skin) {
  if (!enabled) return;
  try { const c = live(); if (c) { const v = giliran[name] = (giliran[name] ?? -1) + 1; renderSfx(c, master, c.currentTime + 0.01, skin || skinNow(), name, v); } } catch { /* suara tidak boleh pernah merusak aplikasi */ }
}
/** Kecilkan efek suara selagi announcer bicara, lalu kembalikan pelan-pelan. */
export function redamSfx(ya) { if (master) master.gain.setTargetAtTime(ya ? PENUH * 0.4 : PENUH, actx.currentTime, ya ? 0.03 : 0.18); }
export const sfxEnabled = () => enabled;
export function setSfxEnabled(v) {
  enabled = !!v;
  try { localStorage.setItem(KEY, enabled ? '1' : '0'); } catch {}
  listeners.forEach((f) => f(enabled));
}
export function onSfxChange(f) { listeners.add(f); return () => listeners.delete(f); }

/* Bunyi ketuk umum untuk tombol & tautan. Elemen yang sudah punya bunyi sendiri
   (pilihan jawaban, sakelar, kartu karakter) ditandai data-sfx supaya tidak dobel. */
const TAPPABLE = 'button,a,[role="button"],.tap';
export function installTapSfx() {
  if (typeof document === 'undefined' || document.documentElement.dataset.sfxTap) return;
  document.documentElement.dataset.sfxTap = '1';
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest(TAPPABLE);
    if (!el || el.disabled || el.closest('[data-sfx]')) return;
    sfx('tap');
  }, true);
}
