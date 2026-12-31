/* ================= ACOMETIDA: del transformador de la calle al medidor y del medidor al tablero =================
   Lo único que se guarda: S.par.ad (metros del transformador, o del poste, al medidor) y S.par.am ("al" si el cable es de aluminio; sin eso, cobre).
   El medidor es el símbolo «Medidor» del plano: de donde lo pongas sale el tramo hasta cada tablero (por los ejes, más la diferencia de altura y,
   si están en otro nivel, la altura del techo por cada piso). Todo lo demás se calcula:
   - Cable: el más fino que aguanta la pastilla principal (NEC 310.16, columna de 75 °C) y no pasa del 2 % de caída de tensión en todo el tramo.
   - Tubo: PVC cédula 40 del medidor al tablero, hasta el 40 % de relleno con dos fases, neutro y tierra del mismo calibre.
   - Caída total: la de la acometida más la del circuito, hasta la toma más lejana; lo recomendado es no pasar del 5 %.
   - Granja: un tablero marcado «edificio aparte» (S.syms[].gr; su distancia al medidor, gd, en metros) lleva su propio alimentador de 4 hilos desde el
     medidor, con el calibre que aguanta la demanda de su edificio (tabla 220.102) y no pasa del 2 % de caída; el cable del servicio aguanta la
     casa más la granja (tabla 220.103). Sin gd, la distancia sale del plano (si el tablero está en la hoja del medidor).
   Son cálculos de referencia: la distribuidora y quien firma el diseño confirman la acometida. */
/* calibre, Ω/km cobre, Ω/km aluminio, A cobre, A aluminio, pulg² de un conductor THHN (NEC cap. 9 tablas 5 y 8) */
var ACO_CAL=[
  ["6",1.611,2.651,65,50,.0507],["4",1.010,1.667,85,65,.0824],["3",.804,1.322,100,75,.0973],["2",.636,1.047,115,90,.1158],["1",.505,.830,130,100,.1562],
  ["1/0",.400,.659,150,120,.1855],["2/0",.317,.522,175,135,.2223],["3/0",.251,.413,200,155,.2679],["4/0",.199,.328,230,180,.3237],
  ["250",.169,.278,255,205,.3970],["300",.141,.232,285,230,.4608],["350",.120,.198,310,250,.5242],["400",.105,.174,335,270,.5863],["500",.0846,.139,380,310,.7073]
];
var ACO_TUBOS=CAL_TUBOS.map(function(q){return[q[0],q[1]]}).concat([["2½\"",1.878],["3\"",2.907],["3½\"",3.895],["4\"",5.022]]);
var ACO_MAXVD=2,ACO_TOTVD=5;   // % de caída que se recomienda no pasar: la de la acometida y la total hasta la toma más lejana

function acoNom(n){return n.indexOf("/")<0&&n.length>=3?n+" kcmil":"#"+n}
function acoAl(){return!!(S.par&&S.par.am==="al")}
function acoRow(cab){for(var i=0;i<ACO_CAL.length;i++)if(ACO_CAL[i][0]===cab)return ACO_CAL[i];return ACO_CAL[0]}
function acoTuboIdx(cab,nc){
  var a=acoRow(cab)[5]*(nc||4),i;
  for(i=0;i<ACO_TUBOS.length;i++)if(a<=ACO_TUBOS[i][1]+1e-9)return i;
  return ACO_TUBOS.length-1;
}
function acoM(x){return calcDec(x,x<10?1:0)}

