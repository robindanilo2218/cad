/* ================= MACHOTES DE FÁBRICA =================
   Cuartos que ya traen puerta, ventana, muebles, luces, interruptores, tomas y tubería. Se piden el ancho y el largo (por dentro)
   y se encienden extras. Se arman aparte, en un plano en blanco, «Revisar» les completa lo que pide la norma (NEC) y se ponen
   en el plano como cualquier machote. Antes de poner se ve el dibujo, qué lleva y cuánto costaría con tus precios. */
function mfSink(W){return clamp(W*.6,1.3,W-.52)}
var MF_T=[
 {id:"bano",n:"Baño",w:1.8,l:2.4,ft:[6,8],min:[1.5,2.05],ops:[["tubos","Tubería",1],["ducha","Ducha eléctrica",0]],
  ab:function(W){return[{k:"d",lado:"d",from:.1,w:.7,bis:"min"},{k:"v",lado:"u",w:Math.min(.6,W-.5),al:.45,an:1.6}]},
  arma:function(A){
    var W=A.W,H=A.H,sh=H>=2.2?.9:.8,ancha=W>1.7,sw=ancha?.9:W-.04,sx=ancha?W-.47:W/2,t=sh+.38,lv=Math.max(t+.575,Math.min(H-.33,t+.75));
    A.ob("duch","u",sx,sw,sh);A.ob("inod","r",t,.4,.7);A.ob("lava","r",lv,.55,.45);
    A.sym("luz",W/2-.15,(sh+H)/2);A.sym("ext",W/2-.1,sh*.6);
    if(A.opt.ducha){if(ancha)A.wsym("ducha","u",sx,2.1);else A.wsym("ducha","l",sh/2,2.1)}   // lejos de la ventana
    if(A.opt.tubos){
      A.tubo("af",.5,A.opt.ducha&&!ancha?[[W-.05,H+.1],[W-.05,.07],[.07,.07],[.07,sh/2]]:[[W-.05,H+.1],[W-.05,.07],[sx,.07]]);
      A.tubo("ds",2,[[sx-.05,sh/2],[W-.35,sh/2],[W-.35,t]]);
      A.tubo("ds",4,[[W-.35,t],[W-.35,H+.15]]);
      A.tubo("ds",2,[[W-.2,lv],[W-.35,lv]]);
    }
  }},
 {id:"cocina",n:"Cocina",w:3,l:2.8,ft:[10,9],min:[2.4,2.2],ops:[["tubos","Tubería",1],["estufa","Estufa eléctrica",0]],
  ab:function(W){var xs=mfSink(W),v=Math.min(1.2,W-.9);return[{k:"d",lado:"d",from:.15,w:.9,bis:"min"},{k:"v",lado:"u",from:clamp(xs-v/2,.05,W-v-.05),w:v,al:1,an:1.1}]},
  arma:function(A){
    var W=A.W,H=A.H,xs=mfSink(W),g1=xs-.5-.78,g2=W-(xs+.5),ye=Math.min(1.23,H-.5),g3=ye-.38-.6,g4=Math.min(H-.1,ye+1.28)-(ye+.38);
    A.ob("ref","u",.39,.75,.7);
    if(g1>=.2)A.ob("gab","u",.78+g1/2,g1,.6);
    A.ob("fre","u",xs,1,.6);
    if(g2>=.2)A.ob("gab","u",W-g2/2,g2,.6);
    if(g3>=.15)A.ob("gab","r",.6+g3/2,g3,.6);
    A.ob("est","r",ye,.76,.65);
    if(g4>=.3)A.ob("gab","r",ye+.38+g4/2,g4,.6);
    A.sym("luz",W/2-.25,H/2+.25);
    A.wsym("t120","u",.39,1.2);                                     // el refrigerador
    A.wsym(A.opt.estufa?"est":"t120","r",ye+.14,A.opt.estufa?.25:1.1);  // estufa de gas: la toma del encendido
    A.wsym("ext","r",ye-.26,1.9);                                   // la campana
    if(A.opt.tubos){A.tubo("af",.5,[[W+.15,.07],[xs+.1,.07],[xs+.1,.25]]);var v=Math.min(1.2,W-.9),xd=Math.min(W-.1,Math.max(clamp(xs-v/2,.05,W-v-.05)+v+.15,W-.5));A.tubo("ds",2,[[xs-.1,.3],[xd,.3],[xd,-.2]])}
  }},
 {id:"dorm",n:"Dormitorio",w:3.2,l:3.5,ft:[10.5,11.5],min:[2.6,2.8],ops:[["ac","Aire acondicionado",0],["tv","TV",0]],
  ab:function(W){return[{k:"d",lado:"d",from:.15,w:.8,bis:"min"},{k:"v",lado:"u",w:Math.min(1.2,W-1),al:1.2,an:.9}]},
  arma:function(A){
    var W=A.W,H=A.H,bw=W>=3?1.6:1.4,bl=W>=3?2:1.9,yb=Math.max(bw/2+.5,Math.min(H*.45,H-bw/2-.75)),cw;
    A.ob("cama","r",yb,bw,bl);
    A.ob("mue","r",yb-bw/2-.24,.45,.4,"Mesa");A.ob("mue","r",yb+bw/2+.24,.45,.4,"Mesa");
    var corto=H<3.1,tvy=yb;   // en cuartos cortos el closet va a la izquierda: la tele, debajo de él
    if(!corto){cw=Math.min(1.5,W-1.2);A.ob("arm","d",W-cw/2-.05,cw,.6)}
    else{cw=Math.min(1.2,H-1.5);A.ob("arm","l",cw/2+.15,cw,.6);tvy=Math.min(Math.max(yb,cw+.45),H-.6)}
    A.sym("luz",W/2-.2,H/2+.1);
    A.wsym("t120","r",yb-bw/2-.14,.6);A.wsym("t120","r",yb+bw/2+.14,.6);   // junto a las mesas de noche
    if(corto)A.wsym("t120","u",1.05,.4);                                     // entre el closet y la ventana
    if(A.opt.ac)A.wsym("ac","l",corto?H-.45:H*.3,2.2);
    if(A.opt.tv){A.wsym("tv","l",tvy,1.2);A.wsym("t120","l",tvy+.3,1.2)}
  }},
 {id:"sala",n:"Sala-comedor",w:4,l:5.5,ft:[13,18],min:[3,4],ops:[["tv","TV e internet",1],["ac","Aire acondicionado",0]],
  ab:function(W,H){return[{k:"d",lado:"d",from:.3,w:.9,bis:"min"},{k:"v",lado:"u",w:1.5,al:1.2,an:.9},{k:"v",lado:"l",from:H*.3-.6,w:1.2,al:1.2,an:.9}]},
  arma:function(A){
    var W=A.W,H=A.H,ys=H*.3;
    A.ob("sofa","l",ys,2,.9);A.ob("mue","r",ys,1.5,.45,"TV");A.obFree("mesa",W*.62,H*.73,1.2,.8);
    var L1=A.sym("luz",W/2,ys),L2=A.sym("luz",W*.62,H*.73),Lf=A.sym("apl",1.55,H+.2);
    A.link(A.wsym("sw","d",1.38,1.2),[L1]);A.link(A.wsym("sw","d",1.62,1.2),[L2]);A.link(A.wsym("sw","d",1.86,1.2),[Lf]);   // sala, comedor y entrada
    if(A.opt.tv){A.wsym("tv","r",ys-.2,1.2);A.wsym("t120","r",ys+.1,.35);A.wsym("dat","r",ys+.4,.35)}
    if(A.opt.ac)A.wsym("ac","l",H*.7,2.2);
  }},
 {id:"lavan",n:"Lavandería",w:1.8,l:2,ft:[6,6.5],min:[1.6,1.6],ops:[["tubos","Tubería",1],["sec","Secadora 240 V",0]],
  ab:function(W,H,o){return[o.sec?{k:"d",lado:"d",from:W-.9,w:.8,bis:"max"}:{k:"d",lado:"d",from:.1,w:.8,bis:"min"},{k:"v",lado:"u",w:.6,al:.5,an:1.3}]},
  arma:function(A){
    var W=A.W,H=A.H;
    A.ob("lav","u",.38,.68,.68);A.ob("pila","u",W-.44,.8,.6);
    if(A.opt.sec){if(W>=2.25){A.ob("sec","u",1.1,.68,.68);A.wsym("t240","u",1.1,1)}else{A.ob("sec","l",1.05,.68,.68);A.wsym("t240","l",1.05,1)}}
    A.sym("luz",W/2,H*.62);
    A.wsym("t120","u",.38,1.2);                                     // la lavadora
    if(A.opt.tubos){A.tubo("af",.5,[[W+.15,.07],[.38,.07]]);A.tubo("ds",2,[[.38,.3],[.38,.55],[W+.15,.55]]);A.tubo("ds",2,[[W-.44,.3],[W-.44,.55]])}
  }},
 {id:"tab",n:"Tablero y medidor",tab:1,ops:[]}
];
function mfTipo(id){for(var i=0;i<MF_T.length;i++)if(MF_T[i].id===id)return MF_T[i];return null}

