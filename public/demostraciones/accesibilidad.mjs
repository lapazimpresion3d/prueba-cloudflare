// Envolver tablas sin alterar su estructura semántica ni sus eventos.
export function prepararAccesibilidad(root=document){
 for(const table of root.querySelectorAll("main table")){
  if(table.closest(".demo-tabla-scroll"))continue;
  const wrap=document.createElement("div");wrap.className="demo-tabla-scroll";
  wrap.setAttribute("role","region");wrap.setAttribute("aria-label",table.caption?.textContent.trim()||"Tabla de datos; desplazamiento horizontal");
  table.before(wrap);wrap.append(table);
  const ajustar=()=>{if(wrap.scrollWidth>wrap.clientWidth+2)wrap.tabIndex=0;else wrap.removeAttribute("tabindex");};
  ajustar();if(typeof ResizeObserver!=="undefined"){const ro=new ResizeObserver(ajustar);ro.observe(wrap);ro.observe(table);}
 }
}