/* metros del medidor al tablero: por los ejes, más la diferencia de altura; en otro nivel, el techo por cada piso */
function acoTramo(m,q,P){
  var v=m.v.i===q.v.i?Math.abs(m.h-q.h):(P.H+.25)*Math.abs(nivPos(m.v.i)-nivPos(q.v.i));
  return Math.abs(m.x-q.x)+Math.abs(m.y-q.y)+v;
}
/* out: lo que ya salió de calcCompute (demanda, pastilla principal); pans/orden: los tableros con sus circuitos */
function acoCompute(out,views,refs,pans,orden){
  var p=S.par||{},ad=p.ad>0?Number(p.ad):0,al=acoAl(),P=recPar(),mets=[];
  var A={ok:false,ad:ad,al:al,mat:al?"aluminio":"cobre",hasMet:false,partial:!ad,per:[],msgs:[],bad:[],lv:0,worst:null,fail:false};
  views.forEach(function(v){v.syms.forEach(function(s){
    if(s.on!==0&&s.t==="med")mets.push({id:s.id,ref:refs[s.id]||"",v:v,x:s.x/v.ppm,y:s.y/v.ppm,h:symAltura(s)});
  })});
  A.hasMet=mets.length>0;
  var farm=!!out.gr;
  if(!A.hasMet&&!ad&&!farm)return A;
  var I=out.dem/240,tot=out.casaVA>0?out.casaVA:1,Ic=(out.demCasa||0)/240,k=al?2:1,fo={};
  if(out.gr)out.gr.list.forEach(function(q){fo[q.pid]=q});
  orden.forEach(function(id){
    var Q=pans[id],v=null,s=null,m=null,L=0,best=1e18,F=fo[id]||null,gd=0;
    views.forEach(function(w){if(w.i===Q.h)v=w});
    if(v)v.syms.forEach(function(t){if(t.id===Q.id)s=t});
    gd=s&&s.gd>0?Number(s.gd):0;
    if(gd>0)L=gd;                                   // la distancia que escribiste vale más que la del dibujo
    else if(s&&A.hasMet){
      var q={v:v,x:s.x/v.ppm,y:s.y/v.ppm,h:symAltura(s)};
      mets.forEach(function(mm){var d=acoTramo(mm,q,P);if(d<best){best=d;m=mm}});
      L=best;
    }
    var nom=hojaCount()>1&&hojaViews()[Q.h]?hojaViews()[Q.h].n:Q.ref;
    A.per.push({pid:id,ref:Q.ref,nom:nom,h:Q.h,Lb:L,Ib:F?F.dem:Ic*Q.va/tot,farm:!!F,gd:gd,todo:F?F.todo:0,total:F?F.total:0,imax:F?F.imax:0,met:m,vdB:0,vd:0});
  });
  if(!A.per.length)return A;
  /* caída (%) del tablero que más pierde con ese calibre */
  function drop(cab){
    var r=acoRow(cab)[k],w=0;
    A.per.forEach(function(q){var d=2*r/1000*(ad*I+(q.farm?0:q.Lb*q.Ib))/240*100;if(d>w)w=d});
    return w;
  }
  var need=out.main,first=-1,pick=-1,i,amp;
  for(i=0;i<ACO_CAL.length;i++){
    amp=ACO_CAL[i][al?4:3];
    if(first<0&&amp>=need-1e-9)first=i;
    if(amp>=need-1e-9&&drop(ACO_CAL[i][0])<=ACO_MAXVD+1e-9){pick=i;break}
  }
  A.fail=pick<0;
  if(A.fail)pick=ACO_CAL.length-1;
  if(first<0)first=ACO_CAL.length-1;
  var cab=ACO_CAL[pick][0],r=ACO_CAL[pick][k];
  A.cab=cab;A.amp=ACO_CAL[pick][al?4:3];A.I=I;A.main=need;
  A.ti=acoTuboIdx(cab,4);A.dia=ACO_TUBOS[A.ti][0];
  A.vdA=2*r/1000*ad*I/240*100;
  A.vd=0;
  A.per.forEach(function(q){
    if(q.farm){
      /* el alimentador de un edificio aparte: su propio calibre, el más fino que aguanta su demanda y no pasa del 2 % de caída en su tramo */
      var pk=-1,fi;
      for(fi=0;fi<ACO_CAL.length;fi++){
        if(ACO_CAL[fi][al?4:3]>=q.Ib-1e-9&&2*ACO_CAL[fi][k]/1000*q.Lb*q.Ib/240*100<=ACO_MAXVD+1e-9){pk=fi;break}
      }
      q.fail=pk<0;if(pk<0)pk=ACO_CAL.length-1;
      q.cab=ACO_CAL[pk][0];q.amp=ACO_CAL[pk][al?4:3];q.vdB=2*ACO_CAL[pk][k]/1000*q.Lb*q.Ib/240*100;
      q.ti=acoTuboIdx(q.cab,4);q.dia=ACO_TUBOS[q.ti][0];q.brk=motStd(q.Ib);q.egc=motEgc(q.brk);
      if(q.fail){A.lv=2;A.bad.push("El alimentador de la granja «"+q.nom+"» no baja del "+ACO_MAXVD+" % ni con "+acoNom(q.cab)+" (queda en "+calcDec(q.vdB,1)+" %). Acerca el medidor o pon un punto de distribución más cerca.")}
      if(!(q.Lb>0))A.msgs.push("Escribe la distancia del medidor al tablero de la granja «"+q.nom+"» (marca el tablero como edificio aparte y pon los metros).");
    }else q.vdB=2*r/1000*q.Lb*q.Ib/240*100;
    q.vd=A.vdA+q.vdB;if(!q.farm&&q.vd>A.vd)A.vd=q.vd;   // A.vd: la caída hasta el tablero más lejano de la casa (la de cada granja va aparte)
  });
  if(!A.per.some(function(q){return!q.farm}))A.vd=A.vdA;
  if(pick!==first&&!A.fail)A.msgs.push("Por la distancia el cable sube de "+acoNom(ACO_CAL[first][0])+" a "+acoNom(cab)+": con "+acoNom(ACO_CAL[first][0])+" la caída sería "+calcDec(drop(ACO_CAL[first][0]),1)+" %.");
  if(A.fail){A.lv=2;A.bad.push("Ni con "+acoNom(cab)+" baja del "+ACO_MAXVD+" % (queda en "+calcDec(A.vd,1)+" %). Acerca el medidor al transformador o pide a la distribuidora un poste más cerca.")}
  if(!ad)A.msgs.push("Escribe la distancia del transformador (o del poste) al medidor para sumar el tramo de la calle.");
  if(out.gr){A.gr=out.gr;A.Ic=Ic}
  A.ok=true;
  return A;
}
/* a cada circuito se le suma la caída de la acometida de su tablero */
function acoTotales(out){
  var A=out.aco;
  if(!A||!A.ok||A.partial)return;
  var by={};A.per.forEach(function(q){by[q.pid]=q});
  out.panels.forEach(function(P){
    var q=by[P.id];if(!q)return;
    P.list.forEach(function(c){
      c.vdTot=q.vd+c.vdp;
      if(!A.worst||c.vdTot>A.worst.v+1e-9)A.worst={v:c.vdTot,name:c.name,acom:q.vd,cir:c.vdp,farm:!!q.farm};
      if(c.vdTot>ACO_TOTVD+1e-9){
        c.msgs.push("Con la acometida"+(q.farm?" y el alimentador de la granja":"")+" la caída total llega al "+calcDec(c.vdTot,1)+" % y pasa del "+ACO_TOTVD+" %: sube el cable del circuito o el de la acometida"+(q.farm?" o el del alimentador":"")+".");
        if(c.lv<1){c.lv=1;c.st="mucha caída total";out.malos++}
      }
    });
  });
}
function acoFar(A){
  var l=A.per.filter(function(q){return!q.farm});if(!l.length)l=A.per;
  var f=l[0];l.forEach(function(q){if(q.Lb>f.Lb)f=q});return f;
}
/* los textos de la acometida (los usan la pantalla de Cargas y el PDF) */
function acoLines(A){
  var L=[];
  if(!A||!A.ok)return L;
  var far=acoFar(A),cab=acoNom(A.cab)+" de "+A.mat+" ("+A.amp+" A)";
  if(A.partial)L.push("Medidor → tablero"+(A.per.length>1?" (el más lejano)":"")+": "+acoM(far.Lb)+" m · cable "+cab+" · tubo "+A.dia+" · caída "+calcDec(far.vdB,1)+" %.");
  else L.push("Acometida: "+acoM(A.ad+far.Lb)+" m ("+acoM(A.ad)+" m del transformador al medidor"+(A.hasMet?" + "+acoM(far.Lb)+" m del medidor al tablero":", sin medidor en el plano")+") · cable "+cab+" · caída "+calcDec(A.vd,1)+" % (lo recomendado es no pasar del "+ACO_MAXVD+" %)"+(A.hasMet?" · tubo "+A.dia+" del medidor al tablero":"")+".");
  A.per.forEach(function(q){
    if(!q.farm)return;
    L.push("Granja «"+q.nom+"»: "+(q.Lb>0?acoM(q.Lb)+" m desde el medidor":"sin distancia")+" · demanda "+calcDec(q.Ib,0)+" A por la tabla 220.102 ("+calcDec(q.todo,0)+" A si todo corre a la vez) · alimentador de 4 hilos "+acoNom(q.cab)+" de "+A.mat+" ("+q.amp+" A) con tierra #"+q.egc+" · pastilla de "+q.brk+" A · tubo "+q.dia+" · caída "+calcDec(q.vdB,1)+" % (lo recomendado es no pasar del "+ACO_MAXVD+" %) · con la acometida "+calcDec(q.vd,1)+" %.");
  });
  if(A.gr)L.push("Servicio: casa "+calcDec(A.Ic,0)+" A + granja "+calcDec(A.gr.dem,0)+" A (tabla 220.103: el edificio mayor al 100 %, el segundo al 75 %, el tercero al 65 %, los demás al 50 %) = "+calcDec(A.I,0)+" A.");
  if(A.worst)L.push("Caída total hasta la toma más lejana ("+A.worst.name+"): acometida"+(A.worst.farm?" y alimentador de la granja":"")+" "+calcDec(A.worst.acom,1)+" % + circuito "+calcDec(A.worst.cir,1)+" % = "+calcDec(A.worst.v,1)+" % (lo recomendado es no pasar del "+ACO_TOTVD+" %).");
  return L;
}
function acoPonMedidor(){$("tabPlan").click();setTool("med")}

