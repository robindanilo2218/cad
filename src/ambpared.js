/* ================= «AMBIENTES»: ÁREAS COMUNES O PRIVADAS Y PAREDES INTERNAS =================
   Cada ambiente se puede marcar «común» o «privado»: se pinta en el plano y en el 3D, y se suman los metros.
   «+ Pared interna» parte el ambiente con una pared de verdad (quedan dos, cada uno con su nombre y su área, con puerta o paso)
   o le pone un divisor (media pared, celosía, vidrio, listones, biombo, cortina, librero, barra o arco) que separa a la vista. */
var AMB_ZCOL={c:"#e08a1e",p:"#7b4fd0"};
/* qué área suele ser, por el nombre; «Cuarto 2» (el que pone solo la app) no dice nada */
function ambZonaDe(n){
  n=mpNorm(n||"");
  if(!n||/^(cuarto|ambiente)( \d+)?$/.test(n))return"";
  if(/(bano|wc|sanitario).*(visita|social)|medio bano|sala|comedor|cocina|pasillo|corredor|terraza|patio|porche|jardin|lavander|lavad|cochera|garage|garaje|recibidor|vestibulo|entrada|grada|escalera|local|tienda/.test(n))return"c";
  if(/dorm|cuarto|habita|recamara|alcoba|bano|sanitario|wc|ducha|vestidor|closet|estudio|oficina|servicio/.test(n))return"p";
  return"";
}
function ambZonaPon(id,v){var r=ambRoom(id);if(!r)return;if(v)r.zona=v;else delete r.zona}
function ambZonaMarcar(){
  var n=0;
  ambList().forEach(function(q){var r=ambRoom(q.r.id),z=r&&!r.zona?ambZonaDe(r.n):"";if(z){r.zona=z;n++}});
  return n;
}
function ambZonaBar(b,inf,paint){
  var m={c:0,p:0,s:0},pend=0,txt=[];
  ambList().forEach(function(q){m[q.r.zona||"s"]+=q.area;if(!q.r.zona&&ambZonaDe(q.r.n))pend++});
  b.appendChild(h("div",{class:"ambzonas"},[mkSeg("Área",[["c","Común","Área de todos: sala, comedor, cocina, pasillo"],["p","Privada","Área privada: dormitorios, baños, estudio"],["","Sin marcar","Sin marcar el área"]],inf.r.zona||"",function(v){ambZonaPon(inf.r.id,v);ambCambio(paint)},"ambzona")]));
  if(m.c)txt.push("común "+rmA(m.c)+" "+rmAU());
  if(m.p)txt.push("privada "+rmA(m.p)+" "+rmAU());
  if(txt.length&&m.s>.01)txt.push("sin marcar "+rmA(m.s)+" "+rmAU());
  if(txt.length||pend)b.appendChild(h("div",{class:"sdrow ambzres"},[
    txt.length?h("small",{class:"fine",text:"Toda la hoja: "+txt.join(" · ")}):null,
    pend?mkBtn("Marcar según el nombre","mini",function(){
      var n=ambZonaMarcar();ambCambio(paint);
      toast("Marcados "+n+(n===1?" ambiente":" ambientes"),"Deshacer",function(){undo();render();if(AMB.paint)AMB.paint()});
    },"Sala, cocina y comedor como común; dormitorios y baños como privados"):null
  ]));
}

/* ---------- las paredes sueltas que quedan dentro de un ambiente (no cierran otro) ---------- */
function ambMurosInt(inf){
  var out=[];
  S.walls.forEach(function(w){var g=wallGeom(w);if(g&&rmIn(inf.poly,(g.A.x+g.B.x)/2,(g.A.y+g.B.y)/2))out.push({w:w,g:g})});
  return out;
}
/* lo que ocupa cada una, en la hoja */
function ambMuroRect(g){
  var e=cotaHalf(),v=Math.abs(g.uy)>Math.abs(g.ux);
  return{x0:Math.min(g.A.x,g.B.x)-(v?e:0),y0:Math.min(g.A.y,g.B.y)-(v?0:e),x1:Math.max(g.A.x,g.B.x)+(v?e:0),y1:Math.max(g.A.y,g.B.y)+(v?0:e),v:v};
}
/* sus dos caras derechas, dentro del cuarto, cada una con la dirección hacia donde mira */
function ambCarasMuro(inf){
  var bb=rmBB(inf.poly),out=[];
  ambMurosInt(inf).forEach(function(m){
    var g=m.g,r=ambMuroRect(g);
    if(Math.abs(g.ux)>.02&&Math.abs(g.uy)>.02)return;
    var x0=Math.max(bb.x0,r.x0),x1=Math.min(bb.x1,r.x1),y0=Math.max(bb.y0,r.y0),y1=Math.min(bb.y1,r.y1);
    var id=m.w.id;
    if(r.v){out.push({x1:r.x0,y1:y0,x2:r.x0,y2:y1,n:[-1,0],wid:id,g:g});out.push({x1:r.x1,y1:y0,x2:r.x1,y2:y1,n:[1,0],wid:id,g:g})}
    else{out.push({x1:x0,y1:r.y0,x2:x1,y2:r.y0,n:[0,-1],wid:id,g:g});out.push({x1:x0,y1:r.y1,x2:x1,y2:r.y1,n:[0,1],wid:id,g:g})}
  });
  return out;
}

