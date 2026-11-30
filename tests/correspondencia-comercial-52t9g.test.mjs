import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {planes,limitesPlanes} from "../public/demostraciones/config.mjs";
import {enlacesPublicosDemo,idInternoDemo,idPublicoDemo,enlaceCotizacion,planesRepresentativos} from "../public/demostraciones/presentaciones.mjs";
import {matrizCompleta} from "../public/demostraciones/matriz-funcional.mjs";
import {destinoDemo} from "../src/rutas-publicas-demo.mjs";
const c=JSON.parse(readFileSync(new URL("./fixtures/comercial-2026-11-29.json",import.meta.url),"utf8"));
test("Correspondencia con instantánea comercial versionada: precios, límites y 48 rutas, no prueba de producción",()=>{
 assert.equal(c.planes.length,4);assert.equal(c.negocios.length,6);
 for(const p of c.planes){const d=planes.find(x=>x.id===p.id);assert.equal(d.nombre,p.nombre);assert.equal(d.implementacion,p.implementacion);assert.equal(d.mensualidad,p.mensualidad);assert.deepEqual(limitesPlanes[p.id],p.limites);}
 const rutas=new Set();for(const n of c.negocios){const id=idInternoDemo(n.id);assert.ok(id);assert.equal(idPublicoDemo(id),n.id);assert.equal(planesRepresentativos[id],n.representativo);
 for(const p of c.planes){const l=enlacesPublicosDemo(n.id,p.id);assert.deepEqual(l,{negocio:"/"+n.id+"?plan="+p.id,administracion:"/"+n.id+"/panel?plan="+p.id});for(const ruta of Object.values(l)){rutas.add(ruta);assert.ok(destinoDemo(new URL(ruta,c.baseDemo)));}
 assert.equal(enlaceCotizacion(id,p.id),c.baseComercial+"/cotizacion-web.html?paquete="+p.slug+"&giro="+n.giro+"#precios-paquetes");}}
 assert.equal(rutas.size,48);assert.equal(c.publicacion.verificadas.length,0);assert.equal(c.publicacion.vistasPracticaPublicas,true);
});
const mapa={
 "Página bilingüe":"turismo_bilingue","Catálogo de productos y servicios":"catalogo","Carrito y pedidos desde la página":"pedidos","Pedidos desde las mesas":"qr_mesa","Seguimiento de pedidos":"seguimiento","Gestión de clientes":"clientes",
 "Reservaciones y agenda":{turismo:"turismo_reservas",restaurante:"reservaciones",barberia:"citas",taller:"citas"},
 "Calendario básico de actividades":"@admin-calendario","Calendario avanzado y conflictos externos":"@admin-calendario",
 "Listas de espera y control de ocupación":"turismo_reservas","Boletos digitales con QR":"turismo_reservas","Gestión de participantes y pasajeros":"turismo_reservas","Control de asistencia y abordaje con QR":"turismo_recursos",
 "Registro manual de pagos":"pagos","Punto de venta":"pos","Gestión de caja":{turismo:"turismo_cobros",otro:"caja"},"Tickets y comprobantes":"comprobantes","Inventario básico":"inventario","Almacenes, traspasos y compras":["almacen","compras"],"Recetas e insumos":"recetas","Cotizaciones y órdenes de servicio":["cotizaciones","ordenes_servicio"],"Pantalla de cocina y comandas":"cocina","Gestión de recursos y salidas":"turismo_recursos","Anticipos, saldos y devoluciones":"turismo_cobros","Reportes operativos y financieros":{turismo:"turismo_reportes",otro:"reportes"},"Costos y rentabilidad":"turismo_costos","Intermediarios y comisiones":"turismo_costos","Promociones y fidelización":{turismo:"turismo_costos",otro:"fidelizacion"},"Alertas y automatizaciones":{turismo:"turismo_costos",otro:"automatizaciones"}
};
test("Funciones anunciadas como demo: correspondencia de módulos según giro y nivel, no equivalencia contractual",()=>{
 for(const [nombre,f] of Object.entries(c.funciones))if(f.estado==="demo")assert.ok(Object.hasOwn(mapa,nombre),nombre);
 for(const row of matrizCompleta()){const n=c.negocios.find(x=>idInternoDemo(x.id)===row.id),p=c.planes.find(x=>x.id===row.plan);for(const nombre of p.funciones){const f=c.funciones[nombre];assert.ok(f,nombre);if(f.estado!=="demo"||!f.giros.includes(n.giro))continue;const m=mapa[nombre];const v=typeof m==="object"&&!Array.isArray(m)?m[n.giro]??m.otro:m;assert.ok(v,nombre);
 for(const id of [].concat(v)){const ok=id.startsWith("@")?Object.hasOwn(row.rutas,id.slice(1)):row.disponibles.includes(id);assert.ok(ok,row.id+"/"+row.plan+": "+nombre+" -> "+id);}
 }}
});
