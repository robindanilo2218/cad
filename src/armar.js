/* ---------- «Armar ambiente»: tocar dónde va cada puerta y ventana y pegarlo a otro ambiente ---------- */
var ARM_T=[["bano","Baño",1.8,2.4],["dorm","Dormitorio",3,3],["cocina","Cocina",3,2.8],["sala","Sala",4,3.5],["comedor","Comedor",3,3],["lavan","Lavandería",1.8,1.8],["pasillo","Pasillo",1.1,3],["otro","Ambiente",3,3]];
var ARM_KN={d:"Puerta",v:"Ventana",c:"Corrediza",h:"Hueco"};
var ARM_OP={u:"d",d:"u",l:"r",r:"l"};
var ARM_PARED={u:"Fondo",d:"Frente",l:"Izquierda",r:"Derecha"};
var ARM={tipo:"bano",n:"Baño",w:1.8,l:2.4,ops:[],sel:-1,kind:"d",pega:null,muebles:true,tocado:false};

function armAncho(k,tipo){return k==="d"?(tipo==="bano"?.7:.8):k==="v"?(tipo==="bano"?.6:1.2):k==="c"?1.5:.9}
function armNuevo(k,lado,pos){
  var o={k:k,lado:lado,pos:pos,from:null,w:armAncho(k,ARM.tipo),abre:"in",bis:pos==="fin"?"max":"min"};
  if(k==="v"&&ARM.tipo==="bano"){o.al=.45;o.an=1.6}
  if(k==="v"&&ARM.tipo==="cocina"){o.al=1;o.an=1.1}
  return o;
}
function armDefault(){
  var t=ARM.tipo,A=function(k,l,p){ARM.ops.push(armNuevo(k,l,p))};
  ARM.ops=[];ARM.sel=-1;
  if(t==="pasillo"){A("h","d","med");A("h","u","med");return}
  A("d","d",t==="bano"||t==="dorm"?"ini":t==="cocina"?"fin":"med");
  if(t!=="lavan")A("v",t==="sala"?"l":"u","med");
}
function armTipo(t){
  var T=ARM_T.filter(function(q){return q[0]===t})[0],viejo=ARM_T.filter(function(q){return q[0]===ARM.tipo})[0];
  if(!ARM.n||(viejo&&ARM.n===viejo[1]))ARM.n=T[1];
  if(!ARM.medidas){ARM.w=T[2];ARM.l=T[3]}
  ARM.tipo=t;
  if(!ARM.tocado)armDefault();
}
/* dónde empieza cada abertura a lo largo de su pared (por dentro, desde la izquierda o desde arriba) */
function armLargo(lado){return lado==="u"||lado==="d"?ARM.w:ARM.l}
function armSpan(o){
  var L=armLargo(o.lado),w=Math.min(o.w,L),m=Math.min(.1,Math.max(0,(L-w)/2)),f=o.from!=null?o.from:o.pos==="ini"?m:o.pos==="fin"?L-w-m:(L-w)/2;
  f=clamp(f,0,Math.max(0,L-w));
  return[f,f+w];
}
function armAb(){
  return ARM.ops.map(function(o){var s=armSpan(o),r={k:o.k,lado:o.lado,from:s[0],w:s[1]-s[0],abre:o.abre==="out"?"out":undefined,bis:o.bis};if(o.al>0)r.al=o.al;if(o.an>=0&&o.an!=null)r.an=o.an;return r});
}
/* la esquina (de eje) donde va el cuarto nuevo si está pegado a otro; null si va suelto */
function armPos(){
  var p=ARM.pega;if(!p)return null;
  var inf=ambList().filter(function(q){return q.r.id===p.id})[0];if(!inf)return null;
  var e=cotaHalf(),ppm=S.ppm,TW=ARM.w*ppm+2*e,TH=ARM.l*ppm+2*e,bb=rmBB(inf.cor),x,y;
  function al(a0,a1,T){return p.al==="fin"?a1-T:p.al==="med"?(a0+a1-T)/2:a0}
  if(p.lado==="r"){x=bb.x1;y=al(bb.y0,bb.y1,TH)}else if(p.lado==="l"){x=bb.x0-TW;y=al(bb.y0,bb.y1,TH)}
  else if(p.lado==="d"){y=bb.y1;x=al(bb.x0,bb.x1,TW)}else{y=bb.y0-TH;x=al(bb.x0,bb.x1,TW)}
  return{x0:r1(x),y0:r1(y),x1:r1(x+TW),y1:r1(y+TH),inf:inf};
}
function armChoca(P){
  var e=cotaHalf(),i,j,noms={};
  if(!P)return[];
  for(i=0;i<5;i++)for(j=0;j<5;j++){
    var x=P.x0+e+2+(P.x1-P.x0-2*e-4)*i/4,y=P.y0+e+2+(P.y1-P.y0-2*e-4)*j/4;
    ambList().forEach(function(q){if(rmIn(q.poly,x,y))noms[q.r.n||"otro cuarto"]=1});
  }
  return Object.keys(noms);
}
function armOpen(o){
  o=o||{};
  if(o.from){
    var inf=ambList().filter(function(q){return q.r.id===o.from})[0];
    ARM.pega=null;
    if(inf){
      var lados=["r","d","l","u"],pref={"de arriba":"u",arriba:"u",abajo:"d",izquierda:"l",derecha:"r"},pick=o.side?pref[o.side]:null,libres=[];
      lados.forEach(function(s){ARM.pega={id:o.from,lado:s,al:"ini"};if(!armChoca(armPos()).length)libres.push(s)});
      ARM.pega={id:o.from,lado:pick||libres[0]||"r",al:"ini"};
    }
  }
  if(o.w>0){ARM.w=o.w;ARM.medidas=1}if(o.l>0){ARM.l=o.l;ARM.medidas=1}if(o.n)ARM.n=o.n;
  if(!ARM.tocado||!ARM.ops.length)armDefault();
  ARM.sel=-1;
  if(typeof alzLoad==="function")alzLoad();
  closeMenu();var d=$("dlg");if(d){d._room=null;d.hidden=true}
  if(!sdOpen)SDG.stack=[];
  sdGo(armView);
}
/* la vista previa: el cuarto nuevo, los «+» donde se puede poner algo y el ambiente contiguo */
function armPreview(paint,ancho){
  var W=ARM.w,H=ARM.l,T=2*cotaHalf()/S.ppm,P=armPos(),m=Math.max(.55,Math.min(W,H)*.22),vx=-m,vy=-m,vw=W+2*m,vh=H+2*m,sv=ambSvg(vx*100,vy*100,vw*100,vh*100,"Vista del ambiente que se arma");
  var u=vw*100/Math.max(280,ancho);                              // cuánto mide un píxel de pantalla
  function g(t,a,kids){return el(kids||sv,t,a)}
  function line(x1,y1,x2,y2,st,w,extra){var a={x1:f1(x1*100),y1:f1(y1*100),x2:f1(x2*100),y2:f1(y2*100),stroke:st,"stroke-width":f1(w),"stroke-linecap":"butt"};if(extra)for(var q in extra)a[q]=extra[q];return el(sv,"line",a)}
  function text(x,y,s,fs,fill,extra){var a={x:f1(x*100),y:f1(y*100),"text-anchor":"middle","dominant-baseline":"central",style:"font:700 "+f1(fs)+"px var(--ui);fill:"+(fill||"#3b4560")};if(extra)for(var q in extra)a[q]=extra[q];return el(sv,"text",a,s)}
  /* el ambiente contiguo, apagado */
  if(P){
    var e=cotaHalf(),nb=rmBB(P.inf.poly),nx0=(nb.x0-P.x0-e)/S.ppm,ny0=(nb.y0-P.y0-e)/S.ppm,nw=(nb.x1-nb.x0)/S.ppm,nh=(nb.y1-nb.y0)/S.ppm;
    g("rect",{x:f1((nx0-T/2)*100),y:f1((ny0-T/2)*100),width:f1((nw+T)*100),height:f1((nh+T)*100),fill:"#eef0f4",stroke:"#9aa2b4","stroke-width":f1(T*100)});
    var cx=clamp(nx0+nw/2,-m*.55,W+m*.55),cy=clamp(ny0+nh/2,-m*.55,H+m*.55);
    if(ARM.pega.lado==="r")cx=-m*.55;else if(ARM.pega.lado==="l")cx=W+m*.55;else if(ARM.pega.lado==="d")cy=-m*.55;else cy=H+m*.55;
    text(cx,cy,P.inf.r.n||"Cuarto",12*u,"#6b7388",ARM.pega.lado==="r"||ARM.pega.lado==="l"?{transform:"rotate(-90 "+f1(cx*100)+" "+f1(cy*100)+")"}:null);
  }
  g("rect",{x:f1(-T/2*100),y:f1(-T/2*100),width:f1((W+T)*100),height:f1((H+T)*100),fill:"#fffefb",stroke:INK,"stroke-width":f1(T*100)});
  text(W/2,H/2-.001,lenTextM(W)+" × "+lenTextM(H),13*u,"#1d4ed8");
  /* puntos sobre cada pared: [t a lo largo, hacia adentro] → [x,y] */
  function pt(lado,t,d){return lado==="u"?[t,-T/2+d]:lado==="d"?[t,H+T/2-d]:lado==="l"?[-T/2+d,t]:[W+T/2-d,t]}
  ARM.ops.forEach(function(o,i){
    var s=armSpan(o),a=pt(o.lado,s[0],0),b=pt(o.lado,s[1],0),sel=i===ARM.sel,col=sel?ALZ_C.sel:o.k==="v"||o.k==="c"?ALZ_C.glassS:ALZ_C.doorS;
    line(a[0],a[1],b[0],b[1],"#fffefb",T*100+2);
    if(o.k==="v"){[-.28,.28].forEach(function(k){var p=pt(o.lado,s[0],k*T),q=pt(o.lado,s[1],k*T);line(p[0],p[1],q[0],q[1],col,1.6*u)})}
    else if(o.k==="c"){line(a[0],a[1],b[0],b[1],col,3*u)}
    else if(o.k==="h"){line(a[0],a[1],b[0],b[1],col,2*u,{"stroke-dasharray":f1(4*u)+" "+f1(3*u)})}
    else{
      var w=s[1]-s[0],hs=o.bis==="max"?s[1]:s[0],he=o.bis==="max"?s[0]:s[1],dir=o.abre==="out"?-1:1,H0=pt(o.lado,hs,dir*T/2),C=pt(o.lado,he,dir*T/2),E=pt(o.lado,hs,dir*(T/2+w)),k,arc=[];
      for(k=0;k<=10;k++){var t=k/10*Math.PI/2;arc.push(f1((H0[0]+(C[0]-H0[0])*Math.cos(t)+(E[0]-H0[0])*Math.sin(t))*100)+","+f1((H0[1]+(C[1]-H0[1])*Math.cos(t)+(E[1]-H0[1])*Math.sin(t))*100))}
      line(H0[0],H0[1],E[0],E[1],col,3*u);
      el(sv,"polyline",{points:arc.join(" "),fill:"none",stroke:col,"stroke-width":f1(1.2*u),"stroke-dasharray":f1(4*u)+" "+f1(3*u)});
    }
    var hit=line(a[0],a[1],b[0],b[1],"transparent",26*u,{"data-op":i,style:"cursor:pointer"});
    hit.addEventListener("click",function(){ARM.sel=ARM.sel===i?-1:i;paint()});
  });
  /* los «+» */
  ["u","d","l","r"].forEach(function(lado){
    var L=armLargo(lado),w=Math.min(armAncho(ARM.kind,ARM.tipo),L);
    [["ini",Math.min(.1,(L-w)/2)+w/2],["med",L/2],["fin",L-Math.min(.1,(L-w)/2)-w/2]].forEach(function(q,qi){
      if(qi!==1&&L<w*2+.3)return;
      var c=q[1],libre=!ARM.ops.some(function(o){if(o.lado!==lado)return false;var s=armSpan(o);return s[0]<c+w/2-.02&&s[1]>c-w/2+.02});
      if(!libre)return;
      var p=pt(lado,c,0),gg=el(sv,"g",{"data-spot":lado+"-"+q[0],style:"cursor:pointer",role:"button","aria-label":"Poner "+ARM_KN[ARM.kind].toLowerCase()+" en "+ARM_PARED[lado]+" "+q[0]});
      el(gg,"circle",{cx:f1(p[0]*100),cy:f1(p[1]*100),r:f1(13*u),fill:"transparent"});
      el(gg,"circle",{cx:f1(p[0]*100),cy:f1(p[1]*100),r:f1(8*u),fill:"#fff",stroke:"#2547d0","stroke-width":f1(1.4*u)});
      el(gg,"path",{d:"M"+f1(p[0]*100-4*u)+" "+f1(p[1]*100)+"h"+f1(8*u)+"M"+f1(p[0]*100)+" "+f1(p[1]*100-4*u)+"v"+f1(8*u),stroke:"#2547d0","stroke-width":f1(1.6*u),fill:"none"});
      gg.addEventListener("click",function(){ARM.ops.push(armNuevo(ARM.kind,lado,q[0]));ARM.sel=ARM.ops.length-1;ARM.tocado=true;paint()});
    });
  });
  /* el nombre de cada pared: tocarlo es decir qué hay al otro lado */
  [["u",W/2,-m*.72],["d",W/2,H+m*.72],["l",-m*.72,H/2],["r",W+m*.72,H/2]].forEach(function(q){
    var at=ARM.pega&&ARM_OP[ARM.pega.lado]===q[0];
    if(at&&P)return;
    var tx=text(q[1],q[2],ARM_PARED[q[0]]+" ▸",11.5*u,"#2547d0",q[0]==="l"||q[0]==="r"?{transform:"rotate(-90 "+f1(q[1]*100)+" "+f1(q[2]*100)+")","data-pared":q[0]}:{"data-pared":q[0]});
    tx.style.cursor="pointer";tx.addEventListener("click",function(){armContiguo(q[0],paint)});
  });
  return sv;
}
function armContiguo(lado,paint){
  var L=ambList(),sh=null;
  var bts=L.map(function(q){return mkBtn((q.r.n||"Cuarto")+" · "+ambSize(q).split(" · ")[0],"mini",function(){ARM.pega={id:q.r.id,lado:ARM_OP[lado],al:"ini"};sh.close();paint()})});
  sh=sdSheet("¿Qué ambiente hay al otro lado de «"+ARM_PARED[lado]+"»?",[
    h("div",{class:"armlist"},bts.length?bts:[h("p",{class:"fine",text:"Todavía no hay otro ambiente en el plano."})]),
    ARM.pega?h("div",{class:"sdrow"},[mkBtn("Ninguno: va suelto","mini",function(){ARM.pega=null;sh.close();paint()})]):null]);
}
function armNum(lab,val,fn,aria){
  var i=h("input",{type:"text",inputmode:unTecladoTexto()?"text":"decimal",value:val==null?"":lenNumM(val),"aria-label":aria||lab});
  i.addEventListener("change",function(){fn(i.value)});
  i.addEventListener("keydown",function(e){e.stopPropagation();if(e.key==="Enter"){e.preventDefault();i.blur()}});
  return h("label",{class:"f armf"},[lab,i]);
}
function armView(root){
  function paint(){
    var old=root.querySelector(".sdb"),y=old?old.scrollTop:0;
    root.textContent="";
    root.appendChild(sdHead("Armar ambiente"));
    var b=h("div",{class:"sdb armb"}),chips=h("div",{class:"sdchips"});
    ARM_T.forEach(function(T){var c=h("button",{type:"button",class:"sdchip"+(T[0]===ARM.tipo?" on":""),text:T[1]});c.addEventListener("click",function(){armTipo(T[0]);paint()});chips.appendChild(c)});
    b.appendChild(chips);
    function medida(k,v){
      var p=String(v).split(/\s*[x×*]\s*/i),a=parseLen(p[0]),c=p.length>1?parseLen(p[1]):null;
      if(a>0)ARM[k]=Math.round(clamp(a,.6,15)*1000)/1000;
      if(c>0)ARM.l=Math.round(clamp(c,.6,15)*1000)/1000;
      ARM.medidas=1;paint();
    }
    var nom=h("input",{type:"text",value:ARM.n,maxlength:"30","aria-label":"Nombre del ambiente"});
    nom.addEventListener("change",function(){ARM.n=nom.value.trim().slice(0,30)});
    nom.addEventListener("keydown",function(e){e.stopPropagation();if(e.key==="Enter"){e.preventDefault();nom.blur()}});
    b.appendChild(h("div",{class:"armrow"},[h("label",{class:"f armn"},["Nombre",nom]),
      armNum("Ancho ("+unAb()+")",ARM.w,function(v){medida("w",v)},"Ancho por dentro"),armNum("Largo ("+unAb()+")",ARM.l,function(v){medida("l",v)},"Largo por dentro")]));
    b.appendChild(armPreview(paint,(root.clientWidth||360)-24));
    b.appendChild(mkSeg("Tocando un + se pone",[["d","Puerta"],["v","Ventana"],["c","Corrediza"],["h","Hueco"]],ARM.kind,function(v){ARM.kind=v;ARM.sel=-1;paint()},"armseg"));
    var o=ARM.ops[ARM.sel];
    if(o){
      var s=armSpan(o),hz=o.lado==="u"||o.lado==="d",al=o.al>0?o.al:WIN_AL[o.k==="v"?"v":o.k],an=o.an!=null?o.an:WIN_AN[o.k];
      var caja=h("div",{class:"armsel"},[h("b",{text:ARM_KN[o.k]+" · pared "+ARM_PARED[o.lado].toLowerCase()})]);
      var fil=h("div",{class:"armrow"},[
        armNum("Ancho",s[1]-s[0],function(v){var n=parseLen(v);if(n>0){o.w=clamp(n,.2,armLargo(o.lado));ARM.tocado=true}paint()},"Ancho de la abertura"),
        armNum("Alto",al,function(v){var n=parseLen(v);if(n>0){o.al=clamp(n,.1,4);ARM.tocado=true}paint()},"Alto de la abertura"),
        o.k==="v"?armNum("Antepecho",an,function(v){var n=parseLen(v);if(n>=0){o.an=clamp(n,0,3);ARM.tocado=true}paint()},"Del piso al borde de abajo"):null,
        armNum(hz?"Desde la izq.":"Desde arriba",s[0],function(v){var n=parseLen(v);if(n>=0){o.from=n;o.pos=null;ARM.tocado=true}paint()},"Distancia desde la esquina")
      ]);
      caja.appendChild(fil);
      if(o.k==="d"){
        caja.appendChild(mkSeg("Abre",[["in","Adentro"],["out","Afuera"]],o.abre,function(v){o.abre=v;ARM.tocado=true;paint()}));
        caja.appendChild(mkSeg("Bisagra",[["min",hz?"Izquierda":"Arriba"],["max",hz?"Derecha":"Abajo"]],o.bis,function(v){o.bis=v;ARM.tocado=true;paint()}));
      }
      caja.appendChild(h("div",{class:"sdrow"},[mkBtn("Quitar","mini",function(){ARM.ops.splice(ARM.sel,1);ARM.sel=-1;ARM.tocado=true;paint()},"Quitar esta abertura")]));
      b.appendChild(caja);
    }else b.appendChild(h("p",{class:"fine",text:"Toca un + para poner, o una puerta o ventana para cambiar sus medidas."}));
    /* contiguo */
    var P=armPos(),pg=h("div",{class:"armpega"});
    if(P){
      var lado=ARM.pega.lado,hz2=lado==="u"||lado==="d";
      pg.appendChild(h("p",{class:"sdi",text:"Contiguo a «"+(P.inf.r.n||"Cuarto")+"», por su lado "+{u:"de arriba",d:"de abajo",l:"izquierdo",r:"derecho"}[lado]+"."}));
      pg.appendChild(mkSeg("Alineado",[["ini",hz2?"Izquierda":"Arriba"],["med","Centro"],["fin",hz2?"Derecha":"Abajo"]],ARM.pega.al,function(v){ARM.pega.al=v;paint()}));
      pg.appendChild(h("div",{class:"sdrow"},[mkBtn("Cambiar","mini",function(){armContiguo(ARM_OP[ARM.pega.lado],paint)},"Elegir otro ambiente contiguo"),mkBtn("Va suelto","mini",function(){ARM.pega=null;paint()},"No pegarlo a ningún ambiente")]));
      var ch=armChoca(P);
      if(ch.length)pg.appendChild(h("p",{class:"sdi armwarn",text:"Ojo: así se monta con «"+ch[0]+"». Prueba otro lado u otra alineación."}));
    }else pg.appendChild(h("p",{class:"fine",text:"Para pegarlo a otro ambiente, toca el nombre de la pared (Fondo, Izquierda…) en el dibujo."}));
    b.appendChild(pg);
    b.appendChild(h("div",{class:"sdrow"},[mkTog("Con muebles, luz, interruptor y tomas",ARM.muebles,function(){ARM.muebles=!ARM.muebles;paint()},"Poner además lo básico de ese tipo de ambiente")]));
    b.appendChild(h("div",{class:"dbfoot"},[mkBtn("Poner en el plano","on big",armPoner,"Dibujar este ambiente en el plano")]));
    root.appendChild(b);b.scrollTop=y;
  }
  paint();
  return ambEsc();
}

