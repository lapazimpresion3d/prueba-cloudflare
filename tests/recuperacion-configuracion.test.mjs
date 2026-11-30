import test from "node:test";
import assert from "node:assert/strict";
import {crearCatalogosLocales} from "../public/demostraciones/catalogo-local.mjs";
import {crearPerfilesLocales,perfilPlano} from "../public/demostraciones/perfil-local.mjs";
import {almacenEmpresa,contextoEmpresa} from "../public/demostraciones/empresa-practica.mjs";
import {contextoVista} from "../public/demostraciones/vista-rol.mjs";
import {crearPosPractica} from "../public/demostraciones/pos-practica.mjs";
import {guardiaOperacion,limitarRepositorio,permisoPedido} from "../public/demostraciones/guardia-operacion.mjs";
const id="cafe-mirador",plan="p4";
const datos={nombre:"Prueba",categoria:"Pruebas",tipo:"fisico",precioCentavos:100};
function almacen(){const m=new Map();return {m,fallo:false,getItem(k){return m.get(k)??null;},setItem(k,v){if(this.fallo)throw Error("cuota");m.set(k,v);}};}
for(const [nombre,crear,cambiar,valor] of [
 ["catalogo",crearCatalogosLocales,(r,n)=>r.crear(id,{...datos,nombre:n}),r=>r.leer(id).at(-1).nombre],
 ["perfil",crearPerfilesLocales,(r,n)=>r.guardar(id,{...perfilPlano(r.leer(id)),nombre:n}),r=>r.leer(id).nombre]
]){
 test(nombre+" no oculta modificaciones ni sobrescribe daño; recuperación por ámbito",()=>{
  const s=almacen(),a=crear(s,plan),b=crear(s,plan),otro=crear(s,"p3");
  cambiar(a,"A");const copia=a.exportar(id);assert.equal(valor(b),"A");
  cambiar(b,"B");assert.equal(valor(a),"B");assert.equal(otro.diagnostico(id).estado,"ausente");
  s.m.set(copia.clave,"{");assert.equal(a.diagnostico(id).estado,"corrupto");
  assert.throws(()=>cambiar(a,"C"),/dañados/);assert.throws(()=>a.restaurar(id),/dañados/);
  assert.equal(s.m.get(copia.clave),"{");assert.throws(()=>a.recuperar(id,copia));
  assert.throws(()=>otro.recuperar(id,copia));
  a.recuperar(id,copia,a.exportar(id));assert.equal(valor(a),"A");
  assert.throws(()=>a.recuperar(id,copia));s.m.delete(copia.clave);assert.equal(a.diagnostico(id).estado,"ausente");assert.notEqual(valor(a),"A");
 });
 test(nombre+" borrador por cuota conserva base, detecta conflicto y nunca se publica automáticamente",()=>{
  const s=almacen(),a=crear(s,plan),b=crear(s,plan);cambiar(a,"A");const copia=a.exportar(id);
  s.fallo=true;assert.equal(cambiar(a,"Temporal"),false);assert.equal(valor(a),"Temporal");assert.equal(a.diagnostico(id).borrador,"volatil");assert.deepEqual(a.exportar(id),copia);
  s.fallo=false;cambiar(b,"B");assert.equal(valor(a),"B");assert.equal(a.diagnostico(id).borrador,"conflicto");assert.match(a.exportarBorrador(id).contenido,/Temporal/);
  assert.throws(()=>cambiar(a,"C"),/borrador/);a.descartarBorrador(id);assert.equal(cambiar(a,"C"),true);assert.equal(valor(b),"C");
 });
}
test("empresa corrupta preserva auditoría y deniega operación incluso al propietario",()=>{
 const s=almacen(),c=contextoEmpresa("taqueria-el-comal","p4"),a=almacenEmpresa(c,s),q=new URLSearchParams();
 a.guardar({sucursal:2,personal:["propietario","cajero"]});const copia=a.exportar(),g=guardiaOperacion(c.negocio.id,"p4",q,s),pos=crearPosPractica(s,c.negocio.id,"p4");
 const doc=JSON.parse(copia.contenido);doc.auditoria=[null];s.m.set(c.clave,JSON.stringify(doc));const anterior=a.exportar();
 assert.equal(a.diagnostico().estado,"corrupto");assert.throws(()=>a.guardar({sucursal:1,personal:["propietario"]}));assert.throws(()=>a.restaurar());assert.deepEqual(a.exportar(),anterior);
 assert.ok(contextoVista(c.negocio.id,"p4",q,s).invalida);assert.equal(g.permite("ventas.ver"),false);assert.throws(()=>pos.contexto(1,0));assert.throws(()=>a.recuperar(copia));
 a.recuperar(copia,anterior);assert.equal(a.leerEstricto().sucursal,2);assert.deepEqual(a.exportar(),copia);
});

test("guardia comprueba el registro empresarial en cada escritura incluso si antes era propietario",()=>{
 const s=almacen(),c=contextoEmpresa("taqueria-el-comal","p4"),a=almacenEmpresa(c,s),g=guardiaOperacion(c.negocio.id,"p4",new URLSearchParams(),s);
 let operaciones=0;const repo=limitarRepositorio({cambiar(){operaciones++;},crear(){operaciones++;},restaurar(){operaciones++;}},g,{cambiar:permisoPedido});
 a.guardar({sucursal:1,personal:["propietario"]});const copia=a.exportar();repo.cambiar("A","pendiente","preparando");repo.crear({});assert.equal(operaciones,2);
 s.m.set(c.clave,"{");assert.ok(g.restringida);assert.throws(()=>repo.cambiar("A","pendiente","preparando"));assert.throws(()=>repo.crear({}));assert.throws(()=>repo.restaurar());assert.equal(operaciones,2);
 a.recuperar(copia,a.exportar());repo.restaurar();assert.equal(operaciones,3);
});
