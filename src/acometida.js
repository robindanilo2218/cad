/* ================= ACOMETIDA: del transformador de la calle al medidor y del medidor al tablero =================
   Lo único que se guarda: S.par.ad (metros del transformador, o del poste, al medidor) y S.par.am ("al" si el cable es de aluminio; sin eso, cobre).
   El medidor es el símbolo «Medidor» del plano: de donde lo pongas sale el tramo hasta cada tablero (por los ejes, más la diferencia de altura y,
   si están en otro nivel, la altura del techo por cada piso). Todo lo demás se calcula:
   - Cable: el más fino que aguanta la pastilla principal (NEC 310.16, columna de 75 °C) y no pasa del 2 % de caída de tensión en todo el tramo.
   - Tubo: PVC cédula 40 del medidor al tablero, hasta el 40 % de relleno con dos fases, neutro y tierra del mismo calibre.
   - Caída total: la de la acometida más la del circuito, hasta la toma más lejana; lo recomendado es no pasar del 5 %.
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
  var v=m.v.i===q.v.i?Math.abs(m.h-q.h):(P.H+.25)*Math.abs(m.v.i-q.v.i);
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
  if(!A.hasMet&&!ad)return A;
  var I=out.dem/240,tot=out.va>0?out.va:1,k=al?2:1;
  orden.forEach(function(id){
    var Q=pans[id],v=null,s=null,m=null,L=0,best=1e18;
    views.forEach(function(w){if(w.i===Q.h)v=w});
    if(v)v.syms.forEach(function(t){if(t.id===Q.id)s=t});
    if(s&&A.hasMet){
      var q={v:v,x:s.x/v.ppm,y:s.y/v.ppm,h:symAltura(s)};
      mets.forEach(function(mm){var d=acoTramo(mm,q,P);if(d<best){best=d;m=mm}});
      L=best;
    }
    A.per.push({pid:id,ref:Q.ref,h:Q.h,Lb:L,Ib:I*Q.va/tot,met:m,vdB:0,vd:0});
  });
  if(!A.per.length)return A;
  /* caída (%) del tablero que más pierde con ese calibre */
  function drop(cab){
    var r=acoRow(cab)[k],w=0;
    A.per.forEach(function(q){var d=2*r/1000*(ad*I+q.Lb*q.Ib)/240*100;if(d>w)w=d});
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
  A.per.forEach(function(q){q.vdB=2*r/1000*q.Lb*q.Ib/240*100;q.vd=A.vdA+q.vdB;if(q.vd>A.vd)A.vd=q.vd});
  if(pick!==first&&!A.fail)A.msgs.push("Por la distancia el cable sube de "+acoNom(ACO_CAL[first][0])+" a "+acoNom(cab)+": con "+acoNom(ACO_CAL[first][0])+" la caída sería "+calcDec(drop(ACO_CAL[first][0]),1)+" %.");
  if(A.fail){A.lv=2;A.bad.push("Ni con "+acoNom(cab)+" baja del "+ACO_MAXVD+" % (queda en "+calcDec(A.vd,1)+" %). Acerca el medidor al transformador o pide a la distribuidora un poste más cerca.")}
  if(!ad)A.msgs.push("Escribe la distancia del transformador (o del poste) al medidor para sumar el tramo de la calle.");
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
      if(!A.worst||c.vdTot>A.worst.v+1e-9)A.worst={v:c.vdTot,name:c.name,acom:q.vd,cir:c.vdp};
      if(c.vdTot>ACO_TOTVD+1e-9){
        c.msgs.push("Con la acometida la caída total llega al "+calcDec(c.vdTot,1)+" % y pasa del "+ACO_TOTVD+" %: sube el cable del circuito o el de la acometida.");
        if(c.lv<1){c.lv=1;c.st="mucha caída total";out.malos++}
      }
    });
  });
}
function acoFar(A){var f=A.per[0];A.per.forEach(function(q){if(q.Lb>f.Lb)f=q});return f}
/* los textos de la acometida (los usan la pantalla de Cargas y el PDF) */
function acoLines(A){
  var L=[];
  if(!A||!A.ok)return L;
  var far=acoFar(A),cab=acoNom(A.cab)+" de "+A.mat+" ("+A.amp+" A)";
  if(A.partial)L.push("Medidor → tablero"+(A.per.length>1?" (el más lejano)":"")+": "+acoM(far.Lb)+" m · cable "+cab+" · tubo "+A.dia+" · caída "+calcDec(far.vdB,1)+" %.");
  else L.push("Acometida: "+acoM(A.ad+far.Lb)+" m ("+acoM(A.ad)+" m del transformador al medidor"+(A.hasMet?" + "+acoM(far.Lb)+" m del medidor al tablero":", sin medidor en el plano")+") · cable "+cab+" · caída "+calcDec(A.vd,1)+" % (lo recomendado es no pasar del "+ACO_MAXVD+" %)"+(A.hasMet?" · tubo "+A.dia+" del medidor al tablero":"")+".");
  if(A.worst)L.push("Caída total hasta la toma más lejana ("+A.worst.name+"): acometida "+calcDec(A.worst.acom,1)+" % + circuito "+calcDec(A.worst.cir,1)+" % = "+calcDec(A.worst.v,1)+" % (lo recomendado es no pasar del "+ACO_TOTVD+" %).");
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
  if(!A.hasMet){
    host.appendChild(h("div",{class:"note",text:"No hay medidor en el plano: se cuenta junto al tablero. Ponlo donde va el medidor principal y se suma el tramo hasta el tablero."}));
    host.appendChild(mkBtn("Poner el medidor en el plano","mini",acoPonMedidor,"Ir al plano con el medidor listo para ponerlo"));
  }
  acoLines(A).forEach(function(t){host.appendChild(h("div",{class:"note",text:t}))});
  (A.msgs||[]).forEach(function(t){host.appendChild(h("div",{class:"note",text:t}))});
  (A.bad||[]).forEach(function(t){host.appendChild(h("div",{class:"note cmal",text:t}))});
  host.appendChild(h("div",{class:"gap"}));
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
  A.per.forEach(function(q){Lb+=q.Lb});
  var hilo=A.al?"de aluminio":"THHN de cobre",nm=acoNom(A.cab);
  if(Lb>.05){
    out.push({k:acoKey("acoc",A),q:"~"+up10(3*Lb*mar)+" m",d:"Cable "+hilo+" "+nm+" del medidor al tablero (dos fases y neutro)",r:"~"+recM(Lb)+" m × 3 hilos + "+mt+" %"});
    out.push({k:"acotubo-"+A.ti,q:"~"+Math.ceil(Lb*mar/3),d:"Tubo conduit PVC "+A.dia+" x 3 m (del medidor al tablero)",r:"~"+recM(Lb)+" m + "+mt+" %"});
  }
  if(!A.partial)out.push({k:acoKey("acot",A),q:"~"+up10(3*A.ad*mar)+" m",d:"Cable "+(A.al?"de aluminio":"de cobre")+" "+nm+" del transformador al medidor (dos fases y neutro)",r:"~"+recM(A.ad)+" m × 3 hilos + "+mt+" %. La distribuidora suele poner este tramo: confírmalo con ella."});
  return out;
}
