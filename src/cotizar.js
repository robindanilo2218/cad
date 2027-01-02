/* ================= COTIZACIÓN =================
   Del plano a la cotización para el cliente: mano de obra por punto (los puntos se cuentan solos), materiales de la Lista con los
   precios guardados (la ganancia va dentro, sin que se vea), otros cobros, IVA, anticipo y vigencia. Sale en PDF para guardar o
   compartir, y un resumen para WhatsApp. Tus datos y tus precios se quedan en este aparato; los del cliente, con el plano. */
var CQ={KEY:"plano-elec-cot",pdf:null,urls:[]};
var CQ_MO=[["luz","Punto de luz","punto de luz","puntos de luz"],["toma","Tomacorriente","tomacorriente","tomacorrientes"],["int","Interruptor","interruptor","interruptores"],
  ["esp","Salida especial (240 V, aire, ducha, bomba…)","salida especial","salidas especiales"],["dat","TV, datos y timbre","salida de TV, datos o timbre","salidas de TV, datos o timbre"],
  ["tab","Tablero: instalar y conectar","tablero","tableros"],["reg","Registro de cemento","registro de cemento","registros de cemento"]];
/* mano de obra sugerida (Q por punto). Lo publicado en Guatemala: Q100 a Q300 por punto de luz o toma y Q75 a Q200 la hora; tablero y registro son estimaciones */
var CQ_NIV=[["Económico",{luz:100,toma:100,int:100,esp:150,dat:100,tab:500,reg:150}],["Medio",{luz:150,toma:150,int:150,esp:250,dat:150,tab:1000,reg:250}],["Alto",{luz:250,toma:250,int:200,esp:400,dat:250,tab:1800,reg:400}]];
var CQ_DE={luz:"luz",apl:"luz",lin:"luz",ref:"luz",emerg:"luz",humo:"luz",t120:"toma",gfci:"toma",sw:"int",sw2:"int",sw3:"int",t240:"esp",ac:"esp",vent:"esp",ext:"esp",ducha:"esp",cal:"esp",bomba:"esp",est:"esp",
  mot1:"esp",mot3:"esp",masa:"esp",moli:"esp",pica:"esp",mezc:"esp",tv:"dat",dat:"dat",timb:"dat",tab:"tab",cro:"reg",crr:"reg"};
var CQ_NOTA="Incluye lo descrito arriba. No incluye picado ni resanado de paredes, trámites de la empresa eléctrica, ni luminarias o aparatos que no aparezcan en la lista. Los trabajos extra se cotizan aparte.";
function cqYo(){
  var d={nom:"",tel:"",nit:"",dir:"",logo:"",mo:{},gan:0,mat:"inc",det:1,iva:"inc",ivp:12,ant:50,vig:15,nota:CQ_NOTA,plano:0,pr:{}},o=null,k;
  try{o=JSON.parse(localStorage.getItem(CQ.KEY))}catch(_){}
  if(o&&typeof o==="object")for(k in d)if(o[k]!==undefined&&typeof o[k]===typeof d[k])d[k]=o[k];
  if(!d.pr||typeof d.pr!=="object")d.pr={};
  return d;
}
function cqPon(k,v){var y=cqYo();y[k]=v;try{localStorage.setItem(CQ.KEY,JSON.stringify(y))}catch(_){toast("No se pudo guardar (¿el logo es muy grande?)")}CQ.pdf=null}
function cqCli(){return S.cot||{}}
function cqCliPon(k,v){
  if(!S.cot)S.cot={};
  if(k==="ex"){if(v.length)S.cot.ex=v;else delete S.cot.ex}else if(v)S.cot[k]=v;else delete S.cot[k];
  if(!Object.keys(S.cot).length)delete S.cot;
  CQ.pdf=null;
}
function cqR(v){return Math.round(v*100)/100}
function cqNum(s){
  s=String(s).replace(/[^\d.,-]/g,"");
  if(s.indexOf(",")>=0&&s.indexOf(".")>=0)s=s.replace(/,/g,"");else s=s.replace(",",".");
  var n=parseFloat(s);return n>0?n:0;
}
function cqFecha(d){var p=function(n){return(n<10?"0":"")+n};return p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear()}
function cqNumero(){return cqCli().num||stamp().replace(/-/g,"")+"-1"}
function cqObra(){return(S.cj&&S.cj.ob)||""}
function cqLugar(){return cqCli().lug||(S.cj&&S.cj.ub)||""}

