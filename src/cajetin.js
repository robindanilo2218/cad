/* ================= CAJETÍN, ESCALA GRÁFICA, NORTE Y AVISO DE «ESTIMACIÓN» =================
   S.cj = {ob,ub,dr,fe,rv: textos del cajetín (obra, ubicación, quién dibujó, fecha, revisión);
           vc,ve,vn,va: 1 si se ven (cajetín, escala gráfica, norte, aviso); ng: giro del norte en grados}.
   Es del plano entero: todas las hojas llevan lo mismo, y la escala gráfica se mide con la escala (ppm) de cada hoja.
   Sin S.cj no sale nada, así los planos de antes se ven igual. Todo va abajo a la derecha, de abajo hacia arriba:
   cajetín, escala con norte y aviso. La leyenda queda a la izquierda (llega hasta x ≈ 516), por eso aquí nada pasa de x = PW-322. */
var CJ_TXT=[["ob",60],["ub",70],["dr",40],["fe",20],["rv",12]],CJ_FLG=["vc","ve","vn","va"],CJ_W=286;
function cjAng(v){var g=Math.round(Number(v));if(!isFinite(g))return 0;g=((g%360)+360)%360;return g>180?g-360:g}
/* deja solo lo válido: textos cortos y sin espacios de más, marcas en 1, giro entero; null si no queda nada */
function cjClean(o){
  if(!o||typeof o!=="object"||Array.isArray(o))return null;
  var c={},any=false;
  CJ_TXT.forEach(function(q){
    var v=typeof o[q[0]]==="string"?o[q[0]].replace(/\s+/g," ").trim().slice(0,q[1]):"";
    if(v){c[q[0]]=v;any=true}
  });
  CJ_FLG.forEach(function(k){if(o[k]===1||o[k]===true){c[k]=1;any=true}});
  var g=cjAng(o.ng);if(g){c.ng=g;any=true}
  return any?c:null;
}
function cjFecha(){var t=new Date(),p=function(n){return(n<10?"0":"")+n};return p(t.getDate())+"/"+p(t.getMonth()+1)+"/"+t.getFullYear()}
function cjFit(s,size,maxW,hand,min){
  while(size>min&&textW(s,size,hand)>maxW)size-=.5;
  return size;
}
function cjNum(v){return String(Math.round(v*100)/100)}

