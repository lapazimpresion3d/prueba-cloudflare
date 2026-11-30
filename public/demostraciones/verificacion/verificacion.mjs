import {admiteCuentas} from "../cuentas-practica.mjs";
import {admiteMesas} from "../mesas-practica.mjs";
import {admitePedidos} from "../pedidos-practica.mjs";
import {admiteCitas} from "../citas-practica.mjs";
import {matrizCompleta} from "../matriz-funcional.mjs";
const $=id=>document.getElementById(id);
const el=(tag,t)=>{const e=document.createElement(tag);if(t!==undefined)e.textContent=t;return e;};
async function comprobar(){
 $("comprobar").disabled=true;$("resultados").replaceChildren();$("resumen").textContent="Comprobando 24 ámbitos y 48 entradas…";
 let coherentes=0,accesibles=0,servidor=0,consultados=0,total=0;
 const matriz=matrizCompleta();
 for(const row of matriz){
  const {id,plan,nombre,enlaces}=row;total++;
  const card=el("section");card.className="cabecera-admin";card.dataset.ambito=id+":"+plan;card.append(el("h2",nombre+" · "+plan.toUpperCase()));
  const a=el("a","Abrir página");a.href=enlaces.negocio;const admin=el("a","Abrir panel");admin.href=enlaces.administracion;const p=el("p");p.append(a,el("span"," · "),admin);card.append(p);
  if(row.coherente)coherentes++;card.append(el("p","Matriz de acceso: "+(row.coherente?"coherente":"revisar rutas")+" · "+row.disponibles.length+" capacidades · "+Object.keys(row.rutas).length+" herramientas. Esto no comprueba su operación."));
  if(row.requiereServidor.length)card.append(el("p","Cuentas de mesa y terminales requieren servidor de práctica configurado; comandas locales no dependen de él."));
  if(!row.coherente)card.append(el("p","Faltantes: "+row.faltantes.join(", ")+" · Extras: "+row.extras.join(", ")));
  const acceso=el("p","Entradas HTTP: comprobando…"),remoto=el("p","Configuración opcional de servidor: comprobando…");card.append(acceso,remoto);$("resultados").append(card);
  try{const rr=await Promise.all(Object.values(enlaces).map(url=>fetch(url,{method:"HEAD",cache:"no-store",credentials:"same-origin",redirect:"error"})));if(rr.every(x=>x.ok)){accesibles++;acceso.textContent="Entradas HTTP: ambas accesibles.";}else acceso.textContent="Entradas HTTP: "+rr.map(x=>x.status).join(" / ")+".";
  }catch{acceso.textContent="Entradas HTTP: no comprobadas.";}
  try{
   const q=new URLSearchParams({negocio:id,plan}),r=await fetch("/api/demo/contexto?"+q,{cache:"no-store",credentials:"same-origin"});
   if(!r.ok)throw Error("HTTP "+r.status);
   const v=await r.json();if(v.establecimiento?.id!==id||v.plan?.id!==plan)throw Error("Contexto incorrecto");
   consultados++;const flags=[["Catálogo",v.persistenciaConfigurada],["Identidad",v.perfilConfigurado]];
   if(admitePedidos(id,plan))flags.push(["Pedidos",v.pedidosConfigurados]);if(admiteCitas(id,plan))flags.push(["Citas",v.citasConfiguradas]);if(admiteMesas(id,plan))flags.push(["Reservaciones",v.reservacionesConfiguradas]);
   if(admiteCuentas(id,plan))flags.push(["Cuentas",v.cuentasConfiguradas],["Pagos múltiples",v.pagosMultiplesConfigurados],["Terminales",v.terminalesConfiguradas]);
   if(flags.every(x=>x[1]===true))servidor++;
   remoto.textContent="Configuración opcional de servidor: "+flags.map(([n,b])=>n+": "+(b===true?"indicador activo":"no configurado")).join(" · ")+". No implica operación real.";
  }catch(error){remoto.textContent="Configuración de servidor: no comprobada · "+error.message;}
 }
 $("resumen").textContent=coherentes+" de "+total+" matrices coherentes · "+accesibles+" de "+total+" pares de entradas HTTP accesibles · "+servidor+" de "+consultados+" contextos consultados con todos los indicadores de servidor activos. La práctica local y el servidor se evalúan por separado.";
 $("comprobar").disabled=false;
}
$("comprobar").addEventListener("click",comprobar);comprobar();
