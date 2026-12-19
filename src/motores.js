/* ================= MOTORES Y GRANJA: motores monofásicos y trifásicos (con convertidor de fases), edificios aparte y normas =================
   Cada motor es un símbolo (mot1, mot3, masa, moli, pica, mezc) y lleva sus datos en la pieza:
     mh potencia en hp · mf fases (1 o 3) · mv volts (115 o 230, solo monofásicos) · mc convertidor de fases ("vfd" variador, "rot" rotativo,
     "est" estático) · mi corriente de entrada de la placa del convertidor, en A (opcional).
   Lo que se calcula (NEC, Art. 430 y 455; son cálculos de referencia: el diseño final lo confirma quien lo firma):
   - Corriente del motor: tablas 430.248 (monofásicos) y 430.250 (trifásicos), no la de la placa (430.6(A)(1)).
   - Cable al motor: 125 % de esa corriente (430.22). Pastilla: hasta 250 % (430.52, tiempo inverso; si no cae en un tamaño, el siguiente).
     Sobrecarga: hasta 125 % (430.32). Desconectador a la vista del motor: mínimo 115 % (430.102 y 430.110).
   - Un motor trifásico en la red monofásica de 120/240 V va con un convertidor de fases. De la red, el cable aguanta el 125 % de la corriente de
     entrada del convertidor (455.6; 430.122 si es variador) y la pastilla no pasa del 125 % de esa entrada (455.7). Sin la placa del convertidor,
     la entrada se calcula: 1.73 × la corriente trifásica × 1.15 (variador), 1.10 (rotativo) o 1.25 (estático).
   - Varios motores en un circuito (si los juntas a mano): 125 % del mayor más los demás (430.24) y la pastilla del mayor más los demás (430.62).
   - Granja: un tablero marcado «edificio aparte» se alimenta desde el medidor con su propio alimentador de 4 hilos. Su demanda sale de la
     tabla 220.102 (en el NEC 2026, 120.102) y la del servicio común, de la 220.103 (120.103): ver acometida.js. */
var MOT_T1=[[.25,5.8,2.9],[.33,7.2,3.6],[.5,9.8,4.9],[.75,13.8,6.9],[1,16,8],[1.5,20,10],[2,24,12],[3,34,17],[5,56,28],[7.5,80,40],[10,100,50]];   // hp, A a 115 V, A a 230 V
var MOT_T3=[[.5,2.2],[.75,3.2],[1,4.2],[1.5,6],[2,6.8],[3,9.6],[5,15.2],[7.5,22],[10,28],[15,42],[20,54]];                                           // hp, A a 230 V
/* lo que trae cada tipo la primera vez que se pone */
var MOT_TIPOS={mot1:{hp:1,f:1,c:""},mot3:{hp:3,f:3,c:"vfd"},masa:{hp:2,f:3,c:"vfd"},moli:{hp:5,f:3,c:"rot"},pica:{hp:3,f:1,c:""},mezc:{hp:3,f:3,c:"vfd"}};
/* convertidores: nombre corto, factor de pérdidas sobre 1.73 × I trifásica, nombre largo */
var MOT_CONV={vfd:["variador",1.15,"Variador de frecuencia (entrada monofásica 240 V, salida trifásica)"],rot:["convertidor rotativo",1.10,"Convertidor de fase rotativo"],est:["convertidor estático",1.25,"Convertidor de fase estático"]};
var MOT_ALIM=[["1-230","1 fase 230 V"],["1-115","1 fase 115 V"],["vfd","3 fases · variador"],["rot","3 fases · rotativo"],["est","3 fases · estático"]];
/* tamaños de pastilla normales (NEC 240.6(A)) y de desconectador */
var MOT_STD=[15,20,25,30,35,40,45,50,60,70,80,90,100,110,125,150,175,200,225,250,300,350,400,450,500,600];
var MOT_SW=[30,60,100,200,400,600];
/* calibre, A (cobre THHN, NEC 310.16: columna de 60 °C hasta #1, que es lo que vale para los bornes de circuitos de 100 A o menos (110.14(C)), y de 75 °C
   de 1/0 para arriba), Ω por km, pulg² THHN */
