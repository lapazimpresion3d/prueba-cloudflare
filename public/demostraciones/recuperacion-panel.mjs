// Respaldos de práctica selectivos, sin llamadas de red ni almacenamiento remoto.
import {crearCatalogosLocales} from "./catalogo-local.mjs";
import {crearPerfilesLocales} from "./perfil-local.mjs";
import {almacenEmpresa,contextoEmpresa} from "./empresa-practica.mjs";
import {admitePedidos,crearPedidosPractica} from "./pedidos-practica.mjs";
import {admiteCitas,crearCitasPractica} from "./citas-practica.mjs";
export const LIMITE_ARCHIVO=32000000;
export const estadosRecuperacion=Object.freeze({ausente:"Sin registro guardado (datos iniciales)",valido:"Registro válido",corrupto:"Registro dañado: escrituras bloqueadas",no_disponible:"Almacenamiento no disponible"});
// Registro de instancias solo en memoria de la pestaña superior de práctica.
// La clave es de ámbito fijo; no compartir con otros negocios, planes o vista de empleado.
export function edicionCompartida(registro,storage,id,plan){
 contextoEmpresa(id,plan);
 const clave=id+":"+plan;
 if(!registro.has(clave))registro.set(clave,{catalogos:crearCatalogosLocales(storage,plan),perfiles:crearPerfilesLocales(storage,plan)});
 return registro.get(clave);
}
export function hayBorradores(registro){
 for(const [clave,edicion] of registro){const id=clave.split(":")[0];if(edicion.catalogos.exportarBorrador(id)||edicion.perfiles.exportarBorrador(id))return true;}return false;
}
function adaptar(repo,id){return Object.fromEntries(["diagnostico","exportar","validarCopia","recuperar","exportarBorrador","descartarBorrador"].filter(k=>typeof repo[k]==="function").map(k=>[k,(...args)=>repo[k](id,...args)]));}
export function modulosRecuperables({id,plan,almacen,local,catalogos,perfiles}){
 const c=contextoEmpresa(id,plan),lista=[];
 const agregar=(clave,nombre,alcance,repo)=>lista.push({clave,nombre,alcance,repo});
 if(c.negocio.giro!=="turismo")agregar("catalogo","Catálogo de productos y servicios","Datos de esta pestaña",adaptar(catalogos,id));
 agregar("perfil","Información e identidad del negocio","Datos de esta pestaña",adaptar(perfiles,id));
 agregar("empresa","Personal, sucursales, roles y auditoría","Datos de este navegador",almacenEmpresa(c,local));
 if(admitePedidos(id,plan))agregar("pedidos","Historial de pedidos","Datos de esta pestaña",crearPedidosPractica(almacen,id,plan));
 if(admiteCitas(id,plan))agregar("citas","Historial de citas","Datos de esta pestaña",crearCitasPractica(almacen,id,plan));
 return lista;
}
export function restaurarSeleccion(repo,copia,{original=null,conservado=false,confirmado=false}={}){
 if(!confirmado)throw Error("Confirma explícitamente la recuperación.");
 repo.validarCopia(copia);
 const d=repo.diagnostico();
 if(d.borrador&&d.borrador!=="ninguno")throw Error("Conserva o descarta el borrador antes de recuperar.");
 if(d.estado==="corrupto"&&(!original||!conservado))throw Error("Descarga primero el original dañado y confirma que lo conservaste.");
 if(d.estado==="ausente"&&original!==null)throw Error("El original cambió. Actualiza el diagnóstico y vuelve a seleccionar la copia.");
 if(!["ausente","corrupto"].includes(d.estado))throw Error("Solo se recupera un registro ausente o dañado; no se sobrescriben datos válidos.");
 repo.recuperar(copia,d.estado==="corrupto"?original:null);
}
export async function leerArchivoCopia(file){
 if(!file||file.size<1||file.size>LIMITE_ARCHIVO)throw Error("Selecciona un archivo JSON de respaldo de hasta 32 MB.");
 try{return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer()));}catch{throw Error("El archivo no contiene una copia JSON válida.");}
}
function descargar(copia,nombre){
 if(!copia)throw Error("No hay un registro guardado para descargar.");
 const url=URL.createObjectURL(new Blob([JSON.stringify(copia)],{type:"application/json"}));
 const a=document.createElement("a");a.href=url;a.download=nombre+".json";document.body.append(a);
 try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
}
export function montarRecuperacion(root,{id,plan,nombre,modulos,permitido,despues=()=>{}}){
 const el=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n;};
 const boton=t=>{const b=el("button",t);b.type="button";return b;};
 const exigir=()=>{if(!permitido())throw Error("Esta herramienta corresponde a la vista de propietario de práctica.");};
 root.replaceChildren();
 const titulo=el("h1","Respaldo y recuperación");titulo.id="recuperacion-titulo";titulo.tabIndex=-1;
 const contexto=el("p",nombre+" · "+plan.toUpperCase()+" · Solo datos ficticios");
 const nota=el("p","Descarga una copia por módulo. Solo se restaura un registro ausente o dañado, nunca uno válido. Los archivos no están firmados. No son respaldos de servidor ni de todo el negocio. No introduzcas información real.");
 const limite=el("p","Se excluyen POS, caja, inventario, reservaciones de mesas, soporte y módulos turísticos especializados. Los borradores viven en memoria de esta pestaña; descárgalos antes de recargar o cerrarla.");
 const refrescar=boton("Actualizar diagnóstico");refrescar.id="recuperacion-actualizar";
 const lista=el("div");lista.className="recuperacion-lista";root.append(titulo,contexto,nota,limite,refrescar,lista);
 const actualizadores=[];
 for(const {clave,nombre:modulo,alcance,repo} of modulos){
  const card=el("section");card.className="recuperacion-ficha";card.dataset.recuperacion=clave;const h=el("h2",modulo);h.id="recuperacion-"+clave;card.setAttribute("aria-labelledby",h.id);
  const detalle=el("p",alcance),estado=el("p");estado.setAttribute("role","status");estado.dataset.estado="";const mensaje=el("p");mensaje.setAttribute("role","status");mensaje.setAttribute("aria-live","polite");mensaje.dataset.mensaje="";
  const acciones=el("div");acciones.className="acciones-demo";
  const exportar=boton("Descargar registro original"),borrador=boton("Descargar borrador"),descartar=boton("Descartar borrador");exportar.dataset.accion="exportar";borrador.dataset.accion="borrador";descartar.dataset.accion="descartar";acciones.append(exportar,borrador,descartar);
  const etiqueta=el("label","Seleccionar copia JSON de "+modulo);const archivo=el("input");archivo.type="file";archivo.accept=".json,application/json";archivo.dataset.accion="archivo";etiqueta.append(archivo);
  const seleccion=el("p","Ninguna copia seleccionada");seleccion.setAttribute("role","status");seleccion.dataset.seleccion="";
  const etiquetaConservar=el("label");const conservar=el("input");conservar.type="checkbox";conservar.dataset.accion="conservar";etiquetaConservar.append(conservar,document.createTextNode(" Confirmo que guardé el archivo original dañado fuera del navegador."));
  const restaurar=boton("Restaurar copia seleccionada");restaurar.dataset.accion="restaurar";
  card.append(h,detalle,estado,acciones,etiqueta,seleccion,etiquetaConservar,restaurar,mensaje);lista.append(card);
  let copia=null,original=null,turno=0;
  const nombreArchivo=tipo=>"lapaz-"+id+"-"+plan+"-"+clave+"-"+tipo;
  function actualizar(){
   const d=repo.diagnostico(),b=d.borrador??"ninguno",habilitado=permitido(),danado=d.estado==="corrupto",recuperable=["ausente","corrupto"].includes(d.estado)&&b==="ninguno";
   estado.dataset.estado=d.estado;estado.dataset.borrador=b;
   estado.textContent=(estadosRecuperacion[d.estado]??"Estado desconocido")+(b==="volatil"?" · Borrador sin guardar":b==="conflicto"?" · Borrador en conflicto":"");
   exportar.disabled=!habilitado||!["valido","corrupto"].includes(d.estado);
   borrador.hidden=descartar.hidden=b==="ninguno";borrador.disabled=descartar.disabled=!habilitado;
   archivo.disabled=!habilitado||!recuperable;etiquetaConservar.hidden=!danado;conservar.disabled=!habilitado||!original;
   restaurar.disabled=!habilitado||!recuperable||!copia||danado&&(!original||!conservar.checked);
  }
  function operar(fn){try{exigir();fn();}catch(e){mensaje.textContent=e.message;}finally{actualizar();}}
  exportar.onclick=()=>operar(()=>{const d=repo.diagnostico(),c=repo.exportar();descargar(c,nombreArchivo(d.estado==="corrupto"?"danado":"original"));original=d.estado==="corrupto"?c:null;conservar.checked=false;mensaje.textContent="Descarga solicitada. Comprueba que el archivo se guardó correctamente.";});
  borrador.onclick=()=>operar(()=>{descargar(repo.exportarBorrador(),nombreArchivo("borrador"));mensaje.textContent="Descarga del borrador solicitada. Conserva el archivo antes de cerrar la pestaña.";});
  descartar.onclick=()=>operar(()=>{if(!confirm("¿Descartar únicamente el borrador temporal de "+modulo+"? No se modifica el registro guardado. Esta acción no se puede deshacer."))return;repo.descartarBorrador();mensaje.textContent="Borrador descartado; el registro guardado no cambió.";despues(clave);});
  archivo.onchange=async()=>{const n=++turno;copia=null;seleccion.textContent="Comprobando copia…";actualizar();try{exigir();const v=await leerArchivoCopia(archivo.files?.[0]);if(n!==turno)return;exigir();repo.validarCopia(v);copia=v;seleccion.textContent="Copia válida para "+nombre+" · "+plan.toUpperCase()+" · "+modulo+".";}catch(e){if(n===turno)seleccion.textContent=e.message;}finally{if(n===turno)actualizar();}};
  conservar.onchange=actualizar;
  restaurar.onclick=()=>operar(()=>{
   if(!confirm("¿Recuperar exclusivamente "+modulo+" de "+nombre+" ("+plan.toUpperCase()+")? No se sobrescriben registros válidos."))return;
   try{restaurarSeleccion(repo,copia,{original,conservado:conservar.checked,confirmado:true});}catch(e){original=null;conservar.checked=false;throw e;}
   copia=null;original=null;conservar.checked=false;archivo.value="";seleccion.textContent="Ninguna copia seleccionada";mensaje.textContent="Copia restaurada. "+(clave==="empresa"?"Exporta otros borradores antes de recargar el panel para actualizar la navegación.":"El registro local se ha recuperado.");despues(clave);
  });
  actualizadores.push(actualizar);actualizar();
 }
 const actualizar=()=>actualizadores.forEach(fn=>fn());
 refrescar.onclick=actualizar;window.addEventListener("storage",actualizar);window.addEventListener("pageshow",actualizar);window.addEventListener("focus",actualizar);
 return {actualizar,enfocar:()=>titulo.focus()};
}
