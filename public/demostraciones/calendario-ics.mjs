import {eventoCalendario,zonaCalendario} from "./calendario-practica.mjs";
const fmt=new Intl.DateTimeFormat("en-CA",{timeZone:zonaCalendario,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
function utc(local){const target=Date.parse(local+"Z");let n=target;for(let i=0;i<4;i++){const p=Object.fromEntries(fmt.formatToParts(new Date(n)).map(x=>[x.type,x.value]));const actual=Date.parse(p.year+"-"+p.month+"-"+p.day+"T"+p.hour+":"+p.minute+":"+p.second+"Z");if(actual===target)return compact(new Date(n));n+=target-actual;}throw Error("Hora local no representable.");}
const compact=d=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
const esc=s=>s.replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/;/g,"\\;").replace(/,/g,"\\,");
function fold(s){const enc=new TextEncoder();let line="",out=[];for(const ch of s){if(enc.encode(line+ch).length>75){out.push(line);line=" ";}line+=ch;}out.push(line);return out.join("\r\n");}
export function calendarioICS(lista,contexto,ahora=new Date()){
 if(!Array.isArray(lista)||lista.length>500||!/^[-a-z0-9:]{1,100}$/.test(contexto))throw Error("Exportación inválida.");
 const eventos=lista.map(eventoCalendario);if(new Set(eventos.map(e=>e.id)).size!==eventos.length)throw Error("Eventos duplicados.");
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Lapazimpresion3d//Demo calendario//ES","CALSCALE:GREGORIAN","METHOD:PUBLISH"];
 for(const e of eventos){const uid=Array.from(new TextEncoder().encode(contexto+":"+e.id),x=>x.toString(16).padStart(2,"0")).join("")+"@demos.lapazimpresion3d.com";lines.push("BEGIN:VEVENT","UID:"+uid,"DTSTAMP:"+compact(ahora),"DTSTART:"+utc(e.inicio),"DTEND:"+utc(e.fin),"SUMMARY:"+esc(e.titulo),"DESCRIPTION:Evento ficticio de demostración. No es una reserva real.","END:VEVENT");}
 return lines.concat("END:VCALENDAR").map(fold).join("\r\n")+"\r\n";
}
