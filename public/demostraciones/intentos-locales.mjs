import {solicitudCanonica} from "./integridad-pos.mjs";
import {idOperacionValido} from "./operaciones-locales.mjs";
// Una intención pendiente por ámbito, antes de mutar el documento principal.
// Comparación exacta de la base: conservadora ante cambios y fallos de almacenamiento.
const LIMITE_BASE=2000000,LIMITE_INTENTO=4200000;
export function crearIntentoLocal(storage,clave,claveBase,tieneOperacion,ejecutar,{id=()=>crypto.randomUUID()}={}){
 function raw(k){if(!storage)throw Error("Almacenamiento de práctica no disponible.");const v=storage.getItem(k);return v==null?null:v;}
 function leer(){
  const s=raw(clave);if(s===null)return null;
  if(typeof s!=="string"||s.length>LIMITE_INTENTO)throw Error("Solicitud pendiente dañada o demasiado grande.");
  let v;try{v=JSON.parse(s);if(!v||v.version!==1||v.clave!==clave||v.claveBase!==claveBase||!idOperacionValido(v.id)||v.base!==null&&(typeof v.base!=="string"||v.base.length>LIMITE_BASE)||!v.datos||typeof v.datos!=="object"||solicitudCanonica(v.datos)!==v.firma||v.firma.length>16000)throw Error();}catch{throw Error("Solicitud pendiente dañada. Conserva el registro; no se sobrescribe.");}return {v,s};
 }
 function estado(){try{const x=leer();return x?{estado:"pendiente",id:x.v.id}:{estado:"ausente"};}catch{return {estado:"bloqueado"};}}
 function exigirLibre(){if(leer())throw Error("Hay una operación local pendiente. Reinténtala o descártala explícitamente antes de iniciar otra.");}
 function ejecutarPendiente(){
  const x=leer();if(!x)throw Error("No hay una operación pendiente.");
  const {v,s}=x,base=raw(claveBase);
  if(base!==v.base&&!tieneOperacion(v.id,v.datos))throw Error("El registro cambió desde el intento y no se encontró la operación. Consulta el historial; no se repetirá automáticamente.");
  if(raw(clave)!==s)throw Error("La solicitud pendiente cambió. Actualiza antes de continuar.");
  const resultado=ejecutar(v.datos,v.id);
  if(!tieneOperacion(v.id,v.datos))throw Error("No se pudo confirmar el registro de la operación. Conserva el intento.");
  if(raw(clave)!==s)throw Error("La operación respondió, pero la solicitud pendiente cambió. Consulta el historial.");
  try{storage.removeItem(clave);}catch{throw Error("La operación pudo completarse; no se pudo limpiar el reintento. Consulta o reintenta con el mismo identificador.");}
  if(raw(clave)!==null)throw Error("No se confirmó la limpieza del reintento. Consulta el historial.");
  return resultado;
 }
 function iniciar(datos){
  exigirLibre();const identificador=id(),base=raw(claveBase),firma=solicitudCanonica(datos);
  if(!idOperacionValido(identificador)||firma.length>16000||base!==null&&(typeof base!=="string"||base.length>LIMITE_BASE))throw Error("Solicitud o documento de práctica demasiado grande.");
  const s=JSON.stringify({version:1,clave,claveBase,id:identificador,datos,base,firma});if(s.length>LIMITE_INTENTO)throw Error("No se puede conservar el intento de práctica.");
  storage.setItem(clave,s);if(raw(clave)!==s)throw Error("No se confirmó el guardado de la solicitud. No se ejecutó.");
  return ejecutarPendiente();
 }
 function descartar(){const x=leer();if(!x)throw Error("No hay una operación pendiente.");if(raw(clave)!==x.s)throw Error("La solicitud cambió.");storage.removeItem(clave);if(raw(clave)!==null)throw Error("No se pudo descartar el reintento.");}
 function exportar(){const s=raw(clave);if(s===null)throw Error("No hay una solicitud pendiente.");if(typeof s!=="string"||s.length>LIMITE_INTENTO)throw Error("Solicitud demasiado grande para exportar.");return {version:1,clave,contenido:s};}
 return {estado,exigirLibre,iniciar,reintentar:ejecutarPendiente,descartar,exportar};
}
export function montarReintentoLocal(ancla,intento,{despues=()=>{},avisar=()=>{},permitir=()=>true}={}){
 const root=document.createElement("section"),texto=document.createElement("p"),retry=document.createElement("button"),desc=document.createElement("button"),copia=document.createElement("button");
 root.className="acciones-demo";root.dataset.intentoLocal="";root.setAttribute("aria-label","Recuperación de operación local");
 texto.setAttribute("role","status");retry.type=desc.type=copia.type="button";retry.textContent="Reintentar operación local";desc.textContent="Descartar reintento local";
 copia.textContent="Descargar solicitud pendiente";root.append(texto,retry,desc,copia);ancla.after(root);
 function actualizar(){const d=intento.estado();root.hidden=d.estado==="ausente";retry.disabled=desc.disabled=d.estado!=="pendiente"||!permitir();copia.disabled=d.estado==="ausente"||!permitir();texto.textContent=d.estado==="bloqueado"?"No se puede verificar la solicitud pendiente. Conserva el almacenamiento; no inicies otra operación.":d.estado==="pendiente"?"Hay una operación local pendiente. Reintenta los datos originales o consulta el historial antes de descartarla.":"";}
 retry.onclick=()=>{try{if(!permitir())throw Error("El contexto actual no permite reintentar.");const v=intento.reintentar();despues(v);}catch(e){avisar(e.message);}finally{actualizar();}};
 desc.onclick=()=>{try{if(!permitir()||!confirm("¿Descartar el reintento local? Una operación ya registrada seguirá en el historial. Consulta antes de iniciar otra."))return;intento.descartar();avisar("Reintento descartado; no se modificó el historial.");}catch(e){avisar(e.message);}finally{actualizar();}};
 copia.onclick=()=>{try{if(!permitir())throw Error("El contexto actual no permite exportar.");const v=intento.exportar(),url=URL.createObjectURL(new Blob([JSON.stringify(v)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download=v.clave.replace(/[^a-zA-Z0-9_-]/g,"-").slice(0,140)+".json";document.body.append(a);try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}avisar("Descarga solicitada. Comprueba que se guardó. No se modificó la operación pendiente.");}catch(e){avisar(e.message);}finally{actualizar();}};
 window.addEventListener("focus",actualizar);window.addEventListener("pageshow",actualizar);window.addEventListener("online",actualizar);actualizar();
 return {actualizar,iniciar(datos){try{return intento.iniciar(datos);}finally{actualizar();}},exigirLibre:intento.exigirLibre};
}

// Las solicitudes remotas históricas se mantienen separadas de las intenciones locales.
// Lectura estricta; no transformar texto dañado en una solicitud ausente.
export function leerPendienteRemota(storage,clave,normalizar){
 if(!storage)throw Error("Almacenamiento de solicitudes no disponible.");
 const raw=storage.getItem(clave);if(raw==null)return null;
 if(typeof raw!=="string"||raw.length>120000)throw Error("Solicitud remota pendiente dañada.");
 try{const v=normalizar(JSON.parse(raw));if(!v||!v.datos||!idOperacionValido(v.datos.solicitud)||!(v.expira===null||Number.isSafeInteger(v.expira)))throw Error();return v;}catch{throw Error("Solicitud remota pendiente dañada. Conserva el registro antes de crear otra.");}
}
export function comprobarPendienteRemota(storage,clave,normalizar,esperada){
 if(solicitudCanonica(leerPendienteRemota(storage,clave,normalizar))!==solicitudCanonica(esperada))throw Error("La solicitud remota pendiente cambió. Actualiza antes de continuar.");
}
