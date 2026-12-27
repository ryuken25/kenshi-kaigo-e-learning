/* buka.js: status terbuka tiap bab dan perhentian belajar berikutnya.
   Gerbang 80% di sini harus sama dengan api/progress.mjs (lihat CLAUDE.md, tabel konstanta). */
import {useMemo} from 'react';
import {sections} from '../data.js';
import {useProgress} from '../context/ProgressContext.jsx';

export function useSectionUnlockMap(){
  const {isAuthenticated, serverProgress, guestProgress} = useProgress();
  return useMemo(()=>{
    if(isAuthenticated && serverProgress){
      const map = {};
      for(const s of serverProgress.sections){
        map[s.sectionId] = { official: s.sectionUnlockedOfficially, completedLevels: s.completedLevels, levels: s.levels };
      }
      return map;
    }
    // cadangan dari localStorage: bab/level tetap selalu bisa dibuka, cuma status "official" beda.
    const done = guestProgress.done || {};
    const map = {};
    sections.forEach((s,i)=>{
      const completedLevels = s.levels.filter(l=>done[`${s.id}-${l.id}`]).length;
      // gate 80% sama seperti server (api/_sections.mjs meetsSectionGate): integer math, bukan persen bulat
      const prev = i>0 ? sections[i-1] : null;
      map[s.id] = { official: i===0 || prev.levels.filter(l=>done[`${prev.id}-${l.id}`]).length*5 >= prev.levels.length*4, completedLevels, levels:null };
    });
    return map;
  },[isAuthenticated, serverProgress, guestProgress]);
}

/** Level pertama yang belum selesai di satu bab. */
export function levelBerikut(s,info){
  const done=info?.completedLevels||0;
  if(done>=s.levelCount)return null;
  return (info?.levels ? s.levels.find(x=>info.levels.find(v=>v.levelId===x.id)?.status!=='completed') : s.levels[Math.min(done,s.levelCount-1)])||s.levels[0];
}
/** Perhentian berikutnya: level pertama yang belum selesai di bab pertama yang belum tuntas. */
export function nextStop(unlockMap){
  for(const s of sections){const l=levelBerikut(s,unlockMap[s.id]);if(l)return {s,l,done:unlockMap[s.id]?.completedLevels||0}}
  return null;
}
