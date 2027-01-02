/* ================= UNIDADES Y DECIMALES =================
   El plano se guarda siempre en unidades de hoja (S.ppm unidades = un metro). Aquí solo se decide cómo se MUESTRA un largo
   y cómo se ESCRIBE: metros, pies, pulgadas, o pies y pulgadas; con los decimales que quieras, con ceros al final o sin ellos.
   Lo elegido vive en el plano (S.par.un, S.par.dc, S.par.zc), así que viaja en la copia .json.
   No cambia la lista de materiales: el tubo y el cable se siguen contando en metros (así se compran). */
var UNITS=[["m","Metros","m",1],["cm","Centímetros","cm",.01],["mm","Milímetros","mm",.001],["ft","Pies","ft",.3048],["in","Pulgadas","in",.0254],["fi","Pies y pulgadas","ft in",.3048]];
var UNIT_TO_M={mm:.001,cm:.01,m:1,ft:.3048,"'":.3048,"in":.0254,'"':.0254};
function unRow(k){for(var i=0;i<UNITS.length;i++)if(UNITS[i][0]===k)return UNITS[i];return UNITS[0]}
function unKey(){return unRow(S.par&&S.par.un)[0]}
/* decimales de entrada: 2 (un centímetro en metros; 3 mm en pies) y 1 en pulgadas, que ya es más fino que lo que guarda el dibujo */
function unDecDef(k){return k==="mm"?0:((k==="cm"||k==="in"||k==="fi")?1:2)}
function unDec(){var d=S.par&&S.par.dc;return(d===0||d===1||d===2||d===3)?d:unDecDef(unKey())}
function unZeros(){return!!(S.par&&S.par.zc)}
/* pulgadas en fracciones, como en magicplan: 1/2, 1/4, 1/8 o 1/16 de pulgada. Solo en «pies y pulgadas» y en «pulgadas».
   S.par.fr: 0 = con decimales; 2, 4, 8 o 16 = ese denominador; sin él vale 1/8 en esas dos unidades (y no se guarda) */
var FR_LIST=[2,4,8,16],FR_DEF=8;
function unFrOk(v){return v===0||v===2||v===4||v===8||v===16}
function unFrDef(k){return(k==="fi"||k==="in")?FR_DEF:0}
function unFr(){var k=unKey();if(k!=="fi"&&k!=="in")return 0;var v=S.par&&S.par.fr;return unFrOk(v)?v:FR_DEF}
/* cómo se llama la unidad entre paréntesis: m, ft, in o ft in */
function unAb(){return unRow(unKey())[2]}
/* nombre de la unidad en minúsculas («pies y pulgadas»), el sufijo que va tras un número suelto (en pies y pulgadas no hace falta: ya lleva ' y ") y un ejemplo de qué escribir */
function unName(){return unRow(unKey())[1].toLowerCase()}
function unSuf(){return unKey()==="fi"?"":" "+unAb()}
function unEjemplo2(){var k=unKey();return k==="fi"?"10' y 13' 6\"":(k==="m"?"3 y 4":(k==="ft"?"10 y 13":(k==="cm"?"300 y 400":(k==="mm"?"3000 y 4000":"120 y 160"))))}
/* los planos nuevos (en blanco o hechos con IA) empiezan con la unidad y los decimales que tengas ahora */
function unInherit(par){
  var P=(S&&S.par)||{};
  if(P.un==="ft"||P.un==="in"||P.un==="fi"||P.un==="cm"||P.un==="mm")par.un=P.un;
  if(P.dc===0||P.dc===1||P.dc===2||P.dc===3)par.dc=P.dc;
  if(P.zc)par.zc=1;
  if(P.tl>=.5&&P.tl<=12&&P.tl!==3)par.tl=P.tl;                                   // el largo de tubo y los registros también pasan al plano nuevo
  if(P.rg===0||(P.rg>=3&&P.rg<=200&&P.rg!==15))par.rg=P.rg;
  if(P.ab===0||(P.ab>=.1&&P.ab<=3&&P.ab!==1))par.ab=P.ab;                         // y las abrazaderas
  if(P.abm>=1&&P.abm<=6&&P.abm!==2)par.abm=Math.round(P.abm);
  if(unFrOk(P.fr)&&P.fr!==unFrDef(par.un||"m"))par.fr=P.fr;
  return par;
}
/* con qué unidad se escribe lo chico (lo que se mueve con las flechas): cm si el plano va en metros o en cm, mm si va en mm, pulgadas en los demás */
function unSmall(){var k=unKey();return(k==="m"||k==="cm")?"cm":(k==="mm"?"mm":"in")}
function unSmallName(){var u=unSmall();return u==="cm"?"centímetros":(u==="mm"?"milímetros":"pulgadas")}
/* cuántas de esas unidades chicas hay en un centímetro */
function unSmallPerCm(){var u=unSmall();return u==="cm"?1:(u==="mm"?10:1/2.54)}
/* metros que vale una unidad de la regla (para la escala gráfica): m, ft o in */
function unMeters(){var k=unKey();return k==="fi"?.3048:unRow(k)[3]}
function unRuler(){var k=unKey();return k==="fi"?"ft":((k==="cm"||k==="mm")?"m":unRow(k)[2])}
/* lo que mide en metros la unidad de la escala gráfica: en cm y mm la regla va en metros (un tramo de 1 cm no se ve) */
function unRulerM(){var k=unKey();return(k==="cm"||k==="mm")?1:unMeters()}

