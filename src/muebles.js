/* ================= GRADAS Y MUEBLES =================
   Piezas con largo y ancho, dibujadas a escala: gradas (con sus escalones y la flecha de subida), refrigerador, estufa, lavadora,
   inodoro, cama, closet… Se ponen desde «Más», se mueven con el dedo, se giran y se les cambia el tamaño escribiendo.
   No son materiales eléctricos: no entran en los símbolos ni en la lista de materiales, pero sí en «Medidas para dibujar» y en el DXF.
   Lo guardado va en S.objs = [{id, t, x, y, w, h, rot?, n?, ns?, fl?}]:
     x, y = el centro (unidades de hoja); w = largo en el eje de la pieza, h = el otro lado; rot = grados, a la derecha;
     n = nombre propio; ns = escalones (solo gradas); fl = 1 si la flecha de subida va al revés. */
var OBC="#4f60b8";
var OB_T={
  gra:{n:"Gradas",w:3.6,h:1,lab:"Gradas"},
  ref:{n:"Refrigerador",w:.75,h:.75,lab:"Refri"},
  est:{n:"Estufa",w:.76,h:.66},
  fre:{n:"Fregadero",w:1,h:.55},
  gab:{n:"Gabinetes",w:2.4,h:.6,lab:"Gabinetes"},
  inod:{n:"Inodoro",w:.4,h:.7},
  lava:{n:"Lavamanos",w:.55,h:.45},
  duch:{n:"Ducha",w:.9,h:.9},
  tina:{n:"Tina",w:1.7,h:.75},
  lav:{n:"Lavadora",w:.68,h:.68},
  sec:{n:"Secadora",w:.68,h:.68},
  pila:{n:"Pila",w:.8,h:.6},
  cama:{n:"Cama matrimonial",w:1.6,h:2},
  camas:{n:"Cama sencilla",w:1,h:1.9},
  arm:{n:"Closet",w:1.2,h:.6,lab:"Closet"},
  mesa:{n:"Mesa",w:1.2,h:.8,lab:"Mesa"},
  sofa:{n:"Sofá",w:2,h:.9,lab:"Sofá"},
  escr:{n:"Escritorio",w:1.4,h:.7,lab:"Escritorio"},
  banca:{n:"Banca",w:1.2,h:.4,lab:"Banca"},
  mue:{n:"Mueble",w:1,h:.5,lab:"Mueble"},
  vano:{n:"Vano en la losa",w:2.4,h:1,lab:"Vano"}
};
var OB_G=[
  ["Gradas",["gra","vano"]],
  ["Cocina",["ref","est","fre","gab"]],
  ["Baño",["inod","lava","duch","tina"]],
  ["Lavandería",["lav","sec","pila"]],
  ["Dormitorio y sala",["cama","camas","arm","mesa","sofa","escr","banca"]],
  ["Otro",["mue"]]
];
function objsList(){return S.objs||[]}
function obT(t){return OB_T[t]||OB_T.mue}
function obName(o){return o.n||obT(o.t).n}
/* escalones: los escritos, o uno por cada 27 cm de largo */
function obSteps(o){
  var n=o.ns;
  if(typeof n==="number"&&n>=2&&n<=60)return Math.round(n);
  return clamp(Math.round(o.w/(S.ppm*.27)),2,60);
}
/* de las coordenadas de la pieza (centro en 0,0, ejes de la pieza) a las de la hoja */
function obMap(o){
  var a=(o.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return function(x,y){return[o.x+x*c-y*s,o.y+x*s+y*c]};
}
function obCorners(o,pad){
  var M=obMap(o),hw=o.w/2+(pad||0),hh=o.h/2+(pad||0);
  return[M(-hw,-hh),M(hw,-hh),M(hw,hh),M(-hw,hh)];
}
function obHit(o,p,pad){
  var a=(o.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),dx=p.x-o.x,dy=p.y-o.y,lx=dx*c+dy*s,ly=-dx*s+dy*c,ud,dy2;
  if(!(Math.abs(lx)<=o.w/2+pad&&Math.abs(ly)<=o.h/2+pad))return false;
  if(MBC&&MBC[o.t])return mbcHit(o,lx,ly,pad);
  ud=UD[o.t];
  if(ud&&ud.despiece){dy2=simDynSym(o,ud);if(dy2)return simInFoot(dy2,o,lx,ly,pad)}      // una L: el hueco no es del mueble
  return true;
}
/* ¿el punto (en el sistema de la pieza) cae dentro del contorno de una L, o a menos de pad de su borde? */
function simInFoot(dy,o,lx,ly,pad){
  var k,i,j,n,ps,f,xi,yi,xj,yj,inside=false,any=false;
  for(k=0;k<dy.formas.length;k++){
    f=dy.formas[k];if(f.t!=="poli"||!f._o)continue;
    ps=f.p;n=ps.length;any=true;
    for(i=0,j=n-1;i<n;j=i++){
      xi=ps[i][0]*o.w;yi=ps[i][1]*o.h;xj=ps[j][0]*o.w;yj=ps[j][1]*o.h;
      if((yi>ly)!==(yj>ly)&&lx<(xj-xi)*(ly-yi)/(yj-yi)+xi)inside=!inside;
      if(distSeg(lx,ly,xi,yi,xj,yj).d<=pad)return true;
    }
  }
  return any?inside:true;
}
/* la pieza bajo el dedo (la más chica si hay varias encima) */
function objPick(p,any){
  var pad=Math.max(2,5/view.k),best=null,ba=1e12;
  objsList().forEach(function(o){
    if(!layerOn("obj",any)||!grpOn(o,any)||!obHit(o,p,pad))return;
    var ar=o.w*o.h;if(ar<ba){ba=ar;best={kind:"obj",id:o.id}}
  });
  return best;
}
/* G1, G2… para las gradas y M1, M2… para lo demás */
function obLabs(){
  var m={},g=0,q=0;
  objsList().forEach(function(o){m[o.id]=o.t==="gra"?"G"+(++g):"M"+(++q)});
  return m;
}

/* ---------- dibujo ---------- */
function obEll(g,M,cx,cy,rx,ry,col,sw){
  var pts=[],n=18,a0=rr(0,6.28),i,a;
  for(i=0;i<=n;i++){a=a0+i/n*6.28*1.04;pts.push(M(cx+Math.cos(a)*rx*(1+rr(-.02,.02)),cy+Math.sin(a)*ry*(1+rr(-.02,.02))))}
  pen(g,pts,col,sw,.9);
}
/* un rectángulo con las esquinas redondeadas (r) */
function obRound(g,M,x0,y0,x1,y1,r,col,sw){
  var pts=[],k,a,cs=[[x1-r,y0+r,-1.5708],[x1-r,y1-r,0],[x0+r,y1-r,1.5708],[x0+r,y0+r,3.1416]];
  cs.forEach(function(c){for(k=0;k<=4;k++){a=c[2]+k/4*1.5708;pts.push(M(c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r))}});
  pts.push(pts[0]);
  pen(g,pts,col,sw,.9);
}
function drawObj(g,o,pv){
  var M=obMap(o),w=o.w,h=o.h,hw=w/2,hh=h/2,t=o.t,col=OBC,br=Math.min(w,h),k=pv?1.25:1,i,q;
  function L(ax,ay,bx,by,sw){var p=M(ax,ay),r=M(bx,by);ln(g,p[0],p[1],r[0],r[1],col,(sw||1.5)*k,{amp:.3,over:.5,single:true})}
  function R(x0,y0,x1,y1,sw){L(x0,y0,x1,y0,sw);L(x1,y0,x1,y1,sw);L(x1,y1,x0,y1,sw);L(x0,y1,x0,y0,sw)}
  function E(cx,cy,rx,ry,sw){obEll(g,M,cx,cy,rx,ry,col,(sw||1.3)*k)}
  var cn=obCorners(o),ud=UD[t],bs,mc=MBC&&MBC[t];
  if(ud&&ud.despiece){var dy=simDynSym(o,ud);if(dy)ud=dy}      // una L se dibuja con su contorno de verdad, a la medida y del lado que tiene
  bs=mc?"none":(ud?ud.base:"rect");
  if(mc)mbcDraw(g,o,M,col,k,pv);
  if(bs==="oval"){
    el(g,"polygon",{points:simOvalPts(hw,hh,28).map(function(p){var m=M(p[0],p[1]);return f1(m[0])+","+f1(m[1])}).join(" "),fill:col,"fill-opacity":.07,stroke:"none"});
    E(0,0,hw,hh,1.8);
  }else if(bs!=="none"&&t!=="vano"){
    el(g,"polygon",{points:cn.map(function(p){return f1(p[0])+","+f1(p[1])}).join(" "),fill:col,"fill-opacity":.07,stroke:"none"});
    R(-hw,-hh,hw,hh,1.8);
  }
  switch(t){
    case "vano":{                              // hueco en la losa: contorno a rayas y la equis de siempre
      var at={fill:"none",stroke:col,"stroke-width":f1(1.4*k),"stroke-dasharray":"7 5"};
      el(g,"polygon",Object.assign({points:cn.map(function(p){return f1(p[0])+","+f1(p[1])}).join(" ")},at));
      el(g,"path",Object.assign({d:"M"+f1(cn[0][0])+" "+f1(cn[0][1])+"L"+f1(cn[2][0])+" "+f1(cn[2][1])+"M"+f1(cn[1][0])+" "+f1(cn[1][1])+"L"+f1(cn[3][0])+" "+f1(cn[3][1])},at,{"stroke-opacity":.45}));
      break;
    }
    case "gra":{
      var ns=obSteps(o);
      for(i=1;i<ns;i++){q=-hw+w*i/ns;L(q,-hh,q,hh,1.2)}
      var d=(o.fl?-1:1)*(/^\s*baja/i.test(o.n||"")?-1:1),tail=-d*w*.4,tip=d*w*.4,hl=Math.min(14,w*.07,h*.3);      // «Baja»: la flecha va hacia abajo
      L(tail,0,tip,0,1.7);
      L(tip,0,tip-d*hl,-hl*.6,1.7);L(tip,0,tip-d*hl,hl*.6,1.7);
      E(tail,0,3,3,1.4);
      break;
    }
    case "ref":
      L(-hw,-hh+h*.3,hw,-hh+h*.3,1.3);
      break;
    case "est":
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){E(c[0]*w*.22,c[1]*h*.22,br*.14,br*.14,1.3)});
      break;
    case "fre":
      R(-hw+w*.06,-hh+h*.14,-w*.03,hh-h*.14,1.2);R(w*.03,-hh+h*.14,hw-w*.06,hh-h*.14,1.2);
      E(-w*.25,0,br*.05,br*.05,1.1);E(w*.25,0,br*.05,br*.05,1.1);
      break;
    case "gab":{
      var nd=clamp(Math.round(w/(S.ppm*.6)),1,10);
      for(i=1;i<nd;i++){q=-hw+w*i/nd;L(q,-hh,q,hh,1.2)}
      L(-hw,hh-h*.18,hw,hh-h*.18,1.1);
      break;
    }
    case "inod":
      R(-hw*.85,-hh,hw*.85,-hh+h*.26,1.3);
      E(0,h*.1,w*.44,h*.34,1.4);
      break;
    case "lava":
      E(0,h*.06,w*.36,h*.3,1.3);E(0,-hh+h*.14,br*.05,br*.05,1.1);
      break;
    case "duch":
      L(-hw,-hh,hw,hh,1.2);L(hw,-hh,-hw,hh,1.2);E(0,0,br*.07,br*.07,1.2);
      break;
    case "tina":
      obRound(g,M,-hw+br*.12,-hh+br*.12,hw-br*.12,hh-br*.12,br*.22,col,1.3*k);
      E(-hw+br*.5,0,br*.06,br*.06,1.1);
      break;
    case "lav":case "sec":
      E(0,0,br*.3,br*.3,1.4);E(0,0,br*.2,br*.2,1.1);
      if(t==="sec")E(0,0,br*.07,br*.07,1.1);
      break;
    case "pila":
      R(-hw+w*.08,-hh+h*.12,hw-w*.08,hh-h*.12,1.2);
      for(i=1;i<=3;i++)L(-hw+w*.08,-hh+h*.12+i*h*.14,-hw+w*.08+w*.2,-hh+h*.12+i*h*.14,1);
      break;
    case "cama":case "camas":{
      var np=t==="cama"?2:1,pw=t==="cama"?w*.38:w*.62,ph=h*.12;
      for(i=0;i<np;i++){var pc=np===1?0:(i?w*.23:-w*.23);R(pc-pw/2,-hh+h*.04,pc+pw/2,-hh+h*.04+ph,1.2)}
      L(-hw,-hh+h*.3,hw,-hh+h*.3,1.3);
      break;
    }
    case "arm":
      L(-hw,-hh,hw,hh,1.1);L(hw,-hh,-hw,hh,1.1);
      break;
    case "mesa":
      R(-hw+br*.08,-hh+br*.08,hw-br*.08,hh-br*.08,1.1);
      break;
    case "sofa":
      L(-hw,-hh+h*.3,hw,-hh+h*.3,1.5);L(-hw+w*.07,-hh+h*.3,-hw+w*.07,hh,1.2);L(hw-w*.07,-hh+h*.3,hw-w*.07,hh,1.2);
      break;
    case "escr":
      R(-hw+w*.04,-hh+h*.1,-hw+w*.26,hh-h*.1,1.1);
      break;
    case "banca":case "mue":
      break;
    default:
      if(ud)simDrawIn(g,o,ud,M,col,k,pv);
  }
  if(pv)return;
  /* el nombre: el propio siempre; el de siempre solo en las piezas que lo traen y si cabe */
  var s=o.n||(obT(t).lab||(t==="lav"?"Lav":(t==="sec"?"Sec":"")));
  if(!s)return;
  var sz=clamp(br*.26,9,15),lr=normRot(o.rot||0);
  if(lr>90||lr<=-90)lr=normRot(lr+180);
  while(sz>8&&textW(s,sz,true)>(o.n?Math.max(w,h):(t==="lav"||t==="sec"?br*.4:w-6)))sz-=1;
  if(!o.n&&textW(s,sz,true)>(t==="lav"||t==="sec"?br*.42:w-6))return;
  var at=t==="gra"?M(0,-hh*.55):(t==="lav"||t==="sec"?M(0,sz*.32):M(0,sz*.32+((t==="cama"||t==="camas")?h*.16:0)));
  if(ud&&ud.lab)at=M(ud.lab[0]*w,ud.lab[1]*h+sz*.32);       // una L: el nombre en su brazo largo
  if(mc&&mc.lb)at=M((mc.lb[0]-.5)*w*(o.fl?-1:1),(mc.lb[1]-.5)*h+sz*.32);
  tx(g,at[0],at[1],s,{size:sz,anchor:"middle",cls:"hand",fill:col,rot:lr,jit:.2,halo:2.5});
}
function drawObjs(g,list){
  (list||objsList()).forEach(function(o){srand(hashStr(o.id));drawObj(g,o)});
}
/* la marca de una pieza elegida */
function objMark(o,multi){
  var k=view.k,cn=obCorners(o,3);
  el(gOv,"polygon",{points:cn.map(function(p){return f1(p[0])+","+f1(p[1])}).join(" "),fill:SELC,"fill-opacity":.1,stroke:SELC,"stroke-width":2/k,"stroke-dasharray":(5/k)+" "+(4/k)});
  if(!multi&&!(drag&&drag.kind==="move"&&drag.obs)){
    var top=Math.min(cn[0][1],cn[1][1],cn[2][1],cn[3][1]),cx=(cn[0][0]+cn[2][0])/2;
    pill(gOv,cx,top-16/k,lenText(o.w)+" × "+lenText(o.h));
  }
}

