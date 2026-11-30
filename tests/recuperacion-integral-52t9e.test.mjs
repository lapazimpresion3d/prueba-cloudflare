import test from "node:test";import assert from "node:assert/strict";
import {establecimientos} from "../public/demostraciones/establecimientos.mjs";import {planes} from "../public/demostraciones/config.mjs";
import {edicionCompartida,modulosRecuperables,restaurarSeleccion} from "../public/demostraciones/recuperacion-panel.mjs";
import {perfilPlano} from "../public/demostraciones/perfil-local.mjs";
import {almacenEmpresa,contextoEmpresa} from "../public/demostraciones/empresa-practica.mjs";
import {guardiaOperacion,limitarRepositorio} from "../public/demostraciones/guardia-operacion.mjs";
import {admitePedidos,crearPedidosPractica,ofertaPedible} from "../public/demostraciones/pedidos-practica.mjs";
import {admiteCitas,crearCitasPractica,serviciosCita,recursosCita,horariosCita} from "../public/demostraciones/citas-practica.mjs";
import {crearIntentoLocal} from "../public/demostraciones/intentos-locales.mjs";
import {historialLocalSeguro,documentoLocalVolatil} from "../public/demostraciones/recuperacion-local.mjs";
function mem(){const m=new Map();return {m,omitir:null,despues:null,getItem:k=>m.get(k)??null,setItem(k,v){if(k!==this.omitir)m.set(k,v);if(k===this.despues)throw Error("confirmación perdida");},removeItem:k=>m.delete(k)};}
const session=mem(),local=mem(),reg=new Map(),ambitos=[];
for(const e of establecimientos)for(const p of planes){
 const id=e.id,plan=p.id,ed=edicionCompartida(reg,session,id,plan);
 ed.perfiles.guardar(id,{...perfilPlano(ed.perfiles.leer(id)),nombre:"Identidad "+id+" "+plan});
 if(id!=="bahia-tours")ed.catalogos.crear(id,{nombre:"Producto "+plan,categoria:"Pruebas",tipo:"fisico",precioCentavos:100});
 const emp=almacenEmpresa(contextoEmpresa(id,plan),local);emp.guardar(emp.leerEstricto());
 const mods=modulosRecuperables({id,plan,almacen:session,local,...ed});
 ambitos.push({id,plan,mods});
}
for(const a of ambitos)test("recuperación integral aislada "+a.id+" "+a.plan,()=>{
 const {id,plan,mods}=a;
 for(const mod of mods.filter(m=>["catalogo","perfil","empresa"].includes(m.clave))){
  const repo=mod.repo,c=repo.exportar(),s=mod.clave==="empresa"?local:session,otro=ambitos.find(x=>x.id===id&&x.plan!==plan).mods.find(x=>x.clave===mod.clave).repo;
  assert.ok(c);assert.throws(()=>otro.validarCopia(c));assert.throws(()=>restaurarSeleccion(repo,c,{confirmado:true}));
  const anteriores=[...s.m].filter(([k])=>k!==c.clave);
  s.m.set(c.clave,"");assert.equal(repo.diagnostico().estado,"corrupto");const original=repo.exportar();
  assert.throws(()=>restaurarSeleccion(repo,c,{confirmado:true}));restaurarSeleccion(repo,c,{original,confirmado:true,conservado:true});
  assert.deepEqual(repo.exportar(),c);assert.deepEqual([...s.m].filter(([k])=>k!==c.clave),anteriores);
 }
});
const ahora=()=>Date.parse("2026-11-27T16:00:00Z"),opts={ahora,folio:()=>crypto.randomUUID()};
for(const e of establecimientos)for(const p of planes){
 const id=e.id,plan=p.id;
 for(const modulo of ["pedidos","citas"]){
 if(!(modulo==="pedidos"?admitePedidos(id,plan):admiteCitas(id,plan)))continue;
 test("respaldo + reintento de "+modulo+" "+id+" "+plan,()=>{
  const clave="lapaz:demo:"+modulo+":v1:"+id+":"+plan,k=clave+":prueba-intento",s=mem(),cat=e.catalogo;
  const construir=()=>modulo==="pedidos"?crearPedidosPractica(s,id,plan,opts):crearCitasPractica(s,id,plan,opts);
  let datos,ejecutar;
  if(modulo==="pedidos"){const prod=cat.find(x=>ofertaPedible(x)&&x.id!=="combo-el-comal");assert.ok(prod);datos={lineas:[{id:prod.id,cantidad:1}],modalidad:"recoger"};ejecutar=(r,d,o)=>r.crear(cat,d.lineas,d.modalidad,undefined,"actual",o);}
  else{const servicio=serviciosCita(cat)[0].id,recurso=recursosCita(id)[0].id,fecha="2026-11-28",slot=horariosCita(id,cat,[],{servicio,recurso,fecha},ahora())[0];assert.ok(slot);datos={servicio,recurso,fecha,inicio:slot.inicio};ejecutar=(r,d,o)=>r.crear(cat,d,o);}
  const r=construir(),diario=repo=>crearIntentoLocal(s,k,clave,repo.tieneOperacion,(d,o)=>ejecutar(repo,d,o),{id:()=>"op-integral"});
  s.despues=clave;assert.throws(()=>diario(r).iniciar(datos));s.despues=null;
  const copia=r.exportar();assert.equal(r.leer().length,1);const intento=s.m.get(k);
  s.m.set(clave,"{");const anterior=r.exportar();assert.throws(()=>diario(r).reintentar());assert.equal(s.m.get(k),intento);
  restaurarSeleccion(r,copia,{original:anterior,conservado:true,confirmado:true});assert.equal(s.m.get(k),intento);
  const r2=construir(),v=diario(r2).reintentar();assert.equal(r2.leer().length,1);assert.equal(v.folio,r2.leer()[0].folio);assert.equal(s.m.has(k),false);assert.deepEqual(r2.exportar(),copia);
 });
 }
}
test("escritura no confirmada no anuncia recuperación y conserva borrador",()=>{
 const s=mem(),k="historial",r=historialLocalSeguro(s,k,1000,v=>{if(!Array.isArray(v))throw Error();return v;});
 r.guardar([1]);const copia=r.exportar();s.m.set(k,"{");const original=r.exportar();s.omitir=k;
 assert.throws(()=>r.recuperar(copia,original),/confirmar/);assert.deepEqual(r.exportar(),original);
 s.omitir=null;r.recuperar(copia,original);assert.deepEqual(r.exportar(),copia);
 const d=documentoLocalVolatil(s,"editable",1000,v=>v.valor,()=>0,v=>({valor:v}));assert.ok(d.guardar(1));s.omitir="editable";assert.equal(d.guardar(2),false);assert.equal(d.diagnostico().borrador,"volatil");assert.equal(JSON.parse(d.exportar().contenido).valor,1);assert.equal(JSON.parse(d.exportarBorrador().contenido).valor,2);
});
test("recuperación de repositorio limitado exige propietario y configuración válida; exportar intento dañado no lo borra",()=>{
 const s=mem(),c=contextoEmpresa("cafe-mirador","p4"),a=almacenEmpresa(c,s);a.guardar(a.leerEstricto());let n=0;
 const g=guardiaOperacion(c.negocio.id,"p4",new URLSearchParams(),s),repo=limitarRepositorio({recuperar(){n++;}},g);
 repo.recuperar({});assert.equal(n,1);s.m.set(c.clave,"{");assert.throws(()=>repo.recuperar({}));assert.equal(n,1);
 const j=crearIntentoLocal(s,"intento","base",()=>false,()=>{});s.m.set("intento","{");assert.equal(j.estado().estado,"bloqueado");assert.deepEqual(j.exportar(),{version:1,clave:"intento",contenido:"{"});assert.throws(()=>j.descartar());assert.equal(s.m.get("intento"),"{");
});
