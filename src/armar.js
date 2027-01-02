/* ---------- «Armar ambiente»: tocar dónde va cada puerta y ventana y pegarlo a otro ambiente ---------- */
var ARM_T=[["bano","Baño",1.8,2.4],["dorm","Dormitorio",3,3],["cocina","Cocina",3,2.8],["sala","Sala",4,3.5],["comedor","Comedor",3,3],["pasillo","Pasillo",1.1,3],["corredor","Corredor",3.5,2],["gradas","Gradas",1.2,3.6],
  ["lavan","Lavandería",1.8,1.8],["salacom","Sala-comedor",5,3.5],["estudio","Estudio",2.8,2.6],["vestidor","Vestidor",2,2.2],["bodega","Bodega",1.8,2],["cochera","Cochera",3.2,5.5],
  ["porche","Porche",3,1.8],["terraza","Terraza",4,3],["patio","Patio",3,3],["local","Local",4,4],["loft","Loft (Airbnb)",3.6,5.4],["otro","Ambiente",3,3]];
var ARM_AFUERA={porche:1,terraza:1,patio:1};          // van como «exterior»: sin cielo y con tomas GFCI
var ARM_KN={d:"Puerta",v:"Ventana",f:"Ventana fija",l:"Celosía",m:"Malla de metal",c:"Corrediza",h:"Hueco",b:"Desayunador"};
var ARM_OP={u:"d",d:"u",l:"r",r:"l"};
var ARM_PARED={u:"Fondo",d:"Frente",l:"Izquierda",r:"Derecha"};
var ARM={tipo:"bano",n:"Baño",w:1.8,l:2.4,ops:[],sel:-1,kind:"d",pega:null,muebles:true,tocado:false,edit:null};   // edit: se está editando un ambiente que ya está