/* ---------- poner, borrar, duplicar ---------- */
function objArm(t){
  if(LAY.lock.obj||LAY.hide.obj){LAY.lock.obj=0;LAY.hide.obj=0;layersChanged()}
  setTool("o:"+t);
  setHint(lgPlus("o:"+t,"Toca el plano para poner: "+obT(t).n.toLowerCase()));
}
function objAdd(t,p){
  var d=medDim(t),o={id:newId("o"),t:t,x:clamp(snapTo(p.x,5),0,PW),y:clamp(snapTo(p.y,5),0,PH),w:r1(d.w*S.ppm),h:r1(d.h*S.ppm)};
  if(!S.objs)S.objs=[];
  S.objs.push(o);
  if(UD[t])simPlan(t);
  pimAlPoner(o,p);
  TOOL="select";setTool("select");commit();selectObj({kind:"obj",id:o.id});lgFreshObj(o);
  return o;
}
function objDup(o){
  var c=JSON.parse(JSON.stringify(o));c.id=newId("o");delete c.g;delete c.lk;hshStrip(c);c.x=r1(o.x+25);c.y=r1(o.y+25);
  S.objs.push(c);commit();selectObj({kind:"obj",id:c.id});
}
function objDel(o){
  S.objs=S.objs.filter(function(x){return x!==o});
  if(!S.objs.length)delete S.objs;
}
/* cambia el tipo; si todavía medía lo de siempre del tipo viejo, pasa a medir lo de siempre del nuevo */
function objSetType(o,t){
  var a=obT(o.t),s=medDim(o.t),b=medDim(t);
  function de(d){return Math.abs(o.w-d.w*S.ppm)<1.5&&Math.abs(o.h-d.h*S.ppm)<1.5}
  if(de(a)||de(s)){o.w=r1(b.w*S.ppm);o.h=r1(b.h*S.ppm)}
  delete o.med;
  o.t=t;
  if(t!=="gra"){delete o.ns;if(!(MBC&&MBC[t]&&MBC[t].asim))delete o.fl}
  delete o.ht;delete o.pv;delete o.az;
  if(UD[t])simPlan(t);
}

