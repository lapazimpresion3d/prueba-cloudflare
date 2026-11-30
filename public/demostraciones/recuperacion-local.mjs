// Recuperación local selectiva de historiales ficticios. No es un respaldo de servidor.
export function historialLocalSeguro(storage,clave,limite,validar){
 const error=(mensaje)=>new Error(mensaje);
 function rawActual(){
  if(!storage||typeof storage.getItem!=="function")throw error("Almacenamiento de práctica no disponible.");
  try{const raw=storage.getItem(clave);return raw==null?null:raw;}catch{throw error("No se pudo leer el almacenamiento de práctica.");}
 }
 function decodificar(raw){
  if(typeof raw!=="string"||raw.length>limite)throw error("Historial de práctica dañado o demasiado grande.");
  try{return validar(JSON.parse(raw));}catch{throw error("Historial de práctica dañado. Conserva una copia antes de recuperarlo.");}
 }
 function leerEstricto(){const raw=rawActual();return raw===null?[]:decodificar(raw);}
 function diagnostico(){
  let raw;try{raw=rawActual();}catch{return {estado:"no_disponible"};}
  if(raw===null)return {estado:"ausente"};
  try{decodificar(raw);return {estado:"valido"};}catch{return {estado:"corrupto"};}
 }
 function escribir(raw){
  decodificar(raw);
  try{storage.setItem(clave,raw);}catch{throw error("No se pudo guardar el historial de práctica.");}
 }
 function guardar(doc){leerEstricto();escribir(JSON.stringify(doc));}
 function exportar(){
  const raw=rawActual();if(raw===null)return null;
  if(typeof raw!=="string"||raw.length>limite)throw error("El historial excede el límite de exportación local.");
  return {version:1,clave,contenido:raw};
 }
 function recuperar(copia,anterior=null){
  if(!copia||copia.version!==1||copia.clave!==clave)throw error("La copia no corresponde a este negocio, plan y módulo.");
  decodificar(copia.contenido);
  const raw=rawActual();
  if(raw!==null){
   let valido=true;try{decodificar(raw);}catch{valido=false;}
   if(valido)throw error("Ya existe un historial válido; no se sobrescribe.");
   if(!anterior||anterior.version!==1||anterior.clave!==clave||anterior.contenido!==raw)throw error("Conserva primero una copia del historial dañado y confirma su recuperación.");
  }
  escribir(copia.contenido);
 }
 return {leerEstricto,leer:()=>{try{return leerEstricto();}catch{return [];}},diagnostico,guardar,exportar,recuperar};
}
