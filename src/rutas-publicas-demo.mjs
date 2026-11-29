import {contextoRuta} from "../public/demostraciones/contexto-ruta.mjs";
export function destinoDemo(url){
 const c=contextoRuta(url);if(!c)return null;
 const ruta=c.admin?"/demostraciones/":c.id==="bahia-tours"?"/demostraciones/turismo/":"/demostraciones/negocio/";
 const q=new URLSearchParams({negocio:c.id,plan:c.plan});if(c.admin)q.set("vista","administracion");
 for(const [k,v] of c.params)if(!["negocio","plan","vista"].includes(k))q.append(k,v);
 return ruta+"?"+q;
}