/* ---------- la paleta (dentro de «Más») ---------- */
function objThumb(t){
  var d=obT(t),m=40/Math.max(d.w,d.h),o={id:"pv"+t,t:t,x:0,y:0,w:d.w*m,h:d.h*m,ns:t==="gra"?7:undefined},sv=document.createElementNS(NS,"svg"),gg;
  sv.setAttribute("viewBox","-26 -26 52 52");sv.setAttribute("aria-hidden","true");
  gg=el(sv,"g",{});
  var sd=seed;srand(hashStr(t));
  try{drawObj(gg,o,true)}finally{seed=sd}
  return sv;
}
function objPaletteSections(box,d){
  box.appendChild(h("div",{class:"sec",text:"Gradas y muebles"}));
  box.appendChild(h("p",{class:"fine",text:"Toca el plano para ponerlos y escribe su largo y ancho. No salen en la lista de materiales; sí en «Medidas para dibujar» y en el DXF."}));
  box.appendChild(h("div",{class:"acts l"},[mkBtn("Buscar un mueble por su nombre…","",function(){d.hidden=true;opOpen()},"Escribe sofá, refri, sanitario, columna… y después toca el plano")]));
  simGrupo();
  OB_G.forEach(function(gr){
    if(!gr[1].length)return;
    box.appendChild(h("div",{class:"sec",text:gr[0]}));
    var grid=h("div",{class:"pal"});
    gr[1].forEach(function(t){
      var b=h("button",{type:"button",class:"pb","data-obj":t,"aria-label":obT(t).n});
      b.appendChild(objThumb(t));b.appendChild(h("span",{text:obT(t).n}));
      b.addEventListener("click",function(){d.hidden=true;objArm(t)});
      grid.appendChild(b);
    });
    box.appendChild(grid);
  });
  /* muebles de carpintero con su despiece: un toque y se ponen (su símbolo se guarda la primera vez) */
  box.appendChild(h("div",{class:"sec",text:"Muebles con despiece"}));
  box.appendChild(h("p",{class:"fine",text:"Medidas de taller (cuerpo 18 mm, fondo 3 mm, zócalo 10 cm). Ponlos, cámbiales el ancho (30, 45, 60, 90…) y cada uno trae su lista de piezas para cortar."}));
  var tg=h("div",{class:"pal"}),tb=h("div");
  box.appendChild(tb);box.appendChild(tg);
  function fillTpl(){
    var cur;
    tb.textContent="";tg.textContent="";
    cur=simCatBar(tb,"pal",fillTpl);
    SIM_TPL.forEach(function(t){
      if(!simInCat(t,cur))return;
      var tmp=simTplThumb(t.id);if(!tmp)return;
      var b=h("button",{type:"button",class:"pb","data-tpl":t.id,"aria-label":t.n+", con despiece"});
      b.appendChild(simThumbSvg(tmp));b.appendChild(h("span",{text:t.n}));
      b.addEventListener("click",function(){var sid=simTplEnsure(t.id);if(sid){d.hidden=true;objArm(sid)}});
      tg.appendChild(b);
    });
  }
  fillTpl();
  box.appendChild(h("div",{class:"acts l"},[
    mkBtn("Fila de módulos…","",function(){openFila()},"Poner varios muebles pegados de una vez, por ejemplo una cocina"),
    mkBtn("Diseñar mis símbolos y muebles…","",function(){d.hidden=true;sdOpenLib()},"Dibujar tus propios símbolos y muebles, con su despiece")
  ]));
}

