/* Efek suara — semuanya DISINTESIS di browser lewat Web Audio. Tidak ada berkas
   audio sama sekali: tidak ada unduhan, tidak ada lisensi, dan CSP `media-src`
   tidak perlu dibuka. Tiap karakter punya "alat musik" sendiri, jadi bunyi yang
   sama (benar, salah, level selesai) terdengar beda di tiap tema:

     momo  marimba kayu + cicit kecil di ujung nada      tangga C mayor pentatonik
     yuki  lonceng kaca + gema salju                      tangga D, banyak kuint
     luna  kalimba FM + bas lembut                        tangga A minor pentatonik

   Aturan yang dijaga:
   - AudioContext baru dibuat pada sentuhan pertama user (kebijakan autoplay).
   - Semua fungsi suara menerima (ctx, out, t) supaya bisa dirender di
     OfflineAudioContext oleh skrip QA — bunyi yang tidak bisa diukur tidak bisa diuji.
   - Tidak ada Math.random(): bunyi yang sama selalu identik.
   - Bunyi "salah" sengaja lembut. Ini aplikasi belajar, bukan kuis berhadiah. */

const KEY = 'kk_sfx';
const SKINS = ['momo', 'yuki', 'luna'];
const ROOT = { momo: 72, yuki: 74, luna: 69 }; // nomor MIDI nada dasar tiap karakter
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

/* ---------- bahan dasar ---------- */

// Satu osilator dengan amplop: serang cepat, luruh eksponensial. f2 = geser nada.
function tone(ctx, out, t, { f, f2, d = 0.2, g = 0.2, type = 'sine', a = 0.004 }) {
  const o = ctx.createOscillator(), v = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d * 0.9);
  v.gain.value = 0.0001; // nilai awal, kalau tidak satu sampel pertama bisa lolos di gain 1 (bunyi klik)
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(g, t + a);
  v.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(v); v.connect(out);
  o.start(t); o.stop(t + d + 0.02);
}

// Derau tersaring, untuk "kres" salju dan ketukan kayu.
let noiseBuf = null;
function noise(ctx, out, t, { d = 0.04, g = 0.08, fc = 4000, q = 0.8, kind = 'bandpass' }) {
  if (!noiseBuf || noiseBuf.sampleRate !== ctx.sampleRate) {
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    let s = 22222; // LCG berbenih tetap, bukan Math.random()
    for (let i = 0; i < ch.length; i++) { s = (s * 16807) % 2147483647; ch[i] = (s / 2147483647) * 2 - 1; }
  }
  const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), v = ctx.createGain();
  src.buffer = noiseBuf; fl.type = kind; fl.frequency.value = fc; fl.Q.value = q;
  v.gain.value = g;
  v.gain.setValueAtTime(g, t);
  v.gain.exponentialRampToValueAtTime(0.0001, t + d);
  src.connect(fl); fl.connect(v); v.connect(out);
  src.start(t); src.stop(t + d + 0.02);
}

/* ---------- tiga alat musik ---------- */

// MOMO — marimba: nada dasar segitiga, harmonik ke-4 yang cepat hilang (bunyi
// "tok" bilah kayu), plus ketukan pemukul. `mew` menambah cicit naik di ujung.
function momo(ctx, out, t, m, { d = 0.26, g = 0.2, mew = false } = {}) {
  const f = hz(m);
  tone(ctx, out, t, { f: f * 1.015, f2: f, d, g, type: 'triangle', a: 0.003 });
  tone(ctx, out, t, { f: f * 4, d: d * 0.28, g: g * 0.22 });
  noise(ctx, out, t, { d: 0.012, g: g * 0.25, fc: 2600, q: 1.2 });
  if (mew) tone(ctx, out, t + d * 0.45, { f: f * 1.5, f2: f * 2.05, d: 0.11, g: g * 0.4, a: 0.02 });
}

