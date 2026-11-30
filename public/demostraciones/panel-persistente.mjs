import {parametrosDemo,contextoRuta,urlAdminAmigable} from "./contexto-ruta.mjs";
import {enlacesAdmin,rutaAdmin} from "./navegacion-admin.mjs";
import {contextoVista,accesoVista,urlVista} from "./vista-rol.mjs";
// El marco es del mismo origen y solo recibe rutas administrativas existentes.
// Cada herramienta conserva su documento, ciclo de vida y validaciones originales.
export function destinoPersistente(url,origen,id,plan){
 const u=new URL(url,origen);if(u.origin!==origen||u.username||u.password||["negocio","plan","vista","seccion","rolVista","empleado","sucursal"].some(k=>u.searchParams.getAll(k).length>1))return null;const amigable=contextoRuta(u);
 if(amigable){if(u.origin!==origen||!amigable.admin||amigable.id!==id||amigable.plan!==plan)return null;const tecnica=new URL("/demostraciones/"+(amigable.modulo?amigable.modulo+"/":"")+"?"+amigable.params,origen);const d=destinoPersistente(tecnica,origen,id,plan);return d?{key:d.key,url:u}:null;}
 if(u.origin!==origen||u.username||u.password||u.searchParams.getAll("negocio").length!==1||u.searchParams.getAll("plan").length!==1||u.searchParams.getAll("vista").length>1||u.searchParams.getAll("seccion").length>1||u.searchParams.get("negocio")!==id||u.searchParams.get("plan")!==plan)return null;
 const path=u.pathname.replace(/\/index\.html$/,"/").replace(/\/$/,"");
 let key=null;
 if(path==="/demostraciones"&&u.searchParams.get("vista")==="administracion"){
  const s=u.searchParams.get("seccion");key=s?({productos:"admin-catalogo",personal:"admin-empresa",perfil:"admin-perfil",recuperacion:"admin-recuperacion"})[s]:"admin-resumen";
 }else if(/^\/demostraciones\/[a-z-]+$/.test(path))key=rutaAdmin(path.split("/").at(-1),u.searchParams.get("vista"));
 return key&&enlacesAdmin(id,plan)[key]&&!(key==="admin-recuperacion"&&u.searchParams.has("rolVista"))?{key,url:u}:null;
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
 .demo-panel-marco .demo-panel-estado button,.demo-panel-marco .demo-panel-estado a{margin-inline-end:8px}
 @media print{.demo-panel-marco{display:block!important}.demo-panel-estado{display:none!important}}
 .modo-admin main.demo-panel-abierto>section:not(#cabecera-admin),.modo-admin main.demo-panel-abierto>div:not(.demo-panel-marco){display:none!important}
 .admin-shell.demo-panel-abierto>main{display:none!important}
 .demo-panel-marco{view-transition-name:none}
 @media(max-width:780px){.demo-panel-marco iframe{min-height:480px}}
 `;document.head.append(css);
 const box=document.createElement("div");box.className="demo-panel-marco";box.hidden=true;box.tabIndex=-1;box.setAttribute("aria-label","Contenido administrativo");
 const estado=document.createElement("div");estado.className="demo-panel-estado";estado.setAttribute("role","status");estado.hidden=true;
 box.append(estado);host.append(box);
 let frame=null,generacion=0,actual=inicial.url.href,limpiar=()=>{},alturaAnterior=560;
 const menu=side.querySelector("#admin-menu,.admin-menu-toggle");
 const cerrarMovil=()=>{if(matchMedia("(max-width:780px)").matches&&menu?.getAttribute("aria-expanded")==="true")menu.click();};
 const permitido=dest=>{
  if(!dest)return null;
  const v=contextoVista(id,plan,q,localStorage);
  if(dest.key==="admin-recuperacion")return !q.has("rolVista")&&!dest.url.searchParams.has("rolVista")?dest:null;
  if(v.invalida||v.activa&&!accesoVista(v.d,v.i,dest.key))return null;
  if(v.activa)dest.url=new URL(urlVista(dest.url.pathname+dest.url.search+dest.url.hash,v),location.origin);
  else if(dest.url.searchParams.get("rolVista")==="1")return null;
  return dest;
 };
 const resolver=url=>{try{return permitido(destinoPersistente(url,location.origin,id,plan));}catch{return null;}};
 const activar=key=>{for(const n of nav.querySelectorAll("a,button")){const k=n.dataset.adminKey||n.id;if(!k.startsWith("admin-"))continue;if(n.tagName==="BUTTON")n.setAttribute("aria-pressed",String(k===key));if(k===key)n.setAttribute("aria-current","page");else n.removeAttribute("aria-current");}};
 const mostrarError=(url)=>{estado.hidden=false;estado.replaceChildren();box.removeAttribute("aria-busy");const p=document.createElement("p");p.textContent="No se pudo cargar esta sección.";const b=document.createElement("button");b.type="button";b.textContent="Reintentar";b.onclick=()=>abrir(url,false);const a=document.createElement("a");a.href=url;a.textContent="Abrir sección directamente";a.dataset.noPersistir="1";estado.append(p,b,document.createTextNode(" "),a);};
 function abrir(url,historial=true){
  const d=resolver(url);if(!d)return false;
  const href=new URL(urlAdminAmigable(d.url.href,location.origin),location.origin).href;
  if(historial&&href===actual&&frame&&!frame.hidden)return true;
  limpiar();const turno=++generacion;const focoAnterior=document.activeElement;const moverFoco=historial&&(nav.contains(focoAnterior)||focoAnterior===frame||box.contains(focoAnterior));
  if(frame){if(!frame.hidden&&!frame.hasAttribute("aria-busy"))alturaAnterior=Math.max(560,frame.offsetHeight);frame.remove();}frame=null;
  box.style.setProperty("--altura-carga",Math.min(alturaAnterior,Math.max(560,window.innerHeight))+"px");
  actual=href;
  if(historial&&location.href!==href)history.pushState({demoPanel:true},"",href);
  host.classList.add("demo-panel-abierto");box.hidden=false;activar(d.key);cerrarMovil();box.setAttribute("aria-busy","true");
  estado.textContent="Cargando sección…";estado.hidden=false;
  const f=document.createElement("iframe");frame=f;const nombre=nav.querySelector("[aria-current=page]")?.textContent.trim();f.title=nombre?"Panel administrativo · "+nombre:"Contenido del panel administrativo";f.setAttribute("aria-busy","true");
  let obs=null,resize=null,timer=null,raf=0,desvincular=()=>{},fallido=false;
  limpiar=()=>{obs?.disconnect();resize?.disconnect();clearTimeout(timer);cancelAnimationFrame(raf);desvincular();};
  const error=()=>{if(turno!==generacion||fallido)return;fallido=true;limpiar();f.hidden=true;mostrarError(href);};
  f.addEventListener("load",()=>{
   if(turno!==generacion||fallido)return;
   try{
    limpiar();
    const w=f.contentWindow,doc=f.contentDocument;
    const recibida=resolver(w.location.href);
    if(!doc||!recibida){error();return;}
    if(recibida.url.href!==actual){actual=recibida.url.href;history.replaceState({demoPanel:true},"",actual);activar(recibida.key);}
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
     if(u.protocol==="http:"||u.protocol==="https:"){e.preventDefault();location.assign(u.href);}
    };
    doc.addEventListener("click",interno);
    desvincular=()=>doc.removeEventListener("click",interno);
    const medir=()=>{if(turno!==generacion||fallido)return;cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(turno!==generacion||fallido)return;const contenido=doc.querySelector("main");if(!contenido)return;const r=contenido.getBoundingClientRect();const h=Math.max(560,Math.ceil(r.top+Math.max(r.height,contenido.scrollHeight)+16));if(Math.abs(f.offsetHeight-h)>1)f.style.height=h+"px";});};
    const listo=()=>{
     if(turno!==generacion)return;
     const html=doc.documentElement;
     if(html.dataset.moduloEstado==="error"||doc.querySelector("#arranque-panel[data-error]")){error();return;}
     if(html.dataset.moduloEstado!=="listo"&&html.dataset.demoLista!=="si")return;
     obs?.disconnect();clearTimeout(timer);f.removeAttribute("aria-busy");box.removeAttribute("aria-busy");estado.hidden=true;
     medir();if(moverFoco&&(document.activeElement===focoAnterior||document.activeElement===document.body||document.activeElement===menu)){const destino=doc.querySelector("main h1")||doc.querySelector("main");if(destino){destino.tabIndex=-1;destino.focus({preventScroll:true});box.scrollIntoView({block:"start",behavior:"instant"});}}if(!resize){resize=new ResizeObserver(medir);resize.observe(doc.querySelector("main")||doc.body);}
    };
    obs=new MutationObserver(listo);obs.observe(doc.documentElement,{attributes:true,subtree:true,attributeFilter:["data-modulo-estado","data-demo-lista","data-error"]});
    timer=setTimeout(error,20000);listo();
   }catch{error();}
  });
  timer=setTimeout(error,20000);f.src=href;box.append(f);return true;
 }
 for(const a of nav.querySelectorAll("a[href]")){const d=resolver(a.href);if(d){a.dataset.adminKey=d.key;a.href=urlAdminAmigable(a.href,location.origin);}}
 const click=e=>{
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target.closest?.("a[href]");if(!a||a.dataset.noPersistir||a.hasAttribute("download")||a.target&&a.target!=="_self")return;
  if(resolver(a.href)){e.preventDefault();abrir(a.href);}
 };
 document.addEventListener("click",click);
 // Los botones del inicio siguen siendo locales hasta abrir otro documento.
 nav.addEventListener("click",e=>{
  const b=e.target.closest?.("button[id]");if(!b||b.hidden)return;
  const href=enlacesAdmin(id,plan)[b.id];if(!href)return;
  const externo=b.id==="admin-catalogo"&&id==="bahia-tours";
  if(!frame&&!externo)return;
  const v=contextoVista(id,plan,q,localStorage);
  if(abrir(b.id==="admin-recuperacion"?href:urlVista(href,v))){e.preventDefault();e.stopImmediatePropagation();}
 },true);
 window.addEventListener("popstate",()=>{if(!abrir(location.href,false))location.reload();});
}