/* ---------- las cuentas ---------- */
function cqCalc(){
  var yo=cqYo(),c=cqCli(),n={};
  allSyms().forEach(function(s){var k=CQ_DE[s.t];if(k&&s.on!==0)n[k]=(n[k]||0)+1});
  var mo=CQ_MO.filter(function(m){return n[m[0]]}).map(function(m){var p=+yo.mo[m[0]]||0;return{k:m[0],d:m[1],q:n[m[0]],p:p,t:cqR(p*n[m[0]])}});
  var B=computeBOM(),mat=[],sin=0,gan=1+(+yo.gan||0)/100;
  function fila(r,ex,s){
    var f=prFilaDe(r,ex,s);if(!f||!(f.qty>0))return;
    var b=prMejor(f),p=b?cqR(b.p*gan):null;if(!b)sin++;
    mat.push({d:r.d,q:f.qty,un:f.un,p:p,t:p==null?0:cqR(p*f.qty)});
  }
  B.sections.forEach(function(sec){sec.rows.forEach(function(r){fila(r,false,sec.k)})});
  B.extras.forEach(function(r){fila(r,true,"D")});
  var q=cqTotales(yo,mo,mat,(c.ex||[]).filter(function(x){return x.d||x.m>0}),sin);q.n=n;q.t="ele";
  return q;
}
function cqTotales(yo,mo,mat,ot,sin){
  function suma(a,k){return cqR(a.reduce(function(t,x){return t+(+x[k]||0)},0))}
  var sMO=suma(mo,"t"),sMat=yo.mat==="cli"?0:suma(mat,"t"),sOt=suma(ot,"m"),base=cqR(sMO+sMat+sOt),iv=+yo.ivp||0,iva=0,total=base;
  if(yo.iva==="des")iva=cqR(base-base/(1+iv/100));
  else if(yo.iva==="sum"){iva=cqR(base*iv/100);total=cqR(base+iva)}
  var ant=cqR(total*(+yo.ant||0)/100);
  return{yo:yo,mo:mo,mat:mat,sin:sin,ot:ot,sMO:sMO,sMat:sMat,sOt:sOt,base:base,iva:iva,total:total,ant:ant,saldo:cqR(total-ant)};
}
function cqDesc(q){
  var t=CQ_MO.filter(function(m){return q.n[m[0]]}).map(function(m){var k=q.n[m[0]];return k+" "+(k===1?m[2]:m[3])});
  if(!t.length)return"Instalación eléctrica.";
  return"Instalación eléctrica: "+(t.length>1?t.slice(0,-1).join(", ")+" y "+t[t.length-1]:t[0])+".";
}
function cqTexto(q){
  var yo=q.yo,c=cqCli(),L=["*Cotización"+(q.titulo?" · "+q.titulo:"")+" N° "+(q.num||cqNumero())+"*"];
  if(c.cli)L.push("Para: "+c.cli);
  if(cqObra())L.push("Obra: "+cqObra());
  L.push(q.desc||cqDesc(q),"");
  if(q.grupos){q.grupos.forEach(function(g){L.push("• "+g.n+": "+prMoneda(g.q.total))});L.push("")}
  if(q.sMO)L.push("Mano de obra: "+prMoneda(q.sMO));
  if(q.grupos){if(q.sMat)L.push("Materiales: "+prMoneda(q.sMat))}
  else if(yo.mat==="cli")L.push("Materiales: los compra usted (le paso la lista)");
  else if(q.sMat)L.push("Materiales: "+prMoneda(q.sMat)+(q.sin?" (faltan "+q.sin+" por cotizar)":""));
  else if(q.sin)L.push("Materiales: se cotizan aparte");
  if(q.sOt)L.push("Otros: "+prMoneda(q.sOt));
  if(yo.iva==="sum")L.push("IVA "+yo.ivp+" %: "+prMoneda(q.iva));
  L.push("*Total: "+prMoneda(q.total)+"*");
  if(yo.ant>0)L.push("Anticipo "+yo.ant+" %: "+prMoneda(q.ant));
  if(yo.vig>0)L.push("Válida "+yo.vig+" días.");
  if(yo.nom||yo.tel)L.push("",[yo.nom,yo.tel].filter(Boolean).join(" · "));
  return L.join("\n");
}
/* el número para wa.me: los de Guatemala tienen 8 cifras y llevan 502 delante */
function cqTel(t){var d=String(t||"").replace(/\D/g,"");return d.length===8?"502"+d:(d.length>8?d:"")}

