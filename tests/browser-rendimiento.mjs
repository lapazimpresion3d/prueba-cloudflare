import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdir,writeFile} from "node:fs/promises";
import {establecimientos} from "../public/demostraciones/establecimientos.mjs";
import {planesRepresentativos,enlacesPublicosDemo} from "../public/demostraciones/presentaciones.mjs";
const base=process.env.DEMO_URL||"http://127.0.0.1:8787",browser=await chromium.launch({headless:true}),resultados=[],errores=[];
await mkdir("evidencia-visual",{recursive:true});
try{for(const viewport of [{width:1280,height:900},{width:390,height:844}])for(const e of establecimientos){
 const ctx=await browser.newContext({viewport}),page=await ctx.newPage(),plan=planesRepresentativos[e.id],links=enlacesPublicosDemo(e.id,plan);
 try{for(const [tipo,path] of Object.entries(links)){
 const fallos=[],registrar=x=>fallos.push(x.message),respuesta=r=>{if(r.status()>=400&&/\.(mjs|css|webp|svg)(?:\?|$)/.test(r.url()))fallos.push(r.status()+" "+r.url());};
 page.on("pageerror",registrar);page.on("response",respuesta);
 const inicio=performance.now(),res=await page.goto(new URL(path,base).href,{waitUntil:"domcontentloaded"});assert.ok(res?.ok());
 const selector=tipo==="administracion"?"html[data-demo-lista=si]":e.id==="bahia-tours"?"#catalogo .tour":"#pagina";await page.locator(selector).first().waitFor();
 const listo=Math.round(performance.now()-inicio);
 await page.evaluate(()=>document.fonts.ready);
 const d=await page.evaluate(()=>{const n=performance.getEntriesByType("navigation")[0],r=performance.getEntriesByType("resource");return {domMs:Math.round(n.domContentLoadedEventEnd),transferidos:r.reduce((s,x)=>s+x.transferSize,0),decodificados:r.reduce((s,x)=>s+x.decodedBodySize,0),recursos:r.length,scripts:r.filter(x=>/\.mjs(?:\?|$)/.test(x.name)).length,ancho:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth};});
 resultados.push({negocio:e.id,plan,tipo,viewport:viewport.width,listoMs:listo,...d,fallos});
 assert.ok(d.ancho<=d.viewport+2,"Desbordamiento horizontal");assert.deepEqual(fallos,[]);page.off("pageerror",registrar);page.off("response",respuesta);
 }
 }catch(err){errores.push(e.id+" "+viewport.width+": "+err.message);}finally{await ctx.close();}
}}finally{await browser.close();await writeFile("evidencia-visual/rendimiento.json",JSON.stringify({entorno:"Chromium local CI, sin limitación de red/CPU; medición indicativa",resultados,errores},null,2));}
console.log(JSON.stringify({resultados,errores}));assert.deepEqual(errores,[]);
