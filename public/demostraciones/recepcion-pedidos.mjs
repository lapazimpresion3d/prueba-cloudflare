// Decision metadata for direct local orders; historical and table orders keep their existing flow.
export const motivosRechazo=Object.freeze(["Producto no disponible","Capacidad de preparación agotada","Fuera de horario","No se puede atender la entrega","Otro motivo de práctica"]);
export function requiereRecepcion(p){return p?.recepcion?.estado==="pendiente";}
export function validarRecepcion(p){
 const r=p.recepcion;if(r===undefined)return true;
 if(!["recoger","domicilio"].includes(p.modalidad)||!r||!["pendiente","aceptado","rechazado"].includes(r.estado))return false;
 if(r.estado==="pendiente")return Object.keys(r).length===1&&["recibido","cancelado"].includes(p.estado)&&!p.cobro;
 if(!Number.isSafeInteger(r.fecha)||r.fecha<p.creado)return false;
 if(r.estado==="rechazado")return Object.keys(r).length===3&&p.estado==="cancelado"&&!p.cobro&&motivosRechazo.includes(r.motivo)&&p.historial.at(-1)?.fecha===r.fecha;
 return Object.keys(r).length===4&&Number.isInteger(r.minutos)&&r.minutos>=5&&r.minutos<=180&&Number.isSafeInteger(r.listoEstimado)&&r.listoEstimado===r.fecha+r.minutos*60000;
}
export function decidirRecepcion(p,d,fecha){
 if(!requiereRecepcion(p)||p.estado!=="recibido"||p.cobro||!Number.isSafeInteger(fecha)||fecha<p.creado)throw Error("El pedido cambió o ya no espera una decisión.");
 if(d?.accion==="aceptar"&&Number.isInteger(d.minutos)&&d.minutos>=5&&d.minutos<=180)return {...p,recepcion:{estado:"aceptado",fecha,minutos:d.minutos,listoEstimado:fecha+d.minutos*60000}};
 if(d?.accion==="rechazar"&&motivosRechazo.includes(d.motivo))return {...p,estado:"cancelado",recepcion:{estado:"rechazado",fecha,motivo:d.motivo},historial:[...p.historial,{estado:"cancelado",fecha}]};
 throw Error("Selecciona un motivo válido o un tiempo de 5 a 180 minutos.");
}
export function textoRecepcion(p){const r=p?.recepcion;if(!r)return "";if(r.estado==="pendiente")return p.estado==="cancelado"?"Cancelado antes de aceptación":"Esperando aceptación del negocio";if(r.estado==="rechazado")return "Rechazado: "+r.motivo;if(r.estado==="aceptado")return "Aceptado · Preparación estimada: "+r.minutos+" min · "+new Date(r.listoEstimado).toLocaleTimeString("es-MX",{hour:"2-digit",minute:"2-digit",timeZone:"America/Mazatlan"})+" (hora de La Paz)";return "";}
export function detectarNuevosPedidos(){let ambito=null;const vistos=new Set();return {consultar(pedidos,origen){if(origen!==ambito){ambito=origen;vistos.clear();for(const p of pedidos)vistos.add(p.folio);return [];}const nuevos=[];for(const p of pedidos){if(!vistos.has(p.folio)&&p.estado==="recibido")nuevos.push(p.folio);vistos.add(p.folio);}return nuevos;},reiniciar(){ambito=null;vistos.clear();}};}
