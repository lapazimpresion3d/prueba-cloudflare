import {idInternoDemo,idPublicoDemo,planesRepresentativos} from "./presentaciones.mjs";
// Tabla cerrada: los alias nunca se convierten en rutas de archivos arbitrarias.
export const modulosAmigables=Object.freeze({
 "reservaciones-turisticas":["pasajeros"],"reservaciones":["reservaciones","empresa"],"citas":["citas","agenda"],"comandas":["cocina","mesas"],"cocina":["cocina"],
 "economia-turismo":["economia-turismo"],"rentabilidad-turismo":["rentabilidad-turismo"],"abordaje":["abordaje"],"calendario":["calendario"],"salidas":["salidas"],"experiencias":["experiencias"],"suscripcion":["suscripcion"],"soporte":["soporte"],"auditoria":["auditoria"],"alertas":["alertas"],"reportes":["reportes"],"clientes":["clientes"],"fidelizacion":["fidelizacion"],"cotizaciones":["cotizaciones"],"pos":["pos"],"caja":["caja"],"compras":["compras"],"recetas":["recetas"],"inventario":["inventario"],"almacen":["almacen"],"comprobantes":["comprobantes"],"pedidos":["pedidos"],"cuentas":["cuentas"],"terminales":["terminales"]
});
export function contextoRuta(url){
 const u=new URL(url,"https://demo.invalid"),m=/^\/([a-z0-9-]+)(?:(\/panel)(?:\/([a-z0-9-]+))?|\/(citas|reservar-mesa))?\/?$/.exec(u.pathname);
 if(!m||u.username||u.password)return null;
 const id=idInternoDemo(m[1]);if(!id)return null;
 const q=u.searchParams;
 if(["plan","negocio","vista","seccion","rolVista","empleado","sucursal"].some(k=>q.getAll(k).length>1))return null;
 const plan=q.get("plan")??planesRepresentativos[id],admin=!!m[2],slug=m[3]??null;
 const cliente=m[4]??null;
 const modulo=cliente?[cliente==="citas"?"citas":"reservaciones"]:slug?(slug==="reservaciones"&&id==="bahia-tours"?["pasajeros"]:Object.hasOwn(modulosAmigables,slug)?modulosAmigables[slug]:null):null;
 if(slug&&!modulo)return null;
 if(!/^p[1-4]$/.test(plan)||q.has("negocio")&&q.get("negocio")!==id||q.has("vista")&&q.get("vista")!==(modulo?modulo[1]:admin?"administracion":"negocio"))return null;
 if(q.has("seccion")&&(!admin||modulo||!["productos","personal","perfil","recuperacion"].includes(q.get("seccion"))||q.get("seccion")==="recuperacion"&&q.has("rolVista")))return null;
 if(q.has("rolVista")&&q.get("rolVista")!=="1")return null;
 const params=new URLSearchParams(q);params.set("negocio",id);params.set("plan",plan);if(modulo){if(modulo[1])params.set("vista",modulo[1]);else params.delete("vista");}else if(admin)params.set("vista","administracion");else params.delete("vista");
 return {id,plan,admin,params,modulo:modulo?.[0]??null};
}
export function parametrosDemo(url=location.href){const u=new URL(url,"https://demo.invalid");return contextoRuta(u)?.params??new URLSearchParams(u.search);}

export function rutaModuloDemo(url=location.href){const u=new URL(url,"https://demo.invalid");return contextoRuta(u)?.modulo??u.pathname.split("/").filter(Boolean).filter(x=>x!=="index.html").at(-1);}
export function urlAdminAmigable(url,origen="https://demo.invalid"){
 const u=new URL(url,origen);if(u.origin!==origen)return url;
 const c=contextoRuta(u);if(c)return u.pathname+u.search+u.hash;
 const q=u.searchParams,id=q.get("negocio"),plan=q.get("plan"),publico=idPublicoDemo(id);
 if(!publico||!/^p[1-4]$/.test(plan)||q.getAll("negocio").length!==1||q.getAll("plan").length!==1)return url;
 const ruta=u.pathname.replace(/\/index\.html$/,"/").replace(/\/$/,""),vista=q.get("vista");
 let slug=null;
 if(ruta==="/demostraciones"&&vista==="administracion")slug="";
 else if(ruta.startsWith("/demostraciones/")){
 const modulo=ruta.split("/").at(-1);
 slug=Object.keys(modulosAmigables).find(k=>modulosAmigables[k][0]===modulo&&(modulosAmigables[k][1]??null)===vista);
 if(slug==="reservaciones-turisticas"&&id==="bahia-tours")slug="reservaciones";
 }
 if(slug==null)return url;
 q.delete("negocio");q.delete("vista");return "/"+publico+"/panel"+(slug?"/"+slug:"")+"?"+q+u.hash;
}

export function urlClienteAmigable(url,origen="https://demo.invalid"){
 const u=new URL(url,origen),q=u.searchParams;if(u.origin!==origen)return url;
 const ruta=u.pathname.replace(/\/index\.html$/,"/").replace(/\/$/,""),id=q.get("negocio"),plan=q.get("plan"),publico=idPublicoDemo(id);
 if(!publico||!/^p[1-4]$/.test(plan)||q.getAll("negocio").length!==1||q.getAll("plan").length!==1||q.has("vista"))return url;
 const slug=ruta==="/demostraciones/citas"?"citas":ruta==="/demostraciones/reservaciones"?"reservar-mesa":null;
 if(!slug)return url;q.delete("negocio");return "/"+publico+"/"+slug+"?"+q+u.hash;
}
