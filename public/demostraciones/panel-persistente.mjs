import {parametrosDemo,contextoRuta,urlAdminAmigable} from "./contexto-ruta.mjs";
import {enlacesAdmin,rutaAdmin} from "./navegacion-admin.mjs";
import {contextoVista,accesoVista,urlVista} from "./vista-rol.mjs";
// El marco es del mismo origen y solo recibe rutas administrativas existentes.
// Cada herramienta conserva su documento, ciclo de vida y validaciones originales.
export function destinoPersistente(url,origen,id,plan){
 const u=new URL(url,origen);if(u.origin!==origen||u.username||u.password||u.searchParams.has("rolVista")&&u.searchParams.get("rolVista")!=="1"||["negocio","plan","vista","seccion","rolVista","empleado","sucursal"].some(k=>u.searchParams.getAll(k).length>1))return null;const amigable=contextoRuta(u);
 if(amigable){if(u.origin!==origen||!amigable.admin||amigable.id!==id||amigable.plan!==plan)return null;const tecnica=new URL("/demostraciones/"+(amigable.modulo?amigable.modulo+"/":"")+"?"+amigable.params,origen);const d=destinoPersistente(tecnica,origen,id,plan);return d?{key:d.key,url:u}:null;}
 if(u.origin!==origen||u.username||u.password||u.searchParams.getAll("negocio").length!==1||u.searchParams.getAll("plan").length!==1||u.searchParams.getAll("vista").length>1||u.searchParams.getAll("seccion").length>1||u.searchParams.get("negocio")!==id||u.searchParams.get("plan")!==plan)return null;
 const path=u.pathname.replace(/\/index\.html$/,"/").replace(/\/$/,"");
 let key=null;
 if(path==="/demostraciones"&&u.searchParams.get("vista")==="administracion"){
  const s=u.searchParams.get("seccion");key=s?({productos:"admin-catalogo",personal:"admin-empresa",perfil:"admin-perfil",recuperacion:"admin-recuperacion"})[s]:"admin-resumen";
 }else if(/^\/demostraciones\/[a-z-]+$/.test(path)&&!u.searchParams.has("seccion")){
  const modulo=path.split("/").at(-1),vista=u.searchParams.get("vista");
  if(modulo==="citas"&&vista!=="agenda"||modulo==="reservaciones"&&vista!=="empresa"||modulo==="cocina"&&vista!==null&&vista!=="mesas"||!["citas","reservaciones","cocina"].includes(modulo)&&vista!==null)return null;
  key=rutaAdmin(modulo,vista);
 }
 return key&&Object.hasOwn(enlacesAdmin(id,plan),key)&&!(key==="admin-recuperacion"&&u.searchParams.has("rolVista"))?{key,url:u}:null;
}
// Comparar la respuesta real (no la URL corregida por el resolvedor de roles).
// Permite el equivalente técnico de la ruta amigable, pero no una redirección
// a otro módulo, otro actor, ni otro conjunto de parámetros.
export function mismaNavegacionPanel(solicitada,recibida,origen,id,plan){
 try{
  const a=destinoPersistente(solicitada,origen,id,plan),b=destinoPersistente(recibida,origen,id,plan);
  if(!a||!b||a.key!==b.key)return false;
  const firma=u=>JSON.stringify([...parametrosDemo(u.href)].sort(([ka,va],[kb,vb])=>ka.localeCompare(kb)||va.localeCompare(vb)));
  return firma(a.url)===firma(b.url);
 }catch{return false;}
}
export function montarPanelPersistente(){
 if(window!==window.top||document.documentElement.dataset.panelPersistente)return;
 const q=parametrosDemo(),id=q.get("negocio"),plan=q.get("plan"),inicial=destinoPersistente(location.href,location.origin,id,plan);
 const side=document.querySelector(".admin-sidebar,#cabecera-admin"),main=document.querySelector("main");
 if(!inicial||!side||!main)return;
 const nav=side.querySelector("nav"),raiz=!!side.matches("#cabecera-admin"),host=raiz?main:main.parentElement;
 if(!nav||!host)return;
 document.documentElement.dataset.panelPersistente="si";
 const css=document.createElement("style");css.textContent=`
 .demo-panel-marco{grid-column:2;grid-row:1;min-width:0;width:100%;position:relative}
 .demo-panel-marco iframe{display:block;width:100%;border:0;min-height:560px;background:#f2f5f8}
 .demo-panel-marco [hidden],.demo-panel-marco[hidden]{display:none!important}
 .demo-panel-marco .demo-panel-estado{padding:16px;background:white;border:1px solid #d8dee5;border-radius:10px}
 .demo-panel-marco iframe[aria-busy=true]{visibility:hidden;height:var(--altura-carga,560px)}
 .demo-panel-marco:focus{outline:none}
 .demo-panel-marco .demo-panel-estado button,.demo-panel-marco .demo-panel-estado a{margin:4px 8px 4px 0;min-height:44px;white-space:normal;max-width:100%}
 .demo-panel-marco .demo-panel-estado{overflow-wrap:anywhere}
 .demo-panel-marco .demo-panel-estado p{margin:0 0 8px}
 .demo-panel-marco .demo-panel-estado:focus{outline:2px solid currentColor;outline-offset:2px}
 @media print{.demo-panel-marco{display:block!important}.demo-panel-estado{display:none!important}}
 .modo-admin main.demo-panel-abierto>section:not(#cabecera-admin),.modo-admin main.demo-panel-abierto>div:not(.demo-panel-marco){display:none!important}
 .admin-shell.demo-panel-abierto>main{display:none!important}
 .demo-panel-marco{view-transition-name:none}
 @media(max-width:780px){.demo-panel-marco iframe{min-height:480px}}
 `;document.head.append(css);
 const box=document.createElement("div");box.className="demo-panel-marco";box.hidden=true;box.tabIndex=-1;box.setAttribute("aria-label","Contenido administrativo");
 const estado=document.createElement("div");estado.className="demo-panel-estado";estado.setAttribute("role","status");estado.hidden=true;
 box.append(estado);host.append(box);
 let frame=null,generacion=0,actual=inicial.url.href,ultimoListo=inicial.url.href,limpiar=()=>{},alturaAnterior=560,fase="inicio",avisoRed=null;
 const menu=side.querySelector("#admin-menu,.admin-menu-toggle");
 const cerrarMovil=()=>{if(matchMedia("(max-width:780px)").matches&&menu?.getAttribute("aria-expanded")==="true")menu.click();};
 const permitido=dest=>{
  if(!dest)return null;
  let storage;try{storage=localStorage;}catch{}const v=contextoVista(id,plan,q,storage);
  if(dest.key==="admin-recuperacion")return !q.has("rolVista")&&!dest.url.searchParams.has("rolVista")?dest:null;
  if(v.invalida||v.activa&&!accesoVista(v.d,v.i,dest.key))return null;
  if(v.activa)dest.url=new URL(urlVista(dest.url.pathname+dest.url.search+dest.url.hash,v),location.origin);
  else if(dest.url.searchParams.get("rolVista")==="1")return null;
  return dest;
 };
 const resolver=url=>{try{return permitido(destinoPersistente(url,location.origin,id,plan));}catch{return null;}};
 const activar=key=>{for(const n of nav.querySelectorAll("a,button")){const k=n.dataset.adminKey||n.id;if(!k.startsWith("admin-"))continue;if(n.tagName==="BUTTON")n.setAttribute("aria-pressed",String(k===key));if(k===key)n.setAttribute("aria-current","page");else n.removeAttribute("aria-current");}};
 const textoRed=()=>navigator.onLine===false?"Sin conexión. Recupera la conexión y pulsa Reintentar.":"Puedes reintentar la carga. No se repetirá ninguna operación guardada.";
 const botonEstado=(texto,accion)=>{const b=document.createElement("button");b.type="button";b.textContent=texto;b.onclick=accion;return b;};
 function invalidarMarco(){++generacion;limpiar();limpiar=()=>{};frame?.remove();frame=null;box.removeAttribute("aria-busy");}
 function volver(){const inicio=enlacesAdmin(id,plan)["admin-resumen"];const recuperacion=enlacesAdmin(id,plan)["admin-recuperacion"];const destino=resolver(ultimoListo)||resolver(inicio)||resolver(recuperacion);if(!destino){mostrarError(actual,"El contexto ya no permite abrir el panel. Vuelve al negocio sin modificar datos.");return;}const href=new URL(urlAdminAmigable(destino.url.href,location.origin),location.origin).href;history.replaceState({demoPanel:true},"",href);abrir(href,false);}
 function mostrarError(url,mensaje="No se pudo cargar esta sección.",foco=true){
  fase="error";box.hidden=false;host.classList.add("demo-panel-abierto");box.removeAttribute("aria-busy");
  estado.hidden=false;estado.replaceChildren();estado.setAttribute("role","alert");estado.tabIndex=-1;
  const p=document.createElement("p");p.textContent=mensaje;avisoRed=document.createElement("p");avisoRed.textContent=textoRed();
  const b=botonEstado("Reintentar",()=>{if(!abrir(url,false))mostrarError(url,"La sección ya no está autorizada para este contexto.");});b.disabled=!resolver(url)||navigator.onLine===false;
  const directo=botonEstado("Abrir sección directamente",()=>{const d=resolver(url);if(!d){mostrarError(url,"La sección ya no está autorizada.");return;}location.assign(urlAdminAmigable(d.url.href,location.origin));});directo.disabled=!resolver(url)||navigator.onLine===false;
  const atras=botonEstado("Volver a la última sección",volver);estado.append(p,avisoRed,b,directo,atras);
  if(!resolver(ultimoListo)&&!resolver(enlacesAdmin(id,plan)["admin-resumen"])&&!resolver(enlacesAdmin(id,plan)["admin-recuperacion"])){
   const salida=side.querySelector(".admin-enlaces a");if(salida){const a=document.createElement("a");a.href=salida.href;a.dataset.noPersistir="1";a.textContent="Volver al negocio";estado.append(a);}atras.disabled=true;
  }
  if(foco)estado.focus({preventScroll:true});
 }
 function mostrarCarga(url){fase="cargando";estado.hidden=false;estado.replaceChildren();estado.setAttribute("role","status");const p=document.createElement("p");p.textContent="Cargando sección…";estado.append(p,botonEstado("Cancelar carga",()=>{if(fase!=="cargando")return;invalidarMarco();mostrarError(url,"Carga cancelada. No se modificaron datos desde el cargador.");}));}
 function cambiarRed(){if(fase==="error")mostrarError(actual,estado.firstElementChild?.textContent||"No se pudo cargar esta sección.",false);else if(fase==="cargando"&&navigator.onLine===false){invalidarMarco();mostrarError(actual,"Carga interrumpida por desconexión.",false);}}
 window.addEventListener("offline",cambiarRed);window.addEventListener("online",cambiarRed);
 function abrir(url,historial=true){
  const d=resolver(url);if(!d)return false;
  const href=new URL(urlAdminAmigable(d.url.href,location.origin),location.origin).href;
  if(historial&&href===actual&&frame&&!frame.hidden&&fase!=="error")return true;
  limpiar();const turno=++generacion;const focoAnterior=document.activeElement;const moverFoco=historial&&(nav.contains(focoAnterior)||focoAnterior===frame||box.contains(focoAnterior));
  if(frame){if(!frame.hidden&&!frame.hasAttribute("aria-busy"))alturaAnterior=Math.max(560,frame.offsetHeight);frame.remove();}frame=null;
  box.style.setProperty("--altura-carga",Math.min(alturaAnterior,Math.max(560,window.innerHeight))+"px");
  actual=href;
  if(historial&&location.href!==href)history.pushState({demoPanel:true},"",href);
  host.classList.add("demo-panel-abierto");box.hidden=false;activar(d.key);cerrarMovil();box.setAttribute("aria-busy","true");
  if(navigator.onLine===false){mostrarError(href,"Sin conexión: no se inició la carga.");return true;}
  mostrarCarga(href);
  const f=document.createElement("iframe");frame=f;const nombre=nav.querySelector("[aria-current=page]")?.textContent.trim();f.title=nombre?"Panel administrativo · "+nombre:"Contenido del panel administrativo";f.setAttribute("aria-busy","true");
  let obs=null,resize=null,timer=null,raf=0,desvincular=()=>{},fallido=false;
  limpiar=()=>{obs?.disconnect();resize?.disconnect();clearTimeout(timer);cancelAnimationFrame(raf);desvincular();};
  const error=(mensaje)=>{if(turno!==generacion||fallido)return;fallido=true;invalidarMarco();mostrarError(href,mensaje||"No se pudo cargar esta sección.");};
  f.addEventListener("load",()=>{
   if(turno!==generacion||fallido)return;
   try{
    limpiar();
    const w=f.contentWindow,doc=f.contentDocument;
    const recibida=resolver(w.location.href);
    if(!doc||!recibida||!mismaNavegacionPanel(href,w.location.href,location.origin,id,plan)){error("La respuesta no corresponde a la sección y contexto solicitados.");return;}
    const st=doc.createElement("style");st.textContent=`
     html,body{margin:0!important;min-height:0!important;height:auto!important;background:#f2f5f8!important;overflow-x:hidden}
     html{overflow-y:hidden!important}
     body>.barra,body>header,.admin-sidebar,#cabecera-admin,.admin-breadcrumb{display:none!important}
     .admin-shell,body.modo-admin main{display:block!important;padding:0!important;margin:0!important;max-width:none!important}
     .admin-shell>main{width:100%!important;max-width:none!important;margin:0!important;padding:0 0 16px!important}
     body.modo-admin main>section,body.modo-admin main>div{grid-column:auto!important;grid-row:auto!important}
     `;doc.head.append(st);
    const interno=e=>{
     if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
     const a=e.target.closest?.("a[href]");if(!a||a.hasAttribute("download")||a.target&&a.target!=="_self")return;
     const u=new URL(a.href,w.location.href);
     if(u.origin===location.origin&&u.pathname===w.location.pathname&&u.search===w.location.search&&u.hash)return;
     if(resolver(u.href)){e.preventDefault();abrir(u.href);return;}
     if(esAdmin(u)){e.preventDefault();invalidarMarco();mostrarError(actual,"La sección solicitada no está autorizada para este contexto.");return;}
     if(u.protocol==="http:"||u.protocol==="https:"){e.preventDefault();location.assign(u.href);}
    };
    doc.addEventListener("click",interno);
    desvincular=()=>doc.removeEventListener("click",interno);
    const medir=()=>{if(turno!==generacion||fallido)return;cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(turno!==generacion||fallido)return;const contenido=doc.querySelector("main");if(!contenido)return;const r=contenido.getBoundingClientRect();const h=Math.max(560,Math.ceil(r.top+Math.max(r.height,contenido.scrollHeight)+16));if(Math.abs(f.offsetHeight-h)>1)f.style.height=h+"px";});};
    const listo=()=>{
     if(turno!==generacion)return;
     const vigente=resolver(href);if(!vigente||!mismaNavegacionPanel(href,vigente.url.href,location.origin,id,plan)||!mismaNavegacionPanel(href,w.location.href,location.origin,id,plan)){error("El contexto de práctica cambió durante la carga.");return;}
     const html=doc.documentElement;
     if(html.dataset.moduloEstado==="error"||doc.querySelector("#arranque-panel[data-error]")){error();return;}
     if(html.dataset.moduloEstado!=="listo"&&html.dataset.demoLista!=="si")return;
     obs?.disconnect();clearTimeout(timer);f.removeAttribute("aria-busy");box.removeAttribute("aria-busy");estado.hidden=true;fase="listo";ultimoListo=href;
     medir();if(moverFoco&&(document.activeElement===focoAnterior||document.activeElement===document.body||document.activeElement===menu)){const destino=doc.querySelector("main h1")||doc.querySelector("main");if(destino){destino.tabIndex=-1;destino.focus({preventScroll:true});box.scrollIntoView({block:"start",behavior:"instant"});}}if(!resize){resize=new ResizeObserver(medir);resize.observe(doc.querySelector("main")||doc.body);}
    };
    obs=new MutationObserver(listo);obs.observe(doc.documentElement,{attributes:true,subtree:true,attributeFilter:["data-modulo-estado","data-demo-lista","data-error"]});
    timer=setTimeout(()=>error("La sección no terminó de prepararse."),20000);listo();
   }catch{error();}
  });
  timer=setTimeout(()=>error("Se agotó el tiempo de carga de la sección."),20000);f.src=href;box.append(f);return true;
 }
 for(const a of nav.querySelectorAll("a[href]")){const d=resolver(a.href);if(d){a.dataset.adminKey=d.key;a.href=urlAdminAmigable(a.href,location.origin);}}
 const esAdmin=u=>u.origin===location.origin&&(contextoRuta(u)?.admin||/^\/[a-z0-9-]+\/panel(?:\/|$)/.test(u.pathname)||u.pathname.replace(/\/index\.html$/,"/").replace(/\/$/,"")==="/demostraciones"&&u.searchParams.get("vista")==="administracion"||u.pathname.startsWith("/demostraciones/")&&!!rutaAdmin(u.pathname.split("/").filter(x=>x&&x!=="index.html").at(-1),u.searchParams.get("vista")));
 const click=e=>{
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target.closest?.("a[href]");if(!a||a.dataset.noPersistir||a.hasAttribute("download")||a.target&&a.target!=="_self")return;
  if(resolver(a.href)){e.preventDefault();abrir(a.href);}
  else if(esAdmin(new URL(a.href,location.href))){e.preventDefault();invalidarMarco();mostrarError(actual,"La sección solicitada no está autorizada para este contexto.");}
 };
 document.addEventListener("click",click);
 // Los botones del inicio siguen siendo locales hasta abrir otro documento.
 nav.addEventListener("click",e=>{
  const b=e.target.closest?.("button[id]");if(!b||b.hidden)return;
  const href=enlacesAdmin(id,plan)[b.id];if(!href)return;
  const externo=b.id==="admin-catalogo"&&id==="bahia-tours";
  let storage;try{storage=localStorage;}catch{}const v=contextoVista(id,plan,q,storage);
  const destino=b.id==="admin-recuperacion"?href:urlVista(href,v);
  if(!frame&&!externo&&fase==="inicio"&&resolver(destino)){ultimoListo=new URL(urlAdminAmigable(destino,location.origin),location.origin).href;return;}
  e.preventDefault();e.stopImmediatePropagation();if(!abrir(destino)){invalidarMarco();mostrarError(actual,"La sección solicitada no está autorizada para este contexto.");}
 },true);
 function revisarContexto(){if(!frame||fase!=="listo")return;const d=resolver(actual);if(!d||!mismaNavegacionPanel(actual,d.url.href,location.origin,id,plan)){invalidarMarco();mostrarError(actual,"El contexto de práctica cambió. La sección anterior ya no está disponible.",false);}}
 window.addEventListener("focus",revisarContexto);window.addEventListener("storage",revisarContexto);
 window.addEventListener("popstate",()=>{if(!abrir(location.href,false)){invalidarMarco();actual=location.href;mostrarError(actual,"La dirección anterior ya no está autorizada. Regresa a una sección válida.");}});
}
