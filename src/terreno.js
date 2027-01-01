/* ================= TERRENO: los linderos del lote, con sus medidas y a cuánto queda del 0,0 =================
   S.terr = [{id, n (nombre), pts:[[x,y],…] (px de la hoja, como todo lo demás), sd:0 (sin el largo de los lados), ar:0 (sin nombre ni área)}].
   Cada hoja tiene el suyo. Se dibuja debajo de todo (línea de punto y raya, el largo de cada lado, el nombre y el área) en la capa «Terreno».
   Se elige tocando su línea o su nombre: ahí las esquinas se arrastran (y el «+» del medio de cada lado agrega una esquina nueva)
   o se escriben en la ventana «Terreno», que además da el largo y el ángulo de cada lado.
   Puede ser más grande que el papel: lo que sale de la hoja se ve en una hoja más grande o a otra escala, y «Que quepa todo» pone la hoja
   a la escala redonda más grande en la que entran el terreno y el dibujo. Por eso el terreno no cuenta para «traer el dibujo a la hoja»
   ni para decidir si el dibujo cabe en un papel más chico. */
var TERR_MAX=4,TERR_PTS=60,TERR_COL="#8a5a1e",TERR_VARA=.836;   // la vara (1 vara = 0.836 m) es como se mide el terreno en Guatemala
function terrList(){return S.terr||[]}
function terrAny(){return terrList().length>0}
function terrOk(t){return!!(t&&t.pts&&t.pts.length>=3)}
function terrR(v){return Math.round(v*1000)/1000}
/* área con signo (px²): positiva si las esquinas van en el sentido del reloj en pantalla */
function terrArea(p){var a=0,i,n=p.length,u,v;for(i=0;i<n;i++){u=p[i];v=p[(i+1)%n];a+=u[0]*v[1]-v[0]*u[1]}return a/2}
function terrPerPx(p){var n=p.length,s=0,i,u,v;for(i=0;i<n;i++){u=p[i];v=p[(i+1)%n];s+=dist(u[0],u[1],v[0],v[1])}return s}
function terrM2(t){return Math.abs(terrArea(t.pts))/(S.ppm*S.ppm)}
function terrSub(t){return rmA(terrM2(t))+" "+rmAU()+" · perímetro "+lenText(terrPerPx(t.pts))}
function terrPath(p){return"M"+p.map(function(q){return f1(q[0])+" "+f1(q[1])}).join("L")+"Z"}
function terrBox(t){
  var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  t.pts.forEach(function(q){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])});
  return{x0:x0,y0:y0,x1:x1,y1:y1};
}
/* lo que ocupa el terreno para «lo dibujado» (con lo que sobresalen los números de los lados) */
function terrBoxAdd(add){terrList().forEach(function(t){if(terrOk(t))t.pts.forEach(function(q){add(q[0],q[1],26)})})}
/* se mueve junto con todo el dibujo */
function terrShift(dx,dy){terrList().forEach(function(t){t.pts=t.pts.map(function(q){return[terrR(q[0]+dx),terrR(q[1]+dy)]})})}
function terrScale(X,Y){terrList().forEach(function(t){t.pts=t.pts.map(function(q){return[terrR(X(q[0])),terrR(Y(q[1]))]})})}

/* el punto de adentro donde va el nombre: el centro de gravedad; si cae fuera (terreno en L o en U), el medio del tramo más ancho de esa altura */
function terrCentro(p){
  var n=p.length,a=terrArea(p),cx=0,cy=0,i,u,v,c,xs=[],bw=0,bx=0,dentro=0;
  if(Math.abs(a)>1e-6){
    for(i=0;i<n;i++){u=p[i];v=p[(i+1)%n];c=u[0]*v[1]-v[0]*u[1];cx+=(u[0]+v[0])*c;cy+=(u[1]+v[1])*c}
    cx/=6*a;cy/=6*a;
  }else{cx=p[0][0];cy=p[0][1]}
  for(i=0;i<n;i++){u=p[i];v=p[(i+1)%n];if((u[1]<=cy&&v[1]>cy)||(v[1]<=cy&&u[1]>cy))xs.push(u[0]+(cy-u[1])/(v[1]-u[1])*(v[0]-u[0]))}
  xs.sort(function(m,k){return m-k});
  xs.forEach(function(x){if(x<cx)dentro++});
  for(i=0;i+1<xs.length;i+=2)if(xs[i+1]-xs[i]>bw){bw=xs[i+1]-xs[i];bx=(xs[i]+xs[i+1])/2}
  return{x:(dentro%2===1||bw<=0)?cx:bx,y:cy,w:bw};
}
/* ¿el punto está adentro del terreno? (regla par-impar) */
function terrIn(p,x,y){
  var n=p.length,i,j,r=false;
  for(i=0,j=n-1;i<n;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])r=!r;
  return r;
}
/* dónde y de qué tamaño se escribe el nombre: en el centro del terreno, pero si ahí hay dibujo (la casa casi siempre
   queda en el medio) se corre al hueco libre más cercano de adentro del terreno, para no escribir encima de las paredes */
