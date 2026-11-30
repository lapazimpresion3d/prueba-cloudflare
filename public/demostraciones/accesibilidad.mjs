// Conserva semántica y eventos; observa nuevas tablas y libera las retiradas.
const activos=new WeakMap();
export function prepararAccesibilidad(root=document){
 if(activos.has(root))return activos.get(root);
 const doc=root.ownerDocument||root,observados=new Map();
 const ajustar=wrap=>{if(wrap.scrollWidth>wrap.clientWidth+2)wrap.tabIndex=0;else wrap.removeAttribute("tabindex");};
 const resize=typeof ResizeObserver!=="undefined"?new ResizeObserver(entries=>{for(const {target} of entries){const wrap=target.closest(".demo-tabla-scroll");if(wrap)ajustar(wrap);}}):null;
 function revisar(){
  for(const [table,wrap] of observados)if(!table.isConnected||!wrap.contains(table)){resize?.unobserve(table);resize?.unobserve(wrap);observados.delete(table);}
  for(const table of root.querySelectorAll("main table")){
   if(observados.has(table))continue;
   let wrap=table.closest(".demo-tabla-scroll");
   if(!wrap){wrap=doc.createElement("div");wrap.className="demo-tabla-scroll";wrap.setAttribute("role","region");wrap.setAttribute("aria-label",table.caption?.textContent.trim()||"Tabla de datos; desplazamiento horizontal");table.before(wrap);wrap.append(table);}
   observados.set(table,wrap);resize?.observe(wrap);resize?.observe(table);ajustar(wrap);
  }
 }
 revisar();
 const observer=new MutationObserver(records=>{if(records.some(r=>r.addedNodes.length||r.removedNodes.length))revisar();});
 observer.observe(root.nodeType===9?root.body:root,{childList:true,subtree:true});
 const cerrar=()=>{observer.disconnect();resize?.disconnect();observados.clear();activos.delete(root);};
 activos.set(root,cerrar);return cerrar;
}