/* ---------- dibujo ---------- */
function drawMarks(g){
  var c=S.cj;if(!c)return;
  var x1=PW-36,x0=x1-CJ_W,y=PH-24;
  srand(5151);
  if(c.vc)y=drawCajetin(g,x0,x1,y,c)-10;
  if(c.ve||c.vn)y=drawEscala(g,x0,y,c)-10;
  if(c.va)drawAviso(g,x0,x1,y);
}
function drawCajetin(g,x0,x1,yb,c){
  var H=114,y0=yb-H,yA=y0+46,yB=yA+34,c1=x0+120,c2=x0+222,o={amp:.5,over:1.4},o2={amp:.4,over:.8};
  el(g,"rect",{x:x0,y:y0,width:x1-x0,height:H,fill:PAPER});
  ln(g,x0,y0,x1,y0,INK,1.9,o);ln(g,x1,y0,x1,yb,INK,1.9,o);ln(g,x1,yb,x0,yb,INK,1.9,o);ln(g,x0,yb,x0,y0,INK,1.9,o);
  ln(g,x0,yA,x1,yA,INK,1.2,o2);ln(g,x0,yB,x1,yB,INK,1.2,o2);ln(g,c1,yB,c1,yb,INK,1.2,o2);ln(g,c2,yB,c2,yb,INK,1.2,o2);
  function lab(x,y,s){tx(g,x,y,s,{size:10.5,op:.6,jit:.2})}
  lab(x0+9,y0+13,"OBRA");lab(x0+9,yA+12,"UBICACIÓN");lab(x0+9,yB+12,"DIBUJÓ");lab(c1+8,yB+12,"FECHA");lab(c2+8,yB+12,"REV.");
  if(c.ob)tx(g,x0+10,y0+39,c.ob,{size:cjFit(c.ob,30,CJ_W-20,true,16),cls:"hand",jit:.3});
  if(c.ub)tx(g,x0+10,yA+28,c.ub,{size:cjFit(c.ub,16.5,CJ_W-20,false,11),jit:.3});
  if(c.dr)tx(g,x0+10,yB+28,c.dr,{size:cjFit(c.dr,16.5,106,false,11),jit:.3});
  if(c.fe)tx(g,c1+9,yB+28,c.fe,{size:cjFit(c.fe,16.5,88,false,11),jit:.3});
  if(c.rv)tx(g,c2+9,yB+28,c.rv,{size:cjFit(c.rv,16.5,50,false,11),jit:.3});
  return y0;
}
/* escala gráfica: largo redondo (m) y en cuántos tramos se parte, el más largo que cabe en 176 px */
var CJ_ESC=[[.1,2],[.2,2],[.5,2],[1,2],[2,2],[3,3],[4,4],[5,5],[10,5],[20,4],[50,5],[100,5],[200,4],[500,5],[1000,5]];
function cjEscala(ppm){
  var b=CJ_ESC[0],pu=ppm*unRulerM();/* píxeles por metro, por pie o por pulgada, según la unidad del plano */
  CJ_ESC.forEach(function(q){if(q[0]*pu<=176)b=q});
  return{L:b[0],n:b[1],px:b[0]*pu};
}
function drawEscala(g,x0,yb,c){
  var rh=c.vn?62:36,y0=yb-rh,mid=y0+rh/2,i;
  if(c.vn)drawNorte(g,x0+31,mid,c.ng||0);
  if(c.ve&&S.ppm>0){
    var e=cjEscala(S.ppm),bx=x0+(c.vn?74:12),by=mid-9,sw=e.px/e.n,o={amp:.3,over:.6};
    for(i=0;i<e.n;i++)el(g,"rect",{x:bx+i*sw,y:by,width:sw,height:7,fill:i%2?PAPER:INK,"fill-opacity":i%2?1:.8});
    ln(g,bx,by,bx+e.px,by,INK,1.5,o);ln(g,bx,by+7,bx+e.px,by+7,INK,1.5,o);
    for(i=0;i<=e.n;i++){
      var xx=bx+i*sw;
      ln(g,xx,by-3,xx,by+10,INK,1.5,{amp:.2,over:.3,single:true});
      tx(g,xx,by+25,cjNum(i*e.L/e.n)+(i===e.n?" "+unRuler():""),{size:13,anchor:"middle",jit:.2});
    }
  }
  return y0;
}
/* flecha de norte: círculo con una flecha que apunta hacia donde queda el norte (deg grados desde arriba, en sentido del reloj) */
function drawNorte(g,cx,cy,deg){
  var a=deg*Math.PI/180,s=Math.sin(a),k=Math.cos(a),tx0=cx+s*12,ty0=cy-k*12;
  circ(g,cx,cy,15,INK,1.4,.8);
  ln(g,cx-s*11,cy+k*11,tx0,ty0,INK,1.8,{amp:.2,over:0,single:true});
  [-1,1].forEach(function(sg){
    var b=a+Math.PI+sg*.5;
    ln(g,tx0,ty0,tx0+Math.sin(b)*8,ty0-Math.cos(b)*8,INK,1.8,{amp:.1,over:0,single:true});
  });
  tx(g,cx+s*23,cy-k*23+5.5,"N",{size:18,cls:"hand",anchor:"middle",jit:0});
}
function drawAviso(g,x0,x1,yb){
  var H=46,y0=yb-H,o={amp:.5,over:1.2},cx=(x0+x1)/2;
  el(g,"rect",{x:x0,y:y0,width:x1-x0,height:H,fill:PAPER});
  ln(g,x0,y0,x1,y0+.5,RED,1.9,o);ln(g,x1,y0,x1-.5,yb,RED,1.9,o);ln(g,x1,yb,x0,yb-.5,RED,1.9,o);ln(g,x0,yb,x0+.5,y0,RED,1.9,o);
  tx(g,cx,y0+24,"ESTIMACIÓN",{size:25,cls:"hand",anchor:"middle",fill:RED,jit:.3});
  tx(g,cx,y0+40,"no es plano final · verificar en obra",{size:13.5,anchor:"middle",fill:RED,jit:.2});
  return y0;
}
/* arriba a la derecha de las hojas de la lista (siempre carta): obra, datos del cajetín y el aviso */
function drawListMarks(g){
  var c=S.cj;if(!c)return;
  var x=806;
  if(c.vc){
    if(c.ob)tx(g,x,68,c.ob,{size:cjFit(c.ob,30,400,true,16),cls:"hand",anchor:"end",jit:.3});
    var l2=[c.ub,c.dr?"dibujó "+c.dr:"",c.fe,c.rv?"rev. "+c.rv:""].filter(Boolean).join(" · ");
    if(l2)tx(g,x,92,l2,{size:cjFit(l2,14.5,400,false,11),anchor:"end",jit:.2});
  }
  if(c.va)tx(g,x,118,"ESTIMACIÓN · verificar cantidades en obra",{size:14.5,anchor:"end",fill:RED,jit:.2});
}

