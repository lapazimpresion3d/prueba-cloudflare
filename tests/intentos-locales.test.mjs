import test from "node:test";import assert from "node:assert/strict";
import {crearIntentoLocal,leerPendienteRemota,comprobarPendienteRemota} from "../public/demostraciones/intentos-locales.mjs";
import {crearPedidosPractica} from "../public/demostraciones/pedidos-practica.mjs";
import {crearCitasPractica} from "../public/demostraciones/citas-practica.mjs";
import {crearReservasLocales} from "../public/demostraciones/mesas-practica.mjs";
import {crearSoportePractica} from "../public/demostraciones/soporte-practica.mjs";
import {crearTurismo} from "../public/demostraciones/turismo-practica.mjs";
import {crearPosPractica} from "../public/demostraciones/pos-practica.mjs";
import {obtenerEstablecimiento} from "../public/demostraciones/establecimientos.mjs";
function mem(){const m=new Map();return {m,antes:null,despues:null,limpiar:false,getItem(k){return m.get(k)??null;},setItem(k,v){if(k===this.antes)throw Error("cuota");m.set(k,v);if(k===this.despues)throw Error("respuesta perdida");},removeItem(k){if(this.limpiar)throw Error("limpieza");m.delete(k);}};}
const ahora=()=>Date.parse("2026-11-27T16:00:00Z"),opts={ahora,folio:()=>crypto.randomUUID()},plan="p2";
const cita={servicio:"corte",recurso:"barbero-a",fecha:"2026-11-28",inicio:600};
const reserva={fecha:"2026-11-28",personas:4,mesa:"3",inicio:720,datosCliente:{cliente:"cliente-1",nota:""}};
const soporte={titulo:"Prueba de operación",descripcion:"Descripción ficticia",categoria:"ayuda",impacto:"bajo",modulo:"General"};
const turismo={experiencia:"espiritu",fecha:"2026-11-29",adultos:2,menores:1,cliente:0};
const escenarios=[
 {nombre:"pedido",id:"cafe-mirador",clave:"lapaz:demo:pedidos:v1:cafe-mirador:p2",repo:s=>crearPedidosPractica(s,"cafe-mirador",plan,opts),datos:{lineas:[{id:"espresso",cantidad:1}],modalidad:"local"},cambiar:d=>({...d,lineas:[{id:"espresso",cantidad:2}]}),crear:(r,d,o)=>r.crear(obtenerEstablecimiento("cafe-mirador").catalogo,d.lineas,d.modalidad,undefined,"actual",o)},
 {nombre:"cita",clave:"lapaz:demo:citas:v1:barberia-elite:p2",repo:s=>crearCitasPractica(s,"barberia-elite",plan,opts),datos:cita,cambiar:d=>({...d,inicio:615}),crear:(r,d,o)=>r.crear(obtenerEstablecimiento("barberia-elite").catalogo,d,o)},
 {nombre:"mesa",clave:"lapaz:demo:reservas:v1:taqueria-el-comal:p2",repo:s=>crearReservasLocales(s,{plan,...opts}),datos:reserva,cambiar:d=>({...d,personas:3}),crear:(r,d,o)=>r.crear({...d,solicitud:o})},
 {nombre:"soporte",clave:"lapaz:soporte:practica:v1:cafe-mirador:p2",repo:s=>crearSoportePractica(s,"cafe-mirador",plan,ahora),datos:soporte,cambiar:d=>({...d,titulo:"Otro título"}),crear:(r,d,o)=>r.crear(d,o)},
 {nombre:"turismo",clave:"lapaz:turismo:practica:v1:p2",repo:s=>crearTurismo(s,plan,"2026-11-28"),datos:turismo,cambiar:d=>({...d,adultos:3}),crear:(r,d,o)=>r.reservar(d,o)}
];
for(const e of escenarios)test(e.nombre+": pérdida de respuesta, recarga y mismo resultado sin duplicar",()=>{
 const s=mem(),r=e.repo(s),n=r.leer().length,k=e.clave+":intento-local";
 const diario=repo=>crearIntentoLocal(s,k,e.clave,repo.tieneOperacion,(d,o)=>e.crear(repo,d,o),{id:()=>"intento-1"});
 s.despues=e.clave;assert.throws(()=>diario(r).iniciar(e.datos),/respuesta perdida|No se pudo guardar/);assert.equal(r.leer().length,n+1);
 s.despues=null;const otro=e.repo(s),j=diario(otro);assert.equal(j.estado().estado,"pendiente");assert.throws(()=>j.iniciar(e.datos),/pendiente/);
 const v=j.reintentar();assert.equal(otro.leer().length,n+1);assert.equal(j.estado().estado,"ausente");assert.deepEqual(e.crear(otro,e.datos,"intento-1"),v);assert.throws(()=>e.crear(otro,e.cambiar(e.datos),"intento-1"));
});
test("intención antes de escritura, cuota, limpieza fallida y conflicto de base",()=>{
 const e=escenarios[0],s=mem(),r=e.repo(s),k=e.clave+":intento",j=crearIntentoLocal(s,k,e.clave,r.tieneOperacion,(d,o)=>e.crear(r,d,o),{id:()=>"intento-2"});
 s.antes=k;assert.throws(()=>j.iniciar(e.datos),/cuota/);assert.equal(r.leer().length,0);s.antes=e.clave;assert.throws(()=>j.iniciar(e.datos),/No se pudo guardar/);assert.equal(r.leer().length,0);s.antes=null;
 e.crear(r,e.datos,"ajena");assert.throws(()=>j.reintentar(),/registro cambió/);assert.equal(r.leer().length,1);j.descartar();
 s.limpiar=true;assert.throws(()=>j.iniciar(e.datos),/limpiar/);assert.equal(r.leer().length,2);s.limpiar=false;j.reintentar();assert.equal(r.leer().length,2);
 s.m.set(k,"{");assert.equal(j.estado().estado,"bloqueado");assert.throws(()=>j.iniciar(e.datos));assert.throws(()=>j.descartar());assert.equal(s.m.get(k),"{");
});
test("POS y caja: diario atómico, apertura repetida y pérdida de confirmación de venta",()=>{
 const s=mem(),id="mundo-mascotas",cat=obtenerEstablecimiento(id).catalogo,clave="lapaz:pos:practica:v1:"+id+":p3",r=crearPosPractica(s,id,"p3",opts);
 r.configurarStock(1,0,cat,"correa",{activo:true,sku:"COR-1",minimo:1,inicial:3});
 const t=r.abrir(1,0,0,"apertura-1");assert.equal(r.abrir(1,0,0,"apertura-1").id,t.id);assert.throws(()=>r.abrir(1,0,100,"apertura-1"));
 const d={lineas:[{id:"correa",cantidad:2}],solicitud:{sucursal:1,empleado:0,totalEsperado:29000,metodo:"efectivo",recibidoCentavos:30000}};
 const diario=repo=>crearIntentoLocal(s,clave+":intento-venta",clave,(op,x)=>repo.tieneVenta(op,x.solicitud.sucursal,x.solicitud.empleado),(x,op)=>repo.vender(cat,x.lineas,{...x.solicitud,operacion:op}),{id:()=>"venta-1"});
 s.despues=clave;assert.throws(()=>diario(r).iniciar(d),/respuesta perdida/);s.despues=null;const nuevo=crearPosPractica(s,id,"p3",opts);diario(nuevo).reintentar();
 assert.equal(nuevo.leer({sucursal:1,empleado:0}).length,1);assert.equal(nuevo.consultarInventario(1,0).productos[0].existencias,1);assert.equal(nuevo.consultarCaja(1,0)[0].resumen.efectivo,29000);
});

test("no se limpia la intención sin comprobar identidad persistida; solicitud remota dañada no se considera ausente",()=>{const s=mem(),j=crearIntentoLocal(s,"intento","base",()=>false,()=>({ok:true}),{id:()=>"op-1"});assert.throws(()=>j.iniciar({a:1}),/confirmar el registro/);assert.equal(j.estado().estado,"pendiente");const k="remota",normalizar=x=>x;s.m.set(k,"");assert.throws(()=>leerPendienteRemota(s,k,normalizar),/dañada/);assert.equal(s.m.get(k),"");s.m.set(k,JSON.stringify({expira:1,datos:{solicitud:"op-1"}}));assert.throws(()=>comprobarPendienteRemota(s,k,normalizar,null),/cambió/);assert.equal(leerPendienteRemota(s,k,normalizar).datos.solicitud,"op-1");});
