import {crearIntentoLocal,montarReintentoLocal} from "../intentos-locales.mjs";
import {parametrosDemo} from "../contexto-ruta.mjs";
import {nombreRolEmpleado} from "../empresa-practica.mjs";
import {comprobanteCorte} from "../comprobantes-practica.mjs";
import {montarComprobante} from "../comprobantes-ui.mjs";
import {crearPosPractica,motivosCaja} from "../pos-practica.mjs";
import {centavosCobro} from "../cobros-practica.mjs";
import {obtenerEstablecimiento} from "../establecimientos.mjs";
import {importe} from "../config.mjs";
import {enlacesDemo} from "../presentaciones.mjs";
const $=id=>document.getElementById(id),el=(tag,t)=>{const e=document.createElement(tag);if(t!==undefined)e.textContent=t;return e;},opt=(t,v)=>new Option(t,v);
const q=parametrosDemo(),id=q.get("negocio"),plan=q.get("plan");
try{
 const store=crearPosPractica(sessionStorage,id,plan,{empresaStorage:localStorage}),e=obtenerEstablecimiento(id),d=store.empresa();
 $("titulo").textContent="Caja y cortes · "+e.nombre;$("volver").href=enlacesDemo(id,plan).administracion;
 $("sucursal").replaceChildren(...d.activas.map(s=>opt("Sucursal "+s,s)));$("sucursal").value=d.activas.includes(Number(q.get("sucursal")))?q.get("sucursal"):d.sucursal;
 const actor=()=>[Number($("sucursal").value),Number($("empleado").value)];
 function empleados(){const d=store.empresa(),s=Number($("sucursal").value);$("empleado").replaceChildren(...d.personal.flatMap((r,i)=>d.asignaciones[i]===null||d.asignaciones[i]===s?[opt("Empleado "+(i+1)+" · "+nombreRolEmpleado(d,i),i)]:[]));}
 empleados();if([...$("empleado").options].some(o=>o.value===q.get("empleado")))$("empleado").value=q.get("empleado");
 const aviso=t=>$("aviso").textContent=t;
 const campos={fondo:"Fondo inicial",efectivo:"Ventas efectivo",transferencia:"Transferencias",tarjeta_externa:"Tarjeta",ingresos:"Ingresos",retiros:"Retiros",totalVentas:"Cobros de ventas en turno",esperado:"Efectivo esperado"};
 const recibo=montarComprobante($("corte-texto"),id,plan);
 let actual=null;
 function motivos(){$("motivo").replaceChildren(...motivosCaja[$("tipo").value].map(m=>opt(m,m)));}
 function diferencia(){try{$("diferencia").textContent=actual?"Diferencia: "+importe(centavosCobro($("contado").value)-actual.resumen.esperado):"";}catch{$("diferencia").textContent="Introduce el efectivo contado.";}}
 function corte(t){$("corte").hidden=false;recibo.mostrar(comprobanteCorte(t));}
 function render(){
  const a=actor(),ctx=store.contexto(...a),ts=store.consultarCaja(...a);actual=ts.find(t=>t.estado==="abierto")??null;
  $("pos").href="/demostraciones/pos/?"+new URLSearchParams({negocio:id,plan,sucursal:a[0],empleado:a[1]});
  $("apertura").hidden=!!actual;$("activo").hidden=!actual;
  if(actual){$("turno").textContent=actual.id+" · Empleado "+(actual.empleado+1);$("movimientos").hidden=ctx.rol==="cajero";$("cerrar").disabled=ctx.rol==="cajero"&&actual.empleado!==a[1];$("totales").replaceChildren(...Object.entries({...campos,...(actual.resumen.anticiposAplicados?{anticiposAplicados:"Anticipos previos aplicados (no caja)"}:{})}).map(([k,n])=>{const div=el("div");div.append(el("span",n),el("strong",importe(actual.resumen[k])));return div;}));$("lista-movimientos").replaceChildren(...actual.movimientos.map(m=>el("p",m.tipo+" · "+m.motivo+" · "+importe(m.importe))));diferencia();}
  $("historial").replaceChildren(...ts.filter(t=>t.estado==="cerrado").map(t=>{const div=el("div"),b=el("button","Ver corte");b.type="button";b.onclick=()=>corte(t);div.append(el("p",t.id+" · "+importe(t.resumen.totalVentas)+" · Diferencia "+importe(t.cierre.diferencia)),b);return div;}));
 }
 const clave="lapaz:pos:practica:v1:"+id+":"+plan,funciones={apertura:store.abrir,movimiento:store.mover,cierre:store.cerrar};
 function contextoOriginal(d){const a=actor();if(!Object.hasOwn(funciones,d.tipo)||!Array.isArray(d.args)||d.args.length!==({apertura:3,movimiento:5,cierre:3}[d.tipo])||a[0]!==d.args[0]||a[1]!==d.args[1])throw Error("Selecciona la sucursal y empleado originales.");}
 const intento=crearIntentoLocal(sessionStorage,clave+":intento-caja",clave,(op,d)=>{contextoOriginal(d);return store.tieneOperacionCaja(op,d.tipo,...d.args.slice(0,2));},(d,op)=>{contextoOriginal(d);return {tipo:d.tipo,t:funciones[d.tipo](...d.args,op)};});
 function completada({tipo,t}){if(tipo==="movimiento")$("importe").value="";if(tipo==="cierre"){corte({...t,resumen:t.cierre.resumen});$("contado").value="";}render();aviso("Operación registrada.");}
 const reintento=montarReintentoLocal($("aviso"),intento,{despues:completada,avisar:aviso});
 function hacer(tipo,args){try{completada(reintento.iniciar({tipo,args:args()}));}catch(e){aviso(e.message);}}
 $("sucursal").onchange=()=>{empleados();$("corte").hidden=true;$("contado").value="";render();};$("empleado").onchange=render;$("tipo").onchange=motivos;$("contado").oninput=diferencia;
 $("abrir").onclick=()=>hacer("apertura",()=>[...actor(),centavosCobro($("fondo").value)]);
 $("mover").onclick=()=>hacer("movimiento",()=>[...actor(),$("tipo").value,centavosCobro($("importe").value),$("motivo").value]);
 $("cerrar").onclick=()=>{if(confirm("¿Cerrar turno de prueba? No podrá modificarse después."))hacer("cierre",()=>[...actor(),centavosCobro($("contado").value)]);};
 motivos();render();$("contenido").hidden=false;
}catch(e){$("aviso").textContent=e.message;}
