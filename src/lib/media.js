import {useEffect,useState} from 'react';
/** true selama media query cocok; ikut berubah kalau jendela diputar atau dilebarkan. */
export function useMedia(q){
  const [ya,setYa]=useState(()=>matchMedia(q).matches);
  useEffect(()=>{const m=matchMedia(q),f=()=>setYa(m.matches);f();m.addEventListener('change',f);return ()=>m.removeEventListener('change',f)},[q]);
  return ya;
}