var MOT_CAL=[["14",15,10.3,.0097],["12",20,6.5,.0133],["10",30,4.07,.0211],["8",40,2.55,.0366],["6",55,1.611,.0507],["4",70,1.01,.0824],["3",85,.804,.0973],["2",95,.636,.1158],
  ["1",110,.505,.1562],["1/0",150,.4,.1855],["2/0",175,.317,.2223],["3/0",200,.251,.2679],["4/0",230,.199,.3237]];
var CAL_ALL=MOT_CAL.map(function(q){return q[0]});
/* tierra de equipos según la pastilla (NEC tabla 250.122, cobre) */
var MOT_EGC=[[15,"14"],[20,"12"],[60,"10"],[100,"8"],[200,"6"],[300,"4"],[400,"3"],[500,"2"],[600,"1"],[800,"1/0"]];
MOT_CAL.forEach(function(q){
  if(CAL_OHM[q[0]]==null)CAL_OHM[q[0]]=q[2];
  if(CAL_AREA[q[0]]==null)CAL_AREA[q[0]]=q[3];
});
CAL_MAIN.push(300,350,400);
MOT_STD.forEach(function(n){
  if(REC_BRK[String(n)]==null)REC_BRK[String(n)]=n+" A";
  if(REC_BRK["2p"+n]==null)REC_BRK["2p"+n]="2 polos "+n+" A";
});

