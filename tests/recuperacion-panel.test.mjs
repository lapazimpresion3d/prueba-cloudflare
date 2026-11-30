import test from "node:test";import assert from "node:assert/strict";
import {edicionCompartida,hayBorradores,modulosRecuperables,restaurarSeleccion,leerArchivoCopia,LIMITE_ARCHIVO} from "../public/demostraciones/recuperacion-panel.mjs";
import {establecimientos} from "../public/demostraciones/establecimientos.mjs";import {planes} from "../public/demostraciones/config.mjs";
import {admitePedidos} from "../public/demostraciones/pedidos-practica.mjs";import {admiteCitas} from "../public/demostraciones/citas-practica.mjs";
import {perfilPlano} from "../public/demostraciones/perfil-local.mjs";
import {contextoRuta} from "../public/demostraciones/contexto-ruta.mjs";import {destinoPersistente} from "../public/demostraciones/panel-persistente.mjs";
const store=()=>{const m=new Map();return {m,fallo:false,getItem:k=>m.get(k)??null,setItem(k,v){if(this.fallo)throw Error("cuota");m.set(k,v);}};};
test("24 ámbitos y módulos de recuperación según giro y plan; instancias compartidas por ámbito",()=>{
 const s=store(),l=store(),r=new Map();
 for(const e of establecimientos)for(const p of planes){const ed=edicionCompartida(r,s,e.id,p.id);assert.equal(ed,edicionCompartida(r,s,e.id,p.id));const mods=modulosRecuperables({id:e.id,plan:p.id,almacen:s,local:l,...ed}),ids=mods.map(x=>x.clave);assert.equal(ids.includes("catalogo"),e.giro!=="turismo");assert.equal(ids.includes("pedidos"),admitePedidos(e.id,p.id));assert.equal(ids.includes("citas"),admiteCitas(e.id,p.id));assert.ok(ids.includes("perfil")&&ids.includes("empresa"));assert.ok(mods.every(x=>x.repo.diagnostico().estado==="ausente"));}
 assert.equal(r.size,24);
});
test("restauración selectiva exige confirmación y conservación exacta; no toca datos válidos ni otro plan",()=>{
 const s=store(),r=new Map(),id="cafe-mirador",ed=edicionCompartida(r,s,id,"p4"),otro=edicionCompartida(r,s,id,"p3");
 ed.perfiles.guardar(id,{...perfilPlano(ed.perfiles.leer(id)),nombre:"Recuperable"});
 const repo=modulosRecuperables({id,plan:"p4",almacen:s,local:s,...ed}).find(x=>x.clave==="perfil").repo,copia=repo.exportar();
 assert.throws(()=>restaurarSeleccion(repo,copia,{confirmado:true}),/válidos/);
 s.m.set(copia.clave,"{");const original=repo.exportar();
 assert.throws(()=>restaurarSeleccion(repo,copia,{confirmado:true}),/Descarga/);
 assert.throws(()=>restaurarSeleccion(repo,copia,{original,conservado:true}),/Confirma/);
 s.m.set(copia.clave,"[");assert.throws(()=>restaurarSeleccion(repo,copia,{original,conservado:true,confirmado:true}));assert.equal(s.m.get(copia.clave),"[");
 restaurarSeleccion(repo,copia,{original:repo.exportar(),conservado:true,confirmado:true});assert.equal(ed.perfiles.leer(id).nombre,"Recuperable");
 assert.throws(()=>otro.perfiles.validarCopia(id,copia));s.m.delete(copia.clave);
 restaurarSeleccion(repo,copia,{confirmado:true});assert.equal(ed.perfiles.leer(id).nombre,"Recuperable");
});
test("borradores compartidos no se pierden al abrir otra instancia; requieren decisión",()=>{
 const s=store(),r=new Map(),id="cafe-mirador",ed=edicionCompartida(r,s,id,"p4");
 s.fallo=true;assert.equal(ed.perfiles.guardar(id,{...perfilPlano(ed.perfiles.leer(id)),nombre:"Temporal"}),false);
 const mismo=edicionCompartida(r,s,id,"p4");const repo=modulosRecuperables({id,plan:"p4",almacen:s,local:s,...mismo}).find(x=>x.clave==="perfil").repo;
 const copia=repo.exportarBorrador();assert.ok(hayBorradores(r));assert.equal(repo.diagnostico().borrador,"volatil");s.fallo=false;
 assert.throws(()=>restaurarSeleccion(repo,copia,{confirmado:true}),/borrador/);repo.descartarBorrador();assert.equal(hayBorradores(r),false);restaurarSeleccion(repo,copia,{confirmado:true});assert.equal(mismo.perfiles.leer(id).nombre,"Temporal");
});
test("archivos de tamaño limitado, UTF-8 estricto y JSON válido; ruta no disponible como empleado",async()=>{
 assert.deepEqual(await leerArchivoCopia(new Blob(['{"version":1}'])),{version:1});
 await assert.rejects(leerArchivoCopia({size:LIMITE_ARCHIVO+1}));await assert.rejects(leerArchivoCopia(new Blob(["{"])));await assert.rejects(leerArchivoCopia(new Blob([new Uint8Array([255])])));
 const base="https://demo.invalid",u="/cafe-mirador/panel?plan=p4&seccion=recuperacion";
 assert.equal(contextoRuta(base+u).params.get("seccion"),"recuperacion");assert.equal(destinoPersistente(u,base,"cafe-mirador","p4").key,"admin-recuperacion");assert.equal(contextoRuta(base+u+"&rolVista=1&empleado=1"),null);
 assert.equal(destinoPersistente("/demostraciones/?negocio=cafe-mirador&plan=p4&vista=administracion&seccion=recuperacion&rolVista=1",base,"cafe-mirador","p4"),null);
});