// YUKI — lonceng kaca: tiga parsial TAK harmonis (1 : 2.76 : 5.4, perbandingan
// lonceng sungguhan), luruh panjang, serbuk derau tinggi di serangan, lalu
// dikirim ke gema supaya terdengar seperti di udara dingin.
function yuki(ctx, out, t, m, { d = 0.9, g = 0.16, echo = null } = {}) {
  const f = hz(m);
  const send = (node) => { if (echo) node.connect(echo); };
  const bus = ctx.createGain(); bus.gain.value = 1; bus.connect(out); send(bus);
  tone(ctx, bus, t, { f, d, g, a: 0.002 });
  tone(ctx, bus, t, { f: f * 2.76, d: d * 0.55, g: g * 0.32, a: 0.002 });
  tone(ctx, bus, t, { f: f * 5.4, d: d * 0.25, g: g * 0.12, a: 0.002 });
  noise(ctx, bus, t, { d: 0.03, g: g * 0.35, fc: 7000, q: 0.6, kind: 'highpass' });
}

// LUNA — kalimba FM: pembawa sinus dimodulasi sinus lain (rasio 2), indeks
// modulasinya luruh cepat sehingga serangan terang lalu melunak. `sub` menambah
// satu oktaf di bawah untuk rasa hangat, `wob` vibrato kecil untuk nada sedih.
function luna(ctx, out, t, m, { d = 0.45, g = 0.2, sub = false, wob = false } = {}) {
  const f = hz(m);
  const car = ctx.createOscillator(), mod = ctx.createOscillator(), idx = ctx.createGain(), v = ctx.createGain();
  car.frequency.setValueAtTime(f, t); mod.frequency.setValueAtTime(f * 2, t);
  idx.gain.setValueAtTime(f * 2.4, t);
  idx.gain.exponentialRampToValueAtTime(f * 0.05, t + d * 0.5);
  mod.connect(idx); idx.connect(car.frequency);
  if (wob) {
    const l = ctx.createOscillator(), lg = ctx.createGain();
    l.frequency.value = 6.5; lg.gain.value = f * 0.012;
    l.connect(lg); lg.connect(car.frequency); l.start(t); l.stop(t + d + 0.02);
  }
  v.gain.value = 0.0001; // nilai awal, kalau tidak satu sampel pertama bisa lolos di gain 1 (bunyi klik)
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(g, t + 0.006);
  v.gain.exponentialRampToValueAtTime(0.0001, t + d);
  car.connect(v); v.connect(out);
  car.start(t); mod.start(t); car.stop(t + d + 0.02); mod.stop(t + d + 0.02);
  if (sub) tone(ctx, out, t, { f: f / 2, d: d * 1.1, g: g * 0.45, a: 0.01 });
}

const VOICE = { momo, yuki, luna };
// Mainkan deret nada: [[selisih semiton dari nada dasar, detik, opsi?], ...]
function seq(ctx, out, t, skin, notes, base = {}) {
  for (const [st, at, o] of notes) VOICE[skin](ctx, out, t + at, ROOT[skin] + st, { ...base, ...(o || {}) });
}

/* ---------- daftar bunyi per karakter ----------
   Tiap entri: (ctx, out, t, echo) => void. `echo` hanya dipakai yuki. */
