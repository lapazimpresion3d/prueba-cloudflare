// Prueba HTTP del Worker Wrangler local; no se conecta a los dominios publicados.
import {request} from "playwright";import assert from "node:assert/strict";import {mkdir,writeFile} from "node:fs/promises";
import {matrizCompleta} from "../public/demostraciones/matriz-funcional.mjs";import {urlAdminAmigable} from "../public/demostraciones/contexto-ruta.mjs";
const base=process.env.DEMO_URL||"http://127.0.0.1:8787",u=new URL(base);assert.ok(["127.0.0.1","localhost","[::1]"].includes(u.hostname),"Solo Worker local");
const ctx=await request.newContext({baseURL:base,maxRedirects:0}),resultados=[],errores=[],flags=["persistenciaConfigurada","perfilConfigurado","pedidosConfigurados","citasConfiguradas","reservacionesConfiguradas","cuentasConfiguradas","pagosMultiplesConfigurados","terminalesConfiguradas"];
await mkdir("evidencia-visual",{recursive:true});
async function documento(path,method){const r=await ctx.fetch(path,{method});try{assert.equal(r.status(),200,path);const h=r.headers();assert.equal(h["x-frame-options"],"SAMEORIGIN");assert.equal(h["x-content-type-options"],"nosniff");assert.equal(h["referrer-policy"],"no-referrer");assert.match(h["content-security-policy"],/frame-ancestors 'self'/);assert.equal(h.location,undefined);assert.match(h["content-type"],/text\/html/);if(method==="HEAD")assert.equal((await r.body()).length,0);}finally{await r.dispose();}}
try{for(const f of matrizCompleta()){const caso={id:f.id,plan:f.plan,entradas:0,herramientas:0,api:false};resultados.push(caso);try{
 const q=new URLSearchParams({negocio:f.id,plan:f.plan}),r=await ctx.get("/api/demo/contexto?"+q);try{assert.equal(r.status(),200);assert.equal(r.headers()["set-cookie"],undefined);const v=await r.json();assert.equal(v.establecimiento.id,f.id);assert.equal(v.plan.id,f.plan);assert.equal(v.modo,"demo-ficticia");assert.deepEqual(v.capacidades.filter(x=>x.estadoEfectivo==="disponible").map(x=>x.id),f.disponibles);for(const k of flags)assert.equal(v[k],false,k);caso.api=true;}finally{await r.dispose();}
 for(const path of Object.values(f.enlaces)){await documento(path,"GET");await documento(path,"HEAD");caso.entradas++;}
 for(const path of Object.values(f.rutas)){await documento(urlAdminAmigable(path),"HEAD");caso.herramientas++;}
 console.log("OK regresión HTTP",f.id,f.plan,caso.herramientas);
 }catch(e){errores.push({id:f.id,plan:f.plan,error:e.message});}}
}finally{await ctx.dispose();await writeFile("evidencia-visual/regresion-final-http.json",JSON.stringify({alcance:"Worker Wrangler local, sin producción ni D1/R2 remotos",resultados,errores},null,2));}
assert.deepEqual(errores,[]);assert.equal(resultados.length,24);assert.equal(resultados.reduce((n,x)=>n+x.entradas,0),48);assert.equal(resultados.filter(x=>x.api).length,24);
