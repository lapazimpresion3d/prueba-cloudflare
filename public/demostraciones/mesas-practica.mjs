import {idOperacionValido} from "./operaciones-locales.mjs";
import {solicitudCanonica} from "./integridad-pos.mjs";
import {relojLocal,sumarDias,horaCita} from "./citas-practica.mjs";
import {datosCitaDemo,seleccionCita} from "./clientes-practica.mjs";
export const mesasComal=Object.freeze([2,2,4,4,8].map((capacidad,i)=>Object.freeze({id:String(i+1),nombre:"Mesa "+(i+1),capacidad})));
export const admiteMesas=(id,plan)=>id==="taqueria-el-comal"&&["p2","p3","p4"].includes(plan);
export const estadosReserva={pendiente:"Pendiente",confirmada:"Confirmada",atendida:"Atendida",cancelada:"Cancelada",no_asistio:"No asistió"};
export const transicionesReserva=s=>({pendiente:["confirmada","cancelada"],confirmada:["atendida","cancelada","no_asistio"]}[s]||[]);
export function horariosMesa(reservas,fecha,personas,ms=Date.now()){
 const hoy=relojLocal(ms);
 if(typeof fecha!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(fecha)||fecha<hoy.fecha||fecha>sumarDias(hoy.fecha,14)||!Number.isInteger(personas)||personas<1||personas>8)return [];
 const d=new Date(fecha+"T00:00:00Z");if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==fecha||d.getUTCDay()===1)return [];
 const slots=[];
 for(let inicio=720;inicio+90<=1320;inicio+=30){
  if(fecha===hoy.fecha&&inicio<=hoy.minuto)continue;
  const fin=inicio+90;
  const mesas=mesasComal.filter(m=>m.capacidad>=personas&&!reservas.some(r=>r.mesa===m.id&&r.fecha===fecha&&r.estado!=="cancelada"&&r.estado!=="no_asistio"&&r.inicio<fin&&r.fin>inicio));
  if(mesas.length)slots.push({inicio,fin,mesas:mesas.map(m=>m.id)});
 }
 return slots;
}
export function validarReserva(d,reservas=[],ms=Date.now()){
 const cliente=datosCitaDemo(d.datosCliente),seleccion=seleccionCita(d.datosCliente);
 const slot=horariosMesa(reservas,d.fecha,d.personas,ms).find(s=>s.inicio===d.inicio&&s.mesas.includes(d.mesa));
 if(!slot)throw Error("Mesa u horario no disponible. Actualiza la disponibilidad.");
 return {fecha:d.fecha,personas:d.personas,mesa:d.mesa,inicio:slot.inicio,fin:slot.fin,datosCliente:cliente,seleccion};
}
export function enlaceMesa(origen,plan,mesa,practica=false){
 if(!admiteMesas("taqueria-el-comal",plan)||!mesasComal.some(m=>m.id===mesa))throw Error("Mesa inválida.");
 return new URL("/taqueria-el-comal?"+new URLSearchParams({plan,mesa,...(practica?{practica:"1"}:{})}),origen).href;
}
export function crearReservasLocales(almacen,{plan="p2",ahora=()=>Date.now(),folio=()=>crypto.randomUUID()}={}){
 if(!admiteMesas("taqueria-el-comal",plan))throw Error("Paquete de reservaciones inválido.");
 const clave="lapaz:demo:reservas:v1:taqueria-el-comal:"+plan;
 function leer(){const raw=almacen.getItem(clave);if(raw==null)return [];if(typeof raw!=="string"||raw.length>150000)throw Error("Historial local inválido.");const v=JSON.parse(raw);if(!Array.isArray(v)||v.length>60||new Set(v.map(x=>x?.solicitud)).size!==v.length||v.some(x=>!x||!idOperacionValido(x.solicitud)||!Object.hasOwn(estadosReserva,x.estado)||!mesasComal.some(m=>m.id===x.mesa&&m.capacidad>=x.personas)||!Number.isInteger(x.personas)||x.personas<1||!/^\d{4}-\d{2}-\d{2}$/.test(x.fecha)||!Number.isInteger(x.inicio)||x.inicio<720||x.inicio%30!==0||x.fin!==x.inicio+90||x.fin>1320||!x.datosCliente?.cliente||typeof x.datosCliente.nota!=="string"))throw Error("Historial local inválido.");return v;}
 function guardar(v){almacen.setItem(clave,JSON.stringify(v));}
 function crear(d){const r=leer(),solicitud=d.solicitud??folio();if(!idOperacionValido(solicitud))throw Error("Identificador de solicitud inválido.");const anterior=r.find(x=>x.solicitud===solicitud);if(anterior){const firma=x=>solicitudCanonica({fecha:x.fecha,personas:x.personas,mesa:x.mesa,inicio:x.inicio,datosCliente:x.datosCliente});if(d.solicitud===undefined||firma(anterior)!==firma({...d,datosCliente:datosCitaDemo(d.datosCliente)}))throw Error("Identificador de solicitud ya utilizado.");return anterior;}if(r.length>=60)throw Error("Límite de 60 reservaciones.");const {seleccion,...v}=validarReserva(d,r,ahora());const c={...v,solicitud,estado:"pendiente"};guardar([c,...r]);return c;}
 function cambiar(id,esperado,destino){const r=leer(),c=r.find(x=>x.solicitud===id);if(!c||c.estado!==esperado||!transicionesReserva(esperado).includes(destino))throw Error("Estado actualizado o transición inválida.");c.estado=destino;guardar(r);return c;}
 return {leer,tieneOperacion:op=>leer().some(x=>x.solicitud===op),crear,cambiar};
}
export {relojLocal,sumarDias,horaCita};