/* ---------- en la pestaña «Cargas» ---------- */
function acoCard(host,C){
  var A=C.aco||{ok:false,hasMet:false,msgs:[],bad:[]};
  host.appendChild(h("div",{class:"hd",text:"Acometida y medidor"}));
  var inp=h("input",{type:"text",inputmode:"decimal","aria-label":"Distancia del transformador al medidor en metros"});
  inp.value=S.par.ad>0?String(S.par.ad):"";
  inp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();inp.blur()}});
  inp.addEventListener("change",function(){
    var v=parseNum(inp.value);
    if(String(inp.value).trim()===""||v===0){delete S.par.ad;commit();return}
    if(v==null||!(v>0)||v>5000){toast("Escribe los metros del transformador al medidor, de 1 a 5000.");inp.value=S.par.ad>0?String(S.par.ad):"";return}
    S.par.ad=Math.round(v*100)/100;commit();
  });
  host.appendChild(h("div",{class:"avr"},[h("span",{class:"cvn",text:"Transformador → medidor"}),inp,h("span",{class:"cvu",text:"m"})]));
  var mt=h("div",{class:"acts l",role:"group","aria-label":"Material del cable de la acometida"});
  mt.appendChild(h("small",{class:"fine avl",text:"Cable:"}));
  [["Cobre",false],["Aluminio",true]].forEach(function(o){
    mt.appendChild(mkBtn(o[0],"mini"+(acoAl()===o[1]?" on":""),function(){if(o[1])S.par.am="al";else delete S.par.am;commit()},"Cable de "+o[0].toLowerCase()));
  });
  host.appendChild(mt);
  (A.per||[]).forEach(function(q){if(q.farm)host.appendChild(acoFarmRow(q))});
  if(C.panels&&C.panels.length>1){
    var gb=h("div",{class:"acts l",role:"group","aria-label":"Tableros que son un edificio aparte"});
    gb.appendChild(h("small",{class:"fine avl",text:"Edificio aparte (granja):"}));
    C.panels.forEach(function(P){
      var on=!!(A.per||[]).filter(function(q){return q.pid===P.id&&q.farm}).length;
      gb.appendChild(mkBtn(P.ref,"mini"+(on?" on":""),function(){motSetGr(P.id,P.h,!on)},"Tablero "+P.ref+(on?": quitar la marca de edificio aparte":": marcar como edificio aparte, con su propio alimentador desde el medidor")));
    });
    host.appendChild(gb);
  }
  if(!A.hasMet){
    host.appendChild(h("div",{class:"note",text:"No hay medidor en el plano: se cuenta junto al tablero. Ponlo donde va el medidor principal y se suma el tramo hasta el tablero."}));
    host.appendChild(mkBtn("Poner el medidor en el plano","mini",acoPonMedidor,"Ir al plano con el medidor listo para ponerlo"));
  }
  acoLines(A).forEach(function(t){host.appendChild(h("div",{class:"note",text:t}))});
  (A.msgs||[]).forEach(function(t){host.appendChild(h("div",{class:"note",text:t}))});
  (A.bad||[]).forEach(function(t){host.appendChild(h("div",{class:"note cmal",text:t}))});
  host.appendChild(h("div",{class:"gap"}));
}
/* la distancia del medidor al tablero de un edificio aparte */
function acoFarmRow(q){
  var inp=h("input",{type:"text",inputmode:"decimal","aria-label":"Distancia del medidor al tablero "+q.ref+" en metros","data-pid":q.pid});
  inp.value=q.gd>0?String(q.gd):"";if(!(q.gd>0)&&q.Lb>0)inp.placeholder=acoM(q.Lb);
  inp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();inp.blur()}});
  inp.addEventListener("change",function(){if(!motSetGd(q.pid,q.h,inp.value))inp.value=q.gd>0?String(q.gd):""});
  return h("div",{class:"avr"},[h("span",{class:"cvn",text:"Medidor → "+q.ref+" (granja)"}),inp,h("span",{class:"cvu",text:"m"})]);
}
/* en la barra del medidor: el mismo dato, a mano */
function acoInspField(box){
  var inp=h("input",{type:"text",inputmode:"decimal",class:"num","aria-label":"Distancia del transformador al medidor en metros"});
  inp.value=S.par.ad>0?String(S.par.ad):"";inp._last=inp.value;
  inp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();inp.blur()}});
  inp.addEventListener("change",function(){
    var v=parseNum(inp.value);
    if(String(inp.value).trim()===""||v===0){delete S.par.ad;commit();return}
    if(v==null||!(v>0)||v>5000){toast("Escribe los metros del transformador al medidor, de 1 a 5000.");inp.value=inp._last;return}
    S.par.ad=Math.round(v*100)/100;commit();
  });
  box.appendChild(h("label",{class:"f"},["Transformador (m)",inp]));
}

