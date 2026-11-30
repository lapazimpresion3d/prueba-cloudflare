import test from "node:test";
import assert from "node:assert/strict";
import {crearPedidosPractica} from "../public/demostraciones/pedidos-practica.mjs";
import {crearCitasPractica} from "../public/demostraciones/citas-practica.mjs";
import {obtenerEstablecimiento} from "../public/demostraciones/establecimientos.mjs";
const mem=()=>{const m=new Map();let fallo="";return {m,fallar:v=>fallo=v,getItem:k=>{if(fallo==="leer")throw Error("blocked");return m.get(k)??null;},setItem:(k,v)=>{if(fallo==="escribir")throw Error("quota");m.set(k,v);}};};
const escenarios=[
 {id:"cafe-mirador",modulo:"pedidos",crearRepo:(s,id,plan,o)=>crearPedidosPractica(s,id,plan,o),crear:(r,cat)=>r.crear(cat,[{id:"espresso",cantidad:1}],"local"),cambiar:(r,p)=>r.cambiar(p.folio,"recibido","preparando")},
 {id:"barberia-elite",modulo:"citas",crearRepo:(s,id,plan,o)=>crearCitasPractica(s,id,plan,o),crear:(r,cat)=>r.crear(cat,{servicio:"corte",recurso:"barbero-a",fecha:"2026-11-28",inicio:600}),cambiar:(r,p)=>r.cambiar(p.folio,"pendiente","confirmada")}
];
for(const e of escenarios){
 const cat=obtenerEstablecimiento(e.id).catalogo;
 function iniciar(s,plan="p2"){let i=0;return e.crearRepo(s,e.id,plan,{ahora:()=>Date.parse("2026-11-27T16:00:00Z"),folio:()=>String(++i)});}
 test(e.modulo+": corrupción no resucita caché ni permite sobrescribir",()=>{
  const s=mem(),r=iniciar(s),p=e.crear(r,cat),c=r.exportar();
  s.m.set(c.clave,"{");assert.equal(r.diagnostico().estado,"corrupto");assert.deepEqual(r.leer(),[]);
  assert.throws(()=>e.crear(r,cat),/dañado/);assert.throws(()=>e.cambiar(r,p),/dañado/);assert.throws(()=>r.restaurar(),/dañado/);assert.equal(s.m.get(c.clave),"{");
  const anterior=r.exportar();assert.throws(()=>r.recuperar(c),/Conserva/);
  r.recuperar(c,anterior);assert.equal(r.leer()[0].folio,p.folio);assert.throws(()=>r.recuperar(c),/válido/);
 });
 test(e.modulo+": copia selectiva, clave eliminada, reintento tras cuota",()=>{
  const s=mem(),r=iniciar(s),p=e.crear(r,cat),c=r.exportar(),otro=iniciar(s,"p4");e.crear(otro,cat);
  const otra=otro.exportar();s.m.delete(c.clave);assert.deepEqual(r.leer(),[]);assert.equal(r.diagnostico().estado,"ausente");assert.throws(()=>r.recuperar(otra),/no corresponde/);
  s.fallar("escribir");assert.throws(()=>r.recuperar(c),/guardar/);assert.equal(s.m.has(c.clave),false);
  s.fallar("");r.recuperar(c);assert.equal(r.leer()[0].folio,p.folio);assert.equal(s.m.get(otra.clave),otra.contenido);
  s.fallar("leer");assert.equal(r.diagnostico().estado,"no_disponible");assert.throws(()=>e.crear(r,cat),/leer/);s.fallar("");assert.equal(s.m.get(c.clave),c.contenido);
 });
}