function motIs(t){return!!(SYMX[t]&&SYMX[t].mot)}
/* al abrir un plano: lo que no sea válido en los datos de un motor o de un tablero se quita */
function motClean(s){
  if(!motIs(s.t)){delete s.mh;delete s.mf;delete s.mv;delete s.mc;delete s.mi}
  else{
    if(s.mf!==1&&s.mf!==3)delete s.mf;
    if(typeof s.mh!=="number"||!(s.mh>0))delete s.mh;
    if(s.mv!==115&&s.mv!==230)delete s.mv;
    if(!MOT_CONV[s.mc])delete s.mc;
    if(!(typeof s.mi==="number"&&s.mi>0&&s.mi<=1000))delete s.mi;else s.mi=Math.round(s.mi*10)/10;
    if(s.mh!==undefined)s.mh=motHpFix(s.mh,s.mf===1?1:(s.mf===3?3:(MOT_TIPOS[s.t]||MOT_TIPOS.mot1).f));
  }
  if(s.t!=="tab"){delete s.gr;delete s.gd}
  else{
    if(s.gr)s.gr=1;else delete s.gr;
    if(typeof s.gd==="number"&&s.gd>0&&s.gd<=5000)s.gd=Math.round(s.gd*100)/100;else delete s.gd;
  }
}
function motHpTxt(hp){return hp===.25?"¼":hp===.33?"⅓":hp===.5?"½":hp===.75?"¾":hp===1.5?"1½":hp===7.5?"7½":String(hp)}
function motStd(a){for(var i=0;i<MOT_STD.length;i++)if(MOT_STD[i]>=a-1e-9)return MOT_STD[i];return MOT_STD[MOT_STD.length-1]}
function motSw(a){for(var i=0;i<MOT_SW.length;i++)if(MOT_SW[i]>=a-1e-9)return MOT_SW[i];return MOT_SW[MOT_SW.length-1]}
function motEgc(a){for(var i=0;i<MOT_EGC.length;i++)if(MOT_EGC[i][0]>=a-1e-9)return MOT_EGC[i][1];return MOT_EGC[MOT_EGC.length-1][1]}
/* el calibre más fino (desde #12) que aguanta esos amperes */
function motCal(a){
  for(var i=1;i<MOT_CAL.length;i++)if(MOT_CAL[i][1]>=a-1e-9)return{cab:MOT_CAL[i][0],amp:MOT_CAL[i][1],fail:false};
  var u=MOT_CAL[MOT_CAL.length-1];return{cab:u[0],amp:u[1],fail:true};
}
function motAmp(cab){for(var i=0;i<MOT_CAL.length;i++)if(MOT_CAL[i][0]===cab)return MOT_CAL[i][1];return 0}
/* el hp que sí está en la tabla de esas fases: el mismo, o el más grande que no pase de ahí */
function motHpFix(hp,f){
  var T=f===1?MOT_T1:MOT_T3,b=T[0][0],i;
  for(i=0;i<T.length;i++){if(T[i][0]===hp)return hp;if(T[i][0]<=hp)b=T[i][0]}
  return b;
}
/* los datos del motor de una pieza, con lo que trae su tipo si no se tocó */
function motOf(s){
  var d=MOT_TIPOS[s.t]||MOT_TIPOS.mot1,f=(s.mf===1||s.mf===3)?s.mf:d.f;
  var hp=motHpFix(typeof s.mh==="number"?s.mh:d.hp,f);
  return{t:s.t,hp:hp,f:f,v:f===3?230:(s.mv===115?115:230),c:f===3?(MOT_CONV[s.mc]?s.mc:(d.c||"vfd")):"",i:(typeof s.mi==="number"&&s.mi>0&&s.mi<=1000)?s.mi:0};
}
function motFla(m){
  var T=m.f===1?MOT_T1:MOT_T3,i;
  for(i=0;i<T.length;i++)if(T[i][0]===m.hp)return m.f===1?(m.v===115?T[i][1]:T[i][2]):T[i][1];
  return 0;
}
/* todo lo del NEC para un motor */
function motCirc(s){
  var m=motOf(s),fla=motFla(m),r={m:m,hp:m.hp,f:m.f,v:m.v,c:m.c,fla:fla,vl:(m.f===1&&m.v===115)?120:240,est:false};
  if(m.f===3){
    r.est=!(m.i>0);
    r.iin=m.i>0?m.i:Math.round(1.73*MOT_CONV[m.c][1]*fla*10)/10;     // lo que toma el convertidor de la red monofásica
    r.cond=1.25*r.iin;r.bmax=1.25*r.iin;                              // 455.6 y 430.122 · 455.7(A)
    var cm=motCal(1.25*fla);r.cabM=cm.cab;r.ampM=cm.amp;r.condM=1.25*fla;   // del convertidor al motor (430.22)
  }else{
    r.iin=fla;r.cond=1.25*fla;r.bmax=2.5*fla;                         // 430.22 · 430.52
  }
  r.bn=motStd(r.bmax);r.brk=(r.vl===120?"":"2p")+r.bn;
  var cg=motCal(r.cond);r.cab=cg.cab;r.amp=cg.amp;r.fail=cg.fail;
  r.ol=1.25*fla;                                                      // 430.32(A)(1)
  r.disc=1.15*r.iin;r.sw=motSw(r.disc);                               // 430.110 · 455.8(C)
  r.va=r.iin*r.vl;
  return r;
}
/* varios motores en un mismo circuito (a mano): 125 % del mayor más los demás (430.24); pastilla del mayor más los demás (430.62) */
function motGrupo(ss){
  var rs=ss.map(motCirc),big=0,rest=0;
  rs.forEach(function(r,j){if(r.iin>rs[big].iin)big=j});
  rs.forEach(function(r,j){if(j!==big)rest+=r.iin});
  var L=rs[big],g={list:rs,n:rs.length,big:L,iin:L.iin+rest,cond:1.25*L.iin+rest,bmax:L.bmax+rest,va:0,vl:rs.some(function(r){return r.vl===240})?240:120};
  rs.forEach(function(r){g.va+=r.va});
  g.bn=motStd(g.bmax);g.brk=(g.vl===120?"":"2p")+g.bn;
  var cg=motCal(g.cond);g.cab=cg.cab;g.amp=cg.amp;g.fail=cg.fail;
  return g;
}
function motFmt(x){return calcDec(x,x<10?1:0)}
/* los renglones de cada motor para la tarjeta del circuito y el PDF */
function motLineas(g){
  var L=[];
  g.list.forEach(function(r){
    var m=r.m,hp=motHpTxt(m.hp)+" hp";
    if(m.f===1){
      L.push(hp+" monofásico "+m.v+" V: "+motFmt(r.fla)+" A de la tabla 430.248 · cable ≥ 125 % = "+motFmt(r.cond)+" A (#"+r.cab+") · pastilla hasta 250 % = "+r.bn+" A (430.52) · sobrecarga hasta "+motFmt(r.ol)+" A · desconectador a la vista de "+r.sw+" A (≥ "+motFmt(r.disc)+" A).");
    }else{
      L.push(hp+" trifásico 230 V con "+MOT_CONV[m.c][0]+": "+motFmt(r.fla)+" A de la tabla 430.250 · entrada del convertidor "+(r.est?"≈ ":"")+motFmt(r.iin)+" A"+(r.est?" (estimada: usa la de su placa)":" (de su placa)")+" · cable de entrada ≥ 125 % = "+motFmt(r.cond)+" A (#"+r.cab+") · pastilla hasta 125 % = "+r.bn+" A (455.7).");
      L.push("Del "+MOT_CONV[m.c][0]+" al motor: #"+r.cabM+" (≥ "+motFmt(r.condM)+" A, 3 fases y tierra) · "+(m.c==="vfd"?"ajusta la sobrecarga del variador a ≤ "+motFmt(r.ol)+" A":"sobrecarga hasta "+motFmt(r.ol)+" A")+" · desconectador de "+r.sw+" A (≥ "+motFmt(r.disc)+" A, 455.8)."+(m.c==="est"?" El estático suele dar cerca de ⅔ de la potencia del motor: úsalo en cargas livianas.":""));
    }
  });
  if(g.n>1)L.push("Son "+g.n+" motores en un circuito: cable al 125 % del mayor más los demás (430.24) y pastilla del mayor más los demás (430.62).");
  return L;
}
/* una frase para la barra de la pieza */
function motResumen(o){
  var r=motCirc(o);
  return motHpTxt(r.hp)+" hp · "+motFmt(r.iin)+" A · #"+r.cab+" · "+REC_BRK[r.brk];
}
/* el letrero de abajo del símbolo en el plano: «3 hp +VFD» */
function motDecor(g,s,cx,cy,op){
  var m=motOf(s),t=motHpTxt(m.hp)+" hp"+(m.c?" +"+({vfd:"VFD",rot:"rot.",est:"est."})[m.c]:(m.v===115?" 115 V":""));
  tx(g,cx,cy+28,t,{size:9.5,fill:RED,op:op==null?.9:op*.9,anchor:"middle",jit:.3});
}