function terrNom(t){
  var p=t.pts,c=terrCentro(p),nm=t.n||"Terreno",sz=clamp(Math.sqrt(Math.abs(terrArea(p)))*.06,13,24),w=textW(nm,sz,true),r,b,hw,top,bot,xs,ys,x0,x1,y0,y1,gx,gy,k,x,y,d,bd=1e18,bx,by;
  if(c.w>0&&w>c.w*.9){sz=Math.max(10,sz*c.w*.9/w);w=textW(nm,sz,true)}
  r={x:c.x,y:c.y,sz:sz,w:w};
  b=planBox(0,0,0,true);
  if(b.vacio)return r;
  hw=Math.max(w,textW(rmA(terrM2(t))+" "+rmAU(),Math.max(10,sz*.62),false),60)/2+6;top=-sz-4;bot=sz*1.5;
  function libre(x,y){
    if(x+hw>b.x0-8&&x-hw<b.x1+8&&y+bot>b.y0-8&&y+top<b.y1+8)return false;          // pisa lo dibujado
    return terrIn(p,x,y)&&terrIn(p,x-hw,y+top)&&terrIn(p,x+hw,y+top)&&terrIn(p,x-hw,y+bot)&&terrIn(p,x+hw,y+bot);
  }
  if(libre(c.x,c.y))return r;
  xs=p.map(function(q){return q[0]});ys=p.map(function(q){return q[1]});
  x0=Math.min.apply(null,xs);x1=Math.max.apply(null,xs);y0=Math.min.apply(null,ys);y1=Math.max.apply(null,ys);
  for(gx=0;gx<=24;gx++)for(gy=0;gy<=24;gy++){
    x=x0+(x1-x0)*gx/24;y=y0+(y1-y0)*gy/24;
    if(!libre(x,y))continue;
    d=(x-c.x)*(x-c.x)+(y-c.y)*(y-c.y);
    if(d<bd){bd=d;bx=x;by=y}
  }
  if(bd<1e18){r.x=bx;r.y=by}
  return r;
}