/* ---------- ¿se encima con lo dibujado? (para avisar y poder moverlo) ---------- */
function cjZona(c){
  if(!c)return null;
  var y=PH-24,top=y;
  if(c.vc)top-=124;                                // 114 del cajetín + 10 de aire
  if(c.ve||c.vn)top-=(c.vn?62:36)+10;
  if(c.va)top-=56;
  if(top===y)return null;
  return{x0:PW-36-CJ_W-6,x1:PW-30,y0:top+4,y1:PH-18};
}
function cjChoques(){
  var z=cjZona(S.cj),r={txt:[],sym:[],dim:[],wall:[],n:0};if(!z)return r;
  function caja(x0,y0,x1,y1){return x1>=z.x0&&x0<=z.x1&&y1>=z.y0&&y0<=z.y1}
  function seg(ax,ay,bx,by,m){
    if(!caja(Math.min(ax,bx)-m,Math.min(ay,by)-m,Math.max(ax,bx)+m,Math.max(ay,by)+m))return false;
    var n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/8)),i,t;
    for(i=0;i<=n;i++){t=i/n;if(caja(ax+(bx-ax)*t-m,ay+(by-ay)*t-m,ax+(bx-ax)*t+m,ay+(by-ay)*t+m))return true}
    return false;
  }
  S.txts.forEach(function(t){
    var w=textW(t.s,t.sz,!!t.hand),x0=t.an==="middle"?t.x-w/2:(t.an==="end"?t.x-w:t.x);
    if(caja(x0,t.y-t.sz,x0+w,t.y+t.sz*.3))r.txt.push(t.id);
  });
  S.syms.forEach(function(q){if(caja(q.x-16,q.y-16,q.x+22,q.y+26))r.sym.push(q.id)});
  S.dims.forEach(function(d){
    var p=dimLabelPos(d),w=d.s?textW(d.s,d.sz||16,false):0,x0=p.an==="middle"?p.x-w/2:(p.an==="end"?p.x-w:p.x);
    if(seg(d.x1,d.y1,d.x2,d.y2,6)||(d.s&&caja(x0,p.y-(d.sz||16),x0+w,p.y+4)))r.dim.push(d.id);
  });
  S.walls.forEach(function(w){var g=wallGeom(w);if(g&&seg(g.A.x,g.A.y,g.B.x,g.B.y,WH))r.wall.push(w.id)});
  r.n=r.txt.length+r.sym.length+r.dim.length+r.wall.length;
  return r;
}
function cjChoquesItems(r){
  var it=[];
  r.txt.forEach(function(i){it.push({kind:"txt",id:i})});r.sym.forEach(function(i){it.push({kind:"sym",id:i})});
  r.dim.forEach(function(i){it.push({kind:"dim",id:i})});r.wall.forEach(function(i){it.push({kind:"wall",id:i})});
  return it;
}
function cjChoquesTexto(r){
  var p=[];
  if(r.txt.length)p.push(r.txt.length+(r.txt.length===1?" texto":" textos"));
  if(r.sym.length)p.push(r.sym.length+(r.sym.length===1?" símbolo":" símbolos"));
  if(r.dim.length)p.push(r.dim.length+(r.dim.length===1?" medida":" medidas"));
  if(r.wall.length)p.push(r.wall.length+(r.wall.length===1?" pared":" paredes"));
  return"Ojo: en esta hoja hay "+p.join(", ")+" justo donde salen estas marcas, y quedarían tapados o encimados. Elígelos y muévelos, o apaga lo que no necesites.";
}