/* ---------- granja: demanda por edificio (tabla 220.102) y del servicio común (tabla 220.103) ---------- */
/* total: A a 240 V de todo el edificio; imax: A del motor mayor. 100 % de lo que corre a la vez (no menos del 125 % del motor mayor ni de los primeros
   60 A), 50 % de los siguientes 60 A de lo demás y 25 % del resto. */
function motTabla102(total,imax){
  var row1=Math.max(1.25*imax,Math.min(total,60)),rest=Math.max(0,total-row1);
  return{row1:row1,rest:rest,dem:row1+.5*Math.min(60,rest)+.25*Math.max(0,rest-60)};
}
/* varios edificios en un servicio: el mayor al 100 %, el segundo al 75 %, el tercero al 65 % y los demás al 50 % */
function motTabla103(list){
  var a=list.slice().sort(function(x,y){return y-x}),F=[1,.75,.65],t=0;
  a.forEach(function(x,i){t+=x*(i<3?F[i]:.5)});
  return t;
}
/* los tableros marcados «edificio aparte»: lo que pide cada uno y lo que pide la granja al servicio (pans/orden vienen de calcCompute) */
function motGranja(pans,orden,by){
  var lista=[],vaC=0,vaG=0;
  orden.forEach(function(k){
    var P=pans[k],s=by[P.id];
    if(!(s&&s.gr)){vaC+=P.va;return}
    var tot=P.va/240,im=0;
    P.list.forEach(function(c){c.ids.forEach(function(id){var q=by[id];if(q&&q.on!==0&&motIs(q.t)){var r=motCirc(q);if(r.iin>im)im=r.iin}})});
    var t=motTabla102(tot,im);
    lista.push({pid:P.id,ref:P.ref,h:P.h,total:tot,imax:im,row1:t.row1,dem:t.dem,todo:tot+.25*im});
    vaG+=P.va;
  });
  return{list:lista,casaVA:vaC,farmVA:vaG,dem:lista.length?motTabla103(lista.map(function(q){return q.dem})):0};
}

