import test from "node:test";import assert from "node:assert/strict";
import {establecimientos} from "../public/demostraciones/establecimientos.mjs";
import {planes} from "../public/demostraciones/config.mjs";
import {admitePedidos,modalidadesPedido,resumirPedidoConfirmado,crearPedidosPractica} from "../public/demostraciones/pedidos-practica.mjs";
import {admiteCocina,comandasActivas,nuevosListos} from "../public/demostraciones/cocina-practica.mjs";
import {crearIntentoLocal} from "../public/demostraciones/intentos-locales.mjs";
import {seleccionPedido} from "../public/demostraciones/clientes-practica.mjs";
import {resumenCobros} from "../public/demostraciones/cobros-practica.mjs";
const storage=()=>{const m=new Map();return {m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
const ahora=()=>Date.parse("2026-11-27T19:00:00Z");
test("canal directo reutiliza nueve ámbitos, 18 modalidades; no habilita P1 ni servicios",()=>{let n=0;for(const e of establecimientos)for(const p of planes){const ok=p.id!=="p1"&&["cafeteria","restaurante","tienda"].includes(e.giro);assert.equal(admitePedidos(e.id,p.id),ok);if(ok){n++;assert.ok(["recoger","domicilio"].every(k=>modalidadesPedido(e.id).some(m=>m.id===k)));}}assert.equal(n,9);});
const s=storage();
for(const e of establecimientos)for(const p of planes){if(!admitePedidos(e.id,p.id))continue;
test("canal directo existente "+e.id+" "+p.id,()=>{let folio=0;const clave="lapaz:demo:pedidos:v1:"+e.id+":"+p.id,repo=crearPedidosPractica(s,e.id,p.id,{ahora,folio:()=>e.id+"-"+p.id+"-"+(++folio)});const producto=({"cafe-mirador":"espresso","taqueria-el-comal":"pastor","mundo-mascotas":"correa"})[e.id];assert.ok(producto);
 const otros=[...s.m].filter(([k])=>k!==clave);
 for(const modalidad of ["recoger","domicilio"]){const lineas=[{id:producto,cantidad:4,...(e.id==="taqueria-el-comal"?{opciones:{omitir:["cebolla"],extras:["queso"],variante:""}}:{})}],cliente=seleccionPedido({cliente:"cliente-1",pago:"efectivo",nota:"",direccion:"domicilio-1"},modalidad,e.giro),r=resumirPedidoConfirmado(e.id,e.catalogo,lineas,modalidad,cliente,"actual",ahora());const datos={lineas,modalidad,cliente,esperado:JSON.stringify(r)};const ejecutar=(d,op)=>repo.crear(e.catalogo,d.lineas,d.modalidad,d.cliente,"actual",op,d.esperado);const intento=crearIntentoLocal(s,clave+":intento-prueba",clave,repo.tieneOperacion,ejecutar,{id:()=> "directo-"+modalidad});const pedido=intento.iniciar(datos);assert.equal(pedido.total,r.total);assert.equal(ejecutar(datos,"directo-"+modalidad).folio,pedido.folio);assert.equal(intento.estado().estado,"ausente");assert.throws(()=>ejecutar({...datos,lineas:[{id:producto,cantidad:1}]},"directo-"+modalidad));
 if(admiteCocina(e.id,p.id))assert.ok(comandasActivas(repo.leer()).some(x=>x.folio===pedido.folio));
 repo.cambiar(pedido.folio,"recibido","preparando");const prev=new Map(repo.leer().map(x=>[x.folio,x.estado]));repo.cambiar(pedido.folio,"preparando","listo");assert.deepEqual(nuevosListos(prev,repo.leer()),[pedido.folio]);assert.throws(()=>repo.cambiar(pedido.folio,"listo","entregado"));repo.cobrar(pedido.folio,{accion:"registrar",revision:0,totalEsperado:pedido.total,metodo:"efectivo",recibidoCentavos:pedido.total});repo.cambiar(pedido.folio,"listo","entregado");assert.equal(repo.leer().find(x=>x.folio===pedido.folio).total,pedido.total);
 }
 const registros=repo.leer();assert.equal(registros.length,2);assert.ok(registros.every(x=>x.estado==="entregado"));assert.equal(resumenCobros(registros).cobrado,registros.reduce((n,x)=>n+x.total,0));assert.deepEqual([...s.m].filter(([k])=>k!==clave),otros);
});}