/* ---- dibujarlo en el plano: se aprovechan las paredes que ya están y solo se agrega lo que falta ---- */
function armCubierto(p,q){
  var dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,cov=[],out=[];
  S.walls.forEach(function(w){
    var g=wallGeom(w);if(!g)return;
    if(Math.abs((g.A.x-p[0])*-uy+(g.A.y-p[1])*ux)>4||Math.abs((g.B.x-p[0])*-uy+(g.B.y-p[1])*ux)>4)return;
    var t1=(g.A.x-p[0])*ux+(g.A.y-p[1])*uy,t2=(g.B.x-p[0])*ux+(g.B.y-p[1])*uy,a=Math.max(0,Math.min(t1,t2)),b=Math.min(L,Math.max(t1,t2));
    if(b-a>2)cov.push({a:a,b:b,id:w.id});
  });
  cov.sort(function(a,b){return a.a-b.a});
  var t=0;cov.forEach(function(c){if(c.a>t+6)out.push([t,c.a]);t=Math.max(t,c.b)});
  if(L>t+6)out.push([t,L]);
  return{hay:cov,falta:out,ux:ux,uy:uy,L:L};
}
function armBuild(P){
  var e=cotaHalf(),ppm=S.ppm,W=ARM.w,H=ARM.l,X0=P.x0,Y0=P.y0,X1=P.x1,Y1=P.y1;
  var lados={u:[[X0,Y0],[X1,Y0]],r:[[X1,Y0],[X1,Y1]],d:[[X1,Y1],[X0,Y1]],l:[[X0,Y1],[X0,Y0]]},compartido={},nueva=0,saltadas=0,ids=[];
  ["u","r","d","l"].forEach(function(k){
    var p=lados[k][0],q=lados[k][1],C=armCubierto(p,q);
    compartido[k]=C.hay.length>0;
    C.falta.forEach(function(f){if(addWall(p[0]+C.ux*f[0],p[1]+C.uy*f[0],p[0]+C.ux*f[1],p[1]+C.uy*f[1]))nueva++});
  });
  armAb().forEach(function(a){
    var k=a.lado,hz=k==="u"||k==="d",s0=a.from*ppm,len=a.w*ppm,A=hz?[X0+e+s0,k==="u"?Y0:Y1]:[k==="l"?X0:X1,Y0+e+s0],B=hz?[A[0]+len,A[1]]:[A[0],A[1]+len],M=[(A[0]+B[0])/2,(A[1]+B[1])/2];
    var w=null,bd=1e9;
    S.walls.forEach(function(x){var g=wallGeom(x);if(!g||Math.abs(hz?g.uy:g.ux)>.05)return;var q=distSeg(M[0],M[1],g.A.x,g.A.y,g.B.x,g.B.y).d;if(q<bd){bd=q;w=x}});
    if(!w||bd>5){saltadas++;return}
    var g=wallGeom(w),t1=(A[0]-g.A.x)*g.ux+(A[1]-g.A.y)*g.uy,t2=(B[0]-g.A.x)*g.ux+(B[1]-g.A.y)*g.uy,l=Math.min(Math.abs(t2-t1),g.L),off=clamp(Math.min(t1,t2),0,g.L-l);
    if(S.wins.some(function(v){return v.w===w.id&&v.off<off+l-2&&off<v.off+v.len-2})){saltadas++;return}
    var v={id:newId("v"),w:w.id,off:r1(off),len:r1(l)};
    if(a.k!=="v")v.k=a.k;
    if(a.al>0)winSetAl(v,a.al);
    if(a.an!=null&&a.an>=0&&a.k==="v")winSetAn(v,a.an);
    if(a.k==="d"){
      var adentro={u:[0,1],d:[0,-1],l:[1,0],r:[-1,0]}[k],haciaN=g.nx*adentro[0]+g.ny*adentro[1]>0;
      if(haciaN===(a.abre==="out"))v.sd=-1;
      var derecho=(hz?g.ux:g.uy)>0,hg=(a.bis==="max")===derecho?1:0;
      if(hg)v.hg=1;
    }
    S.wins.push(v);ids.push(v.id);
  });
  normWins();
  /* las dos medidas van por fuera, del lado que no está pegado a nada */
  var dy=!compartido.u?Y0-26:!compartido.d?Y1+26:null,dx=!compartido.l?X0-26:!compartido.r?X1+26:null;
  if(dy!=null)S.dims.push({id:newId("d"),x1:r1(X0+e),y1:r1(dy),x2:r1(X1-e),y2:r1(dy),s:lenTextM(W),sz:16,lb:dy>Y1?"d":undefined});
  if(dx!=null)S.dims.push({id:newId("d"),x1:r1(dx),y1:r1(Y0+e),x2:r1(dx),y2:r1(Y1-e),s:lenTextM(H),sz:16,lb:dx>X1?"r":undefined});
  var n=(ARM.n||"Cuarto").trim().slice(0,28),usados={},k2=2,nm=n;
  rooms().forEach(function(r){usados[r.n]=1});
  while(usados[nm])nm=n+" "+(k2++);
  var rm={id:newId("r"),n:nm,x:r1((X0+X1)/2),y:r1((Y0+Y1)/2)};
  if(!S.rooms)S.rooms=[];S.rooms.push(rm);
  return{rm:rm,saltadas:saltadas,nueva:nueva};
}
/* lo básico de cocina, sala, comedor y lavandería: contra las paredes, sin tapar puertas */
var ARM_PONE={
  cocina:[{t:"ref",w:.75,d:.72,f:.6},{t:"fre",w:1,d:.55,f:.7},{t:"est",w:.76,d:.66,f:.7},{t:"gab",w:1.2,d:.6,f:.6}],
  sala:[{t:"sofa",w:2,d:.9,f:.5},{t:"sofa",w:1.4,d:.85,f:.5},{t:"mue",n:"Mueble TV",w:1.4,d:.45,f:.6}],
  comedor:[{t:"banca",w:1.4,d:.4,f:.4}],
  lavan:[{t:"lav",w:.68,d:.68,f:.55},{t:"pila",w:.8,d:.6,f:.55},{t:"sec",w:.68,d:.68,f:.55}]
};
function armMuebles(R){
  var Z=dbZones(R),put=[];
  (ARM_PONE[ARM.tipo]||[]).forEach(function(it){
    var best=null,bs=-1e9;
    dbCands(R,Z,it).forEach(function(c){
      if((it.t==="ref"||it.t==="est"||it.t==="gab")&&dbTapaSw(R,c.r))return;
      if(!put.every(function(p){return dbClear(c,p)}))return;
      var L=c.side==="u"||c.side==="d"?R.W:R.H,prev=put[put.length-1],s=0;
      if(prev&&prev.side===c.side)s+=ARM.tipo==="cocina"?2-Math.min(1,Math.abs(c.c-prev.c)-(c.w+prev.w)/2):-.5;
      if(R.door&&c.side===R.door.lado)s-=1;
      if(c.w>=1.2&&Math.abs(c.c-L/2)<.06&&ARM.tipo!=="cocina")s+=1;
      if(c.c-c.w/2<.05||c.c+c.w/2>L-.05)s+=ARM.tipo==="sala"?0:.6;
      if(c.t==="fre"&&dbWinAt(R,c.side,c.r))s+=1.5;
      if((c.t==="ref"||c.t==="est")&&dbWinAt(R,c.side,c.r))s-=1.5;
      if(s>bs){bs=s;best=c}
    });
    if(best)put.push(best);
  });
  put.forEach(function(q,i){var o=dbObj(R,q,i);o.id=newId("o");if(!S.objs)S.objs=[];S.objs.push(o)});
  if(ARM.tipo==="comedor"){
    var ppm=S.ppm;
    if(!S.objs)S.objs=[];
    S.objs.push({id:newId("o"),t:"mesa",x:r1(R.rc.x0+R.W*ppm/2),y:r1(R.rc.y0+R.H*ppm/2),w:r1(Math.min(1.6,R.W-1.2)*ppm),h:r1(Math.min(.9,R.H-1.2)*ppm)});
  }
  return put;
}
function armElec(R){
  var rc=R.rc,ppm=S.ppm,W=R.W,H=R.H;
  function XY(x,y){return[r1(rc.x0+x*ppm),r1(rc.y0+y*ppm)]}
  function wp(side,c){var g=.06;return side==="u"?XY(c,g):side==="d"?XY(c,H-g):side==="l"?XY(g,c):XY(W-g,c)}
  function add(t,q){return addSym(t,q[0],q[1])}
  var luz=add("luz",XY(W/2,H/2)),o=R.door,sp=dbSwPos(R);
  if(ARM.tipo!=="pasillo"||o)rvEnlaza(add("sw",wp(sp.side,sp.c)),[luz]);
  if(ARM.tipo==="pasillo")return;
  /* dos tomas en dos paredes distintas, lejos de las puertas; en la cocina y la lavandería van protegidas (GFCI) */
  var libres=["u","r","l","d"].filter(function(s){return!R.ab.some(function(a){return a.door&&a.lado===s})}),t=ARM.tipo==="cocina"||ARM.tipo==="lavan"?"gfci":"t120";
  libres.slice(0,2).forEach(function(s){var L2=s==="u"||s==="d"?W:H;add(t,wp(s,L2*.3))});
}
function armPoner(){
  if(!(ARM.w>=.6&&ARM.l>=.6)){toast("Escribe el ancho y el largo");return}
  var e=cotaHalf(),ppm=S.ppm,R0=mcRoomOps(ARM.w,ARM.l,armAb(),e);
  if(R0.msg){toast(R0.msg);return}
  var P=armPos(),TW=ARM.w*ppm+2*e,TH=ARM.l*ppm+2*e;
  if(P){if(P.x0<4||P.y0<4||P.x1>PW-4||P.y1>PH-4){toast("Hacia ese lado ya no cabe en la hoja: mueve el plano, usa una hoja más grande o pégalo por otro lado");return}}
  else{
    if(TW>PW-70||TH>PH-70){toast("No cabe en la hoja a esta escala");return}
    var x0=clamp(snapTo(view.cx-TW/2,5),36,PW-36-TW),y0=clamp(snapTo(view.cy-TH/2,5),44,PH-36-TH),fr=mcFreeRect(TW+26,TH+26,x0-26,y0-26,12);
    if(fr){x0=fr[0]+26;y0=fr[1]+26}else{var fs=mcFreeSpot([[0,0],[TW,0],[TW,TH],[0,TH]],x0,y0,[36,PW-36-TW,44,PH-36-TH]);x0=fs[0];y0=fs[1]}
    P={x0:r1(x0),y0:r1(y0),x1:r1(x0+TW),y1:r1(y0+TH)};
  }
  showTab("plan");
  var B=armBuild(P),id=B.rm.id,sin="";
  if(ARM.muebles){
    var inf=ambList().filter(function(q){return q.r.id===id})[0],R=inf&&dbRoom(inf);
    if(R){
      if(ARM.tipo==="bano"||ARM.tipo==="dorm"){
        DIS.kind=ARM.tipo==="bano"?"bano":"dorm";DIS.elec=true;DIS.duch="90";DIS.cama="mat";DIS.lavs=1;DIS.closet=true;
        var list=dbSolve(R);
        if(!list.length){if(DIS.kind==="bano")DIS.duch="80";else DIS.cama="ind";list=dbSolve(R)}
        if(!list.length&&DIS.kind==="bano"){DIS.duch="no";list=dbSolve(R)}
        if(list.length)dbPut(R,list[0].p);else sin=" (los muebles no cupieron)";
      }else if(ARM.tipo!=="otro"){armMuebles(R);armElec(R)}
    }
  }
  commit();render();
  var nm=B.rm.n;
  ARM.pega={id:id,lado:ARM.pega?ARM.pega.lado:"r",al:"ini"};ARM.tocado=false;ARM.medidas=0;ARM.n="";
  var T=ARM_T.filter(function(q){return q[0]===ARM.tipo})[0];ARM.n=T[1];armDefault();
  AMB.id=id;AMB.tab="planta";
  SDG.stack=[];sdGo(ambView);
  toast("«"+nm+"» listo"+sin+(B.saltadas?". Una abertura ya estaba en la pared compartida y no se repitió":""),"Deshacer",function(){undo();if(AMB.paint)AMB.paint()});
}