/* ---------- dibujo ---------- */
/* la línea del lindero con un cuadrito en cada esquina: va debajo de las paredes */
function drawTerr(g){
  terrList().forEach(function(t){
    if(!terrOk(t))return;
    var d=terrPath(t.pts);
    el(g,"path",{d:d,fill:TERR_COL,"fill-opacity":.05,stroke:"none"});
    el(g,"path",{d:d,fill:"none",stroke:TERR_COL,"stroke-width":2.2,"stroke-dasharray":"18 5 3 5","stroke-linejoin":"round"});
    t.pts.forEach(function(q){el(g,"rect",{x:f1(q[0]-3.2),y:f1(q[1]-3.2),width:6.4,height:6.4,fill:TERR_COL})});
  });
}
/* el largo de cada lado (por fuera, derecho con el lado), el nombre y el área: van encima, con un borde del color del papel */
function drawTerrLabels(g){
  terrList().forEach(function(t){
    if(!terrOk(t))return;
    var p=t.pts,n=p.length,s=terrArea(p)>0?1:-1,i,sz=12.5,A,B,dx,dy,L,nx,ny,ang,r,up,off;
    srand(hashStr(t.id));
    if(t.sd!==0)for(i=0;i<n;i++){
      A=p[i];B=p[(i+1)%n];dx=B[0]-A[0];dy=B[1]-A[1];L=Math.hypot(dx,dy);
      if(L<34)continue;                                     // un lado muy corto no lleva número: se leería encima de los vecinos
      nx=s*dy/L;ny=-s*dx/L;                                 // hacia afuera del terreno
      ang=Math.atan2(dy,dx)*180/Math.PI;if(ang>90)ang-=180;else if(ang<=-90)ang+=180;
      r=ang*Math.PI/180;up=Math.sin(r)*nx-Math.cos(r)*ny;   // ¿el «arriba» del texto mira hacia afuera?
      off=up>0?7:7+sz*.78;
      tx(g,(A[0]+B[0])/2+nx*off,(A[1]+B[1])/2+ny*off,lenText(L),{size:sz,anchor:"middle",fill:TERR_COL,rot:ang,jit:0,halo:2.5});
    }
    if(t.ar!==0){
      var c=terrNom(t);
      tx(g,c.x,c.y-2,t.n||"Terreno",{size:c.sz,cls:"hand",anchor:"middle",fill:TERR_COL,jit:.3,halo:3});
      tx(g,c.x,c.y+c.sz*.75,rmA(terrM2(t))+" "+rmAU(),{size:Math.max(10,c.sz*.62),anchor:"middle",fill:TERR_COL,jit:.2,halo:3});
    }
  });
}

/* ---------- elegirlo, esquinas y arrastres ---------- */
/* tocar su línea o su nombre; lo último que se prueba, para no estorbar a lo que está encima */
function terrPick(p,any){
  if(!terrAny()||!layerOn("ter",any))return null;
  var tol=Math.max(7,12/view.k),i,j,t,q,n,d,best=null,bd=tol,c,hw;
  for(i=0;i<S.terr.length;i++){
    t=S.terr[i];if(!terrOk(t)||(!any&&t.lk))continue;
    n=t.pts.length;
    for(j=0;j<n;j++){q=t.pts[(j+1)%n];d=distSeg(p.x,p.y,t.pts[j][0],t.pts[j][1],q[0],q[1]).d;if(d<=bd){bd=d;best={kind:"ter",id:t.id}}}
    if(!best&&t.ar!==0){
      c=terrNom(t);hw=Math.max(c.w,60)/2+6;
      if(Math.abs(p.x-c.x)<=hw&&p.y>=c.y-c.sz-4&&p.y<=c.y+c.sz*1.5)best={kind:"ter",id:t.id};
    }
  }
  return best;
}
/* las esquinas (círculos) y, en el medio de cada lado que se ve largo, un «+» para agregar una esquina */
function terrHandles(t){
  var out=[],p=t.pts,n=p.length,i,q,k=view.k;
  for(i=0;i<n;i++)out.push({h:"v"+i,x:p[i][0],y:p[i][1]});
  if(n<TERR_PTS)for(i=0;i<n;i++){
    q=p[(i+1)%n];
    if(dist(p[i][0],p[i][1],q[0],q[1])*k>=46)out.push({h:"m"+i,x:(p[i][0]+q[0])/2,y:(p[i][1]+q[1])/2,mid:1});
  }
  return out;
}
function terrMark(t){
  if(!terrOk(t))return;
  el(gOv,"path",{d:terrPath(t.pts),fill:SELC,"fill-opacity":.06,stroke:SELC,"stroke-width":7,"stroke-opacity":.25,"stroke-linejoin":"round"});
}
/* el «+» del medio de un lado: chico y hueco, para no confundirlo con una esquina */
function terrPlusMark(p){
  var k=view.k,r=7.5/k,z=r*.55;
  el(gOv,"circle",{cx:p.x,cy:p.y,r:r,fill:"#fff","fill-opacity":.9,stroke:SELC,"stroke-width":1.8/k,"stroke-opacity":.85});
  el(gOv,"path",{d:"M"+(p.x-z)+" "+p.y+"H"+(p.x+z)+"M"+p.x+" "+(p.y-z)+"V"+(p.y+z),fill:"none",stroke:SELC,"stroke-width":1.8/k,"stroke-linecap":"round"});
}
/* al arrastrar una esquina: el largo de los dos lados que le llegan */
function terrDragMark(dr){
  var t=dr.o,i=dr.i,n=t.pts.length,k=view.k;
  if(!terrOk(t)||i==null||(dr.ins!=null&&!dr.done))return;
  [(i+n-1)%n,i].forEach(function(j){
    var a=t.pts[j],b=t.pts[(j+1)%n];
    pill(gOv,(a[0]+b[0])/2,(a[1]+b[1])/2-18/k,lenText(dist(a[0],a[1],b[0],b[1])));
  });
}
/* tocar una esquina la mueve; tocar un «+» agrega una esquina en el medio y la mueve (se agrega recién al empezar a arrastrar) */
function terrHandleDown(t,hd){
  var i=parseInt(hd.h.slice(1),10);
  return hd.h.charAt(0)==="m"?{kind:"tvert",o:t,ins:i,i:i+1}:{kind:"tvert",o:t,i:i};
}
function terrMoveStart(t,p){return{kind:"tmove",o:t,p0:p,s:t.pts.map(function(q){return[q[0],q[1]]})}}
function terrDragVert(dr,p){
  var t=dr.o,n,i,q,tol=clamp(10/view.k,2,12),x,y;
  if(dr.ins!=null&&!dr.done){t.pts.splice(dr.ins+1,0,[p.x,p.y]);dr.i=dr.ins+1;dr.done=1}
  i=dr.i;n=t.pts.length;
  q=snapPt(p);x=q.x;y=q.y;                                  // con el imán de las esquinas de pared y la cuadrícula de siempre
  if(!q.magnet)[t.pts[(i+n-1)%n],t.pts[(i+1)%n]].forEach(function(w){   // y alineada con las esquinas vecinas del terreno: así quedan a escuadra
    if(Math.abs(p.x-w[0])<tol)x=w[0];
    if(Math.abs(p.y-w[1])<tol)y=w[1];
  });
  t.pts[i]=[terrR(x),terrR(y)];
}
function terrDragMove(dr,p){
  var dx=snapTo(p.x-dr.p0.x,5),dy=snapTo(p.y-dr.p0.y,5);
  dr.o.pts=dr.s.map(function(q){return[terrR(q[0]+dx),terrR(q[1]+dy)]});
}