/* ---------- el PDF ---------- */
function cqMide(s,size,b){var c=cqMide.c||(cqMide.c=document.createElement("canvas").getContext("2d"));c.font=(b?"700 ":"400 ")+size+"px Helvetica, Arial, sans-serif";return c.measureText(String(s)).width}
function cqCorta(s,size,maxW,b){
  var out=[];
  String(s).split("\n").forEach(function(par){
    var cur="";
    par.split(/\s+/).forEach(function(w){var t=cur?cur+" "+w:w;if(cur&&cqMide(t,size,b)>maxW){out.push(cur);cur=w}else cur=t});
    out.push(cur);
  });
  return out;
}
/* texto en letra de imprenta (no la de cuaderno): va a la capa de letras de la hoja */
function cqT(x,y,s,o){
  o=o||{};var size=o.s||14;
  TXSINK.push({x:x,y:y,s:String(s),size:size,anchor:o.a||"start",sans:1,bold:o.b?1:0,fill:o.c||"#1f2937",op:1,rot:0,halo:0,w:cqMide(s,size,o.b)});
}
function cqBloques(q,logo){
  var yo=q.yo,c=cqCli(),B=[],AZ="#1d3a8a",GR="#6b7280",X0=60,X1=790,hoy=new Date(),hasta=new Date(hoy.getTime()+(+yo.vig||0)*864e5);
  function linea(g,y,col,w){el(g,"line",{x1:X0,y1:y,x2:X1,y2:y,stroke:col||"#e5e7eb","stroke-width":w||1})}
  /* encabezado */
  B.push({h:124,d:function(g,y){
    var x=X0+(logo?logo.w+16:0),yy=y+24;
    cqT(x,yy,yo.nom||(q.t&&q.t!=="ele"?"Construcción y acabados":"Instalaciones eléctricas"),{s:23,b:1,c:AZ});
    [yo.tel&&"Tel. "+yo.tel,yo.nit&&"NIT "+yo.nit,yo.dir].filter(Boolean).forEach(function(s){yy+=19;cqT(x,yy,cqCorta(s,13,380)[0],{s:13,c:GR})});
    cqT(X1,y+28,"COTIZACIÓN",{s:28,b:1,a:"end",c:AZ});
    cqT(X1,y+50,"N° "+(q.num||cqNumero()),{s:13,a:"end"});
    cqT(X1,y+68,"Fecha: "+cqFecha(hoy),{s:13,a:"end"});
    if(yo.vig>0)cqT(X1,y+86,"Válida hasta: "+cqFecha(hasta),{s:13,a:"end"});
    if(q.titulo)cqT(X1,y+103,q.titulo.toUpperCase(),{s:12,b:1,a:"end",c:AZ});
    linea(g,y+108,AZ,2.4);
  }});
  /* cliente y obra */
  var desc=cqCorta(q.desc||cqDesc(q),13,340),cli=[c.tel&&"Tel. "+c.tel,cqLugar()].filter(Boolean);
  B.push({h:Math.max(78,44+desc.length*17+(cqObra()?20:0),44+cli.length*18)+12,d:function(g,y){
    cqT(X0,y+12,"CLIENTE",{s:11,b:1,c:GR});cqT(X0,y+32,c.cli||"—",{s:17,b:1});
    var yy=y+32;cli.forEach(function(s){yy+=18;cqT(X0,yy,cqCorta(s,13,320)[0],{s:13})});
    cqT(440,y+12,"OBRA",{s:11,b:1,c:GR});
    var z=y+32;if(cqObra()){cqT(440,z,cqObra(),{s:17,b:1});z+=20}
    desc.forEach(function(s){cqT(440,z,s,{s:13});z+=17});
  }});
  /* la tabla */
  var cab={h:32,d:function(g,y){
    el(g,"rect",{x:X0,y:y,width:X1-X0,height:24,rx:4,fill:"#e8eefc"});
    cqT(X0+10,y+17,"Descripción",{s:12,b:1,c:AZ});cqT(566,y+17,"Cant.",{s:12,b:1,a:"end",c:AZ});cqT(676,y+17,"Precio",{s:12,b:1,a:"end",c:AZ});cqT(X1-8,y+17,"Total",{s:12,b:1,a:"end",c:AZ});
  }};
  B.push(cab);
  function titulo(s){B.push({h:26,tabla:1,d:function(g,y){cqT(X0+4,y+18,s,{s:12,b:1,c:AZ})}})}
  function fila(d,cant,p,t){
    var L=cqCorta(d,13,400);
    B.push({h:5+L.length*16,tabla:1,d:function(g,y){
      L.forEach(function(s,i){cqT(X0+10,y+14+i*16,s,{s:13})});
      cqT(566,y+14,cant,{s:13,a:"end"});if(p!=null)cqT(676,y+14,p,{s:13,a:"end"});cqT(X1-8,y+14,t,{s:13,a:"end"});
      linea(g,y+5+L.length*16-1);
    }});
  }
  function subtotal(s,v){B.push({h:26,tabla:1,d:function(g,y){cqT(676,y+18,s,{s:12.5,b:1,a:"end",c:GR});cqT(X1-8,y+18,prMoneda(v),{s:13,b:1,a:"end"})}})}
  function cant(m){return(m.un?fmtDec(m.q,2,false)+" "+(m.un==="pieza"?"pzas":m.un):String(m.q))}
  /* mano de obra, materiales y otros de una cotización; devuelve su lista de compras si los materiales no van en el total */
  function partes(q,yo,solo){
    if(q.mo.length){titulo(solo?"MANO DE OBRA":"Mano de obra");q.mo.forEach(function(m){fila(m.d,cant(m),prMoneda(m.p),prMoneda(m.t))});if(solo)subtotal("Subtotal mano de obra",q.sMO)}
    var conPr=q.mat.length-q.sin,lista=q.mat.length>0&&(yo.mat==="cli"||!conPr);   // sin ningún precio no se inventa un Q 0.00: la lista va al final
    if(q.mat.length){
    titulo(solo?"MATERIALES":"Materiales");
    if(yo.mat==="cli")fila("Los materiales los compra el cliente (lista al final).","",null,"—");
    else if(!conPr)fila("No van en este total: se cotizan aparte (lista al final).","",null,"—");
    else if(yo.det){q.mat.forEach(function(m){fila(m.d,cant(m),m.p==null?"por confirmar":prMoneda(m.p),m.p==null?"—":prMoneda(m.t))});subtotal(q.sin?"Subtotal materiales con precio":"Subtotal materiales",q.sMat)}
    else fila(q.matTxt||"Materiales para la instalación (cajas, tubo, cable, tomas, interruptores y accesorios).","1",null,prMoneda(q.sMat));
    }
    if(q.ot.length){titulo(solo?"OTROS":"Otros");q.ot.forEach(function(x){fila(x.d||"Otro cobro","",null,prMoneda(x.m||0))})}
    return lista;
  }
  var listas=[];
  if(q.grupos)q.grupos.forEach(function(g){
    B.push({h:34,tabla:1,d:function(gg,y){el(gg,"rect",{x:X0,y:y+6,width:X1-X0,height:24,rx:4,fill:"#e8eefc"});cqT(X0+10,y+23,g.n.toUpperCase(),{s:13,b:1,c:AZ})}});
    if(partes(g.q,g.q.yo,false))listas.push(g);
    subtotal("Subtotal "+g.n.toLowerCase(),g.q.base);
  });
  else if(partes(q,yo,true))listas.push({n:"",q:q});
  /* totales */
  var tt=[];
  if(yo.iva==="sum"){tt.push(["Subtotal",prMoneda(q.base)]);tt.push(["IVA "+yo.ivp+" %",prMoneda(q.iva)])}
  tt.push(["TOTAL",prMoneda(q.total),1]);
  if(yo.iva==="des")tt.push(["Incluye IVA "+yo.ivp+" %",prMoneda(q.iva)]);
  if(yo.iva==="inc")tt.push(["IVA incluido",""]);
  if(yo.ant>0){tt.push(["Anticipo "+yo.ant+" %",prMoneda(q.ant)]);tt.push(["Saldo al terminar",prMoneda(q.saldo)])}
  B.push({h:16+tt.length*22+10,d:function(g,y){
    var yy=y+8;
    el(g,"line",{x1:430,y1:yy,x2:X1,y2:yy,stroke:AZ,"stroke-width":1.6});
    tt.forEach(function(r){yy+=r[2]?28:21;cqT(640,yy,r[0],{s:r[2]?19:13,b:r[2],a:"end",c:r[2]?AZ:GR});cqT(X1-8,yy,r[1],{s:r[2]?19:13,b:r[2],a:"end",c:r[2]?AZ:undefined})});
  }});
  /* condiciones y firma */
  var notas=cqCorta((q.nota!=null?q.nota:yo.nota)||"",12.5,710),conPr=q.mat.length-q.sin;
  if(q.sin&&conPr&&yo.mat!=="cli")notas.push("El total no incluye "+q.sin+(q.sin===1?" material que falta":" materiales que faltan")+" por cotizar.");
  if(!notas.join("").trim())notas=[];
  /* condiciones y firma van juntas (salvo un texto larguísimo): no quede un renglón suelto en otra hoja */
  var junto=notas.length<=30;
  if(notas.length&&!junto){
    B.push({h:26,d:function(g,y){cqT(X0,y+20,"CONDICIONES",{s:11,b:1,c:GR})}});
    notas.forEach(function(s){B.push({h:17,d:function(g,y){cqT(X0,y+13,s,{s:12.5})}})});
  }
  B.push({h:(junto&&notas.length?26+notas.length*17:0)+74,d:function(g,y){
    if(junto&&notas.length){cqT(X0,y+20,"CONDICIONES",{s:11,b:1,c:GR});y+=26;notas.forEach(function(s){cqT(X0,y+13,s,{s:12.5});y+=17})}
    el(g,"line",{x1:X0,y1:y+50,x2:360,y2:y+50,stroke:"#374151","stroke-width":1});
    el(g,"line",{x1:470,y1:y+50,x2:X1,y2:y+50,stroke:"#374151","stroke-width":1});
    cqT(X0,y+66,"Aceptado por (nombre y firma)",{s:12,c:GR});cqT(470,y+66,"Fecha",{s:12,c:GR});
  }});
  /* la lista de compras, sin precios */
  if(listas.length){
    B.push({h:44,salto:1,d:function(g,y){cqT(X0,y+22,"LISTA DE MATERIALES",{s:18,b:1,c:AZ});cqT(X1,y+22,cqObra(),{s:13,a:"end",c:GR});linea(g,y+34,AZ,1.6)}});
    listas.forEach(function(gr){
      if(gr.n)B.push({h:28,d:function(g,y){cqT(X0,y+20,gr.n.toUpperCase(),{s:12,b:1,c:AZ})}});
      gr.q.mat.forEach(function(m){var L=cqCorta(m.d,13,580);B.push({h:8+L.length*16,d:function(g,y){
        el(g,"rect",{x:X0,y:y+5,width:11,height:11,fill:"none",stroke:GR,"stroke-width":1});
        cqT(176,y+15,cant(m),{s:13,a:"end",b:1});L.forEach(function(s,i){cqT(190,y+15+i*16,s,{s:13})});linea(g,y+8+L.length*16-1)}})});
    });
  }
  return{lista:B,cab:cab};
}
function cqPaginar(x){
  var pp=[[]],y=44;
  x.lista.forEach(function(b){
    if(b.salto||y+b.h>1046){pp.push([]);y=44;if(b.tabla){pp[pp.length-1].push({b:x.cab,y:y});y+=x.cab.h}}
    pp[pp.length-1].push({b:b,y:y});y+=b.h;
  });
  return pp;
}
function cqLogo(src){
  return new Promise(function(res){
    if(!src){res(null);return}
    var i=new Image();
    i.onload=function(){var k=Math.min(150/i.width,84/i.height,1);res({img:i,w:i.width*k,h:i.height*k})};
    i.onerror=function(){res(null)};i.src=src;
  });
}
/* → {blob, paginas:[jpeg…]}. Con «Adjuntar el plano», después van las hojas del plano */
function cqPDF(q){
  q=q||cqCalc();var yo=q.yo,jp=[];
  var fonts=(document.fonts&&document.fonts.load)?Promise.all([document.fonts.load("400 17px 'Patrick Hand'"),document.fonts.load("700 30px Caveat")]):Promise.resolve();
  return fonts.then(function(){return cqLogo(yo.logo)}).then(function(logo){
    var pp=cqPaginar(cqBloques(q,logo)),n=pp.length,p=Promise.resolve(),i;
    var pie=[yo.nom,yo.tel].filter(Boolean).join(" · ");
    var src={total:n,size:function(){return[850,1100]},
      imgs:function(i){return i===0&&logo?[{img:logo.img,x:60,y:48,w:logo.w,h:logo.h}]:null},
      draw:function(i,g){
        el(g,"rect",{x:0,y:0,width:850,height:1100,fill:"#ffffff"});
        pp[i].forEach(function(it){it.b.d(g,it.y)});
        cqT(60,1070,pie,{s:11,c:"#6b7280"});cqT(790,1070,"Página "+(i+1)+" de "+n,{s:11,a:"end",c:"#6b7280"});
      }};
    for(i=0;i<n;i++)(function(i){p=p.then(function(){return rasterSheet(sheetFor(i,null,0,src))}).then(function(b){jp.push(b)})})(i);
    if(yo.plano)for(i=0;i<hojaCount();i++)(function(i){p=p.then(function(){return rasterSheet(sheetFor(i,null,hojaCount()))}).then(function(b){jp.push(b)})})(i);
    return p.then(function(){return{blob:buildPDF(jp),paginas:jp}});
  });
}
function cqArchivo(q){var n=nameSlug(cqObra()||cqCli().cli||""),o=q&&q.titulo?nameSlug(q.titulo):"";return"cotizacion"+(o?"_"+o:"")+(n?"_"+n:"")+"_"+stamp().replace(/-/g,"")+".pdf"}