/* ---------- «+ Pared interna» ---------- */
var AMB_PARED=[["block","Pared de block"],["yeso","Tabla yeso"],["madera","Pared de madera"],["dmedia","Media altura"],["dcelosia","Celosía"],["dlistones","Listones"],["dvidrio","Vidrio"],["biombo","Biombo"],["dcortina","Cortina"],["dlibrero","Librero"],["barra","Barra"],["arco","Arco"]];
var AMB_NOMBRES=["Sala","Comedor","Cocina","Dormitorio","Baño","Estudio","Pasillo","Lavandería","Bodega","Cochera","Terraza","Patio"];
var AMB_ABRE={d:.9,h:1,c:1.2,v:1.2};                 // ancho de siempre de cada abertura, en metros
function ambEsPared(t){return t==="block"||t==="yeso"||t==="madera"}
function ambGrueso(t){return ambEsPared(t)?cotaHalf()*2/S.ppm:obT(t).h}
function ambNombreLibre(n,menos){
  var usados=rooms().filter(function(r){return r.id!==menos}).map(function(r){return mpNorm(r.n||"")}),k=n,i=2;
  while(usados.indexOf(mpNorm(k))>=0)k=n+" "+(i++);
  return k;
}
function ambParedSheet(inf,paint){
  var R=dbRoom(inf);
  if(!R){toast("Este ambiente no es un rectángulo: dibuja la pared en el plano con la herramienta Pared");return}
  var n0=inf.r.n||"",na=/^(cuarto|ambiente)?( \d+)?$/.test(mpNorm(n0))?"Sala":n0,k=mpNorm(na),
      nb=/dorm|cuarto|habita/.test(k)?"Baño":(/cocina/.test(k)?"Comedor":"Dormitorio"),
      C={t:AMBM.pt||"block",dir:R.W>=R.H?"v":"h",pos:null,todo:true,len:null,desde:"a",ab:"d",abp:"m",an:null,na:na,nb:nb,za:inf.r.zona||ambZonaDe(na),zb:ambZonaDe(nb)},
      sh,body=h("div",{class:"ambpf"}),prev=h("div",{class:"ambprev"}),U=unSuf()?" ("+unAb()+")":"";
  function across(){return C.dir==="v"?R.W:R.H}
  function along(){return C.dir==="v"?R.H:R.W}
  function gr(){return ambGrueso(C.t)}
  function pos(){return clamp(C.pos==null?(across()-gr())/2:C.pos,.2,Math.max(.2,across()-gr()-.2))}
  function len(){return C.todo?along():clamp(C.len==null?along()*.6:C.len,.3,Math.max(.3,along()-.05))}
  function ab(){if(!C.todo||C.t==="arco")return"";return ambEsPared(C.t)?C.ab:(C.ab==="h"?"h":"")}
  function an(){var a=ab();return a?clamp(C.an==null?AMB_ABRE[a]:C.an,.4,Math.max(.4,along()-.1)):0}
  /* dónde empieza la abertura, a lo largo y medido desde la cara de adentro */
  function ini(){var w=an(),m=Math.min(.15,Math.max(0,(along()-w)/2));return C.abp==="i"?m:(C.abp==="f"?along()-m-w:(along()-w)/2)}
  function datos(){return{pos:pos(),len:len(),ab:ab(),an:an(),ini:ini()}}
  function previa(){
    var M=datos(),W=R.W*100,H=R.H*100,v=C.dir==="v",t=Math.max(gr(),.08)*100,p=M.pos*100,sv=ambSvg(-30,-30,W+60,H+60,"Cómo queda"),par=ambEsPared(C.t);
    el(sv,"rect",{x:0,y:0,width:W,height:H,fill:"#f4f1e8",stroke:"#2b3a8c","stroke-width":10});
    function caja(c0,c1,a0,a1,at){var o={x:f1(v?c0:a0),y:f1(v?a0:c0),width:f1(Math.max(0,v?c1-c0:a1-a0)),height:f1(Math.max(0,v?a1-a0:c1-c0))},q;for(q in at)o[q]=at[q];return el(sv,"rect",o)}
    if(par&&C.todo){
      [[0,p,C.za,C.na],[p+t,v?W:H,C.zb,C.nb]].forEach(function(s){
        var cx=v?(s[0]+s[1])/2:W/2,cy=v?H/2:(s[0]+s[1])/2,ancho=v?s[1]-s[0]:W,fs=Math.max(14,Math.min(34,ancho/6));
        if(s[2])caja(s[0],s[1],0,v?H:W,{fill:AMB_ZCOL[s[2]],"fill-opacity":.18});
        el(sv,"text",{x:f1(cx),y:f1(cy),"text-anchor":"middle","font-size":f1(fs),"font-weight":700,fill:"#1f2a44"},s[3]);
        el(sv,"text",{x:f1(cx),y:f1(cy+fs*1.1),"text-anchor":"middle","font-size":f1(fs*.8),fill:"#667089"},lenTextM((s[1]-s[0])/100));
      });
    }
    R.ab.forEach(function(o){
      var hz=o.lado==="u"||o.lado==="d",c=o.lado==="u"||o.lado==="l"?0:(hz?H:W),a=o.from*100,b=(o.from+o.w)*100;
      el(sv,"line",{x1:f1(hz?a:c),y1:f1(hz?c:a),x2:f1(hz?b:c),y2:f1(hz?c:b),stroke:o.door?"#d9a066":"#2e9e5b","stroke-width":12});
    });
    var L=M.len*100,A=C.todo?[[0,L]]:[C.desde==="a"?[0,L]:[along()*100-L,along()*100]],g0=M.ini*100,g1=(M.ini+M.an)*100;
    if(M.ab)A=[[0,g0],[g1,along()*100]];
    A.forEach(function(s){if(s[1]-s[0]>1)caja(p,p+t,s[0],s[1],{fill:C.t==="block"?"#2b3a8c":(C.t==="yeso"?"#8b93a7":C.t==="madera"?"#a0703c":"#b7791f"),"fill-opacity":par?1:.85,"data-muro":1})});
    var mid=p+t/2,tramo=function(c0,a0,c1,a1,at){var o={x1:f1(v?c0:a0),y1:f1(v?a0:c0),x2:f1(v?c1:a1),y2:f1(v?a1:c1)},q;for(q in at)o[q]=at[q];el(sv,"line",o)};
    if(M.ab==="d")tramo(mid,g0,mid+(C.zb==="p"&&C.za!=="p"?1:-1)*(g1-g0),g0,{stroke:"#b7791f","stroke-width":6});
    if(M.ab==="c"){tramo(mid-4,g0,mid-4,(g0+g1)/2+8,{stroke:"#3b6fd0","stroke-width":5});tramo(mid+4,(g0+g1)/2-8,mid+4,g1,{stroke:"#3b6fd0","stroke-width":5})}
    if(M.ab==="v")tramo(mid,g0,mid,g1,{stroke:"#2e9e5b","stroke-width":8});
    prev.textContent="";prev.appendChild(sv);
  }
  function campo(lab,val,fn,aria){return armNum(lab+U,val,function(s){var n=parseLen(s);if(n!=null&&n>0){fn(n);previa()}},aria)}
  function lado(cual,tit){
    var cur=cual==="a"?C.na:C.nb,nombres=AMB_NOMBRES.slice(),sel=h("select",{class:"sdsel","aria-label":"Nombre del ambiente "+tit.toLowerCase()});
    if(nombres.indexOf(cur)<0)nombres.unshift(cur);
    nombres.forEach(function(x){var o=h("option",{value:x,text:x});if(x===cur)o.selected=true;sel.appendChild(o)});
    sel.addEventListener("change",function(){if(cual==="a"){C.na=sel.value;C.za=ambZonaDe(sel.value)}else{C.nb=sel.value;C.zb=ambZonaDe(sel.value)}draw()});
    return h("div",{class:"ambpl"},[h("b",{text:tit}),sel,mkSeg("",[["c","Común"],["p","Privada"]],cual==="a"?C.za:C.zb,function(z){if(cual==="a")C.za=z;else C.zb=z;draw()})]);
  }
  function draw(){
    var v=C.dir==="v",par=ambEsPared(C.t),chips=h("div",{class:"sdchips ambtipos"});
    body.textContent="";
    AMB_PARED.forEach(function(p){
      var c=h("button",{type:"button",class:"sdchip"+(C.t===p[0]?" on":""),text:p[1],"data-tipo":p[0]});
      c.addEventListener("click",function(){C.t=p[0];AMBM.pt=p[0];C.an=null;draw()});chips.appendChild(c);
    });
    body.appendChild(chips);
    body.appendChild(mkSeg("",[["v","↕ De arriba abajo"],["h","↔ De lado a lado"]],C.dir,function(d){C.dir=d;C.pos=null;C.len=null;draw()}));
    body.appendChild(h("div",{class:"ambdim"},[campo(v?"A cuánto de la pared izquierda":"A cuánto de la pared de arriba",pos(),function(n){C.pos=n},"Distancia desde la pared")]));
    body.appendChild(h("div",{class:"sdrow"},[["⅓",1/3],["Mitad",1/2],["⅔",2/3]].map(function(q){return mkBtn(q[0],"mini",function(){C.pos=across()*q[1]-gr()/2;draw()},"Ponerla a "+q[0]+" del ambiente")})));
    body.appendChild(mkSeg("Largo",[["1","Completa"],["0","Solo una parte"]],C.todo?"1":"0",function(x){C.todo=x==="1";draw()}));
    if(!C.todo){
      body.appendChild(h("div",{class:"ambdim"},[campo("Cuánto mide",len(),function(n){C.len=n},"Largo de la pared")]));
      body.appendChild(mkSeg("Sale desde",[["a",v?"Arriba":"La izquierda"],["b",v?"Abajo":"La derecha"]],C.desde,function(x){C.desde=x;draw()}));
    }else if(C.t!=="arco"){
      body.appendChild(mkSeg("Abertura",par?[["","Ninguna"],["d","Puerta"],["h","Paso"],["c","Corrediza"],["v","Pasaplatos"]]:[["","Sin paso"],["h","Con paso"]],ab(),function(x){C.ab=x;C.an=null;draw()},"ambab"));
      if(ab()){
        body.appendChild(mkSeg("Dónde",[["i",v?"Arriba":"Izquierda"],["m","Al medio"],["f",v?"Abajo":"Derecha"]],C.abp,function(x){C.abp=x;draw()}));
        body.appendChild(h("div",{class:"ambdim"},[campo("Ancho de la abertura",an(),function(n){C.an=n},"Ancho de la abertura")]));
      }
    }
    if(par&&C.todo){body.appendChild(lado("a",v?"A la izquierda":"Arriba"));body.appendChild(lado("b",v?"A la derecha":"Abajo"))}
    else if(!par)body.appendChild(h("p",{class:"fine",text:"Un divisor separa a la vista y el ambiente sigue siendo uno. Para que queden dos, cada uno con su área, usa pared de block, tabla yeso o madera."}));
    else body.appendChild(h("p",{class:"fine",text:"Si no llega al otro lado, el ambiente sigue siendo uno."}));
    previa();
  }
  sh=sdSheet("Pared interna en "+(inf.r.n||"el cuarto"),[prev,body,h("div",{class:"sdrow end"},[
    mkBtn("Ponerla","mini on",function(){
      if(across()-gr()<.4||along()<.4){toast("No cabe: el ambiente es muy angosto");return}
      var M=datos();sh.close();ambParedPoner(inf,R,C,M,paint);
    },"Poner la pared en el ambiente")
  ])]);
  draw();
}
/* los muebles que quedaron encima de lo nuevo se corren a su lado */
function ambApartar(L,v,c0,c1,a0,a1,planas){
  var n=0;
  L.forEach(function(o){
    var b=ambBox(o),q0=v?b.x0:b.y0,q1=v?b.x1:b.y1,p0=v?b.y0:b.x0,p1=v?b.y1:b.x1;
    if(o.lk||(!planas&&ambPlana(o))||!(q0<c1-1&&q1>c0+1&&p0<a1-1&&p1>a0+1))return;
    var d=(v?o.x:o.y)<(c0+c1)/2?c0-q1:c1-q0;
    if(v)o.x=r1(o.x+d);else o.y=r1(o.y+d);
    n++;
  });
  return n;
}
function ambParedPoner(inf,R,C,M,paint){
  var ppm=S.ppm,half=cotaHalf(),rc=R.rc,v=C.dir==="v",along=v?R.H:R.W,across=v?R.W:R.H,p=M.pos,
      a0=v?rc.y0:rc.x0,c0=v?rc.x0:rc.y0,antes=ambObjs(inf),n=0;
  if(ambEsPared(C.t)){
    var cx=r1(c0+p*ppm+half),s0=a0-half,s1=a0+along*ppm+half;
    if(!C.todo){if(C.desde==="a")s1=a0+M.len*ppm;else s0=a0+(along-M.len)*ppm}
    /* si junto a una punta ya hay un nudo, la pared sale por él para que quede derecha */
    Object.keys(S.nodes).some(function(k){var q=S.nodes[k],x=v?q.x:q.y,y=v?q.y:q.x;if(Math.abs(x-cx)<9&&(Math.abs(y-s0)<9||Math.abs(y-s1)<9)){cx=x;return true}return false});
    var A=v?[cx,r1(s0)]:[r1(s0),cx],B=v?[cx,r1(s1)]:[r1(s1),cx],wid=addWall(A[0],A[1],B[0],B[1]),w=wid&&wallOf(wid);
    if(!w){toast("Ahí no se pudo poner la pared");return}
    if(C.t==="yeso"||C.t==="madera")w.mat=C.t;else delete w.mat;
    if(M.ab){
      var g=wallGeom(w),u=v?g.uy:g.ux,A0=v?g.A.y:g.A.x,o0=a0+M.ini*ppm,o1=o0+M.an*ppm,
          win={id:newId("v"),w:wid,off:r1(Math.min((o0-A0)*u,(o1-A0)*u)),len:r1(M.an*ppm)};
      if(M.ab!=="v")win.k=M.ab;
      if(M.ab==="d"){
        /* la puerta abre hacia lo privado; si no, hacia el lado más chico */
        var haciaB=C.zb==="p"&&C.za!=="p"?true:(C.za==="p"&&C.zb!=="p"?false:across-p-2*half/ppm<p),dir=v?[haciaB?1:-1,0]:[0,haciaB?1:-1];
        if(g.nx*dir[0]+g.ny*dir[1]<0)win.sd=-1;
        if(C.abp!=="m"&&(C.abp==="f")===(u>0))win.hg=1;            // las bisagras, del lado de la esquina
      }
      S.wins.push(win);
    }
    normWins();
    n=ambApartar(antes,v,cx-half,cx+half,Math.min(s0,s1),Math.max(s0,s1),true);
    if(C.todo){
      var r=ambRoom(inf.r.id),medio=a0+along*ppm/2,en=function(c){return v?{x:r1(c),y:r1(medio)}:{x:r1(medio),y:r1(c)}},
          pa=en(c0+p*ppm/2),pb=en(c0+(p+across)*ppm/2+half),otro={id:newId("r"),n:"",x:pb.x,y:pb.y};
      ["ht","ex","piso","cielo","tk","hb","td"].forEach(function(k){if(r[k]!=null)otro[k]=typeof r[k]==="object"?JSON.parse(JSON.stringify(r[k])):r[k]});
      r.x=pa.x;r.y=pa.y;r.n=ambNombreLibre(C.na,r.id);delete r.ld;
      if(C.za)r.zona=C.za;else delete r.zona;
      if(C.zb)otro.zona=C.zb;
      otro.n=ambNombreLibre(C.nb,otro.id);S.rooms.push(otro);
    }
    AMBM.sel=null;
  }else{
    var th=obT(C.t).h*ppm,tramos=C.todo?[[0,along]]:[C.desde==="a"?[0,M.len]:[along-M.len,along]],ids=[],cm=c0+p*ppm+th/2;
    if(M.ab)tramos=[[0,M.ini],[M.ini+M.an,along]].filter(function(s){return s[1]-s[0]>.15});
    if(!S.objs)S.objs=[];
    tramos.forEach(function(s){
      var o={id:newId("o"),t:C.t,x:0,y:0,w:r1((s[1]-s[0])*ppm),h:r1(th)},am=a0+(s[0]+s[1])/2*ppm;
      if(v){o.x=r1(cm);o.y=r1(am);o.rot=90}else{o.x=r1(am);o.y=r1(cm)}
      S.objs.push(o);ids.push(o.id);
      n+=ambApartar(antes,v,c0+p*ppm,c0+p*ppm+th,a0+s[0]*ppm,a0+s[1]*ppm,false);
    });
    AMBM.sel=ids[0]||null;
  }
  ambCambio(paint);
  var que=ambEsPared(C.t)?(C.todo?"Quedaron dos ambientes":"Pared puesta"):"Divisor puesto";
  toast(que+(n?" · corrí "+n+(n===1?" mueble":" muebles"):""),"Deshacer",function(){undo();AMBM.sel=null;render();if(AMB.paint)AMB.paint()});
}