/* ---------- la tarjeta del terreno elegido ---------- */
function terrInsp(box,t){
  box.appendChild(mkBtn("Esquinas y lados…","on",function(){openTerreno(t.id)},"Escribir a cuánto está cada esquina del 0,0 y el largo y el ángulo de cada lado"));
  box.appendChild(mkBtn("Que quepa todo","",terrFit,"Poner la hoja a la escala en la que entran el terreno y el dibujo"));
  box.appendChild(mkBtn("Borrar","red",deleteSel));
}
/* la hoja a la escala redonda más grande en la que entran el terreno y todo lo dibujado */
function terrFit(){
  var r=escFit();
  if(!r.ok){toast(r.msg);return}
  $("dlg").hidden=true;
  goOrigin();
  toast("Escala "+escTxt()+": todo cabe en la hoja y las medidas son las mismas"+(r.grow?" (agrandé el papel)":""),"Deshacer",undo);
}
function terrBorrar(t){
  S.terr=S.terr.filter(function(x){return x!==t});
  if(!S.terr.length)delete S.terr;
  if(sel&&sel.kind==="ter")sel=null;
  commit();
}

/* ---------- la ventana «Terreno» ---------- */
/* un largo que puede llevar signo menos (a la izquierda o arriba del papel): «-3», «−2.5 m», «12' 6"» */
function terrParse(txt){
  var s=String(txt==null?"":txt).trim().replace(/^[−–]/,"-"),neg=false,m;
  if(s.charAt(0)==="-"){neg=true;s=s.slice(1)}else if(s.charAt(0)==="+")s=s.slice(1);
  m=parseLen(s);
  return m==null?null:(neg?-m:m);
}
/* campo de largo: cb recibe px. signed: puede ser negativo (la esquina queda antes del 0,0) */
function terrCampo(label,px,cb,signed){
  var i=h("input",{type:"text",inputmode:(signed||unTecladoTexto())?"text":"decimal","aria-label":label,autocomplete:"off"});
  i.value=fmtM(px);i._last=i.value;
  i.addEventListener("change",function(){
    var m=terrParse(i.value);
    if(m==null||(!signed&&!(m>0))){toast("Escribe una medida, por ejemplo "+unEjemplo());i.value=i._last;return}
    cb(m*S.ppm);
  });
  i.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();i.blur()}});
  return h("label",{class:"rf"},[label,i]);
}
function terrCampoAng(label,deg,cb){
  var i=h("input",{type:"text",inputmode:"decimal","aria-label":label,autocomplete:"off"});
  i.value=angTxt(deg);i._last=i.value;
  i.addEventListener("change",function(){var a=parseAng(i.value);if(a==null){i.value=i._last;return}cb(a)});
  i.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();i.blur()}});
  return h("label",{class:"rf"},[label,i]);
}
/* el lado i pasa a medir L (px) con ese ángulo: se mueve la esquina donde termina, la otra se queda */
function terrLado(t,i,L,ang){
  var n=t.pts.length,a=t.pts[i],j=(i+1)%n,r=ang*Math.PI/180,sn=Math.sin(r),cs=Math.cos(r);
  if(Math.abs(sn)<1e-9)sn=0;if(Math.abs(cs)<1e-9)cs=0;
  t.pts[j]=[terrR(a[0]+sn*L),terrR(a[1]-cs*L)];
}
/* si son cuatro esquinas a escuadra (un rectángulo derecho), sus medidas; si no, null */
function terrRect(t){
  var p=t.pts,i,seen={},tol=.06,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,cx,cy;
  if(p.length!==4)return null;
  p.forEach(function(q){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])});
  if(x1-x0<1||y1-y0<1)return null;
  for(i=0;i<4;i++){
    cx=Math.abs(p[i][0]-x0)<tol?0:(Math.abs(p[i][0]-x1)<tol?1:-1);
    cy=Math.abs(p[i][1]-y0)<tol?0:(Math.abs(p[i][1]-y1)<tol?1:-1);
    if(cx<0||cy<0)return null;
    seen[cx+","+cy]=1;
  }
  return Object.keys(seen).length===4?{x0:x0,y0:y0,w:x1-x0,h:y1-y0}:null;
}
function terrResizeRect(t,rc,w,hh){
  t.pts=t.pts.map(function(q){return[terrR(Math.abs(q[0]-rc.x0)<.06?rc.x0:rc.x0+w),terrR(Math.abs(q[1]-rc.y0)<.06?rc.y0:rc.y0+hh)]});
}
/* crea el terreno rectangular (w × hh en px): centrado en lo ya dibujado o, si no hay nada, en la esquina de arriba a la izquierda del espacio libre */
function terrCrear(w,hh){
  var b=planBox(),x0,y0,L;
  if(b.vacio){L=escLibre();x0=L.x0;y0=L.y0}
  else{x0=(b.x0+b.x1)/2-w/2;y0=(b.y0+b.y1)/2-hh/2}
  var t={id:newId("l"),n:"Terreno",pts:[[x0,y0],[x0+w,y0],[x0+w,y0+hh],[x0,y0+hh]].map(function(q){return[terrR(q[0]),terrR(q[1])]})};
  if(!S.terr)S.terr=[];
  S.terr.push(t);
  commit();
  return t;
}
function terrFuera(t){var b=terrBox(t);return b.x0<-1||b.y0<-1||b.x1>PW+1||b.y1>PH+1}

