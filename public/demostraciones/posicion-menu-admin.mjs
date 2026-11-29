import {parametrosDemo} from "./contexto-ruta.mjs";
// Solo preferencias visuales por pestaña, negocio y paquete; no guarda datos ni permisos.
export function conservarPosicionMenu(side,id,plan){
 if(!side||!id||!plan)return;
 const q=parametrosDemo(),key="lapaz:demo:menu:v1:"+id+":"+plan+":"+(q.get("rolVista")==="1"?q.get("empleado")||"empleado":"propietario");
 const guardar=()=>{if(matchMedia("(max-width: 780px)").matches)return;try{sessionStorage.setItem(key,String(Math.max(0,Math.round(side.scrollTop))));}catch{}};
 const restaurar=()=>{if(matchMedia("(max-width: 780px)").matches)return;try{const n=Number(sessionStorage.getItem(key));if(Number.isFinite(n)&&n>=0)side.scrollTop=n;}catch{}};
 // La posición debe restaurarse una vez visible; no leer valores arbitrarios como HTML.
 requestAnimationFrame(restaurar);
 window.addEventListener("pagehide",guardar);
 side.addEventListener("click",e=>{if(e.target.closest?.("a[href]"))guardar();},true);
}