/* en pies o pulgadas, las medidas de partida son redondas en pies */
function mfPies(){return/^(ft|in|fi)$/.test(unKey())}
/* un plano en blanco con las mismas medidas de la casa, para armar ahí el cuarto */
function mfBlanco(){var st=blankState();st.txts=[];st.ppm=S.ppm;st.par=JSON.parse(JSON.stringify(S.par||{}));return st}
/* lo que «Revisar» sabe completar se completa aquí (tomas por pared y cubierta, GFCI, interruptor) */
function mfCompleta(){
  var hecho={},k,it,SI={luz:1,sw:1,gfci:1,pared:1,cub:1,lava:1,una:1};
  for(k=0;k<60;k++){
    rvCorrer();
    it=RV.list.filter(function(o){return o.fix&&o.sev===1&&SI[o.c]&&!hecho[o.k]})[0];
    if(!it)break;
    hecho[it.k]=1;it.fix();
  }
}
/* arma el cuarto aparte → {st, sala, lleva, mo, mat} o {msg} */
function mfArma(T,wm,hm,opt){
  if(!(wm>0&&hm>0))return{msg:"Escribe el ancho y el largo."};
  if(wm<T.min[0]-.001||hm<T.min[1]-.001)return{msg:"Muy chico para "+T.n.toLowerCase()+": al menos "+lenNumM(T.min[0])+" × "+lenNumM(T.min[1])+unSuf()+"."};
  if(wm>15||hm>15)return{msg:"Demasiado grande: hasta "+lenNumM(15)+unSuf()+" por lado."};
  var keep=S,st=mfBlanco(),res;
  S=st;
  try{
    var e=cotaHalf(),ppm=S.ppm,ab=T.ab(wm,hm,opt),R=mcRoomOps(wm,hm,ab,e);
    if(R.msg)return{msg:R.msg};
    var x0=200,y0=200,B=mcRoomBuild(x0,y0,wm,hm,e,R.ops,{name:T.n},false);
    var X=function(m){return r1(x0+e+m*ppm)},Y=function(m){return r1(y0+e+m*ppm)};
    var A={W:wm,H:hm,opt:opt,
      obFree:function(t,cx,cy,w,d,rot,n){var o={id:newId("o"),t:t,x:X(cx),y:Y(cy),w:r1(w*ppm),h:r1(d*ppm)};if(rot)o.rot=rot;if(n)o.n=n;if(!S.objs)S.objs=[];S.objs.push(o);return o},
      ob:function(t,lado,pos,w,d,n){           // contra la pared: «pos» desde la izquierda (arriba/abajo) o desde arriba (lados)
        var g=d/2+.02,c=lado==="u"?[pos,g,0]:lado==="d"?[pos,hm-g,180]:lado==="l"?[g,pos,-90]:[wm-g,pos,90];
        return A.obFree(t,c[0],c[1],w,d,c[2],n);
      },
      sym:function(t,x,y,ah){var o=addSym(t,X(x),Y(y));if(ah)o.ah=ah;return o},
      wsym:function(t,lado,pos,ah){var g=.08,c=lado==="u"?[pos,g]:lado==="d"?[pos,hm-g]:lado==="l"?[g,pos]:[wm-g,pos];return A.sym(t,c[0],c[1],ah)},
      link:function(sw,luces){rvEnlaza(sw,luces)},
      tubo:function(k,dia,pts){for(var i=1;i<pts.length;i++){var a=pts[i-1],b=pts[i];if(Math.hypot(b[0]-a[0],b[1]-a[1])<.04)continue;var p=pipeAdd(k,{x:X(a[0]),y:Y(a[1])},{x:X(b[0]),y:Y(b[1])});if(p)p.d=dia}}
    };
    T.arma(A);
    mfCompleta();
    res={st:st,room:B.rm};
    mfCuenta(res);
  }finally{S=keep;rvPronto()}
  return res;
}
/* qué lleva y cuánto costaría (con S puesto en el plano aparte) */
function mfCuenta(res){
  var n={},yo=cqYo(),mo=0,mat=0,q={luz:0,sw:0,toma:0,gfci:0},otros={},L=[];
  S.syms.forEach(function(s){
    var k=CQ_DE[s.t];if(k)n[k]=(n[k]||0)+1;
    if(RV_LUZ[s.t])q.luz++;else if(RV_SW[s.t])q.sw++;else if(RV_TOMA[s.t]){q.toma++;if(s.t==="gfci")q.gfci++}
    else{var nm=s.t==="t240"?"toma 240 V":s.t==="tab"?"tablero":((SYMX[s.t]&&SYMX[s.t].s)||s.t).toLowerCase();otros[nm]=(otros[nm]||0)+1}
  });
  if(q.luz)L.push(q.luz+(q.luz===1?" luz":" luces"));
  if(q.sw)L.push(q.sw+(q.sw===1?" interruptor":" interruptores"));
  if(q.toma)L.push(q.toma+(q.toma===1?" toma":" tomas")+(q.gfci?" ("+q.gfci+" GFCI)":""));
  Object.keys(otros).forEach(function(k){L.push((otros[k]>1?otros[k]+" × ":"")+k)});
  Object.keys(n).forEach(function(k){mo+=(+yo.mo[k]||0)*n[k]});
  if(prCuenta()>0){try{mat=prTotales(computeBOM()).mejor*(1+(+yo.gan||0)/100)}catch(_){}}
  res.lleva=L.join(" · ");res.mo=cqR(mo);res.mat=cqR(mat);
}
/* dibujo chico: paredes, aberturas y símbolos, con los muebles y los tubos encima */
function mfVista(st){
  var svg=miniPlan(st,{label:"Cómo queda"});
  (st.objs||[]).forEach(function(o){el(svg,"polygon",{points:obCorners(o,0).map(function(c){return r1(c[0])+","+r1(c[1])}).join(" "),fill:"rgba(79,96,184,.08)",stroke:OBC,"stroke-width":1.3})});
  (st.pipes||[]).forEach(function(p){var P=pipeKind(p.k);el(svg,"line",{x1:p.x1,y1:p.y1,x2:p.x2,y2:p.y2,stroke:P.c,"stroke-width":p.d>2?3:2,"stroke-dasharray":P.dash||"none",opacity:.8})});
  return svg;
}
/* pone en el plano el cuarto armado; devuelve true si quedó */
function mfPon(T,res){
  var st=res.st,f=mcShape(st);if(!f)return false;
  var k=(f.ppm>0&&S.ppm>0)?S.ppm/f.ppm:1;
  if(f.w*k>PW-20||f.h*k>PH-20){toast("No cabe en la hoja a esta escala.");return false}
  showTab("plan");
  var out=mcPlace(f);if(!out.length)return false;
  var rm=S.rooms[S.rooms.length-1],dx=rm.x-res.room.x*k,dy=rm.y-res.room.y*k,map={},sy=out.filter(function(q){return q.kind==="sym"});
  f.syms.forEach(function(s,i){if(sy[i])map[s.id]=sy[i].id});
  Object.keys(st.links||{}).forEach(function(id){
    var l=(st.links[id]||[]).map(function(x){return map[x]}).filter(Boolean);
    if(map[id]&&l.length){if(!S.links)S.links={};S.links[map[id]]=l}
  });
  (st.pipes||[]).forEach(function(p){
    if((S.pipes||[]).length>=PIPE_MAX)return;
    var c=JSON.parse(JSON.stringify(p));c.id=newId("p");c.x1=r1(p.x1*k+dx);c.y1=r1(p.y1*k+dy);c.x2=r1(p.x2*k+dx);c.y2=r1(p.y2*k+dy);
    if(!S.pipes)S.pipes=[];S.pipes.push(c);out.push({kind:"pipe",id:c.id});
  });
  commit();
  mcShowPlaced(out,"«"+T.n+"» puesto. Arrástralo para acomodarlo.");
  return true;
}
/* el tablero pegado a la pared más cercana y el medidor por fuera, con la distancia al transformador */
function mfTablero(dist_){
  showTab("plan");
  var ppm=S.ppm,cx=view.cx,cy=view.cy,best=null,half=cotaHalf();
  S.walls.forEach(function(w){
    var g=wallGeom(w);if(!g||g.L<.6*ppm)return;
    var u=clamp((cx-g.A.x)*g.ux+(cy-g.A.y)*g.uy,.3*ppm,g.L-.3*ppm),px=g.A.x+g.ux*u,py=g.A.y+g.uy*u,d=Math.hypot(cx-px,cy-py);
    if(!best||d<best.d)best={d:d,g:g,u:u,px:px,py:py};
  });
  var t,m;
  if(best){
    var g=best.g,sg=((cx-best.px)*g.nx+(cy-best.py)*g.ny)>=0?1:-1;
    if(!rvEncerrado(best.px+g.nx*sg*.4*ppm,best.py+g.ny*sg*.4*ppm)&&rvEncerrado(best.px-g.nx*sg*.4*ppm,best.py-g.ny*sg*.4*ppm))sg=-sg;   // el tablero, adentro
    t=addSym("tab",best.px+g.nx*sg*(half+.1*ppm),best.py+g.ny*sg*(half+.1*ppm));
    var um=best.u+(best.u+.6*ppm<g.L?.5:-.5)*ppm;
    m=addSym("med",g.A.x+g.ux*um-g.nx*sg*(half+.14*ppm),g.A.y+g.uy*um-g.ny*sg*(half+.14*ppm));
  }else{t=addSym("tab",snapTo(cx,5),snapTo(cy,5));m=addSym("med",snapTo(cx+.8*ppm,5),snapTo(cy,5))}
  if(dist_>0){S.par=S.par||{};S.par.ad=Math.round(dist_*100)/100}
  commit();
  mcShowPlaced([{kind:"sym",id:t.id},{kind:"sym",id:m.id}],"Tablero y medidor puestos"+(best?"":": arrástralos a su pared")+". La acometida se calcula en Lista › Cargas.");
  return true;
}

