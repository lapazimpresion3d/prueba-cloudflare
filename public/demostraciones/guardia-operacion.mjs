import {contextoVista} from "./vista-rol.mjs";
import {tienePermiso} from "./permisos-practica.mjs";
export const permisoPedido=destino=>({preparando:"pedidos.preparar",listo:"pedidos.listo",entregado:"pedidos.entregar",cancelado:"pedidos.cancelar"})[destino];
export const permisoAgenda=(grupo,destino)=>grupo+"."+({confirmada:"confirmar",atendida:"atender",cancelada:"cancelar",no_asistio:"ausencia"})[destino];
export function guardiaOperacion(id,plan,q,storage){
 const actual=()=>contextoVista(id,plan,q,storage);
 return {get restringida(){return actual().activa;},permite(p){const v=actual();return !v.invalida&&(!v.activa||tienePermiso(v.d,v.i,p));}};
}
export function limitarRepositorio(repo,guardia,{cambiar,cobrar}={}){
 const exigir=p=>{if(guardia.restringida&&(!p||!guardia.permite(p)))throw Error("El puesto no tiene permiso para esta operación o la configuración no está disponible.");};
 const soloPropietario=()=>{if(guardia.restringida)throw Error("La operación corresponde al propietario o cliente de práctica con configuración válida.");};
 const limitado={...repo};
 if(typeof repo.cambiar==="function")limitado.cambiar=(...args)=>{exigir(cambiar?.(args[2]));return repo.cambiar(...args);};
 if(typeof repo.decidir==="function")limitado.decidir=(...args)=>{exigir(args[1]?.accion==="aceptar"?"pedidos.preparar":args[1]?.accion==="rechazar"?"pedidos.cancelar":null);return repo.decidir(...args);};
 if(typeof repo.cobrar==="function")limitado.cobrar=(...args)=>{exigir(cobrar?.(args[1]?.accion));return repo.cobrar(...args);};
 if(typeof repo.crear==="function")limitado.crear=(...args)=>{soloPropietario();return repo.crear(...args);};
 if(typeof repo.restaurar==="function")limitado.restaurar=(...args)=>{soloPropietario();return repo.restaurar(...args);};
 if(typeof repo.recuperar==="function")limitado.recuperar=(...args)=>{soloPropietario();return repo.recuperar(...args);};
 return limitado;
}