/* un número con los decimales pedidos; sin ceros al final salvo que se pidan */
function fmtDec(v,d,z){
  var p=Math.pow(10,d),t=(Math.round(v*p)/p).toFixed(d);
  if(!z&&t.indexOf(".")>=0)t=t.replace(/0+$/,"").replace(/\.$/,"");
  return/^-0(\.0*)?$/.test(t)?t.slice(1):t;
}
/* el máximo común divisor: para dejar 4/8 en 1/2 */
function unGcd(a,b){while(b){var t=a%b;a=b;b=t}return a}
/* metros → texto en la unidad un, con d decimales; suf pone la unidad detrás ("3.5 m"); en pies y pulgadas siempre lleva sus signos.
   fr > 0 (solo en pies y pulgadas y en pulgadas): las pulgadas van en fracciones de 1/fr, reducidas: 10' 6 1/2", 8' 1/4", 137 3/4 in.
   Los pies justos van solos (8'), igual que en magicplan */
function fmtLenM(m,un,d,z,suf,fr){
  var tot,p;
  if((un==="fi"||un==="in")&&fr>0){
    var n=Math.round(Math.abs(m)/0.0254*fr+1e-9),sg=(m<0&&n>0)?"-":"",whole=Math.floor(n/fr),num=n-whole*fr,den=fr,g,fx="";
    if(num){g=unGcd(num,den);fx=(num/g)+"/"+(den/g)}
    if(un==="fi"){
      /* como magicplan: pies justos van solos (8'), y 1/4" suelto va tras los pies (21' 1/4") */
      var ft=Math.floor(whole/12),inch=whole-ft*12;
      return sg+ft+"'"+((inch||fx)?" "+(inch?inch+(fx?" "+fx:""):fx)+'"':"");
    }
    var t=whole?whole+(fx?" "+fx:""):(fx||"0");
    return sg+(suf?t+" in":t);
  }
  if(un==="fi"){
    tot=Math.abs(m)/0.0254;var ft2=Math.floor(tot/12+1e-9),inch2=tot-ft2*12;p=Math.pow(10,d);
    inch2=Math.round(inch2*p)/p;
    if(inch2>=12){ft2++;inch2=0}
    return((m<0&&(ft2||inch2))?"-":"")+ft2+"'"+((inch2||z)?" "+fmtDec(inch2,d,z)+'"':"");
  }
  var v=fmtDec(m/unRow(un)[3],d,z);
  return suf?v+" "+unRow(un)[2]:v;
}
/* un largo en metros como se muestra ahora: unidad, decimales, ceros y fracciones del plano; suf pone la unidad detrás */
function unLen(m,suf){return fmtLenM(m,unKey(),unDec(),unZeros(),suf,unFr())}
/* un largo en unidades de hoja, con su unidad: «3.5 m», «11.48 ft», «137 3/4 in» o «11' 5 3/4"» */
function lenText(units){return unLen(units/S.ppm,true)}
/* lo mismo, pero desde metros (para lo que llega en metros: machotes, la IA) */
function lenTextM(m){return unLen(m,true)}
/* un largo en metros como número suelto: sin la unidad detrás (salvo pies y pulgadas, que traen sus marcas) */
function lenNumM(m){return unLen(m,false)}
/* el número para los campos de las tarjetas (la unidad va en la etiqueta) */
function fmtM(units){return unLen(units/S.ppm,false)}