/* la parte «De fábrica» de la ventana de machotes */
function mfSeccion(cerrar,pre){
  var box=h("div",{class:"mfs"}),grid=h("div",{class:"mfg"}),panel=h("div",{class:"mfp"}),cur=null,tm=0,IM=unTecladoTexto()?"text":"decimal";
  box.appendChild(h("div",{class:"sec",text:"De fábrica: ya traen muebles, luces y tomas"}));
  MF_T.forEach(function(T){
    var b=mkBtn(T.n,"",function(){elegir(T,b)},"Machote de fábrica: "+T.n);b.setAttribute("aria-pressed","false");grid.appendChild(b);
  });
  box.appendChild(grid);box.appendChild(panel);
  function elegir(T,b){
    var same=cur===T.id;
    Array.prototype.forEach.call(grid.children,function(x){x.className="bt";x.setAttribute("aria-pressed","false")});
    panel.textContent="";cur=null;
    if(same)return;
    cur=T.id;b.className="bt on";b.setAttribute("aria-pressed","true");
    var msg=h("p",{class:"msg"});
    if(T.tab){
      var di=h("input",{type:"text",inputmode:IM,"aria-label":"Distancia al transformador, en "+unName()});
      di.value=lenNumM((S.par&&S.par.ad>0)?S.par.ad:mfPies()?65*.3048:20);
      panel.appendChild(h("label",{class:"mfl"},[h("span",{text:"Distancia al transformador ("+unAb()+")"}),di]));
      panel.appendChild(h("p",{class:"fine",text:"Pone el tablero por dentro y el medidor por fuera de la pared que tengas al centro de la pantalla."}));
      panel.appendChild(h("div",{class:"mcgo"},[mkBtn("Poner en el plano","on",function(){mfTablero(parseLen(di.value)||0);cerrar()})]));
      return;
    }
    var iw=h("input",{type:"text",inputmode:IM,"aria-label":"Ancho, en "+unName()}),il=h("input",{type:"text",inputmode:IM,"aria-label":"Largo, en "+unName()});
    iw.value=lenNumM(mfPies()?T.ft[0]*.3048:T.w);il.value=lenNumM(mfPies()?T.ft[1]*.3048:T.l);
    var opt={};T.ops.forEach(function(o){opt[o[0]]=o[2]});
    var togs=h("div",{class:"acts l mft"}),prev=h("div",{class:"mfv"}),info=h("p",{class:"mfi"}),res=null;
    function ver(){
      var r=mfArma(T,parseLen(iw.value),parseLen(il.value),opt);
      prev.textContent="";info.textContent="";msg.textContent="";msg.className="msg";res=null;
      if(r.msg){msg.textContent=r.msg;msg.className="msg bad";return}
      res=r;prev.appendChild(mfVista(r.st));
      info.appendChild(h("span",{text:r.lleva}));
      var pr=[];if(r.mo)pr.push("Mano de obra ≈ "+prMoneda(r.mo));if(r.mat)pr.push("Materiales ≈ "+prMoneda(r.mat));
      info.appendChild(h("b",{text:pr.length?pr.join(" · "):"Pon tus precios en «Cotización» y aquí ves cuánto cuesta."}));
    }
    function pinta(){
      togs.textContent="";
      T.ops.forEach(function(o){togs.appendChild(mkTog(o[1],!!opt[o[0]],function(){opt[o[0]]=opt[o[0]]?0:1;pinta();ver()}))});
    }
    [iw,il].forEach(function(i){
      i.addEventListener("input",function(){clearTimeout(tm);tm=setTimeout(ver,350)});
      i.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();poner()}});
    });
    function poner(){clearTimeout(tm);ver();if(res&&mfPon(T,res))cerrar()}
    panel.appendChild(h("div",{class:"mcroom"},[h("label",{},["Ancho ("+unAb()+")",iw]),h("span",{class:"x",text:"×"}),h("label",{},["Largo ("+unAb()+")",il])]));
    panel.appendChild(togs);panel.appendChild(prev);panel.appendChild(info);panel.appendChild(msg);
    panel.appendChild(h("div",{class:"mcgo"},[mkBtn("Poner en el plano","on",poner)]));
    pinta();ver();
    try{panel.scrollIntoView({block:"nearest"})}catch(_){}
  }
  if(pre)MF_T.forEach(function(T,i){if(T.id===pre)setTimeout(function(){elegir(T,grid.children[i])},60)});
  return box;
}
