/* ================= DESPIECE (el motor) =================
   Un mueble propio puede llevar su despiece: las piezas que se cortan, escritas en fórmulas de sus medidas, para que al
   cambiarle el ancho, el fondo o el alto en el plano, la lista de cortes salga sola.
   Dentro de la fórmula:  an = ancho, fo = fondo, al = alto del mueble, y la clave de cada parámetro (e, z, np…).
   Los números sin unidad son milímetros; también vale  3/4"  1 1/2"  2'  2' 6"  18mm  1.8cm  0.018m.
   Operaciones  + - * /  y paréntesis; comparaciones  < > <= >= ==  !=;  funciones  min max round floor ceil abs  y
   si(condición, entonces, si no).  Sin comas en los decimales (2.5).
   Lo guardado, dentro del símbolo (despiece):
     param:[{k,n,t:"l"|"n",v}]   parámetros: clave, nombre, tipo (medida o cantidad) y su valor (otra fórmula)
     piezas:[{n,q,l,a,e,m,cl,ca,ct,bs,nt}]   nombre, cantidad, largo, ancho, espesor, material, cantos (cuántos lados del largo y del ancho),
        ct:"g" si el canto es grueso (sin él es delgado), bs: bisagras por pieza (una fórmula; se abisagra por el lado del largo) y nota
     herrajes:[{n,q,u,nt}]   bisagras, correderas, tornillos…
     materiales:[{k,n,h:[largo,ancho],v}]   la clave que usan las piezas, el nombre, la lámina en mm y v:1 si lleva veta
   Para dibujar el mueble armado (vistas.js) cada pieza puede llevar además su lugar:
     o   hacia dónde corren su largo, su ancho y su espesor, con las letras x (ancho del mueble, de izquierda a derecha), y (fondo, del frente
         hacia atrás) y z (alto, del piso hacia arriba): "xyz" es una tabla acostada (tapa, base, repisa); "zyx" una de pie de costado (lateral,
         divisor); "zxy" una de pie de frente (puerta, trasera); "xzy" una de pie y larga (zócalo, frente de cajón); "yzx" y "yxz" las de cajón
     x,y,z   dónde empieza su esquina (la de menos x, y y z), en mm, con fórmulas; dentro valen  i  (la copia, de 0 a q-1) y  q  (cuántas son)
     fr:1    puertas y frentes de cajón (se pueden quitar para ver por dentro)
     sx      pieza inclinada: cuánto se corre en x su punta de arriba respecto de la de abajo (escaleras, riostras)
     gl      cuánto mide dibujada a lo largo de su primer eje (cuando el largo de corte es mayor: piezas inclinadas)
     dib:1   solo se dibuja (colchón, luz): no se corta ni se compra
   Un material con bar (mm) se vende por barra o tabla de ese largo: no se acomoda en láminas, se reparte en barras.
   Además, para la ficha: avisos:[{si,t}], ficha:[{k,v}], rot:[{t,x,y,z}] (rótulos) y det:[{t,x,y,z,r}] (detalles); bajo:{x0,x1,y0,y1,h} es el hueco libre debajo, donde caben otros muebles; en sus textos {fórmula} se escribe
   como medida y {#fórmula} como número. techo = altura del cielo del plano. */
var DZ_RES={an:1,fo:1,al:1,techo:1,min:1,max:1,round:1,floor:1,ceil:1,abs:1,si:1,raiz:1,mm:1,cm:1,m:1,"in":1,ft:1,pie:1,pies:1,pulg:1};
var DZ_UNF={mm:1,cm:10,m:1000,"in":25.4,pulg:25.4,'"':25.4,ft:304.8,pie:304.8,pies:304.8,"'":304.8};
var DZ_ORI=["xyz","xzy","yxz","yzx","zxy","zyx"],DZ_MAXP=20,DZ_MAXZ=80,DZ_MAXH=30,DZ_MAXM=10,DZ_UKEY=KEY+"-dzu",DZ_KKEY=KEY+"-dzk",DZ_TKEY=KEY+"-dzr",dzUV=null,dzKV=null,dzTV=null;

