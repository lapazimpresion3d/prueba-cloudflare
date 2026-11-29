import {admiteCitas} from "../public/demostraciones/citas-practica.mjs";
import {admiteMesas} from "../public/demostraciones/mesas-practica.mjs";
import {enlacesAdmin,rutaAdmin} from "../public/demostraciones/navegacion-admin.mjs";
import {contextoRuta} from "../public/demostraciones/contexto-ruta.mjs";
export function destinoDemo(url){
 const c=contextoRuta(url);if(!c)return null;
 if(c.modulo&&c.admin&&!enlacesAdmin(c.id,c.plan)[rutaAdmin(c.modulo,c.params.get("vista"))])return null;
 if(c.modulo&&!c.admin&&!(c.modulo==="citas"?admiteCitas(c.id,c.plan):c.modulo==="reservaciones"&&admiteMesas(c.id,c.plan)))return null;
 const ruta=c.modulo?"/demostraciones/"+c.modulo+"/":c.admin?"/demostraciones/":c.id==="bahia-tours"?"/demostraciones/turismo/":"/demostraciones/negocio/";
 const q=new URLSearchParams({negocio:c.id,plan:c.plan});if(c.params.has("vista"))q.set("vista",c.params.get("vista"));
 for(const [k,v] of c.params)if(!["negocio","plan","vista"].includes(k))q.append(k,v);
 return ruta+"?"+q;
}
