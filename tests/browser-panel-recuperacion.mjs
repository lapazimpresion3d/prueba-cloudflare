import {chromium} from "playwright";import assert from "node:assert/strict";
const base=process.env.DEMO_URL||"http://127.0.0.1:8787",browser=await chromium.launch();
try{for(const width of [390,1280]){
 const ctx=await browser.newContext({viewport:{width,height:844}}),page=await ctx.newPage(),ruta=base+"/cafe-mirador/panel?plan=p4";
 const menu=async()=>{const n=page.locator("#admin-menu");if(await n.isVisible()&&await n.getAttribute("aria-expanded")==="false")await n.click();};
 const abrir=async id=>{await menu();await page.locator("#"+id).click();};
 const box=page.locator(".demo-panel-marco"),estado=box.locator(".demo-panel-estado"),marco=page.frameLocator(".demo-panel-marco iframe");
 const listo=()=>box.locator("iframe:not([aria-busy])").waitFor();
 const soporte=/\/demostraciones\/soporte\/app\.mjs(?:\?|$)/;
 try{
  await page.goto(ruta);await page.locator("html[data-panel-persistente=si]").waitFor();await page.evaluate(()=>window.__panelPrueba=1);
  await page.route(soporte,r=>r.abort());await abrir("admin-soporte");await estado.getByRole("button",{name:"Reintentar",exact:true}).waitFor();assert.equal(await box.locator("iframe").count(),0);
  assert.equal(await page.evaluate(()=>window.__panelPrueba),1);await page.unroute(soporte);
  await estado.getByRole("button",{name:"Reintentar",exact:true}).click();await listo();await marco.locator("#contenido").waitFor();
  // Una navegación cancelada no puede reemplazar la siguiente sección.
  let liberar,retenida;const espera=new Promise(r=>liberar=r),llegada=new Promise(r=>retenida=r);
  const suscripcion=/\/demostraciones\/suscripcion\/app\.mjs(?:\?|$)/;
  await page.route(suscripcion,async r=>{retenida();await espera;try{await r.continue();}catch{}});
  await abrir("admin-suscripcion");await llegada;await estado.getByRole("button",{name:"Cancelar carga"}).click();
  assert.equal(await box.locator("iframe").count(),0);await estado.getByRole("button",{name:"Volver a la última sección"}).click();await listo();await marco.locator("#contenido").waitFor();
  liberar();await page.unroute(suscripcion);assert.match(page.url(),/\/soporte\?/);
  // Desconexión simulada del navegador: la reconexión no hace un POST ni reabre por sí sola.
  let posts=0;page.on("request",r=>{if(r.method()!=="GET"&&r.method()!=="HEAD")posts++;});
  await ctx.setOffline(true);await abrir("admin-suscripcion");await estado.getByText("Sin conexión: no se inició la carga.").waitFor();assert.ok(await estado.getByRole("button",{name:"Reintentar",exact:true}).isDisabled());
  await ctx.setOffline(false);await estado.getByRole("button",{name:"Reintentar",exact:true}).waitFor();await page.waitForFunction(()=>!document.querySelector(".demo-panel-estado button").disabled);
  assert.equal(await box.locator("iframe").count(),0);await estado.getByRole("button",{name:"Reintentar",exact:true}).click();await listo();assert.equal(posts,0);
  // Una respuesta que redirige a otro ámbito no se acepta aunque sea del mismo origen.
  await page.route(/\/cafe-mirador\/panel\/soporte\?/,r=>r.fulfill({status:302,headers:{location:base+"/mundo-mascotas/panel/soporte?plan=p4"}}));
  await abrir("admin-soporte");await estado.getByText("La respuesta no corresponde a la sección y contexto solicitados.").waitFor();assert.equal(await box.locator("iframe").count(),0);
  assert.equal(await page.evaluate(()=>window.__panelPrueba),1);await page.unroute(/\/cafe-mirador\/panel\/soporte\?/);
  await estado.getByRole("button",{name:"Volver a la última sección"}).click();await listo();assert.match(page.url(),/\/suscripcion\?/);
  console.log("OK recuperación de marco",width);
 }finally{await ctx.close();}
}}finally{await browser.close();}