/* un texto de fórmula limpio (o un número escrito como texto) */
function dzFx(v,n){
  if(typeof v==="number"&&isFinite(v))v=String(Math.round(v*1000)/1000);
  if(typeof v!=="string")return"";
  return v.replace(/[\u0000-\u001f]/g," ").replace(/\s+/g," ").trim().slice(0,n||100);
}
function dzUk(u){return(u==="ft"||u==="pie"||u==="pies"||u==="'")?"ft":((u==="in"||u==="pulg"||u==='"')?"in":(u?"mm":""))}
function dzTok(s){
  s=s.toLowerCase().replace(/×/g,"*").replace(/÷/g,"/").replace(/[′’´]/g,"'").replace(/[″”“¨]/g,'"').replace(/;/g,",");
  var out=[],i=0,m,rest,c,j;
  while(i<s.length){
    c=s.charAt(i);
    if(c===" "){i++;continue}
    rest=s.slice(i);
    m=/^(\d+)\s+(\d+)\s*\/\s*(\d+)\s*(pulg|pies|pie|in|ft|"|')(?![a-z0-9_])/.exec(rest);
    if(m){
      if(+m[3]===0)throw{dz:"una fracción lleva 0 abajo"};
      out.push({t:"n",v:(+m[1]+ +m[2]/+m[3])*DZ_UNF[m[4]],u:dzUk(m[4])});i+=m[0].length;continue;
    }
    m=/^(\d+)\s*\/\s*(\d+)\s*(pulg|pies|pie|in|ft|"|')(?![a-z0-9_])/.exec(rest);
    if(m){
      if(+m[2]===0)throw{dz:"una fracción lleva 0 abajo"};
      out.push({t:"n",v:(+m[1]/+m[2])*DZ_UNF[m[3]],u:dzUk(m[3])});i+=m[0].length;continue;
    }
    m=/^(\d+(?:\.\d+)?|\.\d+)(?:\s*(mm|cm|pulg|pies|pie|ft|in|m)(?![a-z0-9_])|\s*("|'))?/.exec(rest);
    if(m){var u=m[2]||m[3]||"";out.push({t:"n",v:parseFloat(m[1])*(u?DZ_UNF[u]:1),u:dzUk(u)});i+=m[0].length;continue}
    m=/^[a-z_][a-z0-9_]*/.exec(rest);
    if(m){out.push({t:"i",v:m[0]});i+=m[0].length;continue}
    m=/^(<=|>=|==|!=|[-+*\/(),<>=])/.exec(rest);
    if(m){out.push({t:"o",v:m[0]});i+=m[0].length;continue}
    throw{dz:"no entiendo «"+c+"»"};
  }
  /* 2' 6"  →  un solo número: los pies y las pulgadas pegados se suman */
  for(j=0;j<out.length-1;j++){
    if(out[j].t==="n"&&out[j].u==="ft"&&out[j+1].t==="n"&&out[j+1].u==="in"){out[j].v+=out[j+1].v;out[j].u="mm";out.splice(j+1,1)}
  }
  return out;
}
/* {v} con el resultado, o {err} con lo que está mal escrito. env = las medidas y los parámetros */
function dzCalc(txt,env){
  var s=dzFx(txt,200),tk,p=0;
  function bad(m){throw{dz:m}}
  function op(v){var t=tk[p];return!!t&&t.t==="o"&&t.v===v}
  function cmp(){
    var a=add(),t=tk[p];
    if(t&&t.t==="o"&&/^(<|>|<=|>=|==|!=|=)$/.test(t.v)){
      p++;var b=add();
      switch(t.v){
        case"<":return a<b-1e-9?1:0;
        case">":return a>b+1e-9?1:0;
        case"<=":return a<=b+1e-9?1:0;
        case">=":return a>=b-1e-9?1:0;
        case"!=":return Math.abs(a-b)>1e-9?1:0;
        default:return Math.abs(a-b)<=1e-9?1:0;
      }
    }
    return a;
  }
  function add(){
    var a=mul(),t,b;
    while((t=tk[p])&&t.t==="o"&&(t.v==="+"||t.v==="-")){p++;b=mul();a=t.v==="+"?a+b:a-b}
    return a;
  }
  function mul(){
    var a=un(),t,b;
    while((t=tk[p])&&t.t==="o"&&(t.v==="*"||t.v==="/")){
      p++;b=un();
      if(t.v==="*")a*=b;else{if(Math.abs(b)<1e-12)bad("dividir entre cero");a/=b}
    }
    return a;
  }
  function un(){
    var t=tk[p];
    if(t&&t.t==="o"&&t.v==="-"){p++;return-un()}
    if(t&&t.t==="o"&&t.v==="+"){p++;return un()}
    return pri();
  }
  function pri(){
    var t=tk[p++],a,q,v;
    if(!t)bad("le falta algo al final");
    if(t.t==="n")return t.v;
    if(t.t==="i"){
      if(op("(")){
        p++;a=[];
        if(op(")"))p++;
        else for(;;){
          a.push(cmp());q=tk[p++];
          if(q&&q.t==="o"&&q.v===",")continue;
          if(q&&q.t==="o"&&q.v===")")break;
          bad("falta cerrar el paréntesis de "+t.v);
        }
        return call(t.v,a);
      }
      if(Object.prototype.hasOwnProperty.call(env,t.v))return env[t.v];
      bad("no conozco «"+t.v+"» (usa an, fo, al o la clave de un parámetro)");
    }
    if(t.v==="(" ){
      v=cmp();q=tk[p++];
      if(!(q&&q.t==="o"&&q.v===")"))bad("falta cerrar un paréntesis");
      return v;
    }
    if(t.v===",")bad("la coma no va en los decimales: escribe punto (2.5)");
    bad("no esperaba «"+t.v+"»");
  }
  function call(f,a){
    var i;
    for(i=0;i<a.length;i++)if(!isFinite(a[i]))bad("un valor no es número");
    switch(f){
      case"min":if(!a.length)bad("min necesita números");return Math.min.apply(null,a);
      case"max":if(!a.length)bad("max necesita números");return Math.max.apply(null,a);
      case"round":case"floor":case"ceil":case"abs":if(a.length!==1)bad(f+" lleva un solo número");return Math[f](a[0]);
      case"raiz":if(a.length!==1||a[0]<0)bad("raiz lleva un solo número, no negativo");return Math.sqrt(a[0]);
      case"si":if(a.length!==3)bad("si lleva 3 partes: si(condición, entonces, si no)");return a[0]?a[1]:a[2];
    }
    bad("no conozco la función «"+f+"»");
  }
  if(s==="")return{err:"está vacía"};
  try{
    tk=dzTok(s);
    if(!tk.length)return{err:"está vacía"};
    var v=cmp();
    if(p<tk.length)bad("sobra «"+tk[p].v+"»; falta un signo (+ - * /) antes");
    if(!isFinite(v))bad("el resultado no es un número");
    return{v:v};
  }catch(e){return{err:(e&&e.dz)||"no la entiendo"}}
}

/* ---------- limpiar lo que viene de un archivo o de un plano ---------- */
function dzPick(o,ks){for(var i=0;i<ks.length;i++)if(o[ks[i]]!=null)return o[ks[i]];return undefined}
function dzKeyOk(k){return/^[a-z][a-z0-9_]{0,11}$/.test(k)&&!DZ_RES[k]}
function dzClean(raw){
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
  var out={param:[],piezas:[],herrajes:[],materiales:[]},seen={},seenM={};
  function arr(ks,max){var a=dzPick(raw,ks);return Array.isArray(a)?a.slice(0,max):[]}
  arr(["param","parametros","params"],DZ_MAXP).forEach(function(p){
    if(!p||typeof p!=="object"||Array.isArray(p))return;
    var k=simStr(dzPick(p,["k","clave","key"]),12).toLowerCase(),t=dzPick(p,["t","tipo"]),v;
    if(!dzKeyOk(k)||seen[k])return;
    t=(t==="n"||t==="cantidad"||t==="numero")?"n":"l";
    v=dzFx(dzPick(p,["v","valor"]),100);if(v==="")v="0";
    seen[k]=1;out.param.push({k:k,n:simStr(dzPick(p,["n","nombre"]),30)||k,t:t,v:v});
  });
  arr(["materiales","material","mats"],DZ_MAXM).forEach(function(m){
    if(!m||typeof m!=="object"||Array.isArray(m))return;
    var k=simStr(dzPick(m,["k","clave","key"]),10).toLowerCase(),hh=dzPick(m,["h","lamina","hoja"]),o;
    if(!/^[a-z0-9_]{1,10}$/.test(k)||seenM[k])return;
    seenM[k]=1;
    o={k:k,n:simStr(dzPick(m,["n","nombre"]),40)||k};
    if(Array.isArray(hh)&&hh.length>=2){
      var L=simNum(hh[0],100,6000,0),W=simNum(hh[1],100,6000,0);
      if(L>0&&W>0)o.h=[Math.round(Math.max(L,W)),Math.round(Math.min(L,W))];
    }
    if(dzPick(m,["v","veta"])&&o.h)o.v=1;
    var lb=dzPick(m,["lib"]);if(matIdOk(lb))o.lib=lb;
    var br=simNum(dzPick(m,["bar","barra"]),300,12000,0);if(br>0){o.bar=Math.round(br);delete o.h;delete o.v}
    var cc=dzPick(m,["c","color"]);if(typeof cc==="string"&&/^#[0-9a-fA-F]{6}$/.test(cc))o.c=cc;
    out.materiales.push(o);
  });
  arr(["piezas","partes","cortes"],DZ_MAXZ).forEach(function(z){
    if(!z||typeof z!=="object"||Array.isArray(z))return;
    var l=dzFx(dzPick(z,["l","largo"]),100),a=dzFx(dzPick(z,["a","ancho"]),100);
    if(l===""||a==="")return;
    var q=dzFx(dzPick(z,["q","cant","cantidad"]),60),e=dzFx(dzPick(z,["e","espesor","grueso"]),60),
        m=simStr(dzPick(z,["m","material"]),10).toLowerCase(),o;
    o={n:simStr(dzPick(z,["n","nombre"]),40)||"Pieza",q:q===""?"1":q,l:l,a:a};
    if(e!=="")o.e=e;
    if(m&&/^[a-z0-9_]{1,10}$/.test(m))o.m=m;
    o.cl=Math.round(simNum(dzPick(z,["cl","canto_largo"]),0,2,0));o.ca=Math.round(simNum(dzPick(z,["ca","canto_ancho"]),0,2,0));
    var ct=simStr(dzPick(z,["ct","canto_tipo"]),10).toLowerCase();if(ct==="g"||ct==="grueso")o.ct="g";
    var bs=dzFx(dzPick(z,["bs","bisagras","abisagrado"]),60);if(bs!==""&&bs!=="0")o.bs=bs;
    var nt=simStr(dzPick(z,["nt","nota"]),80);if(nt)o.nt=nt;
    var og=simStr(dzPick(z,["o","orient","orientacion"]),3).toLowerCase();
    if(DZ_ORI.indexOf(og)>=0){
      o.o=og;
      ["x","y","z"].forEach(function(k){var f=dzFx(dzPick(z,[k,"p"+k]),100);if(f!==""&&f!=="0")o[k]=f});
      if(dzPick(z,["fr","frente"]))o.fr=1;
      var sx=dzFx(dzPick(z,["sx","inclinada"]),120);if(sx!==""&&sx!=="0")o.sx=sx;
      var gl=dzFx(dzPick(z,["gl"]),120);if(gl!=="")o.gl=gl;
    }
    if(dzPick(z,["dib","solo_dibujo"]))o.dib=1;
    out.piezas.push(o);
  });
  arr(["herrajes","herraje"],DZ_MAXH).forEach(function(x){
    if(!x||typeof x!=="object"||Array.isArray(x))return;
    var n=simStr(dzPick(x,["n","nombre"]),40);if(!n)return;
    var q=dzFx(dzPick(x,["q","cant","cantidad"]),60),o={n:n,q:q===""?"1":q,u:simStr(dzPick(x,["u","unidad"]),10)||"pza"},nt=simStr(dzPick(x,["nt","nota"]),80);
    if(nt)o.nt=nt;
    var lh=dzPick(x,["lib"]);if(matIdOk(lh))o.lib=lh;
    out.herrajes.push(o);
  });
  arr(["avisos"],12).forEach(function(x){
    if(!x||typeof x!=="object")return;
    var t=simStr(x.t,240),c=dzFx(x.si,200);
    if(t)(out.avisos=out.avisos||[]).push({si:c||"1",t:t});
  });
  arr(["ficha"],16).forEach(function(x){
    if(!x||typeof x!=="object")return;
    var k=simStr(x.k,40),v=simStr(x.v,120);
    if(k&&v)(out.ficha=out.ficha||[]).push({k:k,v:v});
  });
  ["rot","det","cot"].forEach(function(key){
    arr([key],key==="rot"?10:4).forEach(function(x){
      if(!x||typeof x!=="object")return;
      var o={t:simStr(x.t,60)};
      if(!o.t&&key!=="cot")return;
      ["x","y","z","r"].forEach(function(a){var f=dzFx(x[a],120);if(f!=="")o[a]=f});
      (out[key]=out[key]||[]).push(o);
    });
  });
  var bj=dzPick(raw,["bajo","debajo"]);                       // el hueco libre debajo (cama alta): ahí caben otros muebles
  if(bj&&typeof bj==="object"&&!Array.isArray(bj)){
    var bo={};["x0","x1","y0","y1","h"].forEach(function(a){var f=dzFx(bj[a],120);if(f!=="")bo[a]=f});
    if(bo.x1&&bo.y1&&bo.h)out.bajo=bo;
  }
  if(!out.piezas.length&&!out.herrajes.length)return null;
  return out;
}

/* ---------- calcular: medidas en mm → piezas, herrajes y avisos ---------- */
/* mo = {r: {material: id de la biblioteca}, p: {número de pieza: id}}: lo que se cambió en un mueble puesto en el plano (el de la pieza gana al del material) */
function dzRun(dz,an,fo,al,pv,mo,fl,tm){
  var env={an:an,fo:fo,al:al,techo:tm>0?tm:((typeof S!=="undefined"&&S&&S.par&&S.par.ht>0)?S.par.ht:2.6)*1000},errs=[],pars=[],rows=[],hw=[],mats={};
  (dz.materiales||[]).forEach(function(m){mats[m.k]=m});
  (dz.param||[]).forEach(function(p){
    var txt=(pv&&pv[p.k]!=null&&pv[p.k]!=="")?pv[p.k]:p.v,r=dzCalc(txt,env);
    if(r.err){errs.push("Parámetro «"+p.n+"»: "+r.err);env[p.k]=0}else env[p.k]=r.v;
    pars.push({k:p.k,n:p.n,t:p.t,v:env[p.k],txt:txt,def:p.v});
  });
  function ev(f,pz,lab){
    var r=dzCalc(f,env);
    if(r.err){errs.push("Pieza «"+pz.n+"», "+lab+": "+r.err);return NaN}
    return r.v;
  }
  (dz.piezas||[]).forEach(function(pz,pi){
    var q=ev(pz.q||"1",pz,"cantidad"),l,a,e=0;
    if(!isFinite(q)||Math.round(q)<=0)return;
    q=Math.round(q);if(q>500){errs.push("Pieza «"+pz.n+"»: son "+q+" piezas, ¿está bien la cantidad?");q=500}
    l=ev(pz.l,pz,"largo");a=ev(pz.a,pz,"ancho");
    if(pz.e)e=ev(pz.e,pz,"espesor");
    if(!isFinite(l)||!isFinite(a)||!isFinite(e))return;
    if(l<=0||a<=0){errs.push("Pieza «"+pz.n+"»: con estas medidas el largo o el ancho sale "+(l<=0?l:a).toFixed(1)+" mm");return}
    var mk=pz.m||"",mt=mats[mk]||{k:mk,n:mk?mk:"Sin material"},bs=0,li=null;
    if(mo&&mo.p&&mo.p[pi])li=matBoard(mo.p[pi]);
    if(!li&&mo&&mo.r&&mo.r[mk])li=matBoard(mo.r[mk]);
    if(!li&&mt.lib)li=matBoard(mt.lib);
    if(li){mt=matMt(mt,li);if(mo&&mo.p&&mo.p[pi]&&li.e>0)e=li.e}
    if(pz.bs){bs=ev(pz.bs,pz,"bisagras");bs=isFinite(bs)?Math.max(0,Math.min(12,Math.round(bs))):0}
    rows.push({n:pz.n,q:q,l:Math.round(l*10)/10,a:Math.round(a*10)/10,e:Math.round(Math.max(0,e)*10)/10,m:mk,mt:mt,cl:pz.cl||0,ca:pz.ca||0,ct:pz.ct||"",bs:bs,nt:pz.nt||"",
      ix:pi,o:pz.o||"",fx:pz.x||"",fy:pz.y||"",fz:pz.z||"",fr:pz.fr?1:0,sx:pz.sx||"",gl:pz.gl||"",dib:pz.dib?1:0});
  });
  (dz.herrajes||[]).forEach(function(x){
    var r=dzCalc(x.q||"1",env),q;
    if(r.err){errs.push("Herraje «"+x.n+"»: "+r.err);return}
    q=Math.round(r.v*100)/100;if(!(q>0))return;
    hw.push({n:x.n,q:q,u:x.u||"pza",nt:x.nt||"",lib:x.lib||""});
  });
  var out={pars:pars,rows:rows,hw:hw,mats:mats,errs:errs,env:env,fl:fl?1:0,avisos:[],ficha:[],rot:[],det:[],cot:[]};
  (dz.avisos||[]).forEach(function(x){var r=dzCalc(x.si||"1",env);if(r.err)errs.push("Aviso: "+r.err);else if(r.v)out.avisos.push(dzTpl(x.t,env))});
  (dz.ficha||[]).forEach(function(x){out.ficha.push([x.k,dzTpl(x.v,env)])});
  if(dz.bajo){
    var bv={},tx;
    ["x0","x1","y0","y1","h"].forEach(function(a){var r=dzCalc(dz.bajo[a]||"0",env);bv[a]=r.err?0:r.v});
    if(fl){tx=bv.x0;bv.x0=an-bv.x1;bv.x1=an-tx}
    if(bv.x1>bv.x0&&bv.y1>bv.y0&&bv.h>0)out.bajo=bv;
  }
  ["rot","det","cot"].forEach(function(key){
    (dz[key]||[]).forEach(function(x){
      var p=["x","y","z","r"].map(function(a){if(!x[a])return 0;var r=dzCalc(x[a],env);return r.err?0:r.v});
      if(fl)p[0]=an-p[0];
      out[key].push({t:dzTpl(x.t||"",env),p:p.slice(0,3),r:p[3]||(key==="cot"?0:250)});
    });
  });
  return out;
}

/* ---------- las piezas en su lugar: una caja por cada copia (mm) ----------
   x: de izquierda a derecha, y: del frente (0) hacia atrás, z: del piso hacia arriba. Las puertas y frentes quedan delante (y negativa).
   Si res.fl vale 1 el mueble sale en espejo (izquierda y derecha cambian de lado).
   Devuelve {boxes:[{ri,ix,ci,n,m,fr,o,x1,x2,y1,y2,z1,z2}], bb (el cubo que las encierra), errs, nogeo: filas sin lugar} */
function dzBoxes(res){
  if(res.B)return res.B;                                      // un conjunto ya trae sus cajas puestas (cama alta con sus muebles)
  var out={boxes:[],errs:[],nogeo:[],bb:null},seen={};
  res.rows.forEach(function(r,ri){
    if(!r.o){out.nogeo.push(ri);return}
    var env={},i,k,v,P={},d,b;
    for(k in res.env)if(Object.prototype.hasOwnProperty.call(res.env,k))env[k]=res.env[k];
    for(i=0;i<r.q;i++){
      if(!Object.prototype.hasOwnProperty.call(res.env,"i"))env.i=i;
      if(!Object.prototype.hasOwnProperty.call(res.env,"q"))env.q=r.q;
      ["x","y","z"].forEach(function(ax){
        var f=r["f"+ax];
        if(!f){P[ax]=0;return}
        v=dzCalc(f,env);
        if(v.err){var m="Pieza «"+r.n+"», posición "+ax+": "+v.err;if(!seen[m]){seen[m]=1;out.errs.push(m)}P[ax]=0}else P[ax]=v.v;
      });
      var ln=r.l,sx=0;
      if(r.gl){v=dzCalc(r.gl,env);if(!v.err&&v.v>0)ln=v.v}
      if(r.sx){v=dzCalc(r.sx,env);if(!v.err)sx=v.v}
      d={x:0,y:0,z:0};
      d[r.o.charAt(0)]=ln;d[r.o.charAt(1)]=r.a;d[r.o.charAt(2)]=Math.max(r.e,1);
      b={ri:ri,ix:r.ix,ci:i,n:r.n,m:r.m,fr:r.fr,o:r.o,dib:r.dib,x1:P.x,x2:P.x+d.x,y1:P.y,y2:P.y+d.y,z1:P.z,z2:P.z+d.z};
      if(sx){b.bx=P.x;b.w=d.x;b.sx=sx;b.x1=P.x+Math.min(0,sx);b.x2=P.x+d.x+Math.max(0,sx)}   // inclinada: x1..x2 encierran toda la pieza
      if(res.fl){var mx=res.env.an-b.x2;b.x2=res.env.an-b.x1;b.x1=mx;if(b.sx){b.bx=res.env.an-b.bx-b.w;b.sx=-b.sx}}   // en espejo: lo de la izquierda pasa a la derecha
      out.boxes.push(b);
      if(!out.bb)out.bb={x1:b.x1,x2:b.x2,y1:b.y1,y2:b.y2,z1:b.z1,z2:b.z2};
      else{
        out.bb.x1=Math.min(out.bb.x1,b.x1);out.bb.x2=Math.max(out.bb.x2,b.x2);
        out.bb.y1=Math.min(out.bb.y1,b.y1);out.bb.y2=Math.max(out.bb.y2,b.y2);
        out.bb.z1=Math.min(out.bb.z1,b.z1);out.bb.z2=Math.max(out.bb.z2,b.z2);
      }
    }
  });
  return out;
}

/* ---------- juntar las piezas iguales y sumar: items = [{lab, res (dzRun)}] ---------- */
function dzGroups(items,kerf,trim){
  var groups=[],gi={},hwi={},hws=[];
  if(trim==null)trim=dzTrim();
  items.forEach(function(it){
    it.res.rows.forEach(function(r){
      if(r.dib)return;
      var key=(r.mt.lib?"L"+r.mt.lib:"r"+r.m)+"|"+r.e,g=gi[key];
      if(!g){g=gi[key]={m:r.mt,e:r.e,rows:[],ri:{},q:0,area:0,band:0,bd:{d:0,g:0}};groups.push(g)}
      var rk=[r.n,r.l,r.a,r.cl,r.ca,r.ct,r.bs,r.nt].join("|"),row=g.ri[rk];
      if(!row){row=g.ri[rk]={n:r.n,l:r.l,a:r.a,cl:r.cl,ca:r.ca,ct:r.ct,bs:r.bs,nt:r.nt,q:0,from:[]};g.rows.push(row)}
      row.q+=r.q;
      if(it.lab&&row.from.indexOf(it.lab)<0)row.from.push(it.lab);
      var bm=r.q*(r.cl*r.l+r.ca*r.a)/1000;
      g.q+=r.q;g.area+=r.q*r.l*r.a/1e6;g.band+=bm;g.bd[r.ct==="g"?"g":"d"]+=bm;
    });
    it.res.hw.concat(dzTnRows(it.res)).forEach(function(x){
      var k=[x.n,x.u,x.nt,x.lib||""].join("|"),y=hwi[k];
      if(!y){y=hwi[k]={n:x.n,u:x.u,nt:x.nt,lib:x.lib||"",q:0};hws.push(y)}
      y.q=Math.round((y.q+x.q)*100)/100;
    });
  });
  groups.sort(function(x,y){return(x.m.n<y.m.n?-1:(x.m.n>y.m.n?1:y.e-x.e))});
  groups.forEach(function(g){
    delete g.ri;
    g.rows.forEach(function(r,i){r.id=i+1});
    if(g.m.bar){
      g.len=g.rows.reduce(function(a,r){return a+r.q*r.l},0);
      g.bar=dzBars(g.rows,g.m.bar,kerf);
    }else if(g.m.h){
      g.trim=trim;
      g.pack=dzPack(g.rows,g.m.h[0]-trim,g.m.h[1]-trim,kerf,!!g.m.v);
    }
  });
  return{groups:groups,hw:hws,kerf:kerf};
}

/* ---------- lo que se vende por barra o tabla (tubo, reglas): cuántas y qué sale de cada una (la más llena donde todavía quepa) ---------- */
function dzBars(rows,L,kerf){
  var ps=[],over=[],bars=[],k=Math.max(0,kerf||0),tot=0;
  rows.forEach(function(r){
    var i;
    if(r.l>L+.5){over.push(r.n+" ("+dzLen(r.l)+")");return}
    for(i=0;i<r.q;i++){ps.push({l:r.l,id:r.id,n:r.n});tot+=r.l}
  });
  ps.sort(function(x,y){return y.l-x.l||x.id-y.id});
  ps.forEach(function(p){
    var i,b,best=null;
    for(i=0;i<bars.length;i++){b=bars[i];if(b.used+k+p.l<=L+.5&&(!best||b.used>best.used))best=b}
    if(best)best.used+=k+p.l;else{best={used:p.l,pcs:[]};bars.push(best)}
    best.pcs.push(p);
  });
  return{n:bars.length,L:L,bars:bars,over:over,use:bars.length?tot/(bars.length*L):0};
}
/* «2 barras: 2 × 225 (1) + 140 (3) · sobra 6» (entre paréntesis, el número de la pieza en la lista) */
function dzBarTxt(B){
  var seen={},ord=[];
  B.bars.forEach(function(b){
    var c={},ks=[],s,rest;
    b.pcs.forEach(function(p){var key=p.l+"|"+p.id;if(!c[key]){c[key]={l:p.l,id:p.id,q:0};ks.push(key)}c[key].q++});
    s=ks.map(function(key){var e=c[key];return(e.q>1?e.q+" × ":"")+dzFmt(e.l)+" ("+e.id+")"}).join(" + ");
    rest=B.L-b.used;
    if(rest>=1)s+=" · sobra "+dzFmt(rest);
    if(!seen[s]){seen[s]={s:s,q:0};ord.push(seen[s])}
    seen[s].q++;
  });
  return ord.map(function(e){return(e.q>1?e.q+" barras: ":"1 barra: ")+e.s});
}
/* una medida con su unidad, y los textos de la ficha: {fórmula} es una medida, {#fórmula} un número */
function dzLen(v){var u=dzUnit();return dzFmt(v)+(u==="in"?"":(u==="cm"?" cm":" mm"))}
function dzTpl(s,env){
  return String(s).replace(/\{([^{}]{1,90})\}/g,function(_,f){
    var num=f.charAt(0)==="#",r=dzCalc(num?f.slice(1):f,env);
    if(r.err)return"?";
    return num?String(Math.round(r.v*10)/10):dzLen(r.v);
  });
}

/* ---------- cuántas láminas hacen falta y cómo caben (por estantes; el aserrador lo afina) ----------
   Cada «estante» es una fila que sale de un corte a lo largo de toda la lámina y se corta pieza por pieza. Con veta, el largo de cada pieza va
   siempre a lo largo de la lámina; sin veta se prueban las dos posiciones. Se prueban varias maneras de ordenar las piezas y se queda la que gasta
   menos láminas. Además de las piezas se sacan los cortes de sierra (cuántos y cuántos metros) y los sobrantes que todavía sirven. */
var DZ_SOBMIN=100;   // un sobrante con un lado de menos de 100 mm ya no se cuenta como pieza que sirve
function dzPackRun(rows,L,W,kerf,rot,ord,tall){
  var ps=[],over=[],sheets=[],k=Math.max(0,kerf||0),tot=0;
  rows.forEach(function(r){
    var o=[],i;
    /* posiciones posibles: como viene (el largo a lo largo de la lámina) y, si se puede girar, la otra */
    if(r.l<=L+1e-6&&r.a<=W+1e-6)o.push({pl:r.l,pw:r.a,sw:false});
    if(rot&&r.a!==r.l&&r.a<=L+1e-6&&r.l<=W+1e-6)o.push({pl:r.a,pw:r.l,sw:true});
    if(!o.length){over.push(r.n+" ("+r.l+" × "+r.a+")");return}
    for(i=0;i<r.q;i++){ps.push({n:r.n,id:r.id,l:r.l,a:r.a,cl:r.cl,ca:r.ca,ct:r.ct,o:o});tot+=r.l*r.a}
  });
  function kk(p){
    if(ord===2)return[p.l*p.a,0];
    if(rot)return ord===1?[Math.min(p.l,p.a),Math.max(p.l,p.a)]:[Math.max(p.l,p.a),Math.min(p.l,p.a)];
    return ord===1?[p.l,p.a]:[p.a,p.l];
  }
  ps.sort(function(x,y){var a=kk(x),b=kk(y);return b[0]-a[0]||b[1]-a[1]});
  function put(s,f,p,q){
    var c={x:f.used,y:f.y,w:q.pl,h:q.pw,n:p.n,id:p.id,l:p.l,a:p.a,cl:p.cl,ca:p.ca,ct:p.ct,sw:q.sw};
    f.pcs.push(c);s.pcs.push(c);f.used+=q.pl+k;
  }
  function pref(os){
    os=os.slice();
    if(os.length>1)os.sort(function(x,y){return tall?y.pw-x.pw:x.pw-y.pw});
    return os;
  }
  ps.forEach(function(p){
    var best=null,si,fi,oi,s,f,q,w,left,os;
    /* primero, la fila donde se desperdicia menos (arriba de la pieza y al lado) */
    for(si=0;si<sheets.length;si++){
      s=sheets[si];
      for(fi=0;fi<s.shelves.length;fi++){
        f=s.shelves[fi];
        for(oi=0;oi<p.o.length;oi++){
          q=p.o[oi];
          if(q.pw<=f.h+1e-6&&f.used+q.pl<=L+1e-6){
            w=(f.h-q.pw)*q.pl;left=L-f.used-q.pl;
            if(!best||w<best.w-1e-6||(Math.abs(w-best.w)<=1e-6&&left<best.left-1e-6))best={s:s,f:f,q:q,w:w,left:left};
          }
        }
      }
    }
    if(best){put(best.s,best.f,p,best.q);return}
    /* si no cabe en ninguna fila, abre una fila nueva en la primera lámina con lugar */
    os=pref(p.o);
    for(si=0;si<sheets.length;si++){
      s=sheets[si];
      for(oi=0;oi<os.length;oi++){
        q=os[oi];
        if(s.y+q.pw<=W+1e-6){f={y:s.y,h:q.pw,used:0,pcs:[]};s.shelves.push(f);s.y+=q.pw+k;put(s,f,p,q);return}
      }
    }
    q=os[0];for(oi=0;oi<os.length;oi++)if(os[oi].pw<=W+1e-6){q=os[oi];break}
    s={shelves:[],y:0,pcs:[]};sheets.push(s);f={y:0,h:q.pw,used:0,pcs:[]};s.shelves.push(f);s.y=q.pw+k;put(s,f,p,q);
  });
  return dzPackInfo({n:sheets.length,sheets:sheets,over:over,L:L,W:W,k:k,use:sheets.length?tot/(sheets.length*L*W):0});
}
/* cortes de sierra de cada lámina (cuántos y de qué largo) y sobrantes: el corte de cada estante, el de cada pieza y el que la deja a su alto */
function dzPackInfo(p){
  var L=p.L,W=p.W,k=p.k,cuts=0,len=0,sizes={},lst=[];
  p.sheets.forEach(function(s,si){
    var sc=0,sl=0,ar=0;s.off=[];
    s.pcs.forEach(function(q){ar+=q.w*q.h});
    s.use=L*W>0?ar/(L*W):0;
    s.shelves.forEach(function(f,fi){
      var last=fi===s.shelves.length-1,n=f.pcs.length,endX=f.used-k,rest=L-f.used,tr=(L-endX>.5?1:0);
      if(!last||f.y+f.h<W-.5){sc++;sl+=L}
      sc+=Math.max(0,n-1)+tr;sl+=(Math.max(0,n-1)+tr)*f.h;
      f.pcs.forEach(function(q){if(q.h<f.h-.5){sc++;sl+=q.w}});
      if(rest>=DZ_SOBMIN&&f.h>=DZ_SOBMIN)s.off.push({x:f.used,y:f.y,w:rest,h:f.h});
    });
    if(W-s.y>=DZ_SOBMIN)s.off.push({x:0,y:s.y,w:L,h:W-s.y});
    s.cuts=sc;s.len=sl;cuts+=sc;len+=sl;
    s.off.forEach(function(o){
      var key=Math.round(o.w)+"×"+Math.round(o.h),e=sizes[key];
      if(!e){e=sizes[key]={id:"",w:Math.round(o.w),h:Math.round(o.h),q:0};lst.push(e)}
      e.q++;o.sheet=si+1;o.key=key;
    });
  });
  /* los sobrantes se numeran de mayor a menor: S1 es el más grande */
  lst.sort(function(x,y){return y.w*y.h-x.w*x.h});
  lst.forEach(function(e,i){e.id="S"+(i+1)});
  p.sheets.forEach(function(s){s.off.forEach(function(o){o.id=sizes[o.key].id;delete o.key})});
  p.cuts=cuts;p.len=len;p.offList=lst;
  return p;
}
function dzPackBetter(a,b){
  if(a.over.length!==b.over.length)return a.over.length<b.over.length;
  if(a.n!==b.n)return a.n<b.n;
  if(Math.abs(a.use-b.use)>1e-9)return a.use>b.use;
  return a.cuts<b.cuts;
}
function dzPack(rows,L,W,kerf,grain){
  var tmp,best=null,o,r,t,c;
  if(W>L){tmp=L;L=W;W=tmp}
  for(r=0;r<(grain?1:2);r++)for(o=0;o<3;o++)for(t=0;t<(r?2:1);t++){
    c=dzPackRun(rows,L,W,kerf,r===1,o,t===1);
    if(!best||dzPackBetter(c,best))best=c;
  }
  return best;
}

/* ---------- cómo se escriben las medidas en las listas: mm, cm o pulgadas ---------- */
function dzUnit(){
  if(dzUV==null){try{dzUV=localStorage.getItem(DZ_UKEY)}catch(_){}}
  if(dzUV!=="mm"&&dzUV!=="cm"&&dzUV!=="in")dzUV=(S&&S.par&&(S.par.un==="ft"||S.par.un==="in"||S.par.un==="fi"))?"in":"cm";
  return dzUV;
}
function dzUnitSet(u){dzUV=u;try{localStorage.setItem(DZ_UKEY,u)}catch(_){}}
function dzUnitNext(){var o=["mm","cm","in"];dzUnitSet(o[(o.indexOf(dzUnit())+1)%3])}
function dzUnitLab(){var u=dzUnit();return u==="in"?"pulgadas":(u==="cm"?"centímetros":"milímetros")}
function dzFmt(mm){
  var u=dzUnit();
  if(u==="in")return fmtLenM(mm/1000,"in",1,false,false,16);
  if(u==="cm")return fmtDec(mm/10,2,false);
  return fmtDec(mm,1,false);
}
/* lo que se escribe en un campo de medida (en la unidad de arriba, o con su unidad: 3/4", 2cm, 1' 6") → mm, o null */
function dzParse(txt){
  var s=String(txt==null?"":txt).trim().replace(/,/g,"."),u=dzUnit(),f=u==="in"?25.4:(u==="cm"?10:1),m,tk,r,any=false;
  if(!s)return null;
  m=/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(s);
  if(m)return+m[3]?(+m[1]+ +m[2]/+m[3])*f:null;
  try{tk=dzTok(s)}catch(_){return null}
  r=dzCalc(s,{});
  if(r.err)return null;
  tk.forEach(function(t){if(t.t==="n"&&t.u)any=true});
  return any?r.v:r.v*f;
}
/* el grosor de la sierra (mm) para el cálculo de láminas */
function dzPref(key,def,max){
  var v=null;
  try{v=localStorage.getItem(key)}catch(_){}
  if(v==null||v==="")return def;
  v=Number(v);
  return(v>=0&&v<=max)?v:def;
}
function dzKerf(){if(dzKV==null)dzKV=dzPref(DZ_KKEY,3,10);return dzKV}
function dzKerfSet(v){dzKV=clamp(Number(v)||0,0,10);try{localStorage.setItem(DZ_KKEY,String(dzKV))}catch(_){}}
/* refilado: lo que se recorta de la lámina de fábrica (mm en total, repartido en sus lados): una de 2440 × 1220 rinde 2430 × 1210 */
function dzTrim(){if(dzTV==null)dzTV=dzPref(DZ_TKEY,10,40);return dzTV}
function dzTrimSet(v){dzTV=clamp(Number(v)||0,0,40);try{localStorage.setItem(DZ_TKEY,String(dzTV))}catch(_){}}
/* cómo se dice el material: «2440 × 1220 mm (refilada 2430 × 1210)» */
function dzSheetTxt(g){
  if(!g.m.h)return"";
  var t=g.trim||0,a=g.m.h[0],b=g.m.h[1];
  return"lámina "+a+" × "+b+" mm"+(t>0?" (refilada "+(a-t)+" × "+(b-t)+")":"");
}
function dzGirar(g){return g.m.v?"con veta: no se gira":"sin veta: se puede girar"}

/* ---------- para mandar a cortar: texto y CSV ---------- */
/* los lados con canto, como en el listado de piezas: L1 L2 son los dos lados del largo y A1 A2 los dos del ancho */
function dzSides(r){
  var t=[];
  if(r.cl>=1)t.push("L1");if(r.cl>=2)t.push("L2");if(r.ca>=1)t.push("A1");if(r.ca>=2)t.push("A2");
  return t;
}
function dzCantoLet(r){return dzCnE(r.ct)}
function dzCanto(r){var t=dzSides(r);return t.length?t.join(" ")+" "+dzCantoLet(r):""}
/* abisagrado: se perfora el lado del largo y van tantas bisagras por pieza */
function dzBis(r){return r.bs>0?r.bs+" en el lado de "+dzFmt(r.l):""}
function dzArea(a){return(Math.round(a*100)/100).toFixed(2)}
function dzMts(mm){return(Math.round(mm/100)/10).toFixed(1)}
/* el canto de un material, por tipo: «8.1 m delgado (0.4 mm) y 4.2 m grueso (2 mm)» */
function dzBandTxt(g){
  var t=[];
  ["d","g"].forEach(function(c){var m=g.bd?g.bd[c]:0;if(m>0.04)t.push((Math.round(m*10)/10)+" m "+MAT_CN0[c].n+" ("+dzOptNum(matCn(c).e)+" mm)")});
  return t.join(" y ");
}
/* cuánto cuestan las láminas de un material: « × Q474 = Q1,422» (con una sola, « × Q329») */
function dzPriceTxt(g){var p=g.bar||g.pack;return(p&&p.n>0&&g.m.p>0)?" × "+matQ(g.m.p)+(p.n>1?" = "+matQ(Math.round(p.n*g.m.p*100)/100):""):""}
/* lo que hay que comprar y cuánto cuesta: láminas, canto (con 10 % de sobra) y herrajes; lo que no tiene precio se avisa aparte */
function dzBuy(G){
  var lines=[],tot=0,miss=[],bd={d:0,g:0};
  function add(k,s,q,u,p,qb,name){
    var t=p>0?Math.round((qb==null?q:qb)*p*100)/100:0;
    lines.push({k:k,s:s,q:q,u:u,p:p,t:t});tot+=t;
    if(!(p>0))miss.push(name);
  }
  G.groups.forEach(function(g){
    var m=g.m,nm=m.n+(g.e&&!m.bar?" · "+dzOptNum(g.e)+" mm":""),n;
    bd.d+=g.bd.d;bd.g+=g.bd.g;
    if(g.bar){n=g.bar.n;add("bar",nm+" — "+n+(n===1?" barra":" barras")+" de "+dzLen(m.bar),n,"barra",m.p>0?m.p:0,null,nm);lines[lines.length-1].use=Math.round(g.bar.use*100)}
    else if(g.pack&&g.pack.n>0){n=g.pack.n;add("lam",nm+" — "+n+(n===1?" lámina":" láminas")+" de "+m.h[0]+" × "+m.h[1]+" mm",n,"lámina",m.p>0?m.p:0,null,nm);lines[lines.length-1].use=Math.round(g.pack.use*100)}
    else lines.push({k:"mat",s:nm+" — "+g.q+(g.q===1?" pieza":" piezas")+" · "+dzArea(g.area)+" m²",q:0,u:"",p:0,t:0,info:1});
  });
  ["d","g"].forEach(function(c){
    var m=bd[c],cn,b;
    if(!(m>0.04))return;
    cn=matCn(c);b=Math.ceil(m*1.1-1e-9);
    add("can","Canto "+cn.n+" de "+dzOptNum(cn.e)+" mm"+(cn.item?" ("+cn.item.n+")":"")+" — "+b+" m (con 10 % de sobra)",b,"m",cn.p,null,"canto "+cn.n);
  });
  G.hw.forEach(function(x){
    var p=matHwPrice(x),qb=(x.u==="pza"||x.u==="par")?Math.ceil(x.q-1e-9):x.q;
    add("hw",x.n+" — "+x.q+" "+x.u,x.q,x.u,p,qb,x.n);
    lines[lines.length-1].st=matHwStore(x);lines[lines.length-1].sx=matHwStoreOwn(x.n)?1:0;
  });
  return{lines:lines,tot:Math.round(tot*100)/100,miss:miss};
}
/* lo que cuesta una línea de «Para comprar»: « — Q329» (una sola) o « — 3 × Q474 = Q1,422» */
function dzBuyPrice(l){
  if(!(l.p>0))return"";
  var qb=Math.round(l.t/l.p*100)/100;
  return" — "+(qb===1?matQ(l.t):qb+" × "+matQ(l.p)+" = "+matQ(l.t))+(l.sx&&l.st?" · "+l.st:"");
}
/* cuánto se compra en cada tienda: solo sale si escribiste la tienda de algún herraje; las láminas y el canto son del catálogo (Maderas San Miguel) y lo que no tiene tienda va aparte */
function dzBuyStores(B){
  var by={},nm={},ord=[],any=false;
  B.lines.forEach(function(l){
    if(l.info||!(l.t>0))return;
    var n=l.k==="hw"?(l.st||""):MAT_TIENDAS[0],k="k:"+n.toLowerCase();
    if(l.sx)any=true;
    if(!by.hasOwnProperty(k)){by[k]=0;nm[k]=n;ord.push(k)}
    by[k]+=l.t;
  });
  if(!any||ord.length<2)return"";
  ord.sort(function(a,b){return((nm[a]===""?1:0)-(nm[b]===""?1:0))||by[b]-by[a]||nm[a].localeCompare(nm[b])});
  return"Por tienda: "+ord.map(function(k){return(nm[k]||"Sin tienda")+" "+matQ(Math.round(by[k]*100)/100)}).join(" · ");
}
function dzBuyTxt(B){
  var L=[];
  B.lines.forEach(function(l){if(l.k==="hw"&&!(l.p>0))return;L.push("• "+l.s+dzBuyPrice(l))});
  L.push("Total aproximado: "+matQ(B.tot)+(B.miss.length?" (sin precio: "+B.miss.join(", ")+")":""));
  var ts=dzBuyStores(B);if(ts)L.push(ts);
  return L;
}
function dzText(title,G){
  var L=[];
  L.push("*Despiece"+(title?" · "+title:"")+"*");
  L.push("Medidas en "+dzUnitLab()+", largo × ancho. Canto: L1 L2 = lados largos, A1 A2 = lados anchos; "+dzCantoLeg()+".");
  G.groups.forEach(function(g){
    L.push("");
    L.push("*"+g.m.n+(g.e&&!g.m.bar?" · "+dzFmt(g.e)+(dzUnit()==="in"?" in":(dzUnit()==="cm"?" cm":" mm")):"")+"*"+(g.m.h?" ("+dzSheetTxt(g)+"; "+dzGirar(g)+")":""));
    if(g.bar){
      g.rows.forEach(function(r){L.push("• "+r.q+" × "+r.n+" — "+dzFmt(r.l)+(r.nt?" ("+r.nt+")":""))});
      L.push("Total: "+g.q+" piezas · "+dzMts(g.len)+" m · "+g.bar.n+(g.bar.n===1?" barra":" barras")+" de "+dzLen(g.m.bar)+dzPriceTxt(g));
      dzBarTxt(g.bar).forEach(function(t){L.push("  "+t)});
      if(g.bar.over.length)L.push("No salen de una barra: "+g.bar.over.join(", "));
      return;
    }
    g.rows.forEach(function(r){
      L.push("• "+r.q+" × "+r.n+" — "+dzFmt(r.l)+" × "+dzFmt(r.a)+(dzCanto(r)?" · canto "+dzCanto(r):"")+(dzBis(r)?" · bisagras: "+dzBis(r):"")+(r.nt?" ("+r.nt+")":"")+(r.from.length>1||(r.from.length===1&&G.multi)?" ["+r.from.join(", ")+"]":""));
    });
    L.push("Total: "+g.q+" piezas · "+dzArea(g.area)+" m²"+(g.band>0?" · canto "+dzBandTxt(g):"")+(g.pack?" · ≈ "+g.pack.n+(g.pack.n===1?" lámina":" láminas")+dzPriceTxt(g):""));
    if(g.pack&&g.pack.n){
      L.push("Sierra: "+g.pack.cuts+" cortes (≈ "+dzMts(g.pack.len)+" m)"+(g.pack.offList.length?" · Sobrantes: "+g.pack.offList.map(function(e){return e.id+" "+e.q+" de "+dzFmt(e.w)+" × "+dzFmt(e.h)}).join(", "):""));
    }
  });
  if(G.hw.length){
    L.push("");L.push("*Herrajes*");
    G.hw.forEach(function(x){L.push("• "+x.q+" "+x.u+" · "+x.n+(x.nt?" ("+x.nt+")":""))});
  }
  var B=dzBuy(G);
  if(B.tot>0){L.push("");L.push("*Para comprar*");dzBuyTxt(B).forEach(function(l){L.push(l)})}
  return L.join("\n");
}
/* ---------- para teclear en un optimizador de cortes en línea: cantidad, largo, ancho, descripción, girar y tapacanto (siempre en mm) ---------- */
function dzOptNum(x){return String(Math.round(x*10)/10)}
function dzOptLados(r){
  var t=[];
  if(r.cl>0)t.push(r.cl>=2?"los 2 lados largos":"1 lado largo");
  if(r.ca>0)t.push(r.ca>=2?"los 2 lados anchos":"1 lado ancho");
  return t.length?t.join(" y ")+" (canto "+(r.ct==="g"?"grueso":"delgado")+" de "+dzCnE(r.ct).replace(/^[DG] /,"")+" mm)":"";
}
function dzOptText(G){
  var L=["*Para teclear en el optimizador de cortes*","Medidas en milímetros. «Largo» es el lado que va con la veta. En cada pieza: cantidad, largo, ancho, descripción, si se puede girar y los lados con tapacanto."];
  G.groups.forEach(function(g){
    var m=g.m;
    if(m.bar)return;
    L.push("");
    L.push("*"+m.n+(g.e?" · "+dzOptNum(g.e)+" mm":"")+"*"+(m.h?" — lámina "+m.h[0]+" × "+m.h[1]+" mm"+(g.trim>0?" (medida refilada "+(m.h[0]-g.trim)+" × "+(m.h[1]-g.trim)+")":"")+", sierra "+dzOptNum(G.kerf==null?3:G.kerf)+" mm":""));
    g.rows.forEach(function(r){
      var c=dzOptLados(r);
      L.push(r.id+") Cantidad "+r.q+" · Largo "+dzOptNum(r.l)+" · Ancho "+dzOptNum(r.a)+" · "+r.n+(m.h?" · Girar: "+(m.v?"no":"sí"):"")+" · Tapacanto: "+(c||"ninguno"));
    });
  });
  return L.join("\n");
}
function dzCsvCell(v){v=String(v==null?"":v);return/[;"\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
function dzCsv(G){
  var L=[["Mueble","Material","Espesor (mm)","Pieza","Cantidad","Largo (mm)","Ancho (mm)","Canto L1 (mm)","Canto L2 (mm)","Canto A1 (mm)","Canto A2 (mm)","Abisagrado lado (mm)","Abisagrado cantidad","Girar","Nota"].join(";")];
  G.groups.forEach(function(g){
    g.rows.forEach(function(r){
      var c=dzCantoLet(r),sd=dzSides(r),mk=function(k){return sd.indexOf(k)>=0?c:""};
      L.push([r.from.join(", "),g.m.n,g.e||"",r.n,r.q,r.l,r.a,mk("L1"),mk("L2"),mk("A1"),mk("A2"),r.bs>0?r.l:"",r.bs>0?r.bs:"",g.m.v?"No":"Sí",r.nt].map(dzCsvCell).join(";"));
    });
  });
  if(G.hw.length){
    L.push("");L.push(["Herraje","Cantidad","Unidad","Nota"].join(";"));
    G.hw.forEach(function(x){L.push([x.n,x.q,x.u,x.nt].map(dzCsvCell).join(";"))});
  }
  return"\ufeff"+L.join("\r\n");
}
/* los muebles propios puestos en el plano que traen despiece (todas las hojas): [{o,ud,lab,sheet}] */
function dzPlacedAll(){
  var out=[],hv=[],i;
  if(S.hojas&&S.hojas.length){
    S.hojas.forEach(function(hj,ix){hv.push({n:hj.n,objs:ix===S.cur?(S.objs||[]):(hj.objs||[]),ppm:ix===S.cur?S.ppm:(hj.ppm||S.ppm)})});
  }else hv.push({n:"",objs:S.objs||[],ppm:S.ppm});
  hv.forEach(function(v){
    var cnt={};
    v.objs.forEach(function(o){
      var ud=UD[o.t];if(!ud||!ud.despiece)return;
      cnt[o.t]=(cnt[o.t]||0)+1;
      out.push({o:o,ud:ud,lab:obName(o)+(cnt[o.t]>1||v.objs.filter(function(q){return q.t===o.t}).length>1?" "+cnt[o.t]:""),sheet:v.n,ppm:v.ppm});
    });
  });
  return out;
}
/* las medidas de una pieza puesta, en mm */
/* el dibujo guarda el ancho en décimas de punto: 45 cm saldría 45.07. Se limpia al milímetro, y a los 5 mm si cae a menos de medio paso (30, 45, 60, 90…) */
function dzClean5(mm,p){
  var n5=Math.round(mm/5)*5;
  return Math.abs(mm-n5)<=55/p+.05?n5:Math.round(mm);
}
function dzDimsOf(o,ud,ppm){
  var p=ppm||S.ppm;
  return{an:dzClean5(o.w/p*1000,p),fo:dzClean5(o.h/p*1000,p),al:Math.round((o.ht>0?o.ht:(ud.alto||0))*10000)/10};
}
/* los muebles que se pusieron antes de que las piezas tuvieran lugar (símbolo m-<plantilla> sin orientación) toman el lugar de la plantilla cuando sus piezas se llaman igual
   y van en el mismo orden; no se guarda nada: se calcula al vuelo y el símbolo queda como estaba */
var DZ_GU={};
function dzGeoUp(ud){
  var dz=ud.despiece,t=null,tz,out,i,c;
  if(!dz||!dz.piezas||!/^m-/.test(ud.id||"")||dz.piezas.some(function(p){return p.o}))return dz;
  c=DZ_GU[ud.id];if(c&&c.src===dz)return c.out;
  SIM_TPL.forEach(function(x){if(simTplId(x.id)===ud.id)t=x});
  if(!t)return dz;
  tz=dzClean(t.dz());
  if(!tz||tz.piezas.length!==dz.piezas.length)return dz;
  for(i=0;i<tz.piezas.length;i++)if(tz.piezas[i].n!==dz.piezas[i].n)return dz;
  out=JSON.parse(JSON.stringify(dz));
  out.piezas.forEach(function(p,j){var g=tz.piezas[j];["o","x","y","z","fr"].forEach(function(k){if(g[k]!=null&&g[k]!=="")p[k]=g[k]})});
  tz.param.forEach(function(q){if(!out.param.some(function(p){return p.k===q.k}))out.param.push(q)});
  DZ_GU[ud.id]={src:dz,out:out};
  return out;
}
function dzRunOf(o,ud,ppm){var d=dzDimsOf(o,ud,ppm);return dzRun(dzGeoUp(ud),d.an,d.fo,d.al,o.pv,(o.mm||o.pm)?{r:o.mm||null,p:o.pm||null}:null,o.fl?1:0,o&&o.x!=null?Math.round(obTecho(o).h*1000):0)}

/* ---------- tornillería: donde se tocan dos piezas va un tornillo (o varios) ----------
   Se miran los pares de piezas que se tocan. La más delgada en el sentido del contacto es la que se atornilla «por la cara»; la otra recibe el tornillo por su canto.
   Los puntos van a lo largo de la línea de contacto: a 40 mm de las puntas y como máximo cada 250 mm (uno solo si la línea mide menos de 100 mm). Las puertas no se atornillan al mueble
   (van con bisagras); el frente del cajón sí se atornilla a su caja. El vidrio y el espejo no llevan tornillos.
   Devuelve {pts: {fila: [{u,v,k,s}]}, tot: {tipo: cantidad}, n}: u y v en las medidas de la pieza (largo y ancho, como en su dibujo), s = 1 si el tornillo entra por el canto, s = 2 si es el tambor Ø15 del minifix (va en la cara, a 34 mm del canto).
   Con la unión «minifix + tarugo» los empalmes de tablero contra tablero llevan minifix (el perno en la cara de una pieza, el tambor y el hueco del perno en la otra) y un tarugo entre cada dos minifix. */
var DZ_TORN={conf:"Tornillo confirmat 7 × 50",caj:"Tornillo 4 × 30 (cajón)",tras:"Clavo o tornillo 3 × 16 (trasera)",mad:"Tornillo para madera 5 × 60",cla:"Clavillo o punta de 2″ (tapajuntas y topes)",mini:"Minifix (tambor Ø15 + perno)",tar:"Tarugo de madera Ø8 × 30"},
    DZ_TORNK=["conf","mini","tar","caj","tras","cla","mad"],
    DZ_TORNT={mini:"Tambor Ø15 × 12 a 34 mm del canto, por la cara que menos se vea; el perno va en la cara de la otra pieza",tar:"Ø8: 15 mm dentro de cada pieza"},
    DZ_SKEY=KEY+"-dzs",dzSV=null,DZ_JKEY=KEY+"-dzj",dzJV=null;
function dzTornOn(){if(dzSV==null){try{dzSV=localStorage.getItem(DZ_SKEY)==="0"?0:1}catch(_){dzSV=1}}return!!dzSV}
function dzTornSet(on){dzSV=on?1:0;try{localStorage.setItem(DZ_SKEY,on?"1":"0")}catch(_){}}
/* la unión de las piezas de tablero: «conf» = tornillos confirmat (lo de siempre), «mini» = minifix con tarugos entre uno y otro */
function dzUnion(){if(dzJV==null){try{dzJV=localStorage.getItem(DZ_JKEY)==="mini"?"mini":"conf"}catch(_){dzJV="conf"}}return dzJV}
function dzUnionSet(u){dzJV=u==="mini"?"mini":"conf";try{localStorage.setItem(DZ_JKEY,dzJV)}catch(_){}}
function dzTnN(L){return L<100?1:Math.max(2,Math.ceil((L-80)/250)+1)}
/* minifix: uno solo si la línea mide menos de 160; si no, a 50 mm de las puntas y como máximo cada 250 mm (los tarugos van entre dos minifix) */
function dzMfN(L){return L<160?1:Math.max(2,Math.ceil((L-100)/250)+1)}
function dzTn(res){
  var jn=dzUnion();
  if(res._tn&&res._tj===jn)return res._tn;
  var B=dzBoxes(res),bx=B.boxes,n=bx.length,out={pts:{},tot:{},n:0},AX=["x","y","z"],i,j,k;
  function ok(b){var r=res.rows[b.ri];return b.m!=="vid"&&b.m!=="esp"&&!b.dib&&!b.sx&&!(r.mt&&r.mt.bar)}
  function loc(b,P){var o=b.o;return[P[o.charAt(0)]-b[o.charAt(0)+"1"],P[o.charAt(1)]-b[o.charAt(1)+"1"]]}
  for(i=0;i<n;i++)for(j=i+1;j<n;j++){
    var a=bx[i],b=bx[j];
    if(!ok(a)||!ok(b)||(a.fr&&b.fr)||(a.fr&&b.m!=="caja")||(b.fr&&a.m!=="caja"))continue;
    for(k=0;k<3;k++){
      var nx=AX[k],t1=AX[(k+1)%3],t2=AX[(k+2)%3],cp,p1,q1,p2,q2,ea,eb,A,Bb,L1,L2,lg,sh,p,q,mid,m,kind,np,P,pa,pb,q0,tA,mf,its,ca;
      if(Math.abs(a[nx+"2"]-b[nx+"1"])<=.6)cp=a[nx+"2"];else if(Math.abs(b[nx+"2"]-a[nx+"1"])<=.6)cp=b[nx+"2"];else continue;
      p1=Math.max(a[t1+"1"],b[t1+"1"]);q1=Math.min(a[t1+"2"],b[t1+"2"]);p2=Math.max(a[t2+"1"],b[t2+"1"]);q2=Math.min(a[t2+"2"],b[t2+"2"]);
      L1=q1-p1;L2=q2-p2;
      if(L1<=2||L2<=2)continue;
      ea=a[nx+"2"]-a[nx+"1"];eb=b[nx+"2"]-b[nx+"1"];
      if(Math.abs(ea-eb)<=1)continue;                      // dos tablas de plano: no se atornillan por el canto
      A=ea<eb?a:b;Bb=ea<eb?b:a;tA=Math.min(ea,eb);
      if(Bb.o.charAt(2)===nx)continue;                      // la otra descansa de plano
      if(L1>=L2){lg=t1;sh=t2;p=p1;q=q1;mid=(p2+q2)/2}else{lg=t2;sh=t1;p=p2;q=q2;mid=(p1+q1)/2}
      kind=tA<=6?"tras":((tA<=15&&a.m==="mad"&&b.m==="mad")?"cla":((a.m==="caja"||b.m==="caja"||a.fr||b.fr)?"caj":((a.m==="mad"||b.m==="mad")?"mad":"conf")));
      mf=kind==="conf"&&jn==="mini"&&A.o.charAt(2)===nx&&Bb.o.charAt(2)===sh&&Math.max(ea,eb)>=60&&q-p>=60;
      its=[];
      if(mf){
        np=dzMfN(q-p);
        for(m=0;m<np;m++)its.push({kd:"mini",at:np===1?(p+q)/2:p+50+(q-p-100)*m/(np-1),cam:1});
        for(m=0;m<np-1;m++)its.push({kd:"tar",at:p+50+(q-p-100)*(m+.5)/(np-1)});
      }else{
        np=dzTnN(q-p);
        for(m=0;m<np;m++)its.push({kd:kind,at:np===1?(p+q)/2:p+40+(q-p-80)*m/(np-1)});
      }
      its.forEach(function(it){
        P={};P[nx]=cp;P[sh]=mid;P[lg]=it.at;
        out.tot[it.kd]=(out.tot[it.kd]||0)+1;out.n++;
        if(A.ci===0){pa=loc(A,P);(out.pts[A.ri]=out.pts[A.ri]||[]).push({u:pa[0],v:pa[1],k:it.kd,s:A.o.charAt(2)===nx?0:1})}
        if(Bb.ci===0){
          pb=loc(Bb,P);(out.pts[Bb.ri]=out.pts[Bb.ri]||[]).push({u:pb[0],v:pb[1],k:it.kd,s:1});
          if(it.cam){ca={};ca[nx]=Math.abs(Bb[nx+"1"]-cp)<=.6?cp+34:cp-34;ca[sh]=mid;ca[lg]=it.at;pb=loc(Bb,ca);out.pts[Bb.ri].push({u:pb[0],v:pb[1],k:it.kd,s:2})}
        }
      });
    }
  }
  res._tn=out;res._tj=jn;
  return out;
}
/* las filas de tornillería para la lista de herrajes */
function dzTnRows(res){
  if(!dzTornOn()||!res.rows.some(function(r){return r.o}))return[];
  var t=dzTn(res).tot,out=[];
  DZ_TORNK.forEach(function(k){if(t[k]>0)out.push({n:DZ_TORN[k],q:t[k],u:k==="mini"?"juego":"pza",nt:DZ_TORNT[k]||""})});
  return out;
}
/* los taladros de UNA pieza para minifix y tarugos, en palabras (vacío si no lleva) */
function dzTnTal(pts){
  var c={},out=[];
  (pts||[]).forEach(function(q){if(q.k==="mini"||q.k==="tar"){var key=q.k+q.s;c[key]=(c[key]||0)+1}});
  if(c.mini2)out.push(c.mini2+" × tambor Ø15 × 12 en la cara que menos se vea, a 34 mm del canto");
  if(c.mini1)out.push(c.mini1+" × Ø8 × 34 en el canto, para el perno");
  if(c.mini0)out.push(c.mini0+" × Ø5 × 12 en la cara, para el perno");
  if(c.tar1)out.push(c.tar1+" × Ø8 × 16 en el canto, para tarugo");
  if(c.tar0)out.push(c.tar0+" × Ø8 × 16 en la cara, para tarugo");
  return out;
}