/* lo que se escribe → metros, o null. Sin unidad vale la unidad del plano (defU la cambia); con unidad vale esa:
   m, cm, mm, ft o ', in o ". También «12' 6"», «12 ft 6 in», «12'6» y, con el plano en pies y pulgadas, «12 6» o «12-6» */
function lenNorm(t){
  return String(t==null?"":t).trim().toLowerCase().replace(/,/g,".").replace(/[′’´]/g,"'").replace(/[″”¨]/g,'"')
    .replace(/cent[ií]metros?\b/g,"cm").replace(/mil[ií]metros?\b/g,"mm").replace(/metros?\b|mts?\b/g,"m")
    .replace(/pies?\b|feet\b|foot\b/g,"ft").replace(/pulgadas?\b|pulg\b|inch(?:es)?\b/g,"in");
}
function parseLen(t,defU){
  var s=lenNorm(t);if(!s)return null;
  defU=defU||unKey();
  var fiMode=defU==="fi";if(fiMode)defU="ft";
  /* pies y pulgadas: 12' 6", 12'6, 21' 1/4" (pies y solo una fracción), 7' 5 1/2" */
  var m=s.match(/^(\d+(?:\.\d+)?|\.\d+)\s*(?:ft|')\s*[- ]?\s*(?:(?:(\d+(?:\.\d+)?|\.\d+)(?:\s+(\d+)\s*\/\s*(\d+))?|(\d+)\s*\/\s*(\d+))\s*(?:in|")?)?$/);
  if(!m&&fiMode)m=s.match(/^(\d+)\s*[- ]\s*(?:(\d+(?:\.\d+)?|\.\d+)(?:\s+(\d+)\s*\/\s*(\d+))?|(\d+)\s*\/\s*(\d+))$/);
  if(m){
    var f=parseFloat(m[1]),i=m[2]!=null?parseFloat(m[2]):0;
    if(m[3]!=null&&+m[4])i+=(+m[3])/(+m[4]);
    if(m[5]!=null&&+m[6])i+=(+m[5])/(+m[6]);
    return f*.3048+i*.0254;
  }
  m=s.match(/^(\d+(?:\.\d+)?|\.\d+)\s*(mm|cm|m|ft|in|'|")?$/);
  if(m)return parseFloat(m[1])*UNIT_TO_M[m[2]||defU];
  /* una fracción sola o con su entero: 1/2", 3 1/2 in */
  m=s.match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)\s*(mm|cm|m|ft|in|'|")?$/);
  if(m&&+m[3])return((m[1]!=null?+m[1]:0)+(+m[2])/(+m[3]))*UNIT_TO_M[m[4]||defU];
  return null;
}
/* lo que se escribe en lo chico (mover con flechas): centímetros, para quien ya los usaba */
function parseCm(t){var m=parseLen(t,unSmall());return m==null?null:m*100}
/* qué escribir para mover con las flechas: «10 (cm) o 0,5 m» o «4 (in) o 1 ft» */
function unNudgeEj(){var u=unSmall();return u==="cm"?"10 (cm) o 0,5 m":(u==="mm"?"10 (mm) o 2 cm":"4 (in) o 1 ft")}
/* ¿se escribe con marcas (' " /)? Entonces el teclado del teléfono tiene que ser el de texto y no el numérico */
function unTecladoTexto(){return unKey()==="fi"||unFr()>0}
/* un ejemplo de qué escribir, según la unidad */
function unEjemplo(){var k=unKey(),f=unFr()>0;return k==="fi"?(f?"12' 6 1/2\"":"12' 6\""):(k==="m"?"3.5":(k==="ft"?"11.5":(k==="cm"?"350":(k==="mm"?"3500":(f?"138 1/2":"138")))))}

/* ---------- lo que ya está escrito en las medidas del plano ---------- */
/* cuánto vale en metros el último dígito que se muestra con la unidad k y d decimales */
function unStepM(k,d,fr){return(fr>0&&(k==="fi"||k==="in"))?.0254/fr:(k==="fi"?.0254:unRow(k)[3])/Math.pow(10,d)}
/* lo escrito en una medida → metros (o null si no es un largo), leyendo un número solo en la unidad k; «libre» y «ext.» no estorban;
   en metros, un número solo de 30 o más se lee en centímetros */
function unTextM(s,k){
  var t=String(s==null?"":s).replace(/\s+(libre|ext\.?)\s*$/i,"").replace(/^\s*~/,"").trim();
  if(!t)return null;
  var m=parseLen(t,k);if(m==null)return null;
  if(/^\d+(?:[.,]\d+)?$/.test(t)&&k==="m"&&m>=30)m=m/100;
  return m;
}
/* el «libre» o «ext.» del final de una medida, tal cual estaba */
function unDimSuf(s){var q=String(s==null?"":s).match(/\s+(libre|ext)\.?\s*$/i);return q?(q[1].toLowerCase()==="libre"?" libre":" ext."):""}
/* las cotas y medidas del plano son texto escrito. Al cambiar la unidad o los decimales se vuelven a escribir solas, en todas las hojas.
   old = {k,d}: la unidad y los decimales de antes (sin old, un número solo se lee en metros). Si lo escrito dice lo mismo que el dibujo
   (con el redondeo de antes) se escribe otra vez desde el dibujo, sin perder decimales; si lo cambiaste a mano, conserva su valor en la unidad nueva.
   Lo que no es un largo («ancho libre») no se toca. */
function unConvertDims(old){
  /* «lo mismo que el dibujo»: dentro de medio paso de lo que se veía, o de medio centímetro si se escribió con menos decimales que ahora */
  var n=0,defU=old?old.k:"m",tol=old?Math.max(unStepM(old.k,old.d,old.fr)/2,.005)+1e-6:-1;
  hojaViews().forEach(function(v){
    var ppm=v.ppm>0?v.ppm:S.ppm;
    (v.dims||[]).forEach(function(d){
      if(d.ar)return;          // la nota de una flecha no es un largo
      var m=unTextM(d.s,defU);
      if(m==null)return;
      var g=Math.hypot(d.x2-d.x1,d.y2-d.y1)/ppm;
      if(tol>=0&&Math.abs(m-g)<=tol)m=g;
      var t=lenTextM(m)+unDimSuf(d.s);if(t!==d.s){d.s=t;n++}
    });
  });
  return n;
}
/* una medida escrita (de un machote, por ejemplo) otra vez, en la unidad de ahora; lo que no es un largo se queda igual */
function unDimTextNow(s){var m=unTextM(s,"m");return m==null?s:lenTextM(m)+unDimSuf(s)}
/* el subtítulo que dice «medidas en pies y pulgadas» sigue a la unidad */
function unConvertTexts(){
  var n=0,nm=unName(),re=/medidas en (?:metros|cent[ií]metros|mil[ií]metros|pies y pulgadas|pies|pulgadas)/i;
  hojaViews().forEach(function(v){
    (v.txts||[]).forEach(function(t){
      if(typeof t.s!=="string"||!re.test(t.s))return;
      var s=t.s.replace(re,"medidas en "+nm);if(s!==t.s){t.s=s;n++}
    });
  });
  return n;
}

/* ---------- el cuadro de Ajustes ---------- */
var unAviso="";   // lo que pasó con las medidas escritas, para decirlo dentro del cuadro (el aviso de arriba queda tapado)
function unSet(k,v){
  if(!S.par)S.par={};
  var old={k:unKey(),d:unDec(),fr:unFr()};
  if(k==="un"){if(v==="m")delete S.par.un;else S.par.un=v;adjAmt=unSmall()==="in"?"4":"10";if(S.par.dc===unDecDef(unKey()))delete S.par.dc}
  else if(k==="dc"){if(v===unDecDef(unKey()))delete S.par.dc;else S.par.dc=v}
  else if(k==="fr"){if(v===unFrDef(unKey()))delete S.par.fr;else S.par.fr=v}
  else if(k==="zc"){if(v)S.par.zc=1;else delete S.par.zc}
  var n=unConvertDims(old),nt=k==="un"?unConvertTexts():0;   // las cotas y el subtítulo siguen a la unidad
  commit();render();renderOverlay();renderInsp();
  unAviso=n?(k==="un"?(n===1?"1 medida pasó a ":n+" medidas pasaron a ")+unName():(n===1?"1 medida se actualizó":n+" medidas se actualizaron")):"";
  if(unAviso)toast(unAviso,"Deshacer",undo);
}
function openAjustes(){
  var d=$("dlg");d.textContent="";
  function cerrar(){d.hidden=true}
  function seg(label,items){
    var r=h("div",{class:"ajr"},[h("div",{class:"sec",text:label})]),b=h("div",{class:"acts l"});
    items.forEach(function(x){b.appendChild(x)});r.appendChild(b);return r;
  }
  var kids=[h("h3",{text:"Ajustes"}),h("p",{text:"Cómo se muestran y cómo se escriben las medidas del plano. Se guardan con el plano."})];
  kids.push(seg("Unidad de medida",UNITS.map(function(u){
    var on=unKey()===u[0];
    return mkBtn(u[1],on?"on":"",function(){unSet("un",u[0]);openAjustes()},"Medidas en "+u[1].toLowerCase());
  })));
  var inch=unKey()==="fi"||unKey()==="in";
  if(inch)kids.push(seg("Pulgadas en fracciones",FR_LIST.map(function(n){
    return mkBtn("1/"+n,"mini"+(unFr()===n?" on":""),function(){unSet("fr",n);openAjustes()},"Pulgadas en "+(n===2?"medios":(n===4?"cuartos":(n===8?"octavos":"dieciseisavos")))+": "+fmtLenM(.1397,unKey(),1,false,true,n));
  }).concat([mkBtn("Decimales","mini"+(unFr()===0?" on":""),function(){unSet("fr",0);openAjustes()},"Pulgadas con decimales: "+fmtLenM(.1397,unKey(),1,false,true,0))])));
  if(!inch||unFr()===0)kids.push(seg("Decimales",[0,1,2,3].map(function(n){
    var on=unDec()===n;
    return mkBtn(String(n),"mini"+(on?" on":""),function(){unSet("dc",n);openAjustes()},n+(n===1?" decimal":" decimales"));
  })));
  if(!inch||unFr()===0)kids.push(seg("Ceros al final",[
    mkBtn("Sin ceros","mini"+(!unZeros()?" on":""),function(){unSet("zc",0);openAjustes()},"No poner ceros al final: 3.5"),
    mkBtn("Con ceros","mini"+(unZeros()?" on":""),function(){unSet("zc",1);openAjustes()},"Poner ceros al final: 3.50")
  ]));
  kids.push(seg("Color de las cotas y medidas",DIMCOLS.map(function(c){
    var on=dimColKey(null)===c[0];
    var b=mkBtn(c[1],"mini cdot"+(on?" on":""),function(){dimSetDefault(c[0]);openAjustes()},"Poner todas las cotas y medidas en "+c[1].toLowerCase());
    b.style.setProperty("--dc",c[2]);return b;
  })));
  kids.push(seg("Papel y cuadrícula",[
    mkBtn("Ajuste de la hoja…","",function(){openHojas()},"Renglones, cuadros o blanco, cuadrícula de apoyo y tamaño del papel: todo junto en la pantalla de la hoja")
  ]));
  kids.push(seg("Tamaño de todos los símbolos (se guarda con el plano)",SS_LIST.map(function(v){
    return mkBtn(tsPct(v),"mini"+(Math.abs(symSs()-v)<.004?" on":""),function(){ssSet(v);openAjustes()},"Todos los símbolos al "+tsPct(v)+" de su tamaño");
  })));
  kids.push(seg("Símbolos al acercar o alejar (en este aparato)",[
    mkBtn("Tamaño fijo","mini"+(sfOn()?" on":""),function(){sfSet(true);render();openAjustes()},"Los símbolos miden siempre lo que elegiste, con cualquier zoom: los que se estorban entre sí salen de su punto con una flecha"),
    mkBtn("Crecen con el plano","mini"+(!sfOn()?" on":""),function(){sfSet(false);render();openAjustes()},"Los símbolos crecen y se achican junto con el plano, como en el papel")
  ]));
  kids.push(h("p",{class:"fine",text:"El de un símbolo o de todos los de un tipo se cambia con el ícono ⤢ de su barra, al tocarlo. Lo normal es 50 % en el celular, 70 % en una laptop de 15″ y 100 % en un monitor grande. Con «Tamaño fijo» los símbolos miden siempre lo mismo, acerques o alejes el zoom: los que se estorban salen con una flecha a su punto exacto (y si hay muchos juntos quedan como una marca). El PDF sale siempre con el tamaño del plano."}));
  kids.push(seg("Flechas que señalan solas (en este aparato)",[
    mkBtn("Automáticas","mini"+(snOn()?" on":""),function(){snSet(true);render();openAjustes()},"Cuando varios símbolos no caben en la vista, salen aparte con una flecha a su punto exacto"),
    mkBtn("Apagadas","mini"+(!snOn()?" on":""),function(){snSet(false);render();openAjustes()},"Los símbolos se quedan donde están, aunque se encimen")
  ]));
  kids.push(seg("Forma de esa flecha (en este aparato)",[
    mkBtn("Z suave","mini"+(snF()==="s"?" on":""),function(){snFSet("s");render();openAjustes()},"Una flecha larga y recta con una Z suavizada (una S) a las tres cuartas partes"),
    mkBtn("Rayo","mini"+(snF()==="r"?" on":""),function(){snFSet("r");render();openAjustes()},"Una flecha larga y recta con la Z en zigzag, como un rayo"),
    mkBtn("Recta","mini"+(snF()==="l"?" on":""),function(){snFSet("l");render();openAjustes()},"Una flecha larga y delgada, derecha")
  ]));
  kids.push(h("p",{class:"fine",text:"Cuando varios símbolos no caben en la vista (se encimarían), cada uno sale aparte, suelto y sin círculo, con una flecha larga y delgada que marca su punto exacto. Al acercarte vuelven a su lugar. Tocar el símbolo separado es tocarlo de verdad. El tablero y el medidor se dibujan pegados a la pared, por adentro, nunca encima. En el PDF no salen."}));
  kids.push(seg("Imán de la Medida (en este aparato)",[
    mkBtn("Con imán","mini"+(imanOn()?" on":""),function(){imanSet(true);openAjustes()},"La medida se pega a esquinas, bordes de puertas y ventanas"),
    mkBtn("Sin imán","mini"+(!imanOn()?" on":""),function(){imanSet(false);openAjustes()},"La punta cae justo donde sueltas")
  ]));
  kids.push(seg("Fijar el eje al quedarte quieto dibujando (en este aparato)",[
    mkBtn("Sí","mini"+(ejOn()?" on":""),function(){ejSet(true);openAjustes()},"Al dibujar una pared o medida, si te quedas quieto un momento y sigues recto, la x o la y se queda fija"),
    mkBtn("No","mini"+(!ejOn()?" on":""),function(){ejSet(false);openAjustes()},"Sin fijar el eje")
  ]));
  kids.push(seg("Ángulo al arrastrar con el dedo (en este aparato)",[
    mkBtn("Fijo","mini"+(afOn()?" on":""),function(){afSet(true);openAjustes()},"Al arrastrar la punta de una pared, medida o cota solo cambia el largo; el ángulo se cambia en el menú del objeto"),
    mkBtn("Libre","mini"+(!afOn()?" on":""),function(){afSet(false);openAjustes()},"La punta va adonde sueltas el dedo y el ángulo cambia")
  ]));
  kids.push(seg("Lupa al arrastrar con el dedo (en este aparato)",[
    mkBtn("Con lupa","mini"+(lupaOn()?" on":""),function(){lupaSet(true);openAjustes()},"Un círculo con el plano ampliado arriba del dedo"),
    mkBtn("Sin lupa","mini"+(!lupaOn()?" on":""),function(){lupaSet(false);openAjustes()},"Sin círculo de ampliación")
  ]));
  kids.push(seg("Barras de la pantalla (en este aparato)",[
    mkBtn("Compactas","mini"+(panCompact()?" on":""),function(){panCompactSet(true);openAjustes()},"Barras más delgadas: se ve más plano"),
    mkBtn("Normales","mini"+(!panCompact()?" on":""),function(){panCompactSet(false);openAjustes()},"Barras con botones más grandes")
  ]));
  kids.push(seg("Copias (en este aparato)",[mkTog("Aviso de copia",bkOn(),function(){bkSet(!bkOn());openAjustes()},"Recordarme bajar una copia cuando hay cambios que no están en ninguna","mini")]));
  kids.push(seg("Pantalla (en este aparato)",[
    mkBtn("Mínima","mini"+(PAN.dock!==0?" on":""),function(){dockSet(true);openAjustes()},"Un engranaje y cinco iconos que se deslizan, en el celular y en el ordenador (ahí más extendida y con nombres): se ve casi todo el plano"),
    mkBtn("Completa","mini"+(PAN.dock===0?" on":""),function(){dockSet(false);openAjustes()},"La barra de arriba y las herramientas de abajo de siempre")
  ]));
  kids.push(seg("Atajos junto al engranaje (en este aparato)",[
    mkBtn("Con atajos","mini"+(dkqOn()?" on":""),function(){dkqSet(true);openAjustes()},"La flecha de seleccionar, lo último que usaste y los botones que más usas, a la derecha del engranaje"),
    mkBtn("Sin atajos","mini"+(!dkqOn()?" on":""),function(){dkqSet(false);openAjustes()},"Solo las cinco categorías y el engranaje"),
    mkBtn("Borrar lo aprendido","mini",function(){dkqReset();toast("Los atajos volvieron al orden de siempre");openAjustes()},"Olvida lo que más usas y lo último que usaste: vuelve el orden de siempre (toma, luz, interruptor, pared…)")
  ]));
  kids.push(seg("Mini mapa (en este aparato)",[mkTog("Mini mapa",miniOn(),function(){miniSet(!miniOn());openAjustes()},"Un plano chiquito que muestra dónde estás: sale al mover o hacer zoom, se esconde solo, y en «Ambientes»","mini")]));
  kids.push(seg("Solo el plano (en este aparato)",[
    mkBtn("Esconder las barras","mini"+(PAN.solo?" on":""),function(){soloSet(true);cerrar()},"Dejar solo el plano; para volver, toca la rayita de abajo o desliza hacia arriba"),
    mkBtn("Con barras","mini"+(!PAN.solo?" on":""),function(){soloSet(false);openAjustes()},"Mostrar las barras")
  ]));
  kids.push(h("div",{class:"ajex"},[
    h("b",{text:"Así se ve: "}),
    h("span",{text:lenTextM(3.5)+"  ·  "+lenTextM(.45)+"  ·  "+lenTextM(12.3456)})
  ]));
  kids.push(h("p",{class:"fine",text:"Se puede escribir con su unidad: 3.5 m, 80 cm, 12 ft, 138 in o 12' 6 1/2\" (con fracción). Sin unidad vale la del plano; para mover con las flechas, "+unSmall()+"."}));
  kids.push(h("div",{class:"sec",text:"Medidas ya escritas"}));
  if(unAviso)kids.push(h("p",{class:"ajok",text:"✓ "+unAviso+". «Atrás» lo deja como estaba."}));
  kids.push(h("p",{text:"Al cambiar la unidad o los decimales, las medidas del plano se escriben solas de nuevo. Si abriste un plano con medidas en otra unidad, conviértelas aquí (un número sin unidad se lee en metros)."}));
  kids.push(h("div",{class:"acts l"},[
    mkBtn("Convertir las medidas escritas","",function(){
      var n=unConvertDims();
      if(n){commit();render();toast(n+(n===1?" medida convertida":" medidas convertidas"),"Deshacer",undo)}
      else toast("No hay medidas que convertir");
      cerrar();
    },"Volver a escribir las medidas del plano en la unidad de ahora")
  ]));
  kids.push(h("p",{class:"fine",text:"La lista de materiales sigue en metros: así se compran el tubo y el cable."}));
  kids.push(h("div",{class:"acts"},[mkBtn("Listo","on",cerrar)]));
  d.appendChild(h("div",{class:"box"},kids));d.hidden=false;
}
