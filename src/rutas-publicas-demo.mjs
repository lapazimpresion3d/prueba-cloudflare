import {admiteCitas} from "../public/demostraciones/citas-practica.mjs";
import {admiteMesas} from "../public/demostraciones/mesas-practica.mjs";
import {enlacesAdmin,rutaAdmin} from "../public/demostraciones/navegacion-admin.mjs";
import {contextoRuta,modulosAmigables} from "../public/demostraciones/contexto-ruta.mjs";
export function destinoDemo(url){
 const c=contextoRuta(url);if(!c)return null;
 if(c.modulo&&c.admin&&!enlacesAdmin(c.id,c.plan)[rutaAdmin(c.modulo,c.params.get("vista"))])return null;
 if(c.modulo&&!c.admin&&!(c.modulo==="citas"?admiteCitas(c.id,c.plan):c.modulo==="reservaciones"&&admiteMesas(c.id,c.plan)))return null;
 const ruta=c.modulo?"/demostraciones/"+c.modulo+"/":c.admin?"/demostraciones/":c.id==="bahia-tours"?"/demostraciones/turismo/":"/demostraciones/negocio/";
 const q=new URLSearchParams({negocio:c.id,plan:c.plan});if(c.params.has("vista"))q.set("vista",c.params.get("vista"));
 for(const [k,v] of c.params)if(!["negocio","plan","vista"].includes(k))q.append(k,v);
 return ruta+"?"+q;
}

/* Aplicar la misma matriz de capacidades al documento técnico, no a sus dependencias JS/CSS. */
export function documentoTecnicoPermitido(url){
 const m=/^\/demostraciones\/([a-z-]+)(?:\/index\.html|\/)?$/i.exec(url.pathname);
 if(!m)return true;
 const modulo=m[1].toLowerCase(),admin=Object.values(modulosAmigables).some(v=>v[0]===modulo);
 if(!admin)return true;
 const q=url.searchParams;
 if(["negocio","plan","vista","seccion","rolVista","empleado","sucursal"].some(k=>q.getAll(k).length>1)||q.has("seccion"))return false;
 const id=q.get("negocio"),plan=q.get("plan"),vista=q.get("vista");
 if(!/^p[1-4]$/.test(plan))return false;
 if(modulo==="citas"&&vista===null)return admiteCitas(id,plan);
 if(modulo==="reservaciones"&&vista===null)return admiteMesas(id,plan);
 if(modulo==="citas"&&vista!=="agenda"||modulo==="reservaciones"&&vista!=="empresa"||modulo==="cocina"&&vista!==null&&vista!=="mesas"||!["citas","reservaciones","cocina"].includes(modulo)&&vista!==null)return false;
 const k=rutaAdmin(modulo,vista);return !!k&&Object.hasOwn(enlacesAdmin(id,plan),k);
}
