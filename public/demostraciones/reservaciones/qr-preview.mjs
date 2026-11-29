import {enlaceMesa} from "../mesas-practica.mjs";
import {qrSVG} from "../qr-tarjeta.mjs";
// Generación local, sin terceros; el QR apunta al mismo entorno que muestra el panel.
export function qrMesa(id,origen=location.origin){return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(qrSVG(enlaceMesa(origen,"p4",String(id))));}
