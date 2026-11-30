# 52.T.10 — Candidato estable de demostraciones, no producción
Referencia funcional inmutable: 61352e9073971a6cb2974d74a4159a294fa2d100; árbol c6ccde48f6a3f9782ebe2f376e1e5eef9915e574. Repositorio lapazimpresion3d/prueba-cloudflare, desarrollo. Predecesor 9g d668fafa86e7bbd6e171cb34d80280805f486eb3. main observado 9aa4805fe69f8b79f675e0170466a6a26938f381, no modificado. Comercial auditado de solo lectura en 2fc28da04382d4e840f4a65b3189001ef9914f34. El registro documental no sustituye al SHA funcional.
## Puerta de aceptación
Integrar este registro solo tras comprobar success de las tres CI exactas. Si falla alguna, corregir y actualizar SHA y evidencia.
- [Aceptación financiera 46351784126](https://github.com/lapazimpresion3d/prueba-cloudflare/actions/runs/46351784126): 606/606 Node, 9/9 Python, 44/44 recursos, success.
- [Recursos 46351784145](https://github.com/lapazimpresion3d/prueba-cloudflare/actions/runs/46351784145): 44/44, success.
- [Navegador 46351784208](https://github.com/lapazimpresion3d/prueba-cloudflare/actions/runs/46351784208): exigir success antes de integrar. Evidencia artifact revision-visual-y-rendimiento-52t9, retención siete días, regresion-final-http.json, rendimiento.json, contraste-ampliacion.json.
## Alcance
24 ámbitos, 48 accesos cliente/panel. Café Mirador P1; Barbería Élite P2; Mundo Mascotas y Torque Automotriz P3 (interno auto-servicio-bahia); El Comal y Bahía Tours P4. Todos admiten cuatro planes. Rutas /{slug}?plan=pN, /{slug}/panel?plan=pN. Precios 750/149, 1500/249, 2500/349, 3500/499 MXN + IVA; usuarios/sucursales 1/1, 3/1, 5/2, 10/3; V1 149/299/449/649 intacto.
9a–9c rendimiento, diseño, móvil/accesibilidad parcial; 9d perímetro; 9e recuperación selectiva e intentos cubiertos; 9f–9g matriz y correspondencia comercial; 9h regresión HTTP y recursos. Cuentas y terminales El Comal P3/P4 requieren servidor, no habilitado; comandas locales sí disponibles. Worker lapaz-demos-publicas, wrangler.demos-publicas.json, ASSETS únicamente.
## Reproducción local
Node 22, Python 3.12, Chromium. En copia del repositorio:
```bash
git fetch origin desarrollo
git worktree add --detach ../comal-candidato 61352e9073971a6cb2974d74a4159a294fa2d100
cd ../comal-candidato
python tests/aceptacion_financiera.py
node --test tests/*.test.mjs
node scripts/verificar-recursos-demo.mjs
npm install --no-save --no-package-lock playwright@1.55.0 wrangler@4.169.0
npx playwright install chromium
npx wrangler dev --local --config wrangler.demos-publicas.json --ip 127.0.0.1 --port 8787
```
En Linux CI instalar Chromium con --with-deps. En segunda terminal, misma copia, sin DEMO_URL externo, ejecutar en orden:
```bash
node tests/browser-regresion-http.mjs
node tests/browser-panel.mjs
node tests/browser-recuperacion.mjs
node tests/browser-intentos.mjs
node tests/browser-panel-recuperacion.mjs
node tests/browser-matriz-funcional.mjs
node tests/browser-estabilidad.mjs
node tests/browser-escaparate.mjs
node tests/browser-rendimiento.mjs
node tests/browser-accesibilidad.mjs
node tests/browser-contraste.mjs
```
Detener Wrangler con Ctrl+C. Solo datos ficticios.
## Publicación y reversión
No autorizadas. Verificar SHA servido y automatizaciones de Cloudflare, HTTPS, 48 rutas y flujos manuales (móvil/escritorio, zoom, teclado, lector de pantalla); registrar evidencia, límites, permisos, privacidad y aprobación previa. El registro comercial verificadas estaba vacío. No se ejecuta despliegue ni se confirma si un push dispara automatización externa. CI local no certifica seguridad, WCAG o producción.
Ante regresión, reproducir SHA aceptado en worktree; investigar diff y corregir con nuevo commit o revertir selectivamente tras revisar HEAD y dependencias. Sin reset/force ni reversión remota automática.
Pendientes: OIDC/MFA, autorización e aislamiento remoto, concurrencia e idempotencia transaccional, recuperación integral, CSP de scripts, cuotas, privacidad, piloto y comunicaciones reales. Borradores volátiles no sobreviven toda navegación; diario y respaldo solo módulos declarados. 52.S.3b–7 independiente. No activar D1/R2, secretos, pagos ni proveedores; no cambiar main, comercial, precios, contratos, DNS ni producción.
Siguiente 52.T.11a auditoría de pedidos directos conforme docs/plan-52.T.11-pedidos-directos.md, reutilizando carrito, extras, combos, cocina, zonas, cobros y recuperación.
