import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdir,writeFile} from "node:fs/promises";
import {establecimientos} from "../public/demostraciones/establecimientos.mjs";
import {planesRepresentativos,enlacesPublicosDemo} from "../public/demostraciones/presentaciones.mjs";
const base=process.env.DEMO_URL||"http://127.0.0.1:8787",browser=await chromium.launch(),resultados=[],errores=[];
await mkdir("evidencia-visual",{recursive:true});
try{for(const e of establecimientos){
 const ctx=await browser.newContext({viewport:{width:390,height:844}});try{const page=await ctx.newPage();
 for(const [tipo,path] of Object.entries(enlacesPublicosDemo(e.id,planesRepresentativos[e.id]))){
  try{await page.goto(new URL(path,base).href);await page.locator(tipo==="administracion"?"html[data-demo-lista=si]":e.id==="bahia-tours"?"#catalogo .tour":"#pagina").first().waitFor();
  const selector=tipo==="administracion"?"#admin-menu":e.id==="bahia-tours"?"#panel-arriba":"#administracion-arriba";
  const ratio=await page.locator(selector).evaluate(n=>{const s=getComputedStyle(n),rgb=x=>x.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number),l=x=>rgb(x).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0),a=l(s.color),b=l(s.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);});
  assert.ok(ratio>=4.5,"Contraste de acción principal "+ratio);
  await page.addStyleTag({content:"html{font-size:200%!important}"});
  const ampliacion=await page.evaluate(()=>({ancho:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth,tamano:getComputedStyle(document.documentElement).fontSize}));
  resultados.push({id:e.id,tipo,contraste:ratio,ampliacion,desborda:ampliacion.ancho>ampliacion.viewport+2});
  assert.ok(await page.locator(selector).isVisible(),"Acción principal no visible al ampliar");
  }catch(err){errores.push({id:e.id,tipo,error:err.message});}
 }
 }finally{await ctx.close();}
}}finally{await browser.close();await writeFile("evidencia-visual/contraste-ampliacion.json",JSON.stringify({alcance:"Contraste de controles principales con fondo sólido; ampliación de raíz CSS indicativa, no auditoría WCAG completa",resultados,errores},null,2));}
console.log(JSON.stringify({resultados,errores}));assert.deepEqual(errores,[]);
