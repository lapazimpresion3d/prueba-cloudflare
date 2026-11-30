import {documentoLocalVolatil} from "./recuperacion-local.mjs";
import {iconosPerfil} from "./iconos-perfil.mjs";
import {inspeccionarJpeg} from "./seguridad-imagen.mjs";
// Personalización de práctica. No altera la identidad publicada ni permite URLs externas.
import {obtenerEstablecimiento} from "./establecimientos.mjs";
const prefijo="lapaz:demo:perfil:v1:";
const copiar=x=>JSON.parse(JSON.stringify(x));
function texto(v,max,obligatorio=true){
  if(typeof v!=="string")throw Error("Escribe un texto válido.");
  const s=v.trim();
  if((obligatorio&&!s)||s.length>max)throw Error("Revisa la longitud de los campos.");
  return s;
}
function color(v){if(typeof v!=="string"||!/^#[0-9a-f]{6}$/i.test(v))throw Error("Color inválido.");return v.toLowerCase();}
export function validarImagenPerfil(valor,lado=1000){
  if(valor===undefined||valor==="")return "";
  inspeccionarJpeg(valor,{lado});
  return valor;
}
export function validarPerfil(id,datos){
  const e=obtenerEstablecimiento(id);
  if(!e||!datos||typeof datos!=="object")throw Error("Perfil inválido.");
  if(!iconosPerfil.includes(datos.icono))throw Error("Elige un icono de la lista.");
  return {nombre:texto(datos.nombre,80),marca:{icono:datos.icono,color:color(datos.color),fondo:color(datos.fondo),lema:texto(datos.lema,100),descripcion:texto(datos.descripcion,280)},horario:texto(datos.horario,120),ubicacion:texto(datos.ubicacion,140),contacto:texto(datos.contacto??"",140,false),logo:validarImagenPerfil(datos.logo,320),portada:validarImagenPerfil(datos.portada)};
}
function inicial(id){
  const e=obtenerEstablecimiento(id);
  if(!e)throw Error("Establecimiento desconocido.");
  return {nombre:e.nombre,marca:copiar(e.marca),horario:e.horario,ubicacion:e.ubicacion,contacto:"Contacto de ejemplo · sin atención real",logo:"",portada:""};
}
export function perfilPlano(p){return {nombre:p.nombre,icono:p.marca.icono,color:p.marca.color,fondo:p.marca.fondo,lema:p.marca.lema,descripcion:p.marca.descripcion,horario:p.horario,ubicacion:p.ubicacion,contacto:p.contacto??"",logo:p.logo??"",portada:p.portada??""};}
export function crearPerfilesLocales(almacen,paquete="p1"){
  const plan=()=>{const p=typeof paquete==="function"?paquete():paquete;if(!/^p[1-4]$/.test(p))throw Error("Paquete inválido.");return p;};
  const repos=new Map();
  function repo(id){
    inicial(id);const clave=prefijo+id+":"+plan();
    if(!repos.has(clave))repos.set(clave,documentoLocalVolatil(almacen,clave,220000,v=>{
      if(!v||v.version!==1||v.establecimiento!==id)throw Error("Perfil inválido.");
      return validarPerfil(id,perfilPlano(v.perfil));
    },()=>inicial(id),perfil=>({version:1,establecimiento:id,perfil})));
    return repos.get(clave);
  }
  function leer(id){return repo(id).leer();}
  function guardar(id,datos){return repo(id).guardar(validarPerfil(id,datos));}
  function restaurar(id){return guardar(id,perfilPlano(inicial(id)));}
  return {leer,guardar,restaurar,diagnostico:id=>repo(id).diagnostico(),exportar:id=>repo(id).exportar(),validarCopia:(id,c)=>repo(id).validarCopia(c),recuperar:(id,c,a)=>repo(id).recuperar(c,a),exportarBorrador:id=>repo(id).exportarBorrador(),descartarBorrador:id=>repo(id).descartarBorrador()};
}
