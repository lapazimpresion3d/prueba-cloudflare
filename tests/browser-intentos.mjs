import {chromium} from "playwright";import assert from "node:assert/strict";
const base=process.env.DEMO_URL||"http://127.0.0.1:8787",browser=await chromium.launch();
try{const ctx=await browser.newContext({viewport:{width:390,height:844}}),page=await ctx.newPage(),key="lapaz:soporte:practica:v1:cafe-mirador:p1";try{
 const url=base+"/cafe-mirador/panel/soporte?plan=p1";
 await page.goto(url);await page.locator("html[data-modulo-estado=listo]").waitFor();await page.locator("#nueva summary").click();
 await page.locator('[name="titulo"]').fill("Operación interrumpida");await page.locator('[name="categoria"]').selectOption("ayuda");await page.locator('[name="modulo"]').selectOption({label:"General"});await page.locator('[name="impacto"]').selectOption("bajo");await page.locator('[name="descripcion"]').fill("Solicitud ficticia de prueba.");
 await page.evaluate(k=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){original.call(this,key,value);if(key===k)throw new Error("Respuesta perdida");};},key);
 await page.getByRole("button",{name:"Registrar solicitud"}).click();await page.locator("[data-intento-local]").waitFor();assert.equal(await page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)).solicitudes.length,key),5);
 await page.reload();await page.locator("html[data-modulo-estado=listo]").waitFor();await page.getByRole("button",{name:"Reintentar operación local"}).click();await page.locator("#lista summary").filter({hasText:"Operación interrumpida"}).waitFor();
 assert.equal(await page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)).solicitudes.length,key),5);assert.equal(await page.evaluate(k=>sessionStorage.getItem(k+":intento-local"),key),null);assert.ok(await page.locator("[data-intento-local]").isHidden());console.log("OK intento local tras pérdida de confirmación y recarga");
}finally{await ctx.close();}}finally{await browser.close();}