/* ---------- en la Lista de materiales: sección «Acometida» ---------- */
function acoKey(pre,A){return pre+"-"+A.cab.replace("/","_")+"-"+(A.al?"al":"cu")}
function acoBom(mar){
  var C=calcResult(),A=C&&C.ok?C.aco:null,out=[],Lb=0,mt=S.par.mar;
  if(!A||!A.ok)return out;
  A.per.forEach(function(q){if(!q.farm)Lb+=q.Lb});
  var hilo=A.al?"de aluminio":"THHN de cobre",nm=acoNom(A.cab);
  if(Lb>.05){
    out.push({k:acoKey("acoc",A),q:"~"+up10(3*Lb*mar)+" m",d:"Cable "+hilo+" "+nm+" del medidor al tablero (dos fases y neutro)",r:"~"+recM(Lb)+" m × 3 hilos + "+mt+" %"});
    out.push({k:"acotubo-"+A.ti,q:"~"+Math.ceil(Lb*mar/tuboL()-1e-9),d:"Tubo conduit PVC "+A.dia+" x "+tuboLTxt()+" m (del medidor al tablero)",r:"~"+recM(Lb)+" m + "+mt+" %"});
  }
  if(!A.partial)out.push({k:acoKey("acot",A),q:"~"+up10(3*A.ad*mar)+" m",d:"Cable "+(A.al?"de aluminio":"de cobre")+" "+nm+" del transformador al medidor (dos fases y neutro)",r:"~"+recM(A.ad)+" m × 3 hilos + "+mt+" %. La distribuidora suele poner este tramo: confírmalo con ella."});
  /* el alimentador de cada edificio aparte (granja): dos fases, neutro y una tierra aparte, en tubo enterrado */
  A.per.forEach(function(q){
    if(!q.farm||!(q.Lb>0))return;
    var id=q.pid,cn=acoNom(q.cab),L=q.Lb,rz="~"+recM(L)+" m + "+mt+" %";
    out.push({k:"gfc-"+id+"-"+q.cab.replace("/","_"),q:"~"+up10(3*L*mar)+" m",d:"Cable "+hilo+" "+cn+" del medidor al tablero de la granja «"+q.nom+"» (dos fases y neutro)",r:rz.replace("m +","m × 3 hilos +")});
    out.push({k:"gft-"+id+"-"+q.egc,q:"~"+up10(L*mar)+" m",d:"Cable de cobre #"+q.egc+" para la tierra de equipos de la granja «"+q.nom+"» (va con las fases)",r:rz});
    out.push({k:"gfd-"+id+"-"+q.ti,q:"~"+Math.ceil(L*mar/tuboL()-1e-9),d:"Tubo conduit PVC "+q.dia+" x "+tuboLTxt()+" m, enterrado al menos 45 cm (granja «"+q.nom+"»)",r:rz});
    out.push({k:"gfs-"+id,q:"1",d:"Desconectador principal de "+motSw(q.Ib)+" A a la vista del tablero de la granja «"+q.nom+"»",r:"pastilla de "+q.brk+" A (NEC 225.31)"});
    out.push({k:"gfe-"+id,q:"1",d:"Varilla de cobre 5/8\" x 8' con conector, para la tierra propia del edificio de la granja «"+q.nom+"»",r:"NEC 250.32: el neutro no se une a la tierra en ese edificio"});
  });
  return out;
}