/* ---------- en la barra de la pieza ---------- */
function motAlimDe(m){return m.f===3?m.c:(m.v===115?"1-115":"1-230")}
function motSetAlim(c,k){
  if(k==="1-230"||k==="1-115"){c.mf=1;c.mv=k==="1-115"?115:230;delete c.mc;delete c.mi}
  else if(MOT_CONV[k]){c.mf=3;c.mc=k;delete c.mv}
  if(typeof c.mh==="number")c.mh=motHpFix(c.mh,c.mf);
}
function motInspFields(box,o){
  var m=motOf(o),sel=h("select",{"aria-label":"Potencia del motor en hp",class:"tipo"});
  (m.f===1?MOT_T1:MOT_T3).forEach(function(q){var op=h("option",{value:String(q[0]),text:motHpTxt(q[0])+" hp"});if(q[0]===m.hp)op.selected=true;sel.appendChild(op)});
  sel.addEventListener("change",function(){var c=selObj();if(c){c.mh=parseFloat(sel.value);commit()}});
  box.appendChild(sel);
  var fs=h("select",{"aria-label":"Alimentación del motor: fases, volts y convertidor",class:"tipo"});
  MOT_ALIM.forEach(function(a){var op=h("option",{value:a[0],text:a[1]});if(a[0]===motAlimDe(m))op.selected=true;fs.appendChild(op)});
  fs.addEventListener("change",function(){var c=selObj();if(c){motSetAlim(c,fs.value);commit()}});
  box.appendChild(fs);
  if(m.f===3){
    var r=motCirc(o),inp=h("input",{type:"text",inputmode:"decimal",class:"num","aria-label":"Corriente de entrada de la placa del convertidor, en amperes",placeholder:motFmt(1.73*MOT_CONV[m.c][1]*r.fla)});
    inp.value=m.i>0?String(m.i):"";inp._last=inp.value;
    inp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();inp.blur()}});
    inp.addEventListener("change",function(){
      var v=parseNum(inp.value),c=selObj();if(!c)return;
      if(String(inp.value).trim()===""||v===0){delete c.mi;commit();return}
      if(v==null||!(v>0)||v>1000){toast("Escribe los amperes de entrada de la placa del convertidor, de 1 a 1000.");inp.value=inp._last;return}
      c.mi=Math.round(v*10)/10;commit();
    });
    box.appendChild(h("label",{class:"f"},["Entrada (A)",inp]));
  }
}
/* tablero: edificio aparte (granja, bodega, corral) y su distancia al medidor */
function motNum(v){var n=parseNum(v);return(n==null||!(n>0))?null:Math.round(n*100)/100}
function tabInspFields(box,o){
  tabFitBlock(box,o);
  box.appendChild(mkBtn(o.gr?"Edificio aparte ✓":"Edificio aparte",o.gr?"on":"",function(){var c=selObj();if(!c)return;if(c.gr)delete c.gr;else c.gr=1;commit()},"Tablero de un edificio aparte (granja, bodega, corral) con su propio alimentador desde el medidor"));
  if(!o.gr)return;
  var inp=h("input",{type:"text",inputmode:"decimal",class:"num","aria-label":"Distancia del medidor a este tablero en metros"});
  inp.value=o.gd>0?String(o.gd):"";inp._last=inp.value;
  inp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();inp.blur()}});
  inp.addEventListener("change",function(){
    var c=selObj();if(!c)return;
    if(String(inp.value).trim()===""||parseNum(inp.value)===0){delete c.gd;commit();return}
    var v=motNum(inp.value);
    if(v==null||v>5000){toast("Escribe los metros del medidor a este tablero, de 1 a 5000.");inp.value=inp._last;return}
    c.gd=v;commit();
  });
  box.appendChild(h("label",{class:"f"},["Desde el medidor (m)",inp]));
}
/* el mismo dato desde la pestaña Cargas: la pieza puede estar en otra hoja */
function motSetGd(pid,hi,txt){
  var v=hojaViews()[hi],s=null;
  if(v)v.syms.forEach(function(q){if(q.id===pid)s=q});
  if(!s)return false;
  if(String(txt).trim()===""||parseNum(txt)===0){delete s.gd;commit();return true}
  var n=motNum(txt);
  if(n==null||n>5000){toast("Escribe los metros del medidor a ese tablero, de 1 a 5000.");return false}
  s.gd=n;commit();return true;
}

