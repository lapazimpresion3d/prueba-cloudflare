import {chromium} from "playwright";import assert from "node:assert/strict";import {readFile} from "node:fs/promises";
const base=process.env.DEMO_URL||"http://127.0.0.1:8787",browser=await chromium.launch();
const id="cafe-mirador",plan="p4",url=base+"/"+id+"/panel?plan="+plan,clave="lapaz:demo:perfil:v1:"+id+":"+plan,empresa="lapaz:empresa:practica:v1:"+id+":"+plan;
const archivo=(c)=>({name:"copia.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(c))});
try{for(const width of [390,1280]){
 const ctx=await browser.newContext({viewport:{width,height:900},acceptDownloads:true}),page=await ctx.newPage();page.on("dialog",d=>d.accept());
 try{
  await page.goto(url);await page.locator("html[data-panel-persistente=si]").waitFor();
  const menu=async()=>{const n=page.locator("#admin-menu");if(await n.getAttribute("aria-expanded")==="false")await n.click();};
  await menu();await page.locator("#admin-perfil").click();
  const form=page.locator("#form-perfil");await form.locator('[name="nombre"]').fill("Perfil recuperable");await form.locator("button[type=submit]").click();
  const raw=await page.evaluate(k=>sessionStorage.getItem(k),clave);assert.ok(raw);
  await page.evaluate(k=>sessionStorage.setItem(k,"{"),clave);
  await menu();await page.locator("#admin-recuperacion").click();const card=page.locator('[data-recuperacion="perfil"]');
  assert.equal(await card.locator("[data-estado]").getAttribute("data-estado"),"corrupto");
  const input=card.locator('[data-accion="archivo"]'),restaurar=card.locator('[data-accion="restaurar"]'),copia={version:1,clave,contenido:raw};
  await input.setInputFiles(archivo({...copia,clave:clave.replace(":p4",":p3")}));await card.locator("[data-seleccion]").filter({hasText:"no corresponde"}).waitFor();assert.ok(await restaurar.isDisabled());
  await input.setInputFiles(archivo(copia));await card.locator("[data-seleccion]").filter({hasText:"Copia válida"}).waitFor();assert.ok(await restaurar.isDisabled());
  const descarga=page.waitForEvent("download");await card.locator('[data-accion="exportar"]').click();const d=await descarga;assert.equal(JSON.parse(await readFile(await d.path(),"utf8")).contenido,"{");
  await card.locator('[data-accion="conservar"]').check();await restaurar.click();await card.locator("[data-mensaje]").filter({hasText:"Copia restaurada"}).waitFor();
  assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),clave),raw);assert.ok(await restaurar.isDisabled());
  const ancho=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);assert.ok(ancho[0]<=ancho[1]+2,JSON.stringify(ancho));
  // Simular cuota de la pestaña superior: el borrador de un editor dentro de iframe
  // debe aparecer en el siguiente iframe de recuperación, sin alterar el registro guardado.
  await menu();await page.locator("#admin-soporte").click();await page.locator(".demo-panel-marco iframe:not([aria-busy])").waitFor();
  const marco=page.frameLocator(".demo-panel-marco iframe");
  await menu();await page.locator("#admin-perfil").click();await marco.locator("#form-perfil").waitFor();
  await page.evaluate(k=>{const original=Storage.prototype.setItem;window.__restaurarCuota=()=>{Storage.prototype.setItem=original;};Storage.prototype.setItem=function(key,value){if(key===k)throw new DOMException("cuota de prueba","QuotaExceededError");return original.call(this,key,value);};},clave);
  await marco.locator('#form-perfil [name="nombre"]').fill("Borrador temporal de prueba");await marco.locator('#form-perfil button[type="submit"]').click();await marco.locator("#aviso-perfil").filter({hasText:"en memoria"}).waitFor();
  await page.evaluate(()=>window.__restaurarCuota());assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),clave),raw);
  await menu();await page.locator("#admin-recuperacion").click();
  const temporal=marco.locator('[data-recuperacion="perfil"]');await temporal.locator('[data-borrador="volatil"]').waitFor();
  const archivoTemporal=page.waitForEvent("download");await temporal.locator('[data-accion="borrador"]').click();const dt=await archivoTemporal;assert.match(JSON.parse(await readFile(await dt.path(),"utf8")).contenido,/Borrador temporal de prueba/);
  await temporal.locator('[data-accion="descartar"]').click();await temporal.locator('[data-borrador="ninguno"]').waitFor();assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),clave),raw);
  // La configuración corrupta no concede acceso a otros módulos; recuperación sí está disponible.
  await page.evaluate(k=>localStorage.setItem(k,"{"),empresa);await page.goto(url);await page.locator("html[data-demo-lista=si]").waitFor();assert.ok(await page.locator("#recuperacion-contexto").isVisible());assert.ok(await page.locator("#admin-pos").isHidden());
  const emp=page.locator('[data-recuperacion="empresa"]');assert.equal(await emp.locator("[data-estado]").getAttribute("data-estado"),"corrupto");
  await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({sucursal:1,personal:["propietario","cajero"]})),empresa);
  await page.goto(url+"&rolVista=1&empleado=1&sucursal=1");await page.locator("html[data-demo-lista=si]").waitFor();assert.ok(await page.locator("#admin-recuperacion").isHidden());assert.ok(await page.locator("#recuperacion-contexto").isHidden());
  console.log("OK recuperación",width);
 }finally{await ctx.close();}
}}finally{await browser.close();}