function armAncho(k,tipo){return k==="d"?(tipo==="bano"?medAct().ptab:medAct().pta):k==="v"?(tipo==="bano"?.6:1.2):k==="l"||k==="m"?1.2:k==="c"?1.5:k==="g"?2.44:.9}
function armNuevo(k,lado,pos){
  var o={k:k,lado:lado,pos:pos,from:null,w:armAncho(k,ARM.tipo),abre:"in",bis:pos==="fin"?"max":"min"};
  if(k==="v"&&ARM.tipo==="bano"){o.al=.45;o.an=1.6}
  if(k==="v"&&ARM.tipo==="cocina"){o.al=1;o.an=1.1}
  if((k==="l"||k==="m")&&ARM.tipo==="corredor"){o.al=1;o.an=1.1}
  return o;
}
function armDefault(){
  var t=ARM.tipo,A=function(k,l,p,w){var o=armNuevo(k,l,p);if(w)o.w=Math.round(w*100)/100;ARM.ops.push(o)};
  ARM.ops=[];ARM.sel=-1;
  if(t==="pasillo"){var v=ARM.w<=ARM.l;A("h",v?"d":"l","med");A("h",v?"u":"r","med");return}
  if(t==="gradas"){A("h",ARM.w<=ARM.l?"d":"l","med",Math.max(.7,Math.min(ARM.w,ARM.l)-.2));return}
  if(ARM_AFUERA[t]){A("h","d","med",Math.max(.9,ARM.w-.6));return}
  if(t==="cochera"){A("d","u","ini");A("c","d","med",Math.max(1.5,Math.min(2.8,ARM.w-.3)));return}
  if(t==="vestidor"||t==="bodega"){A("d","d","med");return}
  if(t==="corredor"){      // corredor al frente de la casa: puerta y celosía alrededor (se cambia por malla tocando cada una)
    var ld=ARM.w-armAncho("d",t),lado=Math.round((ld/2-.2)*100)/100;
    A("d","d","med");
    if(lado>=.5){A("l","d","ini",lado);A("l","d","fin",lado)}
    var pf=Math.max(.5,Math.round((ARM.l-.2)*100)/100);A("l","l","med",pf);A("l","r","med",pf);return;
  }
  if(t==="loft"){A("d","d","ini");A("c","u","med",Math.max(.9,Math.min(1.5,ARM.w-.6)));return}
  if(t==="local"){A("d","d","ini");if(ARM.w>=2)A("v","d","fin",Math.max(.8,Math.min(1.6,ARM.w-1.4)));return}
  A("d","d",t==="bano"||t==="dorm"?"ini":t==="cocina"?"fin":"med");
  if(t!=="lavan")A("v",t==="sala"?"l":"u","med");
}
function armTipo(t){
  var T=ARM_T.filter(function(q){return q[0]===t})[0],viejo=ARM_T.filter(function(q){return q[0]===ARM.tipo})[0];
  if(!ARM.n||(viejo&&ARM.n===viejo[1]))ARM.n=T[1];
  if(!ARM.medidas){var N=medNuevo(T);ARM.w=N[0];ARM.l=N[1]}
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
  return ARM.ops.map(function(o){var s=armSpan(o),r={k:o.k,lado:o.lado,from:s[0],w:s[1]-s[0],abre:o.abre==="out"?"out":undefined,bis:o.bis};if(o.al>0)r.al=o.al;if(o.an>=0&&o.an!=null)r.an=o.an;if(o.keep)r.keep=o.keep;return r});
}
/* la esquina (de eje) donde va el cuarto nuevo si está pegado a otro; null si va suelto */
function armPos(){
  var p=ARM.pega;if(!p)return null;
  var inf=ambList().filter(function(q){return q.r.id===p.id})[0];if(!inf)return null;
  var e=cotaHalf(),ppm=S.ppm,TW=ARM.w*ppm+2*e,TH=ARM.l*ppm+2*e,bb=rmBB(inf.cor),x,y;
  function al(a0,a1,T){return p.al==="fin"?a1-T:p.al==="med"?(a0+a1-T)/2:a0}
  if(p.lado==="r"){x=bb.x1;y=al(bb.y0,bb.y1,TH)}else if(p.lado==="l"){x=bb.x0-TW;y=al(bb.y0,bb.y1,TH)}
  else if(p.lado==="d"){y=bb.y1;x=al(bb.x0,bb.x1,TW)}else{y=bb.y0-TH;x=al(bb.x0,bb.x1,TW)}
  /* lo que de verdad cabe: pegado a las paredes que hay y (si es nuevo) solo en el espacio libre */
  var Q=czAjusta({x0:r1(x),y0:r1(y),x1:r1(x+TW),y1:r1(y+TH)},p.lado,p.al,bb,!ARM.edit);
  Q.inf=inf;
  return Q;
}
function armChoca(P){
  var e=cotaHalf(),i,j,noms={};
  if(!P)return[];
  for(i=0;i<5;i++)for(j=0;j<5;j++){
    var x=P.x0+e+2+(P.x1-P.x0-2*e-4)*i/4,y=P.y0+e+2+(P.y1-P.y0-2*e-4)*j/4;
    ambList().forEach(function(q){if(ARM.edit&&q.r.id===ARM.edit.id)return;if(rmIn(q.poly,x,y))noms[q.r.n||"otro cuarto"]=1});
  }
  return Object.keys(noms);
}
function armOpen(o){
  o=o||{};
  if(detAct()&&!detIr())return;        // en una hoja de detalle, el ambiente se arma en su nivel
  if(o.edit){if(!edAbre(o.edit))return}
  else{
  if(ARM.edit){ARM.edit=null;ARM.tocado=false;ARM.medidas=0;ARM.ops=[];ARM.pega=null;ARM.tipo="bano";ARM.n="Baño"}
  if(o.from){
    var inf=ambList().filter(function(q){return q.r.id===o.from})[0];
    ARM.pega=null;
    if(inf){
      ARM.pega={id:o.from,lado:"r",al:"ini"};
    }
  }
  if(o.w>0){ARM.w=o.w;ARM.medidas=1}if(o.l>0){ARM.l=o.l;ARM.medidas=1}if(o.n)ARM.n=o.n;
  if(o.from&&ARM.pega)ARM.pega.lado=armMejorLado(o.side);
  if(!ARM.medidas&&!ARM.tocado){var N=medNuevo(ARM_T.filter(function(q){return q[0]===ARM.tipo})[0]);ARM.w=N[0];ARM.l=N[1]}     // los que trae cada estándar
  if(!ARM.tocado||!ARM.ops.length)armDefault();
  if(!o.side)armLadoLibre();
  }
  ARM.sel=-1;
  if(typeof alzLoad==="function")alzLoad();
  closeMenu();var d=$("dlg");if(d){d._room=null;d.hidden=true}
  if(!sdOpen)SDG.stack=[];
  sdGo(armView);
}
/* el lado pedido; si no se pidió, el primero donde cabe entero o, si en ninguno, el de más espacio */
function armMejorLado(pedido){
  var pref={"de arriba":"u",arriba:"u",abajo:"d",izquierda:"l",derecha:"r"},id=ARM.pega.id,best="r",bv=-1;
  if(pedido&&pref[pedido])return pref[pedido];
  ["r","d","l","u"].forEach(function(s){
    ARM.pega={id:id,lado:s,al:"ini"};var P=armPos();if(!P||P.sin)return;
    var v=Math.min(P.w,ARM.w)*Math.min(P.h,ARM.l)+(P.recortado?0:1e3);
    if(v>bv){bv=v;best=s}
  });
  ARM.pega={id:id,lado:best,al:"ini"};
  return best;
}
/* si por ese lado ya no hay espacio, se busca otro; si ningún lado tiene, va suelto */
function armLadoLibre(){
  var q=ARM.pega&&armPos();if(!q||!q.sin)return;
  armMejorLado();q=armPos();if(q&&q.sin)ARM.pega=null;
}
/* la vista previa: el cuarto nuevo, los «+» donde se puede poner algo y los ambientes de al lado */
function armPreview(paint,ancho,P){
  var W=ARM.w,H=ARM.l,T=2*cotaHalf()/S.ppm,m=Math.max(.55,Math.min(W,H)*.22),vx=-m,vy=-m,vw=W+2*m,vh=H+2*m,sv=ambSvg(vx*100,vy*100,vw*100,vh*100,"Vista del ambiente que se arma");
  var u=vw*100/Math.max(280,ancho);                              // cuánto mide un píxel de pantalla
  function g(t,a,kids){return el(kids||sv,t,a)}
  function line(x1,y1,x2,y2,st,w,extra){var a={x1:f1(x1*100),y1:f1(y1*100),x2:f1(x2*100),y2:f1(y2*100),stroke:st,"stroke-width":f1(w),"stroke-linecap":"butt"};if(extra)for(var q in extra)a[q]=extra[q];return el(sv,"line",a)}
  function text(x,y,s,fs,fill,extra){var a={x:f1(x*100),y:f1(y*100),"text-anchor":"middle","dominant-baseline":"central",style:"font:700 "+f1(fs)+"px var(--ui);fill:"+(fill||"#3b4560")};if(extra)for(var q in extra)a[q]=extra[q];return el(sv,"text",a,s)}
  /* el ambiente contiguo, apagado */
  if(P){
    var e=cotaHalf(),enVista=function(q){
      var nb=rmBB(q.poly),x=(nb.x0-P.x0-e)/S.ppm,y=(nb.y0-P.y0-e)/S.ppm,w=(nb.x1-nb.x0)/S.ppm,h=(nb.y1-nb.y0)/S.ppm;
      return x<W+m&&x+w>-m&&y<H+m&&y+h>-m?{x:x,y:y,w:w,h:h}:null;
    };
    ambList().forEach(function(q){
      if(ARM.edit&&q.r.id===ARM.edit.id)return;
      var r=enVista(q),pegado=q.r.id===P.inf.r.id;if(!r)return;
      g("rect",{x:f1((r.x-T/2)*100),y:f1((r.y-T/2)*100),width:f1((r.w+T)*100),height:f1((r.h+T)*100),fill:"#eef0f4",stroke:"#9aa2b4","stroke-width":f1(T*100)});
      var cx=clamp(r.x+r.w/2,-m*.55,W+m*.55),cy=clamp(r.y+r.h/2,-m*.55,H+m*.55),de=ARM.pega.lado;
      if(pegado){if(de==="r")cx=-m*.55;else if(de==="l")cx=W+m*.55;else if(de==="d")cy=-m*.55;else cy=H+m*.55}
      text(cx,cy,q.r.n||"Cuarto",12*u,"#6b7388",pegado&&(de==="r"||de==="l")?{transform:"rotate(-90 "+f1(cx*100)+" "+f1(cy*100)+")"}:null);
    });
  }
  g("rect",{x:f1(-T/2*100),y:f1(-T/2*100),width:f1((W+T)*100),height:f1((H+T)*100),fill:"#fffefb",stroke:INK,"stroke-width":f1(T*100)});
  text(W/2,H/2-.001,lenTextM(W)+" × "+lenTextM(H),13*u,"#1d4ed8");
  /* puntos sobre cada pared: [t a lo largo, hacia adentro] → [x,y] */
  function pt(lado,t,d){return lado==="u"?[t,-T/2+d]:lado==="d"?[t,H+T/2-d]:lado==="l"?[-T/2+d,t]:[W+T/2-d,t]}
  ARM.ops.forEach(function(o,i){
    var s=armSpan(o),a=pt(o.lado,s[0],0),b=pt(o.lado,s[1],0),sel=i===ARM.sel,col=sel?ALZ_C.sel:o.k==="v"||o.k==="f"||o.k==="c"||o.k==="l"||o.k==="m"?ALZ_C.glassS:ALZ_C.doorS;
    line(a[0],a[1],b[0],b[1],"#fffefb",T*100+2);
    if(o.k==="v"||o.k==="f"||o.k==="l"||o.k==="m"){
      [-.28,.28].forEach(function(k){var p=pt(o.lado,s[0],k*T),q=pt(o.lado,s[1],k*T);line(p[0],p[1],q[0],q[1],col,1.6*u)});
      if(o.k==="l"||o.k==="m")for(var j=s[0]+.06;j<s[1]-.06;j+=.14){var ja=pt(o.lado,j,-.28*T),jb=pt(o.lado,j+.08,.28*T);line(ja[0],ja[1],jb[0],jb[1],col,1.2*u);if(o.k==="m"){ja=pt(o.lado,j,.28*T);jb=pt(o.lado,j+.08,-.28*T);line(ja[0],ja[1],jb[0],jb[1],col,1.2*u)}}
    }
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
    var vc=ARM.edit&&!ARM.pega&&ARM.edit.vec[q[0]],tx=text(q[1],q[2],ARM_PARED[q[0]]+(vc?" · "+vc.n:"")+" ▸",11.5*u,"#2547d0",q[0]==="l"||q[0]==="r"?{transform:"rotate(-90 "+f1(q[1]*100)+" "+f1(q[2]*100)+")","data-pared":q[0]}:{"data-pared":q[0]});
    tx.style.cursor="pointer";tx.addEventListener("click",function(){armContiguo(q[0],paint)});
  });
  return sv;
}
function armContiguo(lado,paint){
  var L=ambList().filter(function(q){return!ARM.edit||q.r.id!==ARM.edit.id}),sh=null;
  var bts=L.map(function(q){return mkBtn((q.r.n||"Cuarto")+" · "+ambSize(q).split(" · ")[0],"mini",function(){ARM.pega={id:q.r.id,lado:ARM_OP[lado],al:"ini"};sh.close();paint()})});
  sh=sdSheet("¿Qué ambiente hay al otro lado de «"+ARM_PARED[lado]+"»?",[
    h("div",{class:"armlist"},bts.length?bts:[h("p",{class:"fine",text:"Todavía no hay otro ambiente en el plano."})]),
    ARM.pega?h("div",{class:"sdrow"},[mkBtn(ARM.edit?"Dejarlo donde está":"Ninguno: va suelto","mini",function(){ARM.pega=null;sh.close();paint()})]):null]);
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
    root.appendChild(sdHead(ARM.edit?"Editar «"+ARM.edit.n+"»":"Armar ambiente"));
    var b=h("div",{class:"sdb armb"}),chips=h("div",{class:"sdchips"});
    ARM_T.forEach(function(T){var c=h("button",{type:"button",class:"sdchip"+(T[0]===ARM.tipo?" on":""),text:T[1]});c.addEventListener("click",function(){armTipo(T[0]);paint()});chips.appendChild(c)});
    if(!ARM.edit){b.appendChild(h("div",{class:"sdrow"},[mkBtn("Armar varios de una lista","mini on armlista",lsOpen,"Escribir toda la planta, un renglón por fila de ambientes")]));b.appendChild(chips)}
    function medida(k,v){
      var p=String(v).split(/\s*[x×*]\s*/i),a=parseLen(p[0]),c=p.length>1?parseLen(p[1]):null,w0=ARM.w,l0=ARM.l;
      if(a>0)ARM[k]=Math.round(clamp(a,.6,15)*1000)/1000;
      if(c>0)ARM.l=Math.round(clamp(c,.6,15)*1000)/1000;
      ARM.medidas=1;
      if(ARM.edit){edAjusta("w",w0,ARM.w);edAjusta("l",l0,ARM.l)}else if(!ARM.tocado)armDefault();
      paint();
    }
    var nom=h("input",{type:"text",value:ARM.n,maxlength:"30","aria-label":"Nombre del ambiente"});
    nom.addEventListener("change",function(){ARM.n=nom.value.trim().slice(0,30)});
    nom.addEventListener("keydown",function(e){e.stopPropagation();if(e.key==="Enter"){e.preventDefault();nom.blur()}});
    b.appendChild(h("div",{class:"armrow"},[h("label",{class:"f armn"},["Nombre",nom]),
      armNum("Ancho ("+unAb()+")",ARM.w,function(v){medida("w",v)},"Ancho por dentro"),armNum("Largo ("+unAb()+")",ARM.l,function(v){medida("l",v)},"Largo por dentro")]));
    var P=armPos(),nota=ARM.edit&&!ARM.pega?"":czNota(P);
    b.appendChild(armCon(P,function(){return armPreview(paint,(root.clientWidth||360)-24,P)}));
    if(nota)b.appendChild(h("p",{class:"sdi"+(P.sin||P.recortado?" armwarn":"")+" armcalza",text:nota}));
    if(P&&!ARM.edit){
      var hu=czHueco(ARM.pega);
      if(hu&&(Math.abs(hu.w-P.w)>.05||Math.abs(hu.h-P.h)>.05))b.appendChild(h("div",{class:"sdrow"},[mkBtn("Ocupar todo el hueco ("+lenTextM(hu.w)+" × "+lenTextM(hu.h)+")","mini armhueco",function(){ARM.w=hu.w;ARM.l=hu.h;ARM.medidas=1;if(!ARM.tocado)armDefault();paint()},"Ese espacio ya está cerrado: que el ambiente lo llene")]));
    }
    if(ARM.tipo==="gradas"&&!ARM.edit){
      var gp=grPar(),gl=Math.max(ARM.w,ARM.l),gr=grCalc(pisoAlto(),gl-grDescanso(gl),gp.losa,gp.hmin,gp.z);
      b.appendChild(h("p",{class:"sdi"+(grJuicio(gr).mal?" armwarn":"")+" armgradas",text:gr.n+" contrahuellas de "+grCm(gr.c)+", huellas de "+grCm(gr.h)+" · "+grJuicio(gr).t+". Arriba deja un vano de "+lenTextM(gr.vano)+"."}));
    }
    b.appendChild(mkSeg("Tocando un + se pone",[["d","Puerta"],["v","Ventana"],["l","Celosía"],["m","Malla"],["c","Corrediza"],["h","Hueco"]],ARM.kind,function(v){ARM.kind=v;ARM.sel=-1;paint()},"armseg"));
    var o=ARM.ops[ARM.sel];
    if(o){
      var s=armCon(P,function(){return armSpan(o)}),hz=o.lado==="u"||o.lado==="d",al=o.al>0?o.al:WIN_AL[o.k],an=o.an!=null?o.an:WIN_AN[o.k];
      var caja=h("div",{class:"armsel"},[h("b",{text:ARM_KN[o.k]+" · pared "+ARM_PARED[o.lado].toLowerCase()})]);
      var fil=h("div",{class:"armrow"},[
        armNum("Ancho",s[1]-s[0],function(v){var n=parseLen(v);if(n>0){o.w=clamp(n,.2,armLargo(o.lado));ARM.tocado=true}paint()},"Ancho de la abertura"),
        armNum("Alto",al,function(v){var n=parseLen(v);if(n>0){o.al=clamp(n,.1,4);ARM.tocado=true}paint()},"Alto de la abertura"),
        winHasSill(o.k)?armNum("Antepecho",an,function(v){var n=parseLen(v);if(n>=0){o.an=clamp(n,0,3);ARM.tocado=true}paint()},"Del piso al borde de abajo"):null,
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
    var pg=h("div",{class:"armpega"});
    if(ARM.edit)edBloque(pg,paint);
    else if(P){
      var lado=ARM.pega.lado,hz2=lado==="u"||lado==="d";
      pg.appendChild(h("p",{class:"sdi",text:"Contiguo a «"+(P.inf.r.n||"Cuarto")+"», por su lado "+{u:"de arriba",d:"de abajo",l:"izquierdo",r:"derecho"}[lado]+"."}));
      pg.appendChild(mkSeg("Va",[["u","Arriba"],["d","Abajo"],["l","Izquierda"],["r","Derecha"]],lado,function(v){ARM.pega.lado=v;paint()},"armlado"));
      pg.appendChild(mkSeg("Alineado",[["ini",hz2?"Izquierda":"Arriba"],["med","Centro"],["fin",hz2?"Derecha":"Abajo"]],ARM.pega.al,function(v){ARM.pega.al=v;paint()}));
      pg.appendChild(h("div",{class:"sdrow"},[mkBtn("Cambiar","mini",function(){armContiguo(ARM_OP[ARM.pega.lado],paint)},"Elegir otro ambiente contiguo"),mkBtn("Va suelto","mini",function(){ARM.pega=null;paint()},"No pegarlo a ningún ambiente")]));
      var ch=armChoca(P);
      if(ch.length)pg.appendChild(h("p",{class:"sdi armwarn",text:"Ojo: así se monta con «"+ch[0]+"». Prueba otro lado u otra alineación."}));
    }else if(ambList().length){
      pg.appendChild(h("p",{class:"fine",text:"Va suelto. Para pegarlo arriba, abajo o a un lado de otro ambiente, elige cuál:"}));
      pg.appendChild(h("div",{class:"ambdir"},ambList().map(function(q){return mkBtn(q.r.n||"Cuarto","mini",function(){armOpen({from:q.r.id})},"Pegar el ambiente nuevo a «"+(q.r.n||"Cuarto")+"»")})));
    }
    b.appendChild(pg);
    if(!ARM.edit)b.appendChild(h("div",{class:"sdrow"},[mkTog("Con muebles, luz, interruptor y tomas",ARM.muebles,function(){ARM.muebles=!ARM.muebles;paint()},"Poner además lo básico de ese tipo de ambiente")]));
    b.appendChild(h("div",{class:"dbfoot"},[ARM.edit?mkBtn("Guardar cambios","on big",edGuardar,"Aplicar los cambios a este ambiente"):mkBtn("Poner en el plano","on big",armPoner,"Dibujar este ambiente en el plano")]));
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
/* las puertas y ventanas del armador sobre las paredes del rectángulo P (por los ejes) */
function armAberturas(P){
  var e=cotaHalf(),ppm=S.ppm,X0=P.x0,Y0=P.y0,X1=P.x1,Y1=P.y1,saltadas=0;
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
    if(a.an!=null&&a.an>=0&&winHasSill(a.k))winSetAn(v,a.an);
    if(a.k==="d"){
      var adentro={u:[0,1],d:[0,-1],l:[1,0],r:[-1,0]}[k],haciaN=g.nx*adentro[0]+g.ny*adentro[1]>0;
      if(haciaN===(a.abre==="out"))v.sd=-1;
      var derecho=(hz?g.ux:g.uy)>0,hg=(a.bis==="max")===derecho?1:0;
      if(hg)v.hg=1;
    }
    if(a.keep){for(var q2 in a.keep)if(!(q2 in v)&&!/^(k|sd|hg|al|an)$/.test(q2))v[q2]=a.keep[q2];v.id=a.keep.id}
    S.wins.push(v);
  });
  return{saltadas:saltadas};
}
function armBuild(P){
  var e=cotaHalf(),ppm=S.ppm,W=ARM.w,H=ARM.l,X0=P.x0,Y0=P.y0,X1=P.x1,Y1=P.y1;
  var lados={u:[[X0,Y0],[X1,Y0]],r:[[X1,Y0],[X1,Y1]],d:[[X1,Y1],[X0,Y1]],l:[[X0,Y1],[X0,Y0]]},compartido={},nueva=0,saltadas=0;
  ["u","r","d","l"].forEach(function(k){
    var p=lados[k][0],q=lados[k][1],C=armCubierto(p,q);
    compartido[k]=C.hay.length>0;
    C.falta.forEach(function(f){if(addWall(p[0]+C.ux*f[0],p[1]+C.uy*f[0],p[0]+C.ux*f[1],p[1]+C.uy*f[1]))nueva++});
  });
  var ab=armAberturas(P);saltadas=ab.saltadas;
  normWins();
  /* las dos medidas van por fuera, del lado que no está pegado a nada */
  var dy=!compartido.u?Y0-26:!compartido.d?Y1+26:null,dx=!compartido.l?X0-26:!compartido.r?X1+26:null;
  if(dy!=null)S.dims.push({id:newId("d"),x1:r1(X0+e),y1:r1(dy),x2:r1(X1-e),y2:r1(dy),s:lenTextM(W),sz:16,lb:dy>Y1?"d":undefined});
  if(dx!=null)S.dims.push({id:newId("d"),x1:r1(dx),y1:r1(Y0+e),x2:r1(dx),y2:r1(Y1-e),s:lenTextM(H),sz:16,lb:dx>X1?"r":undefined});
  var n=(ARM.n||"Cuarto").trim().slice(0,28),usados={},k2=2,nm=n;
  rooms().forEach(function(r){usados[r.n]=1});
  while(usados[nm])nm=n+" "+(k2++);
  var rm={id:newId("r"),n:nm,x:r1((X0+X1)/2),y:r1((Y0+Y1)/2)};
  if(ARM_AFUERA[ARM.tipo])rm.ex=true;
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
  (ARM_PONE[ARM.tipo]||[]).map(function(it){   // los sillones, del tamaño del estándar
    if(it.t!=="sofa")return it;var p=MED_MUE[it.w>1.7?"sofa":"sofa2"][medI()];return{t:it.t,w:p[0],d:p[1],f:it.f}
  }).forEach(function(it){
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
    var mm=MED_MUE["m-mesa_comedor"][medI()];
    S.objs.push({id:newId("o"),t:"mesa",x:r1(R.rc.x0+R.W*ppm/2),y:r1(R.rc.y0+R.H*ppm/2),w:r1(Math.min(mm[0],R.W-1.2)*ppm),h:r1(Math.min(mm[1],R.H-1.2)*ppm)});
  }
  return put;
}
/* un mueble de la lista puesto solo (contra una pared o al medio, sin tapar puertas) */
function armAuto(inf,t,nombre){
  var r=ambPonerAuto(inf,t);
  if(!r.ok){S.objs.splice(S.objs.indexOf(r.o),1);return null}     // si no cabe, no se pone
  if(nombre)r.o.n=nombre;
  return r.o;
}
function armPieza(t,x,y,w,h,rot){
  var o={id:newId("o"),t:t,x:r1(x),y:r1(y),w:r1(w),h:r1(h)};
  rot=((rot%360)+360)%360;if(rot>180)rot-=360;if(rot)o.rot=rot;
  if(!S.objs)S.objs=[];S.objs.push(o);return o;
}
/* una mesa al medio con sus sillas, de dos en dos a lo largo */
function armMesa(cx,cy,largoM,anchoM,acostada){
  var ppm=S.ppm,L=largoM*ppm,A=anchoM*ppm,s=.45*ppm,d=.5*ppm,met=.12*ppm,i;
  armPieza("mesa",cx,cy,acostada?L:A,acostada?A:L,0);
  for(i=-1;i<=1;i+=2){
    var p=i*L/4;
    if(acostada){armPieza("silla",cx+p,cy-A/2-d/2+met,s,d,0);armPieza("silla",cx+p,cy+A/2+d/2-met,s,d,180)}
    else{armPieza("silla",cx-A/2-d/2+met,cy+p,s,d,-90);armPieza("silla",cx+A/2+d/2-met,cy+p,s,d,90)}
  }
}
/* el loft (un solo cuarto para vivir o rentar): dormir al fondo dejando paso al balcón, estar en medio y libre al frente
   para entrar al baño y a la cocineta; devuelve null si el cuarto no da para acomodarlo así */
function armLoft(W,H){
  if(!(H>=W&&H>=5.2&&W>=3))return null;
  var cama=W>=3.2?"cama":"camas",ancho=cama==="cama"?1.6:1;
  return{yb:.55,cama:cama,ancho:ancho,largo:cama==="cama"?2:1.9,sy:H-1.85,esc:(1.75+H-2.65)/2,cabeEsc:H-2.65-1.75>=.9};
}
/* lo de cada ambiente nuevo */
function armMueblesMas(R,inf){
  var t=ARM.tipo,ppm=S.ppm,rc=R.rc,W=R.W,H=R.H,cx=rc.x0+W*ppm/2,cy=rc.y0+H*ppm/2,vert=H>=W,o,d,p;
  if(!S.objs)S.objs=[];
  if(t==="gradas"){
    /* las gradas dejan el descanso junto a la entrada; si el cuarto es ancho, van contra un lado y lo demás queda libre */
    var L=vert?H:W,A=vert?W:H,desc=grDescanso(L),lg=(L-desc)*ppm,an=Math.min(A,1.2)*ppm-2,lado=A>1.3,q=ARM.sube,gp=grPar();
    var ref=lado?grAbajo(rc):null;          // encima de las gradas del nivel de abajo; si no hay, contra el fondo (o a la derecha)
    /* sin dirección, sube como las de abajo; si sube al revés, va en la otra mitad (la escalera da la vuelta) */
    var dr=ref&&ref.v===vert?(vert?(ref.fl?"arriba":"abajo"):(ref.fl?"izquierda":"derecha")):null,
        di=(vert?/^(arriba|abajo)$/:/^(izquierda|derecha)$/).test(q)?q:null,otra=!!(dr&&di&&di!==dr);
    if(!di)di=dr;
    if(vert){
      var x=!lado?cx:ref?clamp(otra?rc.x0+rc.x1-ref.x:ref.x,rc.x0+an/2+1,rc.x0+W*ppm-an/2-1):rc.x0+W*ppm-an/2-1,abajo=di==="abajo";
      o=armPieza("gra",x,abajo?rc.y0+desc*ppm+lg/2:rc.y0+lg/2,lg,an,90);if(!abajo)o.fl=1;
    }else{
      var y=!lado?cy:ref?clamp(otra?rc.y0+rc.y1-ref.y:ref.y,rc.y0+an/2+1,rc.y0+H*ppm-an/2-1):rc.y0+an/2+1,izq=di==="izquierda";
      o=armPieza("gra",izq?rc.x0+lg/2:rc.x0+desc*ppm+lg/2,y,lg,an,0);if(izq)o.fl=1;
    }
    o.n="Sube";o.ns=clamp(grCalc(pisoAlto(),lg/ppm,gp.losa,gp.hmin,gp.z).huellas,2,60);
    return true;
  }
  if(t==="cochera"){
    var lc=Math.min(4.4,(vert?H:W)-.2),ac=Math.min(1.75,(vert?W:H)-.2);
    if(lc>1.5&&ac>.8)armPieza("carro",cx,cy,lc*ppm,ac*ppm,vert?90:0);
    if((vert?W:H)-ac>1.2)armAuto(inf,"bici");
    return true;
  }
  if(t==="estudio"){
    d=armAuto(inf,"escr");
    if(d){p=obMap(d)(0,d.h/2+.18*ppm);armPieza("sillaof",p[0],p[1],.6*ppm,.6*ppm,(d.rot||0)+180)}
    armAuto(inf,"librero");return true;
  }
  if(t==="salacom"){
    var ancho=W>=H,e=medI(),ms=[[1.2,.75],[1.4,.85],[1.8,.95]][e],sw=MED_MUE.sofa[e][0]*ppm,sh=MED_MUE.sofa[e][1]*ppm,tw=MED_MUE.muetv[e][0]*ppm,th=MED_MUE.muetv[e][1]*ppm;
    armMesa(ancho?rc.x0+W*ppm*.75:cx,ancho?cy:rc.y0+H*ppm*.75,ms[0],ms[1],!ancho);
    if(ancho&&H>=2.4&&W>=3.8){                // el sofá atrás y la tele enfrente, en la mitad izquierda
      var x=rc.x0+Math.max(sw/2+.1*ppm,W*ppm*.27);
      armPieza("sofa",x,rc.y0+sh/2+1,sw,sh,0);armPieza("muetv",x,rc.y0+H*ppm-th/2-1,tw,th,180);
    }else if(!ancho&&W>=2.8&&H>=4){           // igual, pero de lado, en la mitad de arriba
      var y=rc.y0+Math.max(sw/2+.1*ppm,H*ppm*.27);
      armPieza("sofa",rc.x0+sh/2+1,y,sw,sh,-90);armPieza("muetv",rc.x0+W*ppm-th/2-1,y,tw,th,90);
    }else{armAuto(inf,"sofa");armAuto(inf,"muetv")}
    return true;
  }
  if(t==="porche"){armAuto(inf,"bancaj");armAuto(inf,"planta");return true}
  if(t==="terraza"){armAuto(inf,"mesajar");armAuto(inf,"jardinera");armAuto(inf,"jardinera");return true}
  if(t==="patio"){armAuto(inf,"tende");armAuto(inf,"pila");armAuto(inf,"jardinera");return true}
  if(t==="vestidor"){armAuto(inf,"arm");armAuto(inf,"arm");armAuto(inf,"espejo");return true}
  if(t==="bodega"){armAuto(inf,"librero","Estante");armAuto(inf,"librero","Estante");return true}
  if(t==="cocina"&&/cocineta/i.test(inf.r.n||"")&&W>=1.5&&H>=1.9&&!R.ab.some(function(a){return a.lado==="l"||(a.lado==="d"&&a.k!=="v"&&a.from<.85)})){
    armPieza("ref",rc.x0+.325*ppm+1,rc.y0+.36*ppm,.65*ppm,.65*ppm,-90);
    armPieza("est",rc.x0+.3*ppm+1,rc.y0+1.05*ppm,.6*ppm,.6*ppm,-90);
    armPieza("fre",rc.x0+.45*ppm,rc.y0+(H-.275)*ppm-1,.8*ppm,.55*ppm,180);
    return true;
  }
  if(t==="local"){armAuto(inf,"mostrador");armAuto(inf,"vitrina");armAuto(inf,"librero","Estante");return true}
  if(t==="loft"){
    var q=armLoft(W,H),X=rc.x0,Y=rc.y0,der=rc.x0+W*ppm;
    if(!q){["cama","mesanoc","arm","sofa2","muetv"].forEach(function(k){armAuto(inf,k)});return true}
    var P=function(k,x,y,w,h,rot){return armPieza(k,x,y,w*ppm,h*ppm,rot)};
    P(q.cama,X+q.largo/2*ppm+1,Y+(q.yb+q.ancho/2)*ppm,q.ancho,q.largo,-90);
    P("mesanoc",X+.2*ppm+1,Y+(q.yb+q.ancho+.25)*ppm,.45,.4,-90);
    P("arm",der-.3*ppm-1,Y+(q.yb+.6)*ppm,1.2,.6,90);
    P("sofa2",X+.425*ppm+1,Y+q.sy*ppm,1.4,.85,-90);
    P("muetv",der-.225*ppm-1,Y+q.sy*ppm,1.6,.45,90);
    if(W>=3.2)P("mesacen",X+1.5*ppm,Y+q.sy*ppm,1,.55,90);
    if(q.cabeEsc){P("escr",der-.275*ppm-1,Y+q.esc*ppm,.9,.55,90);P("silla",der-.75*ppm,Y+q.esc*ppm,.45,.5,-90)}
    P("minisplit",X+.11*ppm+1,Y+(q.yb+q.ancho/2)*ppm,.9,.22,-90);
    P("planta",X+.3*ppm,Y+.28*ppm,.4,.4,0);
    return true;
  }
  return false;
}
/* a lo largo de una pared, el punto más cercano a c que no caiga en una puerta o ventana */
function armLibre(R,lado,c){
  var L=lado==="u"||lado==="d"?R.W:R.H;
  R.ab.forEach(function(a){
    if(a.lado!==lado||c<a.from-.05||c>a.from+a.w+.05)return;
    var antes=a.from-.12,despues=a.from+a.w+.12;
    c=antes>=.08&&(c-antes<=despues-c||despues>L-.08)?antes:Math.min(L-.08,despues);
  });
  return c;
}
function armElec(R,inf){
  var rc=R.rc,ppm=S.ppm,W=R.W,H=R.H;
  function XY(x,y){return[r1(rc.x0+x*ppm),r1(rc.y0+y*ppm)]}
  function wp(side,c){var g=.06;return side==="u"?XY(c,g):side==="d"?XY(c,H-g):side==="l"?XY(g,c):XY(W-g,c)}
  function add(t,q){return addSym(t,q[0],q[1])}
  var tp=ARM.tipo,luz=add("luz",XY(W/2,H/2)),o=R.door,sp=dbSwPos(R);
  if(tp==="gradas"||tp==="pasillo"){
    /* gradas y pasillos largos: un interruptor de 3 vías en cada punta (NEC 210.70 A.2); desde 3 m el pasillo lleva una toma (210.52 H) */
    var v=H>=W,largo=v?H:W,s1=v?"l":"u",s2=v?"r":"d",dos=tp==="gradas"||largo>=2.5,t3=dos?"sw3":"sw";
    rvEnlaza(add(t3,wp(s1,armLibre(R,s1,v?largo-.15:.15))),[luz]);
    if(dos)rvEnlaza(add(t3,wp(s1,armLibre(R,s1,v?.15:largo-.15))),[luz]);
    if(tp==="pasillo"&&largo>=3)add("t120",wp(s2,armLibre(R,s2,largo/2)));
    return;
  }
  if(tp==="loft"){
    var q=armLoft(W,H);
    if(q){
      /* dos luces (donde se duerme y donde se está) con un interruptor doble en la entrada; aire, televisión y tomas donde se usan */
      var p1=XY(W/2,q.yb+q.ancho/2),otra=add("luz",XY(W/2,q.sy)),s2=add("sw2",o&&o.lado==="d"?wp(sp.side,sp.c):wp("d",armLibre(R,"d",W*.55)));
      luz.x=p1[0];luz.y=p1[1];
      rvEnlaza(s2,[luz,otra]);
      add("t120",wp("l",armLibre(R,"l",q.yb+q.ancho+.25)));add("ac",wp("l",armLibre(R,"l",q.yb+.15)));
      add("tv",wp("r",armLibre(R,"r",q.sy-.4)));add("t120",wp("r",armLibre(R,"r",q.sy+.4)));
      if(q.cabeEsc)add("t120",wp("r",armLibre(R,"r",q.esc)));
      add("t120",wp("u",armLibre(R,"u",.45)));add("t120",wp("d",armLibre(R,"d",1.35)));add("t120",wp("u",armLibre(R,"u",W-.45)));add("t120",wp("l",armLibre(R,"l",Math.min(H-.6,q.yb+q.ancho+2.5))));
      return;
    }
  }
  if(tp==="cocina"&&/cocineta/i.test(inf&&inf.r.n||"")){
    /* la cocineta es la entrada: luz afuera (NEC 210.70 A) si la puerta de verdad da afuera; tomas en el mesón y en la refri */
    var pu=R.ab.filter(function(a){return a.door&&a.lado==="d"})[0],luces=[luz],g=2*cotaHalf();
    if(pu&&!ambList().some(function(z){return rmIn(z.poly,rc.x0+(pu.from+pu.w/2)*ppm,rc.y1+g+.3*ppm)}))luces.push(addSym("apl",r1(rc.x0+(pu.from-.15)*ppm),r1(rc.y1+g+.12*ppm)));
    rvEnlaza(add(luces.length>1?"sw2":"sw",wp(sp.side,sp.c)),luces);
    add("gfci",wp("l",armLibre(R,"l",.36)));add("gfci",wp("l",armLibre(R,"l",1.55)));add("gfci",wp("r",armLibre(R,"r",H/2)));
    if(pu)add("tab",wp("r",armLibre(R,"r",.5)));          // cada vivienda con su tablero junto a la entrada
    return;
  }
  if(tp==="corredor"){      // interruptor junto a la puerta de afuera y un toma protegido (GFCI)
    var pf=R.ab.filter(function(a){return a.door&&a.lado==="d"})[0];
    rvEnlaza(add("sw",wp("d",armLibre(R,"d",pf?Math.max(.1,pf.from-.15):.3))),[luz]);
    add("gfci",wp("u",armLibre(R,"u",Math.max(.3,W-.4))));return;
  }
  if(ARM_AFUERA[tp])rvEnlaza(add("sw",wp("l",armLibre(R,"l",Math.max(.1,H-.25)))),[luz]);
  else rvEnlaza(add("sw",wp(sp.side,sp.c)),[luz]);
  if(tp==="vestidor")return;
  /* dos tomas en dos paredes distintas, lejos de las puertas; donde hay agua, afuera y en la cochera van protegidas (GFCI) */
  var libres=["u","r","l","d"].filter(function(s){return!R.ab.some(function(a){return a.door&&a.lado===s})}),t=/^(cocina|lavan|cochera|porche|terraza|patio)$/.test(tp)?"gfci":"t120";
  libres.slice(0,tp==="bodega"||ARM_AFUERA[tp]?1:2).forEach(function(s){var L2=s==="u"||s==="d"?W:H;add(t,wp(s,L2*.3))});
}
/* lo básico del ambiente id según su tipo (ARM.tipo): muebles, luz, interruptor y tomas; devuelve un aviso si algo no cupo */
function armAmueblar(id){
  var inf=ambList().filter(function(q){return q.r.id===id})[0],R=inf&&dbRoom(inf),sin="";
  if(!R)return sin;
  if(ARM.tipo==="bano"||ARM.tipo==="dorm"){
    DIS.kind=ARM.tipo==="bano"?"bano":"dorm";DIS.elec=true;DIS.duch="90";DIS.cama=medId()==="ampl"?"queen":"mat";DIS.lavs=1;DIS.closet=true;
    var list=dbSolve(R);
    if(!list.length){if(DIS.kind==="bano")DIS.duch="80";else DIS.cama="ind";list=dbSolve(R)}
    if(!list.length&&DIS.kind==="bano"){DIS.duch="no";list=dbSolve(R)}
    if(list.length)dbPut(R,list[0].p);else sin=" (los muebles no cupieron)";
  }else if(ARM.tipo!=="otro"){if(!armMueblesMas(R,inf))armMuebles(R);armElec(R,inf)}
  return sin;
}
function armPoner(){
  if(!(ARM.w>=.6&&ARM.l>=.6)){toast("Escribe el ancho y el largo");return}
  var e=cotaHalf(),ppm=S.ppm,P=armPos();
  if(P&&P.sin){toast(czNota(P));return}
  var R0=armCon(P,function(){return mcRoomOps(ARM.w,ARM.l,armAb(),e)});
  if(R0.msg){toast(R0.msg);return}
  var TW=ARM.w*ppm+2*e,TH=ARM.l*ppm+2*e,nota=czNota(P),hj;
  if(P){                                            // pegado a otro: si se sale, la hoja crece (y el dibujo se corre si hace falta)
    hj=hjPonCaber(P);
    if(!hj){toast(HJ_NO);return}
    if(hj.dx||hj.dy){P=armPos();nota=czNota(P)}
  }else{                                            // suelto: en un hueco de la hoja y, si ya no hay, al lado de lo dibujado
    var q=mcHueco(TW,TH);
    if(!q){toast(HJ_NO);return}
    hj=q.hj;
    P={x0:r1(q.x0),y0:r1(q.y0),x1:r1(q.x0+TW),y1:r1(q.y0+TH)};
  }
  showTab("plan");
  var ende=ARM.pega?endZona(P):0;
  if(ende){P=armPos();nota=czNota(P)}
  if(P.sin){toast(nota);return}
  var B=armCon(P,function(){return armBuild(P)}),id=B.rm.id,sin="";
  if(ARM.pega){czLimpia(P);ende+=endZona(P)}
  if(ARM.muebles)sin=armAmueblar(id);
  commit();render();
  var nm=B.rm.n;
  ARM.pega={id:id,lado:ARM.pega?ARM.pega.lado:"r",al:"ini"};ARM.tocado=false;ARM.medidas=0;ARM.n="";
  var T=ARM_T.filter(function(q){return q[0]===ARM.tipo})[0];ARM.n=T[1];
  var sig=armPos();if(sig&&(sig.sin||sig.recortado))ARM.pega.lado=armMejorLado();   // para el siguiente, un lado donde sí quepa
  armLadoLibre();verSiFuera(P.x0,P.y0,P.x1,P.y1);
  armDefault();
  AMB.id=id;AMB.tab="planta";
  SDG.stack=[];sdGo(ambView);
  toast("«"+nm+"» listo"+(nota&&P.recortado?" · "+nota.replace(/\.$/,""):nota?" · quedó de "+lenTextM(P.w)+" × "+lenTextM(P.h)+" para calzar":"")+(ende?" · enderecé "+ende+(ende===1?" pared":" paredes"):"")+sin+(B.saltadas?". Una abertura ya estaba en la pared compartida y no se repitió":"")+hjDicho(hj),"Deshacer",function(){undo();if(AMB.paint)AMB.paint()});
}
