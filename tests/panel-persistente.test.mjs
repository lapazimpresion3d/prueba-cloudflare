import test from "node:test";import assert from "node:assert/strict";import {destinoPersistente,mismaNavegacionPanel} from "../public/demostraciones/panel-persistente.mjs";import {enlacesAdmin} from "../public/demostraciones/navegacion-admin.mjs";import {establecimientos} from "../public/demostraciones/establecimientos.mjs";import {planes} from "../public/demostraciones/config.mjs";
const base="https://demo.invalid";test("rutas persistentes autorizadas por giro y paquete",()=>{for(const e of establecimientos)for(const p of planes)for(const [key,url] of Object.entries(enlacesAdmin(e.id,p.id)))assert.equal(destinoPersistente(url,base,e.id,p.id)?.key,key);});
test("no admite origen externo, otro negocio, paquete ni vista de cliente",()=>{for(const url of ["https://externo.invalid/demostraciones/soporte/?negocio=bahia-tours&plan=p1","/demostraciones/soporte/?negocio=cafe-mirador&plan=p1","/demostraciones/soporte/?negocio=bahia-tours&plan=p4","/demostraciones/salidas/?negocio=bahia-tours&plan=p1","/demostraciones/turismo/?negocio=bahia-tours&plan=p1"])assert.equal(destinoPersistente(url,base,"bahia-tours","p1"),null);});

test("rechaza parámetros ambiguos",()=>{for(const q of ["negocio=bahia-tours&negocio=cafe-mirador&plan=p3","negocio=bahia-tours&plan=p3&plan=p4","negocio=bahia-tours&plan=p3&vista=agenda&vista=empresa"])assert.equal(destinoPersistente("/demostraciones/soporte/?"+q,base,"bahia-tours","p3"),null);});

test("respuesta de marco conserva módulo, parámetros, giro, plan y actor en las 24 combinaciones",()=>{
 for(const e of establecimientos)for(const p of planes)for(const [key,url] of Object.entries(enlacesAdmin(e.id,p.id))){
 const u=new URL(url,base);assert.ok(mismaNavegacionPanel(u.href,u.href,base,e.id,p.id));
 const otra=new URL(u);otra.searchParams.set("plan",p.id==="p1"?"p4":"p1");assert.equal(mismaNavegacionPanel(u.href,otra.href,base,e.id,p.id),false);
 const rol=new URL(u);rol.searchParams.set("rolVista","1");rol.searchParams.set("empleado","1");assert.equal(mismaNavegacionPanel(u.href,rol.href,base,e.id,p.id),false);
 const home=new URL(enlacesAdmin(e.id,p.id)["admin-resumen"],base);if(key!=="admin-resumen")assert.equal(mismaNavegacionPanel(u.href,home.href,base,e.id,p.id),false);
 }
});
test("documentos técnicos no aceptan vista contradictoria, sección extra ni rol inválido",()=>{for(const q of ["vista=empresa","seccion=perfil","rolVista=0","rolVista=1&rolVista=1"])assert.equal(destinoPersistente("/demostraciones/soporte/?negocio=cafe-mirador&plan=p4&"+q,base,"cafe-mirador","p4"),null);});
