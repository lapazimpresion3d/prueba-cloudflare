import {urlAdminAmigable,contextoRuta} from "../public/demostraciones/contexto-ruta.mjs";
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {establecimientos} from "../public/demostraciones/establecimientos.mjs";
import {planes} from "../public/demostraciones/config.mjs";
import {enlacesAdmin} from "../public/demostraciones/navegacion-admin.mjs";
const base=process.env.DEMO_URL||"http://127.0.0.1:8787";
const browser=await chromium.launch({headless:true});
const listo=async page=>{await page.locator("html[data-modulo-estado=listo]").waitFor();assert.ok(await page.locator(".admin-sidebar").isVisible());assert.ok(await page.locator("main").isVisible());assert.ok(!(await page.locator("#arranque-modulo").isVisible()));};
const menu=async(page,id)=>{const n=page.locator(id);if(await n.isVisible()&&await n.getAttribute("aria-expanded")==="false")await n.click();};
const abrir=async(page,url)=>{await page.goto(new URL(url,base).href,{waitUntil:"commit"});};
const esperarInicio=async page=>{await page.locator("html[data-demo-lista=si]").waitFor();assert.ok(await page.locator("#cabecera-admin").isVisible());assert.ok(await page.locator("#admin-inicio").isVisible());};
const errores=[];
try{
 // Retener el módulo solicitado, no un retardo artificial de la interfaz.
 const ctx=await browser.newContext({viewport:{width:1280,height:900}});
 try{
  const page=await ctx.newPage();
  for(const [url,patron,loader,ready] of [
   ["/cafe-mirador/panel?plan=p1",/\/demostraciones\/app\.mjs(?:\?|$)/,"#arranque-panel",esperarInicio],
   ["/demostraciones/soporte/?negocio=cafe-mirador&plan=p1",/\/demostraciones\/soporte\/app\.mjs(?:\?|$)/,"#arranque-modulo",listo]
  ]){
   let liberar;const espera=new Promise(r=>{liberar=r;});
   await page.route(patron,async route=>{await espera;await route.continue();});
   try{await abrir(page,url);if(loader==="#arranque-modulo"){await page.locator("html[data-modulo-estado=navegando]").waitFor();assert.ok(await page.locator(".admin-sidebar").isVisible());assert.ok(await page.locator("body>header").isVisible());assert.ok(!(await page.locator("main").isVisible()));assert.ok(!(await page.locator(loader).isVisible()));}
    else{await page.locator(loader).waitFor({state:"attached"});assert.ok(!(await page.locator(loader).isVisible()));assert.ok(!(await page.locator("#introduccion").isVisible()));}
   }finally{liberar();}
   await ready(page);await page.unroute(patron);
  }
  const fallo=/\/demostraciones\/soporte\/app\.mjs(?:\?|$)/;
  await page.route(fallo,route=>route.abort());
  await abrir(page,"/demostraciones/soporte/?negocio=cafe-mirador&plan=p1");
  await page.locator("html[data-modulo-estado=error]").waitFor();
  assert.ok(await page.locator("#arranque-modulo [role=alert]").isVisible());
  assert.ok(await page.locator("#arranque-modulo a").isVisible());
  assert.ok(!(await page.locator("main").isVisible()));
  await page.unroute(fallo);
  await page.getByRole("button",{name:"Reintentar",exact:true}).click();await listo(page);
  console.log("OK arranque retenido, fallo y recuperación");
 }finally{await ctx.close();}
 // Navegación real entre inicio, soporte y suscripción: 24 combinaciones en dos tamaños.
 for(const viewport of [{width:1280,height:900},{width:390,height:844}])for(const e of establecimientos)for(const p of planes){
  const ctx=await browser.newContext({viewport}),page=await ctx.newPage(),errs=[];
  page.on("pageerror",err=>errs.push(err.message));page.on("console",msg=>{if(msg.type()==="error"&&/Inicio de (demostración|módulo):/.test(msg.text()))errs.push(msg.text());});
  page.on("response",res=>{if(res.status()>=400&&/\.(?:mjs|css)(?:\?|$)/.test(res.url()))errs.push(res.status()+" "+res.url());});
  try{
   await abrir(page,"/"+e.id+"/panel?plan="+p.id);await esperarInicio(page);await menu(page,"#admin-menu");
   if(e.id==="bahia-tours"){const grupos=await page.locator("#admin-nav .admin-grupo:not([hidden]) h2").allTextContents();assert.ok(grupos.includes("Experiencias y reservaciones"));assert.equal(grupos.includes("Productos y abastecimiento"),false);assert.equal(grupos.includes("Finanzas"),["p3","p4"].includes(p.id));}
   await page.locator("html[data-panel-persistente=si]").waitFor();
   const lateral=await page.locator("#cabecera-admin").elementHandle();await page.evaluate(()=>window.__pruebaPersistencia=1);
   await page.locator("#admin-soporte").click();
   const marco=page.frameLocator(".demo-panel-marco iframe");
   await page.locator(".demo-panel-marco iframe:not([aria-busy])").waitFor();
   assert.ok(await lateral.isVisible());assert.equal(await page.evaluate(()=>window.__pruebaPersistencia),1);
   if(viewport.width<780)assert.equal(await page.locator("#admin-menu").getAttribute("aria-expanded"),"false");
   assert.equal(await page.locator(".demo-panel-marco").getAttribute("aria-busy"),null);
   assert.ok(await marco.locator("#contenido").isVisible());assert.ok((await marco.locator("#contexto").textContent()).includes(e.nombre));
   assert.equal(await page.locator("#admin-nav [aria-current=page]").count(),1);
   await menu(page,"#admin-menu");await page.locator("#admin-suscripcion").click();await page.locator(".demo-panel-marco iframe:not([aria-busy])").waitFor();
   assert.ok(await marco.locator("#contenido").isVisible());
   const q=new URL(page.url()).searchParams;assert.equal(q.has("negocio"),false);assert.equal(q.get("plan"),p.id);assert.ok(await lateral.isVisible());
   await page.goBack();await page.locator(".demo-panel-marco iframe:not([aria-busy])").waitFor();assert.ok(new URL(page.url()).pathname.endsWith("/soporte"));
   await page.goForward();await page.locator(".demo-panel-marco iframe:not([aria-busy])").waitFor();assert.ok(new URL(page.url()).pathname.endsWith("/suscripcion"));
   await menu(page,"#admin-menu");await page.locator("#admin-resumen").click();await page.locator(".demo-panel-marco iframe:not([aria-busy])").waitFor();assert.ok(await marco.locator("#admin-inicio").isVisible());assert.equal(await page.evaluate(()=>window.__pruebaPersistencia),1);
   assert.deepEqual(errs,[]);console.log("OK navegación",viewport.width,e.id,p.id);
  }catch(err){errores.push(viewport.width+" "+e.id+" "+p.id+": "+err.message+" | "+errs.join(" | "));}finally{await ctx.close();}
 }

 // Operaciones ficticias dentro del marco persistente: formulario, almacenamiento,
 // archivos descargados y documento imprimible en pestaña separada.
 for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
  const ctx=await browser.newContext({viewport,acceptDownloads:true}),page=await ctx.newPage();
  try{
   await abrir(page,"/bahia-tours?plan=p4");
   await page.locator("#catalogo .tour").first().waitFor();
   await page.locator("#form button[type=submit],#form button:not([type])").first().click();
   await page.locator("#registros article").first().waitFor();
   await page.locator("#panel-arriba").click();await esperarInicio(page);
   await page.locator("html[data-panel-persistente=si]").waitFor();
   await page.evaluate(()=>window.__operacionesPersistentes=1);
   const marco=page.frameLocator(".demo-panel-marco iframe");
   const ir=async id=>{await menu(page,"#admin-menu");await page.locator("#"+id).click();await page.locator(".demo-panel-marco iframe:not([aria-busy])").waitFor();};
   await ir("admin-soporte");await marco.locator("#nueva summary").click();
   await marco.locator('[name="titulo"]').fill("Prueba persistente de formulario");
   await marco.locator('[name="categoria"]').selectOption("ayuda");
   await marco.locator('[name="modulo"]').selectOption({label:"General"});
   await marco.locator('[name="impacto"]').selectOption("bajo");
   await marco.locator('[name="descripcion"]').fill("Solicitud ficticia de prueba automatizada.");
   await marco.getByRole("button",{name:"Registrar solicitud"}).click();
   await marco.locator("#lista summary").filter({hasText:"Prueba persistente de formulario"}).waitFor();
   await ir("admin-calendario");await marco.locator("#proveedor").selectOption("apple");
   await marco.locator("#conectar").click();await marco.locator("#sync").click();
   assert.match(await marco.locator("#estado").textContent(),/Apple Calendar.*Conectado/);
   const archivo=page.waitForEvent("download");await marco.locator("#exportar-ics").click();
   const ics=await archivo;assert.match(ics.suggestedFilename(),/\.ics$/);assert.equal(await ics.failure(),null);
   await ir("admin-turismo");const boleto=page.waitForEvent("download");
   await marco.getByRole("button",{name:"Boleto grupal QR"}).first().click();
   const html=await boleto;assert.match(html.suggestedFilename(),/-grupo\.html$/);assert.equal(await html.failure(),null);
   const popup=page.waitForEvent("popup");await marco.getByRole("button",{name:"Abrir comprobante para imprimir"}).first().click();
   const comprobante=await popup;await comprobante.waitForLoadState("domcontentloaded");assert.match(await comprobante.locator("body").innerText(),/Bahía Tours/i);await comprobante.close();
   await ir("admin-soporte");await marco.locator("#lista summary").filter({hasText:"Prueba persistente de formulario"}).waitFor();
   assert.equal(await page.evaluate(()=>window.__operacionesPersistentes),1);
   console.log("OK operaciones persistentes",viewport.width);
  }catch(err){errores.push("Operaciones persistentes "+viewport.width+": "+err.message);}finally{await ctx.close();}
 }

 // Una sola pestaña recorre paquetes y negocios: no se limpia el almacenamiento.
 for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
  const ctx=await browser.newContext({viewport}),page=await ctx.newPage();
  try{
   for(const e of establecimientos)for(const p of planes){
    await abrir(page,"/"+e.id+"/panel?plan="+p.id+"&seccion=perfil");await page.locator("html[data-demo-lista=si]").waitFor();
    const nombre=page.locator('#form-perfil [name="nombre"]');await nombre.waitFor();
    assert.equal(await nombre.inputValue(),e.nombre);
    await nombre.fill(e.nombre+" "+p.id);
    await page.locator("#form-perfil").evaluate(f=>f.requestSubmit());
    await page.waitForFunction(({id,plan})=>JSON.parse(sessionStorage.getItem("lapaz:demo:perfil:v1:"+id+":"+plan)||"null")?.perfil?.nombre?.endsWith(" "+plan),{id:e.id,plan:p.id});
   }
   for(const e of establecimientos)for(const p of planes){
    await abrir(page,"/"+e.id+"/panel?plan="+p.id+"&seccion=perfil");await page.locator("html[data-demo-lista=si]").waitFor();
    assert.equal(await page.locator('#form-perfil [name="nombre"]').inputValue(),e.nombre+" "+p.id);
   }
   await abrir(page,"/cafe-mirador/panel?plan=p2&seccion=perfil");await page.locator("html[data-demo-lista=si]").waitFor();
   await page.reload();await page.locator("html[data-demo-lista=si]").waitFor();assert.equal(await page.locator('#form-perfil [name="nombre"]').inputValue(),"Café Mirador p2");
   const otra=await ctx.newPage();await abrir(otra,"/cafe-mirador/panel?plan=p4&seccion=perfil");await otra.locator("html[data-demo-lista=si]").waitFor();assert.equal(await otra.locator('#form-perfil [name="nombre"]').inputValue(),"Café Mirador");await otra.close();
   console.log("OK aislamiento de 24 perfiles y pestaña independiente",viewport.width);
  }catch(err){errores.push("Aislamiento "+viewport.width+": "+err.message);}finally{await ctx.close();}
 }
 // Una visita por ruta administrativa distinta, respetando negocio y plan compatibles.
 const vistos=new Set();
 const ctx2=await browser.newContext({viewport:{width:1280,height:900}});
 try{const page=await ctx2.newPage();
  for(const e of establecimientos)for(const p of planes)for(const url of Object.values(enlacesAdmin(e.id,p.id))){
   const u=new URL(url,base),key=u.pathname+"?vista="+(u.searchParams.get("vista")||"");if(u.pathname==="/demostraciones/"||vistos.has(key))continue;vistos.add(key);
   try{await abrir(page,url);await listo(page);const friendly=urlAdminAmigable(url);await abrir(page,friendly);await listo(page);assert.equal(new URL(page.url()).pathname,new URL(friendly,base).pathname);await page.reload();await listo(page);assert.equal(contextoRuta(page.url()).id,e.id);console.log("OK módulo técnico, amigable y recarga",key);}catch(err){errores.push(key+": "+err.message);}
  }
  // Las rutas de cliente que comparten arranque no adquieren menú administrativo.
  for(const [url,elemento] of [["/demostraciones/citas/?negocio=barberia-elite&plan=p2","#contenido"],["/demostraciones/reservaciones/?negocio=taqueria-el-comal&plan=p4","#contenido"],["/barberia-elite/citas?plan=p2","#contenido"],["/taqueria-el-comal/reservar-mesa?plan=p4","#contenido"]]){
   await abrir(page,url);await page.locator("html[data-modulo-estado=listo]").waitFor();assert.equal(await page.locator(".admin-sidebar").count(),0);assert.ok(await page.locator(elemento).isVisible());
  }
 }finally{await ctx2.close();}
}finally{await browser.close();}
assert.deepEqual(errores,[]);
