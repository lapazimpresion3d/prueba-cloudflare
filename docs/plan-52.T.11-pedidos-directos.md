# 52.T.11 — Fortalecimiento de pedidos directos y entregas a domicilio

Estado: 11a auditoría documentada y pruebas base preparadas; 11b–j pendientes de implementación. Consultar docs/actualizacion-52.T.11a-auditoria-pedidos-directos.md. Objetivo: complementar marketplaces como Uber Eats con un canal propio de pedidos, recogida y reparto, sin prometer captación de consumidores ni una red de repartidores propia del proveedor.

## Secuencia de implementación
| Etapa | Alcance | Propuesta de paquete |
|---|---|---|
| 52.T.11a | Auditoría competitiva, recorrido cliente y encargado; reutilizar extras, combos, zonas, cocina, seguimiento y cobros existentes antes de duplicar | P2–P4 |
| 52.T.11b | Avisos sonoros con consentimiento y alternativa visual; aceptación/rechazo, tiempos estimados de preparación y disponibilidad | P2+ |
| 52.T.11c | Pedidos programados, repetir pedido con revisión de precios y existencias, modificadores y extras | P2+ |
| 52.T.11d | Editor de zonas, mínimos, tarifas por zona/distancia, mapa opcional y validación de cobertura | P3+ |
| 52.T.11e | Repartidores propios del comercio, asignación, estados de entrega, incidencias, seguimiento y conciliación | P4 |
| 52.T.11f | Pago en línea Mercado Pago: sandbox privado, webhooks autenticados, idempotencia, devoluciones y conciliación | Por validar |
| 52.T.11g | PWA instalable, actualización segura, reintentos y notificaciones optativas; nunca cachear datos sensibles | P2+ |
| 52.T.11h | Cupones de pedido directo, fidelización, métricas de conversión, costos y margen por canal | P4 |
| 52.T.11i | Evaluación Uber Direct u otros operadores: disponibilidad local, contrato, tarifas, API y privacidad; adaptador opcional solo si viable | Complemento por evaluar |
| 52.T.11j | Validación integral de cliente, cocina, caja y reparto; accesibilidad, móvil, aislamiento, pruebas de fallos, piloto y documentación comercial | P2–P4 |

## Condiciones
- Primero cerrar 52.T.9 y 52.T.10 como versión candidata estable; T.11 será una ampliación posterior, con auditoría inicial reutilizable.
- El reparto propio lo organiza el comercio; no se promete flota ni adquisición de clientes. Conservar pedidos en mesa, recoger y WhatsApp como opciones.
- Los precios y paquetes vigentes no cambian. La asignación de nuevas funciones por paquete es provisional; revisar costes de mapas, mensajes, pagos y logística antes de ofertar.
- Demo local con datos ficticios, sin GPS real, cargos, cuentas externas ni mensajes reales. No mostrar una simulación como integración operativa.
- Antes de pagos, notificaciones o entregas reales: aislamiento remoto por comercio/paquete, autorización, consentimiento, minimización de domicilio y geolocalización, expiración, revocación, secretos en servidor, pruebas de concurrencia y recuperación.
- No modificar main, producción, D1/R2 remotos, DNS ni repositorio comercial sin autorización específica. No activar proveedores ni contratar servicios.
- Criterio de salida: pedido completo sin duplicados, precio y envío recalculados, disponibilidad validada, estados coherentes, permisos y recuperación, experiencia móvil, costos documentados y aceptación explícita previa a publicación.

## Canales externos (ampliación de diseño)
Separar enlace comercial a Uber Eats (sin API), Marketplace (entrada de pedidos y sincronización autorizada) y Uber Direct (cotización y logística para pedidos propios). Adaptadores opcionales por establecimiento, sin secretos en cliente, sin habilitación ni cobros. Evaluar en 11i cobertura, permisos y costos; Marketplace después de Direct si viable. No altera derechos ni precios de paquetes.