/* ---------- la ventana ---------- */
function cqCerrarVista(){CQ.urls.forEach(function(u){URL.revokeObjectURL(u)});CQ.urls=[]}
function openCotizar(tab){
  if(typeof tab==="string")CQ_T=tab;
  var t=CQ_T,d=$("dlg"),sc=0,prev=d.querySelector("[data-cq]");if(prev&&!d.hidden&&prev.getAttribute("data-cq")===t)sc=prev.scrollTop;
  d.textContent="";cqCerrarVista();CQ.pdf=null;
  var yo=cqYo(),c=cqCli(),D=t==="ele"?null:coDatos(),box=h("div",{class:"box cqbox","data-cq":t}),salida=h("div",{class:"cqsal"}),pinta=[];
  function Q(){return t==="res"?coResumen(D):coQ(t,D)}
  var q=Q();
  function sec(x){box.appendChild(h("div",{class:"sec",text:x}))}
  function limpia(){salida.textContent="";cqCerrarVista()}
  function campo(lab,val,fn,o){
    o=o||{};
    var i=h(o.area?"textarea":"input",{"aria-label":lab,placeholder:o.ph||""});
    if(!o.area)i.setAttribute("type","text");if(o.num)i.setAttribute("inputmode","decimal");if(o.tel)i.setAttribute("inputmode","tel");
    i.value=val==null?"":val;
    i.addEventListener("input",function(){fn(o.num?cqNum(i.value):i.value);suma();limpia()});
    if(o.plan)i.addEventListener("change",function(){commit()});
    return h("label",{class:"cqf"+(o.ancho?" ancho":"")},[h("span",{text:lab}),i]);
  }
  function fila(kids){var r=h("div",{class:"cqg"},kids);box.appendChild(r);return r}
  box.appendChild(h("h3",{text:"Cotización"}));
  /* una por oficio: el puntito marca la que estás viendo */
  var tabs=h("div",{class:"cotabs",role:"tablist","aria-label":"Qué cotizar"});
  CO_T.forEach(function(x){
    var b=h("button",{type:"button",role:"tab","aria-selected":x[0]===t?"true":"false",class:x[0]===t?"on":"",text:x[1]});
    b.addEventListener("click",function(){openCotizar(x[0])});
    tabs.appendChild(b);
  });
  box.appendChild(tabs);

  /* tus datos: se abren solos la primera vez */
  var fi=h("input",{type:"file",accept:"image/*","aria-label":"Elegir logo"});
  fi.addEventListener("change",function(){
    var f=fi.files&&fi.files[0];if(!f)return;
    var u=URL.createObjectURL(f),im=new Image();
    im.onload=function(){
      var k=Math.min(360/im.width,200/im.height,1),cv=document.createElement("canvas");
      cv.width=Math.max(1,Math.round(im.width*k));cv.height=Math.max(1,Math.round(im.height*k));
      cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height);URL.revokeObjectURL(u);
      cqPon("logo",cv.toDataURL("image/png"));openCotizar();
    };
    im.onerror=function(){URL.revokeObjectURL(u);toast("Esa imagen no se pudo leer")};
    im.src=u;
  });
  var det=h("details",{class:"cqdet"},[h("summary",{text:"Tus datos"+(yo.nom?": "+yo.nom:" (una sola vez)")}),
    h("div",{class:"cqg"},[campo("Tu nombre o empresa",yo.nom,function(v){cqPon("nom",v)},{ancho:1}),campo("Teléfono",yo.tel,function(v){cqPon("tel",v)},{tel:1}),campo("NIT",yo.nit,function(v){cqPon("nit",v)}),campo("Dirección",yo.dir,function(v){cqPon("dir",v)},{ancho:1})]),
    h("div",{class:"acts l"},[yo.logo?h("img",{src:yo.logo,class:"cqlogo",alt:"Tu logo"}):null,h("label",{class:"bt mini filebtn"},[yo.logo?"Cambiar logo":"Poner logo",fi]),yo.logo?mkBtn("Quitar","mini",function(){cqPon("logo","");openCotizar()}):null])]);
  if(!yo.nom)det.setAttribute("open","open");
  box.appendChild(det);

  sec("Cliente");
  fila([campo("Nombre",c.cli,function(v){cqCliPon("cli",v)},{plan:1,ancho:1}),campo("Teléfono (WhatsApp)",c.tel,function(v){cqCliPon("tel",v)},{plan:1,tel:1}),
    campo("Lugar",c.lug,function(v){cqCliPon("lug",v)},{plan:1,ph:(S.cj&&S.cj.ub)||""})]);

  var ui={box:box,sec:sec,suma:function(){suma();limpia()},pinta:pinta,D:D,t:t};
  if(t==="ele")cqElectricidad(ui,q,campo,fila);
  else if(t==="res")coUIResumen(ui,q);
  else coUI(ui,q,campo,fila);

  sec("Condiciones");
  box.appendChild(mkSeg("IVA",[["inc","Incluido"],["des","Desglosar"],["sum","Sumar"]],yo.iva,function(v){cqPon("iva",v);openCotizar()}));
  fila([campo("IVA (%)",yo.ivp,function(v){cqPon("ivp",v)},{num:1}),campo("Anticipo (%)",yo.ant,function(v){cqPon("ant",Math.min(100,v))},{num:1}),
    campo("Vigencia (días)",yo.vig,function(v){cqPon("vig",Math.round(v))},{num:1}),campo("N° de cotización",c.num,function(v){cqCliPon("num",v)},{plan:1,ph:cqNumero()})]);
  if(t==="ele")fila([campo("Notas al pie",yo.nota,function(v){cqPon("nota",v)},{area:1,ancho:1})]);
  else fila([campo("Notas al pie",q.nota,function(v){coGPon(t,function(g){g.nota=v===CO_NOTA?"":(v||" ")})},{area:1,ancho:1,plan:1})]);

  var tot=h("div",{class:"cqtot","aria-live":"polite"});box.appendChild(tot);
  var wa=h("a",{class:"bt cqwa",target:"_blank",rel:"noopener",text:"WhatsApp"});
  function suma(){
    var z=Q(),y=z.yo;
    pinta.forEach(function(f){f(z)});
    tot.textContent="";
    var r=[["Mano de obra",z.sMO]];if(y.mat!=="cli"||t==="res")r.push(["Materiales",z.sMat]);if(z.sOt)r.push(["Otros",z.sOt]);
    if(y.iva==="sum")r.push(["IVA "+y.ivp+" %",z.iva]);
    r.forEach(function(x){tot.appendChild(h("p",{},[h("span",{text:x[0]}),h("span",{text:prMoneda(x[1])})]))});
    tot.appendChild(h("p",{class:"cqgran"},[h("span",{text:"Total"}),h("span",{text:prMoneda(z.total)})]));
    if(y.ant>0)tot.appendChild(h("p",{},[h("span",{text:"Anticipo "+y.ant+" %"}),h("span",{text:prMoneda(z.ant)})]));
    var tel=cqTel(cqCli().tel);
    wa.href="https://wa.me/"+tel+"?text="+encodeURIComponent(cqTexto(z));
  }
  box.appendChild(h("div",{class:"acts l"},[mkTog("Adjuntar el plano",!!yo.plano,function(){cqPon("plano",yo.plano?0:1);openCotizar()},"Las hojas del plano van después de la cotización")]));
  var msg=h("p",{class:"msg"});
  function say(x,bad){msg.textContent=x||"";msg.className="msg"+(bad?" bad":"")}
  var ver=mkBtn("Ver el PDF","on",function(){
    say("Armando el PDF…");ver.disabled=true;salida.textContent="";cqCerrarVista();
    var z=Q(),nombre=cqArchivo(t==="ele"?null:z);
    cqPDF(z).then(function(r){
      CQ.pdf=r;say("");ver.disabled=false;
      var f=null;try{f=new File([r.blob],nombre,{type:"application/pdf"})}catch(_){}
      var can=f&&navigator.share&&(!navigator.canShare||navigator.canShare({files:[f]}));
      var acts=h("div",{class:"acts l"});
      if(can)acts.appendChild(mkBtn("Compartir PDF","on",function(){navigator.share({files:[f],title:"Cotización"}).then(null,function(err){if(!err||err.name!=="AbortError")say("No se pudo compartir. Guarda el PDF y mándalo desde WhatsApp.",true)})}));
      if(DL||!dlAsked)acts.appendChild(mkBtn("Guardar PDF",can?"":"on",function(){
        if(!DL){say("Aquí no se pueden guardar archivos.",true);return}
        saveFile(nombre,r.blob,say,"PDF guardado.");
      }));
      salida.appendChild(acts);
      r.paginas.forEach(function(p,k){
        var u=URL.createObjectURL(new Blob([p.jpeg],{type:"image/jpeg"}));CQ.urls.push(u);
        salida.appendChild(h("img",{src:u,class:"cqpag",alt:"Página "+(k+1)}));
      });
      acts.scrollIntoView({block:"nearest"});
    },function(err){ver.disabled=false;say("No se pudo armar el PDF.",true);if(window.console)console.warn(err)});
  });
  box.appendChild(h("div",{class:"acts l"},[ver,wa]));
  box.appendChild(msg);box.appendChild(salida);
  box.appendChild(h("div",{class:"acts"},[mkBtn("Cerrar","",function(){cqCerrarVista();d.hidden=true})]));
  suma();
  d.appendChild(box);d.hidden=false;box.scrollTop=sc;
}
/* lo propio de la de electricidad: puntos, materiales de la Lista y otros cobros */
function cqElectricidad(ui,q,campo,fila){
  var box=ui.box,sec=ui.sec,yo=cqYo();
  sec("Mano de obra: tu precio por punto");
  if(!q.mo.length)box.appendChild(h("p",{class:"fine",text:"Aún no hay piezas en el plano para contar."}));
  /* sugerido según los puntos del plano: tocar un nivel llena los precios; el puntito marca el que está puesto */
  var moIn={},niv=h("div",{class:"cqniv",role:"group","aria-label":"Precios sugeridos de mano de obra"}),armado=-1;
  function nivelDe(x){var r=-1;CQ_NIV.forEach(function(n,i){if(r<0&&q.mo.every(function(m){return(+x[m.k]||0)===n[1][m.k]}))r=i});return r}
  function pintaNiv(){var on=nivelDe(cqYo().mo);Array.prototype.forEach.call(niv.children,function(b,i){b.classList.toggle("on",i===on);b.setAttribute("aria-pressed",i===on?"true":"false")})}
  if(q.mo.length&&PR.mon==="Q"){
    CQ_NIV.forEach(function(nv,i){
      var b=h("button",{type:"button"},[h("span",{text:nv[0]}),h("b",{text:prMoneda(q.mo.reduce(function(a,m){return a+m.q*nv[1][m.k]},0))})]);
      b.addEventListener("click",function(){
        var x=cqYo().mo;
        if(armado!==i&&nivelDe(x)<0&&q.mo.some(function(m){return+x[m.k]>0})){armado=i;toast("Toca otra vez para cambiar tus precios por los sugeridos");return}
        armado=-1;
        Object.keys(nv[1]).forEach(function(k){x[k]=nv[1][k]});cqPon("mo",x);
        q.mo.forEach(function(m){if(moIn[m.k])moIn[m.k].value=nv[1][m.k]});
        pintaNiv();ui.suma();
      });
      niv.appendChild(b);
    });
    box.appendChild(h("p",{class:"fine",text:"Sugerido para Guatemala según los puntos de tu plano. Toca uno y ajusta lo que quieras:"}));
    box.appendChild(niv);
    box.appendChild(h("p",{class:"fine",text:"Publicado: Q100 a Q300 por punto de luz o toma y Q75 a Q200 la hora (alf.gt, trabajalo.com). El tablero y el registro son una estimación: ajústalos."}));
  }
  q.mo.forEach(function(m){
    var i=h("input",{type:"text",inputmode:"decimal","aria-label":"Precio por "+m.d,placeholder:"0"});i.value=m.p||"";moIn[m.k]=i;
    i.addEventListener("input",function(){var x=cqYo().mo;x[m.k]=cqNum(i.value);cqPon("mo",x);pintaNiv();ui.suma()});
    box.appendChild(h("div",{class:"cqmo"},[h("span",{text:m.q+" × "+m.d}),h("span",{class:"cqm",text:PR.mon}),i,h("b",{"data-mo":m.k})]));
  });
  pintaNiv();

  sec("Materiales");
  box.appendChild(mkSeg("",[["inc","Van incluidos"],["cli","Los compra el cliente"]],yo.mat,function(v){cqPon("mat",v);openCotizar()}));
  if(yo.mat==="inc"){
    fila([campo("Tu ganancia sobre materiales (%)",yo.gan||"",function(v){cqPon("gan",v)},{num:1,ph:"0"})]);
    box.appendChild(h("div",{class:"acts l"},[mkTog("Detalle en el PDF",!!yo.det,function(){cqPon("det",yo.det?0:1);openCotizar()},"Cada material con su precio, o un solo renglón con el total")]));
    if(q.sin)box.appendChild(h("div",{class:"cqaviso"},[h("span",{text:q.sin+(q.sin===1?" material sin precio: no suma.":" materiales sin precio: no suman.")}),mkBtn("Poner precios","mini",function(){$("dlg").hidden=true;showTab("list");setListMode("prec")})]));
  }

  sec("Otros cobros");
  var ex=(cqCli().ex||[]).slice();
  ex.forEach(function(x,k){
    var a=h("input",{type:"text","aria-label":"Qué es",placeholder:"Ej. acometida y medidor"}),b=h("input",{type:"text",inputmode:"decimal","aria-label":"Cuánto",placeholder:"0"});
    a.value=x.d||"";b.value=x.m||"";
    function g(){ex[k]={d:a.value,m:cqNum(b.value)};cqCliPon("ex",ex);ui.suma()}
    a.addEventListener("input",g);b.addEventListener("input",g);a.addEventListener("change",function(){commit()});b.addEventListener("change",function(){commit()});
    box.appendChild(h("div",{class:"cqex"},[a,h("span",{class:"cqm",text:PR.mon}),b,mkBtn("✕","mini",function(){ex.splice(k,1);cqCliPon("ex",ex);commit();openCotizar()},"Quitar")]));
  });
  box.appendChild(h("div",{class:"acts l"},[mkBtn("+ Otro cobro","mini",function(){ex.push({d:"",m:0});cqCliPon("ex",ex);openCotizar()})]));

  ui.pinta.push(function(z){z.mo.forEach(function(m){var e=box.querySelector('[data-mo="'+m.k+'"]');if(e)e.textContent=prMoneda(m.t)})});
}