function openTerreno(id){
  var d=$("dlg"),prev=d.hidden?null:d.querySelector(".box[data-terr]"),sc=prev?prev.scrollTop:0;   // al cambiar un número, la ventana se queda donde estaba
  var t=id?objOf("ter",id):((sel&&sel.kind==="ter")?selObj():terrList()[0]);
  if(t&&!terrOk(t))t=null;
  d.textContent="";
  function close(){d.hidden=true}
  var kids=[h("h3",{text:"Terreno"})];
  if(t)terrEditar(kids,t,close);else terrNuevo(kids,close);
  d.appendChild(h("div",{class:"box","data-terr":"1"},kids));
  d.hidden=false;
  var bx=d.querySelector(".box[data-terr]");
  if(prev&&bx)bx.scrollTop=sc;
}
/* todavía no hay terreno: frente y fondo */
function terrNuevo(kids,close){
  var fw=h("input",{type:"text",inputmode:unTecladoTexto()?"text":"decimal","aria-label":"Frente del terreno",placeholder:unEjemplo(),autocomplete:"off"}),
      fh=h("input",{type:"text",inputmode:unTecladoTexto()?"text":"decimal","aria-label":"Fondo del terreno",placeholder:unEjemplo(),autocomplete:"off"}),
      msg=h("div",{class:"msg bad mm"});
  function crear(){
    var w=parseLen(fw.value),hh=parseLen(fh.value);
    msg.textContent="";
    if(!(w>0)||!(hh>0)){msg.textContent="Escribe el frente y el fondo del terreno, por ejemplo "+unEjemplo()+".";return}
    var t=terrCrear(w*S.ppm,hh*S.ppm);
    close();
    selectObj({kind:"ter",id:t.id});
    fitBox(planBox());
    if(terrFuera(t))toast("El terreno es más grande que la hoja: la parte de afuera no se ve en el papel","Que quepa todo",terrFit);
    else toast("Terreno creado ("+rmA(terrM2(t))+" "+rmAU()+")","Deshacer",undo);
  }
  [fw,fh].forEach(function(i){i.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();crear()}})});
  kids.push(h("p",{text:"Marca los linderos del terreno con sus medidas. Puede ser más grande que la hoja: lo que no cabe queda fuera del papel, y con «Que quepa todo» la hoja se pone a la escala en la que entra entero."}));
  kids.push(h("div",{class:"rgrid"},[
    h("label",{class:"rf"},["Frente, de izquierda a derecha ("+unAb()+")",fw]),
    h("label",{class:"rf"},["Fondo, de arriba a abajo ("+unAb()+")",fh])
  ]));
  kids.push(msg);
  kids.push(h("div",{class:"acts"},[mkBtn("Crear terreno","on",crear),mkBtn("Cancelar","",close)]));
  kids.push(h("p",{class:"fine",text:"Se crea como rectángulo, centrado en lo que ya dibujaste. Después arrastra sus esquinas en el plano, agrégale esquinas con el «+» del medio de cada lado, o escribe a cuánto está cada esquina del 0,0 y cuánto mide cada lado."}));
}
/* ya hay terreno: nombre, medidas, esquinas, lados y lo que se muestra */
function terrEditar(kids,t,close){
  var n=t.pts.length,m2=terrM2(t),per=terrPerPx(t.pts)/S.ppm;
  function otra(){openTerreno(t.id)}
  function guardar(){commit();otra()}                       // cambio hecho: se guarda y la ventana se arma otra vez con los números nuevos
  var nm=h("input",{type:"text",maxlength:"40","aria-label":"Nombre del terreno",autocomplete:"off"});
  nm.value=t.n||"Terreno";
  nm.addEventListener("change",function(){t.n=nm.value.trim().slice(0,40)||"Terreno";guardar()});
  nm.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();nm.blur()}});
  kids.push(h("label",{class:"rf"},["Nombre",nm]));
  kids.push(h("p",{text:"Área: "+rmA(m2)+" "+rmAU()+(rmFeet()?"":" (≈ "+fmtDec(Math.round(m2/(TERR_VARA*TERR_VARA)),0,false)+" varas²)")+" · Perímetro: "+lenTextM(per)}));
  if(terrFuera(t))kids.push(h("p",{class:"fine",text:"Parte del terreno queda fuera del papel. Para verlo entero, pon la hoja a otra escala («Que quepa todo», abajo) o usa una hoja más grande."}));
  var rc=terrRect(t);
  if(rc){
    kids.push(h("div",{class:"sec",text:"Medidas del rectángulo"}));
    kids.push(h("div",{class:"rgrid"},[
      terrCampo("Frente, de izquierda a derecha ("+unAb()+")",rc.w,function(px){terrResizeRect(t,rc,px,rc.h);guardar()}),
      terrCampo("Fondo, de arriba a abajo ("+unAb()+")",rc.h,function(px){terrResizeRect(t,rc,rc.w,px);guardar()})
    ]));
  }
  kids.push(h("div",{class:"sec",text:"Esquinas: a cuánto están del 0,0"}));
  kids.push(h("p",{class:"fine",text:"El 0,0 es la esquina de arriba a la izquierda del papel. Si una esquina queda a la izquierda o arriba del papel, escríbela con signo menos (por ejemplo -3)."}));
  t.pts.forEach(function(q,i){
    var qb=mkBtn("Quitar","mini",function(){t.pts.splice(i,1);guardar()},"Quitar la esquina "+(i+1));
    if(n<=3)qb.disabled=true;
    kids.push(h("div",{class:"rpiso"},[
      h("div",{class:"vrow"},[h("span",{text:"Esquina "+(i+1)}),qb]),
      h("div",{class:"rgrid"},[
        terrCampo("A la derecha ("+unAb()+")",q[0],function(px){t.pts[i]=[terrR(px),t.pts[i][1]];guardar()},true),
        terrCampo("Hacia abajo ("+unAb()+")",q[1],function(px){t.pts[i]=[t.pts[i][0],terrR(px)];guardar()},true)
      ])
    ]));
  });
  kids.push(h("div",{class:"sec",text:"Lados: largo y ángulo"}));
  kids.push(h("p",{class:"fine",text:"El ángulo va de 0 a 360 en el sentido del reloj, con 0 hacia arriba (como en las paredes). Al cambiar un lado se mueve la esquina donde termina; la otra se queda."}));
  t.pts.forEach(function(q,i){
    var j=(i+1)%n,a=t.pts[i],b=t.pts[j],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),ang=L>0?angDir(dx,dy):0;
    kids.push(h("div",{class:"rpiso"},[
      h("div",{class:"vrow"},[h("span",{text:"Lado "+(i+1)+": de la esquina "+(i+1)+" a la "+(j+1)})]),
      h("div",{class:"rgrid"},[
        terrCampo("Largo ("+unAb()+")",L,function(px){terrLado(t,i,px,ang);guardar()}),
        terrCampoAng("Ángulo (°)",ang,function(a2){terrLado(t,i,L,a2);guardar()})
      ])
    ]));
  });
  kids.push(h("div",{class:"acts"},[mkBtn("+ Esquina","",function(){
    if(n>=TERR_PTS){toast("Ya son "+TERR_PTS+" esquinas: no caben más");return}
    var bi=0,bl=-1,k2,u,v,l2;
    for(k2=0;k2<n;k2++){u=t.pts[k2];v=t.pts[(k2+1)%n];l2=dist(u[0],u[1],v[0],v[1]);if(l2>bl){bl=l2;bi=k2}}
    u=t.pts[bi];v=t.pts[(bi+1)%n];
    t.pts.splice(bi+1,0,[terrR((u[0]+v[0])/2),terrR((u[1]+v[1])/2)]);
    guardar();
  },"Agregar una esquina en el medio del lado más largo")]));
  function fila(label,key){
    var on=t[key]!==0;
    return h("div",{class:"vrow rpiso"},[
      h("span",{text:label}),
      mkBtn("Sí","mini"+(on?" on":""),function(){delete t[key];guardar()}),
      mkBtn("No","mini"+(on?"":" on"),function(){t[key]=0;guardar()})
    ]);
  }
  kids.push(h("div",{class:"sec",text:"En el plano"}));
  kids.push(fila("Largo de cada lado","sd"));
  kids.push(fila("Nombre y área","ar"));
  /* mover todo el terreno: cuánto a la derecha y cuánto hacia abajo (con signo menos, a la izquierda y arriba) */
  var mx=h("input",{type:"text",inputmode:"text","aria-label":"Mover a la derecha",placeholder:"0",autocomplete:"off"}),
      my=h("input",{type:"text",inputmode:"text","aria-label":"Mover hacia abajo",placeholder:"0",autocomplete:"off"});
  function mover(){
    var a=mx.value.trim()?terrParse(mx.value):0,b=my.value.trim()?terrParse(my.value):0;
    if(a==null||b==null){toast("Escribe cuánto mover, por ejemplo 2 o -1.5");return}
    if(!a&&!b)return;
    t.pts=t.pts.map(function(q){return[terrR(q[0]+a*S.ppm),terrR(q[1]+b*S.ppm)]});
    guardar();
  }
  kids.push(h("div",{class:"sec",text:"Mover todo el terreno"}));
  kids.push(h("div",{class:"rgrid"},[
    h("label",{class:"rf"},["A la derecha ("+unAb()+")",mx]),
    h("label",{class:"rf"},["Hacia abajo ("+unAb()+")",my])
  ]));
  kids.push(h("div",{class:"acts"},[mkBtn("Mover","",mover,"Mover todo el terreno esa distancia")]));
  kids.push(h("div",{class:"acts"},[mkBtn("Que quepa todo en la hoja","",terrFit,"Poner la hoja a la escala en la que entran el terreno y el dibujo")]));
  kids.push(h("p",{class:"fine",text:"«Que quepa todo» escoge la escala redonda más grande en la que entran el terreno y todo lo dibujado. Las medidas no cambian: solo cuánto papel ocupan."}));
  kids.push(h("div",{class:"acts"},[
    mkBtn("Borrar terreno","red",function(){terrBorrar(t);close();toast("Terreno borrado","Deshacer",undo)}),
    mkBtn("Listo","on",close)
  ]));
}

