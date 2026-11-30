// Recuperación local selectiva de historiales ficticios. No es un respaldo de servidor.
export function historialLocalSeguro(storage,clave,limite,validar,inicial=()=>[]){
 const error=(mensaje)=>new Error(mensaje);
 function rawActual(){
  if(!storage||typeof storage.getItem!=="function")throw error("Almacenamiento de práctica no disponible.");
  try{const raw=storage.getItem(clave);return raw==null?null:raw;}catch{throw error("No se pudo leer el almacenamiento de práctica.");}
 }
 function decodificar(raw){
  if(typeof raw!=="string"||raw.length>limite)throw error("Historial de práctica dañado o demasiado grande.");
  try{return validar(JSON.parse(raw));}catch{throw error("Historial de práctica dañado. Conserva una copia antes de recuperarlo.");}
 }
 function leerEstricto(){const raw=rawActual();return raw===null?inicial():decodificar(raw);}
 function diagnostico(){
  let raw;try{raw=rawActual();}catch{return {estado:"no_disponible"};}
  if(raw===null)return {estado:"ausente"};
  try{decodificar(raw);return {estado:"valido"};}catch{return {estado:"corrupto"};}
 }
 function escribir(raw){
  decodificar(raw);
  try{storage.setItem(clave,raw);}catch{throw error("No se pudo guardar el historial de práctica.");}
  if(rawActual()!==raw)throw error("No se pudo confirmar el historial guardado. Conserva la copia y consulta el diagnóstico.");
 }
 function guardar(doc){leerEstricto();escribir(JSON.stringify(doc));}
 function exportar(){
  const raw=rawActual();if(raw===null)return null;
  if(typeof raw!=="string"||raw.length>limite)throw error("El historial excede el límite de exportación local.");
  return {version:1,clave,contenido:raw};
 }
 function validarCopia(copia){
  if(!copia||typeof copia!=="object"||Array.isArray(copia)||copia.version!==1||copia.clave!==clave)throw error("La copia no corresponde a este negocio, plan y módulo.");
  decodificar(copia.contenido);return true;
 }
 function recuperar(copia,anterior=null){
  validarCopia(copia);
  const raw=rawActual();
  if(raw===null&&anterior!==null)throw error("El original cambió desde la descarga. Actualiza el diagnóstico.");
  if(raw!==null){
   let valido=true;try{decodificar(raw);}catch{valido=false;}
   if(valido)throw error("Ya existe un historial válido; no se sobrescribe.");
   if(!anterior||anterior.version!==1||anterior.clave!==clave||anterior.contenido!==raw)throw error("Conserva primero una copia del historial dañado y confirma su recuperación.");
  }
  escribir(copia.contenido);
 }
 return {leerEstricto,leer:()=>{try{return leerEstricto();}catch{return inicial();}},diagnostico,guardar,exportar,validarCopia,recuperar};
}

// Documentos editables: la memoria contiene únicamente borradores no persistidos.
// No se reintenta automáticamente una escritura que no pudo comprobar su base.
export function documentoLocalVolatil(storage,clave,limite,validar,inicial,envolver){
 const seguro=historialLocalSeguro(storage,clave,limite,validar);
 const copiar=x=>JSON.parse(JSON.stringify(x));
 let borrador=null;
 function estado(){
  let raw;try{if(!storage||typeof storage.getItem!=="function")throw Error();raw=storage.getItem(clave)??null;}catch{return {estado:"no_disponible"};}
  if(raw===null)return {estado:"ausente",raw,valor:inicial()};
  try{if(typeof raw!=="string"||raw.length>limite)throw Error();return {estado:"valido",raw,valor:validar(JSON.parse(raw))};}catch{return {estado:"corrupto",raw};}
 }
 const coincide=e=>!!borrador&&e.estado!=="corrupto"&&(e.estado==="no_disponible"||borrador.baseConocida&&e.raw===borrador.base);
 function diagnostico(){const e=estado();return {estado:e.estado,borrador:borrador?(coincide(e)?"volatil":"conflicto"):"ninguno"};}
 function leer(){const e=estado();return copiar(coincide(e)?borrador.valor:e.valor??inicial());}
 function guardar(valor){
  const doc=envolver(valor),raw=JSON.stringify(doc);
  if(raw.length>limite)throw Error("El documento excede el límite de práctica.");
  const normal=validar(JSON.parse(raw)),e=estado();
  if(e.estado==="corrupto")throw Error("Datos de práctica dañados. Conserva una copia antes de recuperarlos.");
  if(borrador&&!coincide(e))throw Error("El almacenamiento cambió. Conserva o descarta el borrador antes de guardar.");
  if(e.estado==="no_disponible"){
   borrador={valor:normal,contenido:raw,baseConocida:borrador?.baseConocida??false,base:borrador?.base};return false;
  }
  try{storage.setItem(clave,raw);if(storage.getItem(clave)!==raw)throw Error("Escritura no confirmada.");}catch{borrador={valor:normal,contenido:raw,baseConocida:true,base:e.raw};return false;}
  borrador=null;return true;
 }
 return {leer,guardar,diagnostico,exportar:seguro.exportar,validarCopia:seguro.validarCopia,recuperar:(c,a)=>{if(borrador)throw Error("Conserva o descarta el borrador antes de recuperar.");return seguro.recuperar(c,a);},
  exportarBorrador:()=>borrador?{version:1,clave,contenido:borrador.contenido}:null,
  descartarBorrador:()=>{borrador=null;}};
}
