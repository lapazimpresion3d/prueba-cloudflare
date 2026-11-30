import {incidenteSeguro} from "./diagnostico-plataforma.mjs";
import {ErrorSolicitud} from "./seguridad.mjs";
// Worker candidato separado: exclusivamente demos, sin bases ni secretos de producción.
import {destinoDemo,documentoTecnicoPermitido} from "./rutas-publicas-demo.mjs";
import {atenderDemo} from "./demostraciones.mjs";
const json=(d,status=200)=>Response.json(d,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
function proteger(res){const h=new Headers(res.headers);h.set("X-Content-Type-Options","nosniff");h.set("Referrer-Policy","no-referrer");h.set("X-Frame-Options","SAMEORIGIN");h.set("Content-Security-Policy","frame-ancestors 'self'; object-src 'none'; base-uri 'self'");h.set("Permissions-Policy","camera=(), microphone=(), geolocation=()");return new Response(res.body,{status:res.status,statusText:res.statusText,headers:h});}
export default {async fetch(request,env){
 const url=new URL(request.url),p=url.pathname;
 // Los recursos públicos tienen nombres ASCII canónicos; no delegar normalización a ASSETS.
 if(!/^\/[a-zA-Z0-9_./-]*$/.test(p)||p.includes("//")||p.split("/").some(s=>s==="."||s===".."))return json({error:"Ruta no disponible"},404);
 if(request.method==="GET"||request.method==="HEAD"){
  if(p==="/")return Response.redirect(new URL("/demostraciones/ejemplos/",url),302);
  const destino=destinoDemo(url);if(destino){
   const recurso=new URL(destino,url);
   return proteger(await env.ASSETS.fetch(new Request(recurso,request)));
  }
 }
 if(p.startsWith("/api/demo/")){if(["negocio","plan"].some(k=>url.searchParams.getAll(k).length>1))return json({error:"Contexto de demostración ambiguo."},400);try{return await atenderDemo(request,{},url,json)??json({error:"Ruta no disponible"},404);}catch(e){if(e instanceof ErrorSolicitud)return json({error:e.message},e.status);const incidente=incidenteSeguro("api_demo");console.error(JSON.stringify(incidente));return json({error:"Error interno de API.",incidente:incidente.id},500);}}
 if((request.method==="GET"||request.method==="HEAD")&&((p==="/demostraciones/administrador-central/gestion.mjs"||/^\/demostraciones\/(?:[a-z0-9_-]+\/)*(?:[a-z0-9_-]+(?:\.(?:html|mjs|css|webp|png|svg|jpg|jpeg|ico|woff2))?)?$/i.test(p)&&!p.toLowerCase().startsWith("/demostraciones/administrador-central"))||/^\/imagenes\/[a-z0-9_-]+\.webp$/i.test(p)))return documentoTecnicoPermitido(url)?proteger(await env.ASSETS.fetch(request)):json({error:"Ruta no disponible"},404);
 return json({error:"Ruta no disponible"},404);
}};
