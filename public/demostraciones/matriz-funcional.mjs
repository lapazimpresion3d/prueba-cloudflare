// Auditoría del escaparate, no modifica contratos ni habilita funciones.
import {establecimientos,obtenerEstablecimiento} from "./establecimientos.mjs";
import {planes,capacidades,limitesPlanes} from "./config.mjs";
import {enlacesAdmin} from "./navegacion-admin.mjs";
import {enlacesPublicosDemo} from "./presentaciones.mjs";
const comunes=["admin-resumen","admin-catalogo","admin-perfil","admin-empresa","admin-recuperacion","admin-auditoria","admin-soporte","admin-suscripcion"];
// Herramientas transversales de práctica: no representan prestaciones contratadas.
const porCapacidad=Object.freeze({
 web:["admin-perfil"],catalogo:["admin-catalogo"],turismo_bilingue:["admin-catalogo"],turismo_reservas:["admin-turismo"],
 turismo_recursos:["admin-salidas","admin-abordaje"],turismo_cobros:["admin-economia-turismo"],turismo_reportes:["admin-economia-turismo"],turismo_costos:["admin-rentabilidad-turismo"],
 pedidos:["admin-pedidos"],seguimiento:["admin-pedidos"],citas:["admin-citas"],agendas:["admin-citas"],reservaciones:["admin-mesas"],qr_mesa:["admin-mesas"],clientes:["admin-clientes"],
 cocina:["admin-cocina"],pagos:["admin-pedidos"],pos:["admin-pos"],caja:["admin-caja"],comprobantes:["admin-comprobantes"],inventario:["admin-inventario"],almacen:["admin-almacen"],compras:["admin-compras"],reportes:["admin-reportes"],
 mesas:["admin-cuentas","admin-comandas","admin-terminales"],cotizaciones:["admin-cotizaciones"],ordenes_servicio:["admin-cotizaciones"],fidelizacion:["admin-fidelizacion"],recetas:["admin-recetas"],automatizaciones:["admin-alertas"]
});
export function matrizFuncional(id,plan){
 const e=obtenerEstablecimiento(id);if(!e||!planes.some(p=>p.id===plan))throw Error("Ámbito de demostración inválido.");
 const disponibles=capacidades(e,plan).filter(m=>m.estadoEfectivo==="disponible"),esperadas=new Set(comunes);
 for(const m of disponibles){if(!Object.hasOwn(porCapacidad,m.id))throw Error("Capacidad disponible sin correspondencia administrativa: "+m.id);for(const k of porCapacidad[m.id])esperadas.add(k);}
 if(plan!=="p1"&&["turismo","barberia","taller","restaurante"].includes(e.giro))esperadas.add("admin-calendario");
 const rutas=enlacesAdmin(id,plan),actuales=Object.keys(rutas);
 const faltantes=[...esperadas].filter(k=>!Object.hasOwn(rutas,k)),extras=actuales.filter(k=>!esperadas.has(k));
 const requiereServidor=actuales.filter(k=>["admin-cuentas","admin-terminales"].includes(k));
 return {id,plan,giro:e.giro,nombre:e.nombre,limites:{usuarios:limitesPlanes[plan][0],sucursales:limitesPlanes[plan][1]},disponibles:disponibles.map(m=>m.id),enlaces:enlacesPublicosDemo(id,plan),rutas,esperadas:[...esperadas],requiereServidor,faltantes,extras,coherente:!faltantes.length&&!extras.length};
}
export function matrizCompleta(){return establecimientos.flatMap(e=>planes.map(p=>matrizFuncional(e.id,p.id)));}
