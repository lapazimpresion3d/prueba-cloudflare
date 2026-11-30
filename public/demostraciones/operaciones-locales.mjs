// Identidad de solicitudes ficticias; no es autenticación ni firma criptográfica.
import {solicitudCanonica} from "./integridad-pos.mjs";
export const idOperacionValido=id=>typeof id==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(id);
export function metadatosOperacion(x){
 if(x.operacionLocal===undefined&&x.firmaOperacion===undefined)return {};
 if(!idOperacionValido(x.operacionLocal)||typeof x.firmaOperacion!=="string"||!x.firmaOperacion.length||x.firmaOperacion.length>16000)throw Error("Identidad de operación local inválida.");
 return {operacionLocal:x.operacionLocal,firmaOperacion:x.firmaOperacion};
}
export function validarOperacionesRegistros(lista){
 const ids=new Set();for(const x of lista){const m=metadatosOperacion(x);if(m.operacionLocal!==undefined){if(ids.has(m.operacionLocal))throw Error("Operación local duplicada.");ids.add(m.operacionLocal);}}return lista;
}
export function operacionRegistro(lista,id,datos){
 if(id===undefined)return {previa:null,metadatos:{}};
 if(!idOperacionValido(id))throw Error("Identificador de operación inválido.");
 const firma=solicitudCanonica(datos);if(firma.length>16000)throw Error("Solicitud demasiado grande.");
 validarOperacionesRegistros(lista);const previa=lista.find(x=>x.operacionLocal===id);
 if(previa&&previa.firmaOperacion!==firma)throw Error("Identificador de operación ya utilizado con otros datos.");
 return {previa,metadatos:{operacionLocal:id,firmaOperacion:firma}};
}