/* ---------- medidas para dibujar (CAD): tabla y DXF ---------- */
/* el terreno en metros y con el origen de las medidas del plano */
function terrMeas(D){
  return terrList().filter(terrOk).map(function(t){
    var p=t.pts,n=p.length,sides=[],i,a,b;
    for(i=0;i<n;i++){a=p[i];b=p[(i+1)%n];sides.push({L:dist(a[0],a[1],b[0],b[1])/D.ppm,ang:angDir(b[0]-a[0],b[1]-a[1])})}
    return{id:t.id,n:t.n||"Terreno",pts:p.map(function(q){return{x:D.X(q[0]),y:D.Y(q[1])}}),sides:sides,area:terrM2(t),per:terrPerPx(p)/D.ppm};
  });
}
function terrSecs(D,flat){
  return(D.terr||[]).map(function(t){
    var rows=t.pts.map(function(q,i){
      var s=t.sides[i];
      return flat?["E"+(i+1),mf(q.x),mf(q.y),mf(s.L),angTxt(s.ang)]:["E"+(i+1),mpt(q.x,q.y),mf(s.L),angTxt(s.ang)+"°"];
    });
    return{k:"terr",title:"Terreno «"+t.n+"» · "+t.pts.length+" esquinas · "+rmA(t.area)+" "+rmAU()+" · perímetro "+mf(t.per),
      head:flat?["Esquina","X","Y","Lado siguiente","Ángulo (°)"]:["Esquina","(x, y)","Lado siguiente","Ángulo"],al:flat?"lrrrr":"lrrr",rows:rows};
  });
}
function terrDxf(D,line,text,unit){
  (D.terr||[]).forEach(function(t){
    var p=t.pts,n=p.length,i,a,b,dx,dy,L,ang,ar=0,nx,ny,c;
    for(i=0;i<n;i++){a=p[i];b=p[(i+1)%n];ar+=a.x*b.y-b.x*a.y}
    RM_UK=unit;
    try{
      for(i=0;i<n;i++){
        a=p[i];b=p[(i+1)%n];dx=b.x-a.x;dy=b.y-a.y;L=Math.hypot(dx,dy);
        line("TERRENO",a.x,a.y,b.x,b.y);
        if(L>.8){
          ang=Math.atan2(dy,dx)*180/Math.PI;if(ang>90)ang-=180;else if(ang<=-90)ang+=180;
          nx=(ar>0?dy:-dy)/L;ny=(ar>0?-dx:dx)/L;            // hacia afuera del terreno
          text("TERRENO",(a.x+b.x)/2+nx*.25,(a.y+b.y)/2+ny*.25,.12,mf(L,unit),ang,1);
        }
      }
      c=terrCentro(p.map(function(q){return[q.x,q.y]}));
      text("TERRENO",c.x,c.y,.3,t.n+" "+rmA(t.area)+" "+rmAU(),0,1);
    }finally{RM_UK=""}
  });
}