/* ---------- la barra de ajustes de una pieza ---------- */
function obNumIn(val,cb,label){
  var i=h("input",{type:"text",inputmode:"numeric",class:"num","aria-label":label});i.value=val;i._last=val;
  i.addEventListener("change",function(){var n=parseNum(i.value);if(n!=null&&n>=0)cb(n);else{i.value=i._last}});
  i.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();i.blur()}});
  return i;
}
function objInsp(box,o){
  var gra=o.t==="gra";
  var sl=h("select",{"aria-label":"Tipo",class:"tipo"});
  OB_G.forEach(function(gr){
    var og=h("optgroup",{label:gr[0]});
    gr[1].forEach(function(k){var op=h("option",{value:k,text:obT(k).n});if(k===o.t)op.selected=true;og.appendChild(op)});
    sl.appendChild(og);
  });
  sl.addEventListener("change",function(){var c=selObj();if(c){objSetType(c,sl.value);commit()}});
  box.appendChild(sl);
  var nm=h("input",{type:"text",class:"wide","aria-label":"Nombre de la pieza",placeholder:"Nombre: "+obT(o.t).n,maxlength:24});
  nm.value=o.n||"";
  nm.addEventListener("input",function(){var c=selObj();if(c){var v=nm.value.trim().slice(0,24);if(v)c.n=v;else delete c.n;schedule()}});
  nm.addEventListener("change",function(){commit()});
  nm.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();nm.blur()}});
  box.appendChild(nm);
  inspRefs.ow=mkNum(fmtM(o.w),function(n){var c=selObj();if(!c)return;c.w=r1(clamp(n*S.ppm,5,3000));commit()},(gra?"Largo de la escalera en ":"Ancho en ")+unName(),"len");
  inspRefs.oh=mkNum(fmtM(o.h),function(n){var c=selObj();if(!c)return;c.h=r1(clamp(n*S.ppm,5,3000));commit()},(gra?"Ancho de la escalera en ":"Largo en ")+unName(),"len");
  box.appendChild(h("label",{class:"f"},[(gra?"Largo ("+unAb()+")":"Ancho ("+unAb()+")"),inspRefs.ow]));
  box.appendChild(h("label",{class:"f"},[(gra?"Ancho ("+unAb()+")":"Largo ("+unAb()+")"),inspRefs.oh]));
  simInsp(box,o);
  if(gra){
    inspRefs.ons=obNumIn(String(obSteps(o)),function(n){var c=selObj();if(c){c.ns=clamp(Math.round(n),2,60);commit()}},"Número de escalones");
    box.appendChild(h("label",{class:"f"},["Escalones",inspRefs.ons]));
    if(o.ns!=null)box.appendChild(mkBtn("Escalones solos","mini",function(){var c=selObj();if(c){delete c.ns;commit()}},"Un escalón por cada 27 cm de largo"));
    box.appendChild(mkSeg("",[[0,"Sube →","La escalera sube hacia la derecha"],[1,"Sube ←","La escalera sube hacia la izquierda"]],o.fl?1:0,function(v){var c=selObj();if(c){if(v)c.fl=1;else delete c.fl;commit()}}));
    box.appendChild(mkBtn("Gradas y vano","on grabrir",function(){var c=selObj();if(c)grOpen(c.id)},"Cuántos escalones, cuánto vano dejar arriba y lo que se le puede sumar al clóset"));
  }
  box.appendChild(rotBtn());
  if(MBC&&MBC[o.t]&&MBC[o.t].asim)box.appendChild(mkBtn("Voltear","",function(){var c=selObj();if(c){if(c.fl)delete c.fl;else c.fl=1;commit()}},"Voltear como en un espejo: la punta queda del otro lado"));
  hshBtn(box);
  box.appendChild(mkTog("Imán",imanOn(),function(){imanSet(!imanOn());renderInsp()},"Imán: al arrastrarlo se pega a las paredes, a los otros muebles y al borde de las puertas"));
  box.appendChild(mkBtn("Ver pared","",function(){alzFromSel()},"Ver este mueble en su pared, de frente, con su altura"));
  box.appendChild(mkBtn("Duplicar","",dupSel));
  box.appendChild(adjToggle());
  box.appendChild(mkBtn("Borrar","red",deleteSel));
}