const BANK = {
  momo: {
    tap:      (c, o, t) => tone(c, o, t, { f: 760, f2: 430, d: 0.06, g: 0.16 }),
    select:   (c, o, t) => seq(c, o, t, 'momo', [[7, 0]], { d: 0.16, g: 0.16 }),
    flip:     (c, o, t) => seq(c, o, t, 'momo', [[12, 0], [16, 0.05]], { d: 0.1, g: 0.1 }),
    on:       (c, o, t) => seq(c, o, t, 'momo', [[4, 0], [9, 0.07]], { d: 0.16, g: 0.15 }),
    off:      (c, o, t) => seq(c, o, t, 'momo', [[9, 0], [4, 0.07]], { d: 0.16, g: 0.15 }),
    correct:  (c, o, t) => seq(c, o, t, 'momo', [[4, 0], [7, 0.075], [12, 0.15, { mew: true, d: 0.3 }]], { g: 0.2 }),
    wrong:    (c, o, t) => { tone(c, o, t, { f: hz(63), f2: hz(62), d: 0.16, g: 0.17, type: 'triangle' }); tone(c, o, t + 0.14, { f: hz(58), f2: hz(56), d: 0.26, g: 0.17, type: 'triangle' }); },
    complete: (c, o, t) => seq(c, o, t, 'momo', [[0, 0], [4, 0.1], [7, 0.2], [12, 0.3], [9, 0.46], [16, 0.58, { mew: true, d: 0.45 }]], { g: 0.2 }),
    perfect:  (c, o, t) => { BANK.momo.complete(c, o, t); seq(c, o, t + 0.86, 'momo', [[19, 0], [24, 0.06], [28, 0.12], [31, 0.18], [36, 0.24, { mew: true }]], { d: 0.18, g: 0.11 }); },
    fail:     (c, o, t) => { tone(c, o, t, { f: hz(64), f2: hz(62), d: 0.2, g: 0.16, type: 'triangle' }); tone(c, o, t + 0.18, { f: hz(60), f2: hz(59), d: 0.24, g: 0.16, type: 'triangle' }); seq(c, o, t + 0.5, 'momo', [[-5, 0]], { d: 0.3, g: 0.13 }); },
    achieve:  (c, o, t) => seq(c, o, t, 'momo', [[7, 0], [12, 0.09], [16, 0.18], [12, 0.18, { g: 0.1 }], [19, 0.3, { mew: true, d: 0.5 }], [16, 0.3, { g: 0.1, d: 0.5 }]], { g: 0.18 }),
    pick:     (c, o, t) => seq(c, o, t, 'momo', [[0, 0], [7, 0.09], [4, 0.18, { mew: true, d: 0.3 }]], { g: 0.19 }),
  },
  yuki: {
    tap:      (c, o, t) => { tone(c, o, t, { f: 1900, f2: 1500, d: 0.035, g: 0.09 }); noise(c, o, t, { d: 0.025, g: 0.05, fc: 6500, q: 0.5, kind: 'highpass' }); },
    select:   (c, o, t, e) => seq(c, o, t, 'yuki', [[7, 0]], { d: 0.4, g: 0.12, echo: e }),
    flip:     (c, o, t) => { noise(c, o, t, { d: 0.09, g: 0.05, fc: 5200, q: 0.4, kind: 'highpass' }); seq(c, o, t + 0.03, 'yuki', [[14, 0]], { d: 0.25, g: 0.07 }); },
    on:       (c, o, t, e) => seq(c, o, t, 'yuki', [[0, 0], [7, 0.08]], { d: 0.45, g: 0.12, echo: e }),
    off:      (c, o, t, e) => seq(c, o, t, 'yuki', [[7, 0], [0, 0.08]], { d: 0.45, g: 0.12, echo: e }),
    correct:  (c, o, t, e) => seq(c, o, t, 'yuki', [[7, 0], [14, 0.09], [19, 0.2, { g: 0.09 }]], { d: 0.8, g: 0.15, echo: e }),
    wrong:    (c, o, t) => { tone(c, o, t, { f: 233, f2: 170, d: 0.22, g: 0.22 }); noise(c, o, t, { d: 0.12, g: 0.1, fc: 380, q: 0.7, kind: 'lowpass' }); tone(c, o, t + 0.17, { f: 196, f2: 150, d: 0.3, g: 0.16 }); },
    complete: (c, o, t, e) => seq(c, o, t, 'yuki', [[0, 0], [7, 0.13], [12, 0.26], [14, 0.39], [19, 0.55, { d: 1.5 }], [7, 0.55, { g: 0.055, d: 1.5 }]], { d: 0.8, g: 0.11, echo: e }),
    perfect:  (c, o, t, e) => { BANK.yuki.complete(c, o, t, e); seq(c, o, t + 0.95, 'yuki', [[24, 0], [26, 0.07], [31, 0.14], [36, 0.21], [38, 0.28]], { d: 0.7, g: 0.06, echo: e }); },
    fail:     (c, o, t, e) => { BANK.yuki.wrong(c, o, t); seq(c, o, t + 0.55, 'yuki', [[-5, 0]], { d: 0.9, g: 0.09, echo: e }); },
    achieve:  (c, o, t, e) => seq(c, o, t, 'yuki', [[12, 0], [19, 0.11], [24, 0.22, { d: 1.6 }], [14, 0.22, { g: 0.07, d: 1.6 }]], { d: 1, g: 0.14, echo: e }),
    pick:     (c, o, t, e) => seq(c, o, t, 'yuki', [[0, 0], [7, 0.12], [14, 0.24]], { d: 0.9, g: 0.14, echo: e }),
  },
  luna: {
    tap:      (c, o, t) => tone(c, o, t, { f: 300, f2: 540, d: 0.075, g: 0.17 }),
    select:   (c, o, t) => seq(c, o, t, 'luna', [[7, 0]], { d: 0.25, g: 0.16 }),
    flip:     (c, o, t) => { tone(c, o, t, { f: 420, f2: 700, d: 0.07, g: 0.1 }); seq(c, o, t + 0.05, 'luna', [[12, 0]], { d: 0.18, g: 0.09 }); },
    on:       (c, o, t) => seq(c, o, t, 'luna', [[3, 0], [10, 0.08]], { d: 0.28, g: 0.15 }),
    off:      (c, o, t) => seq(c, o, t, 'luna', [[10, 0], [3, 0.08]], { d: 0.28, g: 0.15 }),
    correct:  (c, o, t) => seq(c, o, t, 'luna', [[0, 0], [3, 0.07], [7, 0.14], [12, 0.23, { d: 0.6, sub: true }]], { d: 0.35, g: 0.18 }),
    wrong:    (c, o, t) => seq(c, o, t, 'luna', [[-2, 0, { wob: true }], [-5, 0.15, { wob: true, d: 0.5 }]], { d: 0.3, g: 0.17 }),
    complete: (c, o, t) => seq(c, o, t, 'luna', [[0, 0, { sub: true }], [3, 0.11], [7, 0.22], [10, 0.33], [12, 0.44], [15, 0.6, { d: 0.9, sub: true }]], { d: 0.4, g: 0.18 }),
    perfect:  (c, o, t) => { BANK.luna.complete(c, o, t); seq(c, o, t + 0.9, 'luna', [[19, 0], [22, 0.06], [24, 0.12], [27, 0.18], [31, 0.24]], { d: 0.3, g: 0.09 }); },
    fail:     (c, o, t) => { BANK.luna.wrong(c, o, t); seq(c, o, t + 0.6, 'luna', [[-9, 0, { sub: true }]], { d: 0.5, g: 0.13 }); },
    achieve:  (c, o, t) => seq(c, o, t, 'luna', [[7, 0], [10, 0.09], [14, 0.18], [19, 0.3, { d: 0.9, sub: true }], [15, 0.3, { g: 0.09, d: 0.9 }]], { d: 0.4, g: 0.17 }),
    pick:     (c, o, t) => seq(c, o, t, 'luna', [[0, 0, { sub: true }], [7, 0.1], [10, 0.2, { d: 0.6 }]], { d: 0.35, g: 0.18 }),
  },
};
export const SFX_NAMES = Object.keys(BANK.momo);
export const SFX_SKINS = SKINS;

