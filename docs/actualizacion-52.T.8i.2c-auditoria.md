# 52.T.8i.2c — Auditoría de almacenamiento (local)
Hallazgo corregido: directorio de clientes compartía clave por negocio; ahora incluye paquete. POS, cotizaciones, beneficios y portal P4 consultan el directorio correspondiente. Las revisiones de catálogo/perfil en memoria incluyen paquete.
## Familias revisadas
- Empresa, sucursales, personal y auditoría de configuración: clave empresa por negocio y plan.
- POS, caja, ventas, inventario, compras, recetas, cotizaciones y fidelización: estado POS por negocio y plan.
- Calendarios: negocio, plan y proveedor (Google histórico, Apple separado).
- Turismo: reservas, caja, catálogo, agenda y espera por plan; rentabilidad, intermediarios, promociones y costos efectivos exclusivos P4 de Bahía Tours.
- Pedidos, citas, mesas, carrito y ejemplos: cambios de 52.T.8i.2a; catálogo y perfil: 52.T.8i.2b.
- Directorio: corregido en esta etapa; registros históricos sin migración.
## Límites
El Worker público candidato llama atenderDemo con bindings vacíos; no habilita persistencia remota. En src/demostraciones.mjs se detectaron consultas de perfil de servidor por sesión y establecimiento sin plan; no se modifica el esquema ni se autoriza activar servidor. Se requiere auditoría remota específica antes de habilitarlo. Esta revisión no certifica todas las claves de todos los archivos ni seguridad de multitenencia real. Pendiente validación de navegador y auditoría residual.