/* ---------- lista de medidas ---------- */
function obSection(D){
  if(!D.objs||!D.objs.length)return null;
  return{k:"objs",title:"Gradas y muebles ("+D.objs.length+")",
    head:["Pieza","Nombre","X","Y","Ancho","Largo","Giro","Nota"],al:"llrrrrrl",
    rows:D.objs.map(function(o){
      return[o.lab,o.name,mf(o.x),mf(o.y),mf(o.w),mf(o.h),o.rot?String(Math.round(o.rot*10)/10)+"°":"—",o.t==="gra"?o.ns+" escalones":"—"];
    })};
}
/* en el DXF: el contorno y, en las gradas, los escalones y la flecha */
function obDxf(D,line,text){
  var HTX=.14;
  D.objs.forEach(function(o){
    var a=-o.rot*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),hw=o.w/2,hh=o.h/2;
    function P(x,y){return[o.x+x*ca-y*sa,o.y+x*sa+y*ca]}
    function L2(ax,ay,bx,by){var p=P(ax,ay),q=P(bx,by);line("MUEBLES",p[0],p[1],q[0],q[1])}
    var ud=UD[o.t];
    if(o.dyn)ud=o.dyn;                        // una L: su contorno de verdad
    var mc=MBC&&MBC[o.t];
    if(mc&&mc.pg){var f=o.fl?-1:1,pg=mc.pg(o.w,o.h);pg.forEach(function(p,i){var q=pg[(i+1)%pg.length];L2((p[0]-.5)*o.w*f,-(p[1]-.5)*o.h,(q[0]-.5)*o.w*f,-(q[1]-.5)*o.h)})}
    else if(!ud||(ud.base!=="oval"&&ud.base!=="none")){L2(-hw,-hh,hw,-hh);L2(hw,-hh,hw,hh);L2(hw,hh,-hw,hh);L2(-hw,hh,-hw,-hh)}
    if(o.t==="gra"){
      var i,d=(o.fl?-1:1)*(/^\s*baja/i.test(o.n||"")?-1:1),hl=Math.min(.25,o.w*.07);
      for(i=1;i<o.ns;i++)L2(-hw+o.w*i/o.ns,-hh,-hw+o.w*i/o.ns,hh);
      L2(-d*o.w*.4,0,d*o.w*.4,0);L2(d*o.w*.4,0,d*o.w*.4-d*hl,-hl*.6);L2(d*o.w*.4,0,d*o.w*.4-d*hl,hl*.6);
    }else if(o.t==="arm"){L2(-hw,-hh,hw,hh);L2(hw,-hh,-hw,hh)}
    else if(o.t==="duch"){L2(-hw,-hh,hw,hh);L2(hw,-hh,-hw,hh)}
    else if(ud)simDxf(o,L2);
    text("MUEBLES",o.x,o.y,HTX,o.name+" "+o.lab,0,1);
  });
}