/* marcar o soltar un tablero como edificio aparte desde la pestaña Cargas */
function motSetGr(pid,hi,on){
  var v=hojaViews()[hi],s=null;
  if(v)v.syms.forEach(function(q){if(q.id===pid)s=q});
  if(!s)return false;
  if(on)s.gr=1;else delete s.gr;
  commit();return true;
}

/* ---------- Lista de materiales: sección «Motores» ---------- */
function motBom(mar){
  var out=[],refs=computeRefs(),nflex=0,rf=[];
  hojaViews().forEach(function(v){v.syms.forEach(function(s){
    if(s.on===0||!motIs(s.t))return;
    var r=motCirc(s),m=r.m,ref=refs[s.id]||"",hp=motHpTxt(m.hp)+" hp";
    nflex++;rf.push(ref);
    out.push({k:"mdes-"+s.id,q:"1",d:"Desconectador de "+r.sw+" A a la vista del motor ("+ref+")",r:"mínimo "+motFmt(r.disc)+" A, el 115 % de su corriente (NEC 430.102 y 430.110)"});
    if(m.f===3){
      out.push({k:"mcv-"+s.id,q:"1",d:MOT_CONV[m.c][2]+" de "+hp+" para el motor "+ref,r:"entrada "+(r.est?"≈ ":"")+motFmt(r.iin)+" A a 240 V, salida 230 V trifásica; del convertidor al motor cable #"+r.cabM+" (3 fases y tierra)"});
    }
    if(!(m.f===3&&m.c==="vfd"))out.push({k:"mol-"+s.id,q:"1",d:"Guardamotor o relé térmico ajustable a "+motFmt(r.ol)+" A ("+ref+")",r:"hasta el 125 % de la corriente de placa (NEC 430.32)"});
  })});
  if(nflex)out.push({k:"mflex",q:String(nflex),d:"Tubo flexible hermético (liquidtight) con conectores para conectar cada motor",r:rf.join(", ")});
  return out;
}

