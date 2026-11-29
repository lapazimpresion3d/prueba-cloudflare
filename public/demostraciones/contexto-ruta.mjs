import {idInternoDemo,planesRepresentativos} from "./presentaciones.mjs";
export function contextoRuta(url){
 const u=new URL(url,"https://demo.invalid"),m=/^\/([a-z0-9-]+)(\/panel)?\/?$/.exec(u.pathname);
 if(!m)return null;
 const id=idInternoDemo(m[1]);if(!id)return null;
 const q=u.searchParams;
 if(["plan","negocio","vista"].some(k=>q.getAll(k).length>1))return null;
 const plan=q.get("plan")??planesRepresentativos[id],admin=!!m[2];
 if(!/^p[1-4]$/.test(plan)||q.has("negocio")&&q.get("negocio")!==id||q.has("vista")&&q.get("vista")!==(admin?"administracion":"negocio"))return null;
 const params=new URLSearchParams(q);params.set("negocio",id);params.set("plan",plan);if(admin)params.set("vista","administracion");else params.delete("vista");
 return {id,plan,admin,params};
}
export function parametrosDemo(url=location.href){const u=new URL(url,"https://demo.invalid");return contextoRuta(u)?.params??new URLSearchParams(u.search);}