/* Render satu bunyi ke konteks mana pun (dipakai juga oleh QA lewat OfflineAudioContext). */
export function renderSfx(ctx, out, t, skin, name) {
  const s = SKINS.includes(skin) ? skin : 'momo';
  const fn = BANK[s][name];
  if (!fn) return false;
  let echo = null;
  if (s === 'yuki') {
    // Gema: tunda 190ms, umpan balik 30%, dipotong di 3,2kHz supaya ekornya lembut.
    const dl = ctx.createDelay(0.5), fb = ctx.createGain(), lp = ctx.createBiquadFilter(), wet = ctx.createGain();
    dl.delayTime.value = 0.19; fb.gain.value = 0.3; lp.type = 'lowpass'; lp.frequency.value = 3200; wet.gain.value = 0.32;
    dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(out);
    echo = dl;
  }
  fn(ctx, out, t, echo);
  return true;
}

/* ---------- pemutar langsung ---------- */
let actx = null, master = null;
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
    master = actx.createGain(); master.gain.value = 0.6;
    master.connect(comp); comp.connect(actx.destination);
  }
  if (actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
const skinNow = () => { const v = document.documentElement.getAttribute('data-char'); return SKINS.includes(v) ? v : 'momo'; };

/** Mainkan bunyi `name` dengan alat musik karakter yang sedang dipakai. */
export function sfx(name, skin) {
  if (!enabled) return;
  try { const c = live(); if (c) renderSfx(c, master, c.currentTime + 0.01, skin || skinNow(), name); } catch { /* suara tidak boleh pernah merusak aplikasi */ }
}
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