/* ---------- guía «Normas y cálculos» ---------- */
function openNormas(){
  var d=$("dlg");d.textContent="";
  var li=function(a,b){return h("li",{},[h("b",{text:a}),b])};
  d.appendChild(h("div",{class:"box"},[h("h3",{text:"Normas y cálculos"}),
    h("p",{class:"fine",text:"Lo que el editor aplica, con el artículo del NEC (NFPA 70, edición 2023; la de 2026 renumeró el Art. 220 como 120). Son cálculos de referencia para armar el machote."}),
    h("div",{class:"sec",text:"Lo que calcula"}),
    h("ul",{class:"help"},[
      li("Motores (Art. 430): ","la corriente sale de las tablas 430.248 y 430.250, no de la placa. Cable al 125 % (430.22); pastilla hasta el 250 % (430.52); sobrecarga hasta el 125 % (430.32); desconectador a la vista del motor y de al menos el 115 % (430.102 y 430.110)."),
      li("Convertidor de fases (Art. 455): ","un motor trifásico en la red de 120/240 V monofásica necesita convertidor o variador. El cable de entrada aguanta el 125 % de la entrada del convertidor (455.6; 430.122 en variadores), la pastilla no pasa del 125 % (455.7) y el desconectador es de al menos el 115 % (455.8). Para que el motor arranque bien, la caída hasta el convertidor no debe pasar del 3 %."),
      li("Granja, demanda (Art. 220 Parte V; 120 en el NEC 2026): ","cada edificio: 100 % de lo que corre a la vez (no menos del 125 % del motor mayor ni de los primeros 60 A), 50 % de los siguientes 60 A y 25 % del resto (tabla 220.102). El servicio común de la granja: el edificio mayor al 100 %, el segundo al 75 %, el tercero al 65 % y los demás al 50 % (tabla 220.103). La casa se suma por su método de vivienda."),
      li("Edificio aparte (Art. 225, 250.32 y 547): ","alimentador de cuatro hilos (dos fases, neutro y una tierra aparte), con su propia tierra en el edificio y el neutro sin unir a la tierra allí. Desconectador a la vista del edificio y, en granjas con varios edificios, un punto de distribución con desconectador. Caída del alimentador hasta el 2 %."),
      li("Tablero, ¿cabe? (NEC 110.26(A) y 240.24(A)): ","delante del tablero queda libre un espacio de trabajo de 0.9 m de fondo (3 ft) por el ancho del tablero o 0.76 m (30 in), el que sea mayor, y de 2.0 m (6 ft 7 in) de altura o la del tablero; el interruptor más alto va a 2.0 m (6 ft 7 in) o menos del piso. Son las medidas para equipo de hasta 150 V a tierra, como un centro de carga de 120/240 V. Tampoco va en un baño ni en un clóset de ropa (240.24(D) y (E)): eso no lo revisa el editor."),
      li("Cable y tubo: ","NEC 310.16 con la columna de 75 °C, tubo PVC cédula 40 al 40 % de relleno y enterrado al menos 45 cm (300.5). Donde el tubo sale del suelo, protégelo (cédula 80 o metálico)."),
      li("Polvo de grano y forraje: ","molinos, silos y picadoras pueden ser lugar clasificado (NEC Art. 502 con NFPA 499). Ahí el equipo debe ser a prueba de polvo y el tubo va sellado: lo define quien firma el diseño.")
    ]),
    h("div",{class:"sec",text:"Normas relacionadas"}),
    h("ul",{class:"help"},[
      li("NFPA 79: ","equipos eléctricos de máquinas industriales. Vale desde donde llega el cable al tablero de la máquina; lo trae el fabricante."),
      li("NFPA 61: ","prevención de incendios y explosiones de polvo en agricultura y alimentos (granos, harinas). Con NFPA 499 ayuda a decidir si el cuarto es un lugar clasificado."),
      li("NFPA 70E y 70B: ","seguridad eléctrica del trabajador y mantenimiento de la instalación."),
      li("NFPA 780: ","pararrayos, para silos y galeras al aire libre."),
      li("NFPA 30, 37 y 110: ","diésel, motores de combustión y planta de emergencia, si hay."),
      li("NFPA 80: ","puertas cortafuego. Casi nunca aplica: solo si un cuarto se separa con un muro con resistencia al fuego; entonces los pasos de tubo por ese muro se sellan (NEC 300.21)."),
      li("IEC 60364-7-705, IEC 60204-1, IEEE C2 (NESC): ","instalaciones agrícolas, maquinaria y líneas de la distribuidora, para quien trabaje con normas IEC o de la calle."),
      li("Guatemala: ","la CNEE fija las Normas Técnicas del Servicio de Distribución y Energuate decide la acometida y el medidor. Confirma con ellos la distancia al poste, el calibre y si el servicio de la granja va aparte.")
    ]),
    h("p",{class:"fine",text:"El editor calcula un servicio monofásico de 120/240 V. Un servicio trifásico real, los motores de 460 V y los lugares clasificados quedan fuera: los resuelve quien firma el diseño, y lo revisa la distribuidora o el inspector."}),
    h("div",{class:"acts"},[mkBtn("Cerrar","",function(){d.hidden=true})])
  ]));
  d.hidden=false;
}