/* ---------- la pantalla «Cajetín y hoja» (menú ⋯) ---------- */
function openCajetin(){
  var d=$("dlg");d.textContent="";
  var ins={},sw={},pv=el(null,"svg",{"class":"cjp","aria-hidden":"true"}),choq=h("div",{class:"msg bad mm","data-choque":"1"});
  function cur(){if(!S.cj)S.cj={};return S.cj}
  function marcas(){
    CJ_FLG.forEach(function(k){var on=!!(S.cj&&S.cj[k]);sw[k][0].classList.toggle("on",on);sw[k][1].classList.toggle("on",!on)});
  }
  function vista(){
    /* la esquina de abajo a la derecha de la hoja, con la proporción del cuadro */
    var rc=pv.getBoundingClientRect(),asp=(rc.width>50&&rc.height>50)?rc.width/rc.height:2,vh=272,vw=Math.min(PW,Math.round(vh*asp)),vx=PW-vw,vy=PH-vh;
    pv.setAttribute("viewBox",vx+" "+vy+" "+vw+" "+vh);pv.textContent="";
    el(pv,"rect",{x:vx,y:vy,width:vw,height:vh,fill:PAPER});
    paperLines(pv);
    drawMarks(pv);
    choques();
  }
  function choques(){
    choq.textContent="";
    var r=cjChoques();if(!r.n)return;
    choq.appendChild(document.createTextNode(cjChoquesTexto(r)+" "));
    choq.appendChild(mkBtn("Elegirlos","mini",function(){
      var it=cjChoquesItems(cjChoques());if(!it.length)return;
      aplicar(true);d.hidden=true;setTool("multi");selectMulti(it);
      toast("Elegiste "+it.length+" piezas: arrástralas hacia arriba o a un lado para despejar la esquina");
    },"Elegir esas piezas en el plano para moverlas"));
  }
  /* cada cambio se ve al momento; se guarda en el historial al terminar de escribir (change) o al tocar un botón */
  function aplicar(guardar){
    if(guardar){var l=cjClean(S.cj);if(l)S.cj=l;else delete S.cj;commit()}
    else schedule();
    marcas();vista();
  }
  function escribio(k,v){
    var c=cur();c[k]=v;
    if(v.trim()&&!c.vc){c.vc=1;if(!c.fe||!String(c.fe).trim()){c.fe=cjFecha();ins.fe.value=c.fe}}
    aplicar(false);
  }
  function campo(label,k,max,ph){
    var inp=h("input",{type:"text",maxlength:String(max),"aria-label":label,placeholder:ph||"",autocomplete:"off"});
    inp.value=(S.cj&&S.cj[k])||"";ins[k]=inp;
    inp.addEventListener("input",function(){escribio(k,inp.value)});
    inp.addEventListener("change",function(){aplicar(true)});
    return inp;
  }
  function fila(label,k){
    var si=mkBtn("Sí","",function(){cur()[k]=1;if(k==="vc"&&!cur().fe){cur().fe=cjFecha();ins.fe.value=cur().fe}aplicar(true)}),
        no=mkBtn("No","",function(){if(S.cj)delete S.cj[k];aplicar(true)});
    sw[k]=[si,no];
    return h("div",{class:"vrow rpiso","data-k":k},[h("span",{text:label}),si,no]);
  }
  var fe=campo("Fecha","fe",20,"dd/mm/aaaa");
  var hoy=mkBtn("Hoy","",function(){fe.value=cjFecha();escribio("fe",fe.value);aplicar(true)},"Poner la fecha de hoy");
  var ng=h("input",{type:"text",inputmode:"numeric","aria-label":"Giro del norte en grados",autocomplete:"off"});
  ng.value=String(S.cj&&S.cj.ng?S.cj.ng:0);
  ng.addEventListener("change",function(){
    var v=parseNum(ng.value);
    if(v==null){ng.value=String(S.cj&&S.cj.ng?S.cj.ng:0);return}
    cur().ng=cjAng(v);ng.value=String(cur().ng);aplicar(true);
  });
  var kids=[
    h("h3",{text:"Cajetín y hoja"}),
    h("p",{text:"Sale abajo a la derecha de cada hoja del plano y en el PDF. Todo es opcional."}),
    h("div",{class:"cjpw"},[pv]),
    choq,
    h("div",{class:"sec",text:"Cajetín"}),
    fila("Mostrar el cajetín","vc"),
    h("label",{class:"rf cjl"},["Obra",campo("Obra","ob",60,"Por ejemplo: Casa Pérez, instalación eléctrica")]),
    h("label",{class:"rf cjl"},["Ubicación",campo("Ubicación","ub",70,"Por ejemplo: Morales, Izabal")]),
    h("div",{class:"rgrid"},[
      h("label",{class:"rf cjl"},["Dibujó",campo("Dibujó","dr",40,"Tu nombre")]),
      h("label",{class:"rf cjl"},["Revisión",campo("Revisión","rv",12,"A")])
    ]),
    h("label",{class:"rf cjl"},["Fecha",h("div",{class:"vrow"},[fe,hoy])]),
    h("div",{class:"sec",text:"En la hoja"}),
    fila("Escala gráfica (regla en metros)","ve"),
    fila("Flecha de norte","vn"),
    h("label",{class:"rf cjl"},["Hacia dónde queda el norte, en grados (0 = arriba, 90 = derecha, 180 = abajo, 270 = izquierda)",ng]),
    fila("Aviso de «estimación»","va"),
    h("p",{class:"fine",text:"El aviso dice que no es plano final y que se verifica en obra. También sale en la Lista del PDF, junto con la obra y la fecha."}),
    h("div",{class:"acts"},[mkBtn("Listo","on",function(){aplicar(true);d.hidden=true})])
  ];
  d.appendChild(h("div",{class:"box","data-cj":"1"},kids));
  marcas();vista();
  d.hidden=false;vista();
}
