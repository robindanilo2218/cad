/* ================= PLAN DE OBRA =================
   Los pasos de la construcción en orden, armados con lo que tiene ESTE plano: sus paredes, sus materiales y sus instalaciones.
   En pantalla (con «Hecho» para llevar el avance, que se guarda en el plano) y en PDF para la cuadrilla. */

var PO_NOTA="Guía general para organizar el trabajo: cimientos, columnas, losas, techo y permisos los confirma un ingeniero.";

/* lo que tiene la casa, sumando todos los niveles */
function poDatos(){
  var D={block:0,madera:0,yeso:0,ext:0,vent:0,puer:0,m2:0,n:0,niveles:[],suelo:null,arriba:[]},o=madOpc();
  var niv=madNiveles();
  niv.forEach(function(v){
    detEn(v.i,function(){
      if(!S.walls.length)return;
      D.niveles.push(v);
      if(v.suelo)D.suelo=v;else D.arriba.push(v);
      S.walls.forEach(function(w){var m=obraMat(w);if(D[m]!=null)D[m]++});
      S.wins.forEach(function(q){var k=winKind(q);if(k==="h"||k==="b")return;if(winIsDoor(q))D.puer++;else D.vent++});
      var B=obraBlockCasa();D.m2+=B.m2;D.n+=B.n;
      if(D.madera)madLista().forEach(function(w){var E=madEstructura(w.id,v,o);if(E&&E.ext)D.ext++});
    });
  });
  return D;
}
/* la pared más larga de un material (con «pide» se puede preferir otra cosa): {v:nivel, id, L} */
function poPared(D,mat,pide){
  var best=null,o=madOpc();
  D.niveles.forEach(function(v){
    detEn(v.i,function(){
      var ids=mat==="madera"?madLista().map(function(w){return w.id}):S.walls.filter(function(w){return obraMat(w)===mat}).map(function(w){return w.id});
      ids.forEach(function(id){
        var n=0,L=0;
        if(mat==="madera"){
          var E=madEstructura(id,v,o);if(!E)return;
          n=pide?pide(E):E.D.L;L=E.D.L;
        }else{var F=frDatos(id);if(!F)return;n=pide?pide(F):F.L;L=F.L}
        if(n>0&&(!best||n>best.n))best={v:v,id:id,n:n,L:L};
      });
    });
  });
  return best;
}

/* ---------- los dibujos: cada uno devuelve el alto que usó ---------- */
function poTexto(g,x,y,s,fs,o){o=o||{};var a={x:f1(x),y:f1(y),"font-size":fs,"font-weight":o.fw||400,fill:o.col||"#1f2a44","text-anchor":o.an||"start","font-family":"Helvetica, Arial, sans-serif"};el(g,"text",a,s)}
/* ejes de las paredes rectas de un nivel: posiciones x (verticales) e y (horizontales) */
function poEjes(){
  var xs=[],ys=[];
  S.walls.forEach(function(w){
    var q=wallGeom(w);if(!q||q.L/S.ppm<.3)return;
    if(Math.abs(q.ux)<.02)xs.push((q.A.x+q.B.x)/2);else if(Math.abs(q.uy)<.02)ys.push((q.A.y+q.B.y)/2);
  });
  function unir(a){a.sort(function(p,q){return p-q});var o=[];a.forEach(function(v){if(!o.length||v-o[o.length-1]>S.ppm*.12)o.push(v)});return o}
  return{x:unir(xs),y:unir(ys)};
}
function poLetra(i){return i<26?String.fromCharCode(65+i):"A"+String.fromCharCode(65+i-26)}
/* plano de ejes: números arriba, letras a la izquierda y la medida acumulada desde 1 y desde A */
function poFigEjes(v){
  return{w:460,max:520,draw:function(g,x0,y0,w,hmax,fs){
    var used=0;
    detEn(v.i,function(){
      var E=poEjes(),ps=[];
      S.walls.forEach(function(q){var s=wallGeom(q);if(s)ps.push(s.A,s.B)});
      if(!ps.length)return;
      var x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;
      ps.forEach(function(p){x1=Math.min(x1,p.x);y1=Math.min(y1,p.y);x2=Math.max(x2,p.x);y2=Math.max(y2,p.y)});
      var ML=fs*4.4,MR=fs*7,MT=fs*3.4,MB=fs*5.4,k=Math.min((w-ML-MR)/Math.max(1,x2-x1),(hmax-MT-MB)/Math.max(1,y2-y1));
      var ox=x0+ML+(w-ML-MR-(x2-x1)*k)/2,oy=y0+MT;
      var X=function(x){return ox+(x-x1)*k},Y=function(y){return oy+(y-y1)*k},r=fs*.85;
      S.walls.forEach(function(q){var s=wallGeom(q);if(s)el(g,"line",{x1:f1(X(s.A.x)),y1:f1(Y(s.A.y)),x2:f1(X(s.B.x)),y2:f1(Y(s.B.y)),stroke:"#8b93ac","stroke-width":f1(Math.max(2,.14*S.ppm*k)),"stroke-linecap":"square"})});
      function eje(a,b,c,d){el(g,"line",{x1:f1(a),y1:f1(b),x2:f1(c),y2:f1(d),stroke:"#b3261e","stroke-width":.9,"stroke-dasharray":"7 3 2 3"})}
      function globo(cx,cy,s){el(g,"circle",{cx:f1(cx),cy:f1(cy),r:f1(r),fill:"#fff",stroke:"#b3261e","stroke-width":1});poTexto(g,cx,cy+fs*.32,s,fs*.9,{an:"middle",fw:700,col:"#b3261e"})}
      function med(a,b){var m=(b-a)/S.ppm;return m<.005?"0":lenTextM(m).replace(/^0' /,"")}
      /* cada medida va en la primera fila donde no choca; si todas están ocupadas se abre otra (hasta «tope») en vez de encimarlas */
      function fila(ult,ini,fin,tope){var i,m=0;for(i=0;i<ult.length;i++){if(ini>ult[i]){ult[i]=fin;return i}if(ult[i]<ult[m])m=i}if(ult.length<(tope||0)){ult.push(fin);return ult.length-1}ult[m]=fin;return m}
      var ult=[-1e9,-1e9,-1e9],glob=[-1e9,-1e9],filas=3;
      E.x.forEach(function(x,i){
        var px=X(x),txt=med(E.x[0],x),an=txt.length*fs*.52;
        var gf=fila(glob,px-r,px+r+1),ty=MT-r-1-(gf?r*1.7:0);
        eje(px,y0+ty+r,px,Y(y2)+fs*(.8));globo(px,y0+ty,String(i+1));
        var f=fila(ult,px-an/2,px+an/2+3,6);filas=Math.max(filas,f+1);
        poTexto(g,px,Y(y2)+fs*(2+f*1.15),txt,fs*.9,{an:"middle",fw:600});
      });
      ult=[-1e9,-1e9];glob=[-1e9,-1e9];
      E.y.forEach(function(y,i){
        var py=Y(y),gf=fila(glob,py-r,py+r+1),cx=ox-fs*1.5-(gf?r*1.9:0);
        eje(cx+r,py,X(x2)+fs*.6,py);globo(cx,py,poLetra(i));
        var f=fila(ult,py-fs*.52,py+fs*.53);
        poTexto(g,X(x2)+fs*.9+(f?fs*3.6:0),py+fs*.33,med(E.y[0],y),fs*.9,{fw:600});
      });
      used=(y2-y1)*k+MT+MB+(filas-3)*fs*1.15;
    });
    return used;
  }};
}
/* la diagonal del rectángulo de los ejes de afuera (para cuadrar) */
function poDiagonal(v){
  var t="";
  detEn(v.i,function(){var E=poEjes();if(E.x.length>1&&E.y.length>1){var a=(E.x[E.x.length-1]-E.x[0])/S.ppm,b=(E.y[E.y.length-1]-E.y[0])/S.ppm;t=lenTextM(a)+" × "+lenTextM(b)+": diagonales de "+lenTextM(Math.hypot(a,b))}});
  return t;
}
/* la pared de block más larga, con sus hiladas y dinteles */
function poFigBlock(q){
  return{largo:q.L,draw:function(g,x0,y0,w,hmax,fs){
    var used=0;
    detEn(q.v.i,function(){
      var D=frDatos(q.id);if(!D)return;
      var P=obraPar(),bh=(P.bh+P.bj/10)/100,bl=(P.bl+P.bj/10)/100,ML=fs*4,MB=fs*2.2,MT=fs*.6;
      var k=Math.min((w-ML-fs)/D.L,(hmax-MT-MB)/D.Hmax),X=function(x){return x0+ML+x*k},Y=function(z){return y0+MT+(D.Hmax-z)*k};
      var d="M"+f1(X(0))+" "+f1(Y(0)),i,id="mcp"+(++MAD_CLIP);
      for(i=0;i<=24;i++){var x=D.L*i/24;d+="L"+f1(X(x))+" "+f1(Y(D.H(x)))}
      d+="L"+f1(X(D.L))+" "+f1(Y(0))+"Z";
      D.ops.forEach(function(o){d+="M"+f1(X(o.x0))+" "+f1(Y(o.z0))+"L"+f1(X(o.x0))+" "+f1(Y(o.z1))+"L"+f1(X(o.x1))+" "+f1(Y(o.z1))+"L"+f1(X(o.x1))+" "+f1(Y(o.z0))+"Z"});
      var cp=el(el(g,"defs",{}),"clipPath",{id:id});el(cp,"path",{d:d,"clip-rule":"evenodd"});
      var f=el(g,"g",{"clip-path":"url(#"+id+")"}),n=Math.ceil(D.Hmax/bh-.05),r,bx;
      for(r=0;r<n;r++)for(bx=r%2?-bl/2:0;bx<D.L;bx+=bl)el(f,"rect",{x:f1(X(bx)),y:f1(Y((r+1)*bh)),width:f1(bl*k),height:f1(bh*k),fill:r?"#d5d3cd":"#c4c1b8",stroke:"#6f6c64","stroke-width":.7});
      D.ops.forEach(function(o){
        var th=D.H((o.x0+o.x1)/2),zd=Math.min(th,o.z1+.15);
        if(o.z1<th-.08)el(g,"rect",{x:f1(X(Math.max(0,o.x0-.15))),y:f1(Y(zd)),width:f1((Math.min(D.L,o.x1+.15)-Math.max(0,o.x0-.15))*k),height:f1((zd-o.z1)*k),fill:"#8f98a8",stroke:"#4b5563","stroke-width":.7});
        if((o.x1-o.x0)*k>fs*2.4)poTexto(g,X((o.x0+o.x1)/2),Y((o.z0+o.z1)/2),o.kd==="h"?"Hueco":(o.lab||""),fs,{an:"middle",col:"#5b6380",fw:700});
      });
      el(g,"path",{d:d,fill:"none",stroke:"#1f2a44","stroke-width":1});
      poTexto(g,X(0)-5,Y(0),"1ª",fs*.85,{an:"end"});
      poTexto(g,X(0)-5,Y(D.H(0))+fs*.9,n+" hil.",fs*.85,{an:"end"});
      poTexto(g,X(0),Y(0)+fs*1.5,lenTextM(D.L)+" · "+n+" hiladas"+(D.ops.length?" · en gris, los dinteles":""),fs*.9);
      used=MT+D.Hmax*k+MB;
    });
    return used;
  }};
}
function poFigMadera(q,capas){
  return{largo:q.L,draw:function(g,x0,y0,w,hmax,fs){
    var used=0;
    detEn(q.v.i,function(){
      var R=madCalc(q.id,q.v,madOpc());if(!R)return;
      used=capas?madCapasDib(g,R,x0,y0,w,hmax,fs,capas):madDib(g,R,x0,y0,w,hmax,fs);
    });
    return used;
  }};
}
function poFigYeso(q){
  return{largo:q.L,draw:function(g,x0,y0,w,hmax,fs){
    var used=0;
    detEn(q.v.i,function(){var D=frDatos(q.id);if(D)used=frDib(g,D,frCalc(D,frOpc()),"e",x0,y0,w,hmax,fs)});
    return used;
  }};
}

/* ---------- los pasos ---------- */
function poPasos(){
  var D=poDatos(),P=[];
  if(!D.niveles.length)return P;
  var B=computeBOM(),sec={};B.sections.forEach(function(s){sec[s.k]=s.rows});
  function filas(k,re){return(sec[k]||[]).filter(function(r){return!re||re.test(r.k)}).map(function(r){return[r.q,r.d]})}
  function paso(k,t,d,o){o=o||{};P.push({k:k,t:t,d:d,rows:o.rows||[],chk:(o.chk||[]).filter(Boolean),fig:o.fig||null})}
  var pies=obraPies(),c=B.c||{},tomas=(c.t120||0)+(c.t240||0),luces=c.luz||0,sws=c.sw||0,elec=tomas+luces+sws>0;
  var dren=filas("T",/-(ds|dp|vt)-/),agua=filas("T",/-(af|ac)-/),base=D.suelo||D.niveles[0];
  var wMad=D.madera?poPared(D,"madera"):null,avisos=0;
  try{rvCorrer();avisos=rvCuenta()}catch(_){}

  paso("antes","Antes de empezar","Confirma las medidas en el terreno y que todos estén de acuerdo con el plano.",{chk:[
    avisos?"«Revisar» marca "+avisos+(avisos===1?" aviso: resuélvelo primero.":" avisos: resuélvelos primero."):"«Revisar» sin avisos pendientes.",
    "Permisos de la municipalidad.","Un lugar seco para el material.","Equipo de protección para todos."]});
  var dia=poDiagonal(base);
  paso("trazo","Trazo y nivelación","Marca los ejes con niveletas e hilo. Mide todo desde el eje 1 y el eje A (medidas acumuladas) para no arrastrar errores.",{fig:poFigEjes(base),chk:[
    "Esquinas a escuadra con 3-4-5.",dia?"Rectángulo de afuera "+dia+" (las dos iguales).":"Las dos diagonales miden igual.","Nivel marcado en todas las niveletas."]});
  if(dren.length)paso("dren","Drenajes bajo el piso","Van antes de fundir. Respeta la pendiente que marca el plano.",{rows:dren,chk:["Pendiente comprobada con nivel.","Prueba con agua antes de tapar.","Bocas tapadas para que no entre mezcla."]});
  paso("cim","Cimientos y piso base","Zapatas, cimiento corrido y losa según el ingeniero y el suelo: el plano no los calcula.",{chk:[
    D.block?"Varillas de arranque de las columnas en su lugar.":"",
    D.madera?"Pernos de anclaje puestos: máximo cada "+(pies?"6′":"1.8 m")+" y a no más de "+(pies?"12″":"30 cm")+" de cada punta de solera.":"",
    dren.length||agua.length?"Pasos de tubería dejados antes de fundir.":"","Piso base a nivel."]});
  if(D.block){
    var Pb=obraPar(),M=obraPegado(D.n,Pb),wb=poPared(D,"block",function(F){return F.ops.length*1000+F.L});      // la que más vanos tiene enseña más
    paso("block","Levantado de block","Primera hilada a nivel y a escuadra; las demás con juntas alternadas y plomada en cada esquina.",{
      rows:D.n?[[String(D.n),"Block "+r1(Pb.bl)+" × "+r1(Pb.bh)+" × "+r1(Pb.be)+" cm ("+rmA(D.m2)+" "+rmAU()+" de pared)"],[String(M.cem),"Cemento para pegar block (saco)"],[M.arena+" m³","Arena para pegar block"]]:[],
      fig:wb?poFigBlock(wb):null,
      chk:["Plomo y nivel cada pocas hiladas.","Columnas, refuerzo y soleras como diga el ingeniero.","Cada puerta y ventana con su dintel."]});
  }
  if(D.madera&&wMad){
    paso("armar","Armar las paredes de madera","Marca en las dos soleras dónde va cada paral, arma la pared acostada y clava 2 clavos de 16d en cada punta de paral.",{
      rows:filas("O",/^obw-(m\d|mc\d|pt|plyc|plya|c16|c10)/),fig:poFigMadera(wMad),
      chk:["Cabezales y parales de apoyo en cada puerta y ventana.","Diagonales iguales antes de forrar.","Solera sobre concreto: madera curada."]});
    paso("levantar","Levantar, aplomar y anclar","Levanta cada pared, arrióstrala y ánclala. La segunda solera de arriba traslapa en las esquinas y amarra las paredes.",{
      rows:filas("O",/^obw-per/),chk:["A plomo en las dos puntas.","Arriostres temporales puestos.","Pernos apretados con arandela."]});
    if(D.ext){
      var we=poPared(D,"madera",function(E){return E.ext?E.D.L:0});
      paso("forro","Forro de afuera y barrera de humedad","Forra las paredes de afuera y cúbrelas con la barrera, de abajo hacia arriba.",{
        rows:filas("O",/^obw-(osb|wrap|c8)/),fig:we?poFigMadera(we,{ais:0,yeso:0,elec:0}):null,
        chk:["3 mm (⅛″) de separación entre láminas.","Barrera traslapada: la de arriba encima de la de abajo.","Orillas de puertas y ventanas selladas."]});
    }
  }
  if(D.yeso){
    var wy=poPared(D,"yeso");
    paso("yeso","Estructura de tabla yeso","Canal en el piso y en el techo, y los postes a plomo según el plano de frame.",{
      rows:filas("O",/^oby[pc]/),fig:wy?poFigYeso(wy):null,chk:["Refuerzos donde van muebles colgados, TV o barras.","Vanos de puertas a plomo."]});
  }
  if(D.arriba.length)paso("arriba","Entrepiso y niveles de arriba","La losa o el entrepiso de viguetas lo define el ingeniero. Cuando esté listo, repite las paredes en: "+D.arriba.map(function(v){return v.n||"el nivel de arriba"}).join(", ")+".",{
    chk:["Hueco de las gradas como en el plano.","Bajadas de drenaje y subidas de electricidad en su lugar."]});
  var techo=filas("O",/^obt/);
  if(techo.length)paso("techo","Techo","Estructura y lámina según la lista. Amarra bien el techo a las paredes.",{rows:techo,chk:["Pendiente como en el plano.","Lámina traslapada hacia abajo y la cumbrera al final.","Canales y bajadas del agua de lluvia."]});
  if(D.vent+D.puer)paso("vanos","Puertas y ventanas","Son "+D.vent+(D.vent===1?" ventana y ":" ventanas y ")+D.puer+(D.puer===1?" puerta.":" puertas.")+" Mide cada hueco en la obra antes de pedirlas.",{chk:["Hueco a plomo, nivel y escuadra.","Ventanas selladas por fuera.","Cada puerta abre hacia donde dice el plano."]});
  if(elec){
    var we2=D.madera?poPared(D,"madera",function(E){try{return madElec(E).length}catch(_){return 0}}):null;
    paso("elec","Electricidad antes de cerrar","Cajas, tubería y cable: "+tomas+(tomas===1?" toma, ":" tomas, ")+luces+(luces===1?" luz y ":" luces y ")+sws+(sws===1?" interruptor.":" interruptores."),{
      rows:filas("B"),fig:we2?poFigMadera(we2,{acab:0,wrap:0,osb:0,ais:0}):null,
      chk:["Al menos "+(pies?"6″":"15 cm")+" de cable libre en cada caja.","Alturas como en la vista de cada pared.","Tomas GFCI cerca del agua y afuera."]});
  }
  if(agua.length)paso("agua","Agua potable","Tubería de agua antes de cerrar paredes y piso.",{rows:agua,chk:["Prueba de presión sin fugas.","Llaves de paso a mano."]});
  if(D.madera||D.yeso)paso("foto","Revisar antes de cerrar","Es la última vez que se ve lo de adentro. Toma fotos de cada pared abierta: sirven para no romper tubos después.",{chk:["Instalaciones probadas.","Inspección, si la municipalidad la pide.","Fotos guardadas."]});
  var cerrar=[];
  if(D.block)cerrar.push("Repello y cernido del block: unos "+rmA(D.m2*2)+" "+rmAU()+" (las dos caras).");
  if(D.madera)cerrar.push((D.ext?"Aislante en las paredes de afuera. ":"")+"Tabla yeso, cinta y masilla en las de madera.");
  if(D.yeso)cerrar.push("Forra con tabla yeso, cinta y masilla los tabiques.");
  paso("cerrar","Cerrar las paredes",cerrar.join(" "),{rows:filas("O",/^obw-(ais|ty|torn|cinta|masilla)/).concat(filas("O",/^oby$/)),chk:[
    D.block?"Block húmedo antes de repellar; revisa con regla y plomada.":"",D.madera||D.yeso?"Juntas de las planchas alternadas.":"",D.madera||D.yeso?"Tornillos hundidos sin romper el papel.":""]});
  var cielo=filas("O",/^obc/);
  if(cielo.length)paso("cielo","Cielo falso","Nivela con láser o manguera de nivel, pon el ángulo de la orilla y la estructura, y al final las planchas.",{rows:cielo,chk:["Luces y ductos listos antes de cerrar.","Estructura a nivel."]});
  var piso=filas("O",/^ob[pgs]/);
  if(piso.length)paso("piso","Piso","Presenta las piezas en seco y deja los cortes en el lado que menos se ve.",{rows:piso,chk:["Base limpia y a nivel.","Guarda unas piezas de repuesto.","La sisa, cuando el pegamento ya secó."]});
  if(elec)paso("pruebas","Tablero, piezas y pruebas","Conecta el tablero y las piezas, y rotula cada circuito.",{rows:filas("C").concat(filas("M")),chk:["Sin corriente mientras se conecta (bloqueado y comprobado).","Polaridad y tierra en cada toma.","El botón de prueba de cada GFCI lo dispara."]});
  paso("entrega","Entrega","Limpia y entrega la casa con el plano final, el archivo para CAD y las fotos.",{chk:["Todos los pasos marcados como hechos.","Garantías, llaves y el plano en manos del dueño."]});
  return P;
}
function poHecho(k){return!!(S.par&&S.par.po&&S.par.po[k])}
function poMarcar(k){if(!S.par.po||typeof S.par.po!=="object")S.par.po={};if(S.par.po[k])delete S.par.po[k];else S.par.po[k]=1;commit()}

/* ---------- en pantalla ---------- */
function poSVG(fig,fs,hmax){
  var W=fig.w||Math.max(380,Math.min(760,(fig.largo||3)*170)),sv=document.createElementNS(NS,"svg"),g=el(sv,"g",{});
  var alto=fig.draw(g,0,0,W,fig.max||hmax,fs);if(!alto)return null;
  sv.setAttribute("viewBox","0 0 "+f1(W)+" "+f1(alto));sv.setAttribute("class","frfig pofig");
  sv.style.minWidth=Math.max(300,Math.round(W*.72))+"px";sv.style.maxWidth=Math.round(W*1.25)+"px";
  return sv;
}
function openPlanObra(){closeMenu();var d=$("dlg");if(d)d.hidden=true;SDG.stack=[];sdGo(poView)}
function poView(root){
  var P=null,figs={},abierto={};
  function paint(){
    var old=root.querySelector(".sdb"),y=old?old.scrollTop:0;
    root.textContent="";
    root.appendChild(sdHead("Plan de obra",{back:sdClose,backTxt:"✕",backLabel:"Cerrar"}));
    var sc=h("div",{class:"sdb"}),b=h("div",{class:"powrap"});sc.appendChild(b);root.appendChild(sc);
    try{if(!P)P=poPasos()}catch(e){try{console.error(e)}catch(_){}P=[]}
    if(!P.length){b.appendChild(h("p",{class:"sdi",text:"Dibuja las paredes de la casa y aquí salen los pasos para construirla."}));return}
    var n=P.filter(function(p){return poHecho(p.k)}).length,msg=h("p",{class:"msg"});
    function say(t,bad){msg.textContent=t||"";msg.className="msg"+(bad?" bad":"")}
    b.appendChild(h("p",{class:"sdi",text:"Los pasos en orden, con los materiales de este plano. Marca «Hecho» para llevar el avance."}));
    b.appendChild(h("div",{class:"pobar"},[h("i",{style:"width:"+Math.round(n*100/P.length)+"%"})]));
    b.appendChild(h("p",{class:"sdi pocuenta",text:n+" de "+P.length+" pasos hechos"}));
    var acts=h("div",{class:"sdrow"});
    function fuente(){var pg=poPaginas();return{total:pg.length,size:function(i){return pg[i].size()},draw:function(i,g){pg[i].draw(g)},k:1.6,q:.84}}
    if(DL||!dlAsked)acts.appendChild(mkBtn("Guardar PDF","on",function(){ptGuardar(fuente(),say,"Plan de obra")},"Guardar el plan de obra en PDF para la cuadrilla"));
    acts.appendChild(mkBtn("Imprimir",DL?"":"on",function(){ptImprimir(fuente(),say)},"Imprimir el plan de obra"));
    b.appendChild(acts);b.appendChild(msg);
    P.forEach(function(p,i){
      var ok=poHecho(p.k),card=h("section",{class:"pocard"+(ok?" ok":""),"data-k":p.k});
      card.appendChild(h("div",{class:"pohd"},[h("b",{class:"pon",text:String(i+1)}),h("h3",{text:p.t}),mkTog("Hecho",ok,function(){poMarcar(p.k);paint()},"Marcar este paso como hecho")]));
      if(ok&&!abierto[p.k]){
        var ver=h("button",{type:"button",class:"polink",text:"Ver el paso"});
        ver.addEventListener("click",function(){abierto[p.k]=1;paint()});card.appendChild(ver);b.appendChild(card);return;
      }
      card.appendChild(h("p",{class:"pod",text:p.d}));
      if(p.fig){
        if(figs[p.k]===undefined){try{figs[p.k]=poSVG(p.fig,12,380)}catch(e){try{console.error(e)}catch(_){}figs[p.k]=null}}
        if(figs[p.k])card.appendChild(h("div",{class:"frw"},[figs[p.k]]));
      }
      if(p.rows.length){
        var t=h("table",{class:"frm"});
        p.rows.slice(0,8).forEach(function(f){t.appendChild(h("tr",null,[h("td",{class:"n",text:String(f[0])}),h("td",{text:f[1]})]))});
        card.appendChild(t);
        if(p.rows.length>8)card.appendChild(h("p",{class:"fine",text:"Y "+(p.rows.length-8)+" más: están en la Lista."}));
      }
      if(p.chk.length)card.appendChild(h("ul",{class:"pochk"},p.chk.map(function(s){return h("li",{text:s})})));
      b.appendChild(card);
    });
    b.appendChild(h("p",{class:"fine",text:PO_NOTA}));
    sc.scrollTop=y;
  }
  paint();
}

/* ---------- en PDF: hojas carta acostadas a dos columnas ---------- */
var _pc=null;
/* parte un texto en líneas midiendo con la letra de las hojas (textW mide con la letra a mano, más angosta) */
function poLineas(s,fs,w,fw){
  if(!_pc)_pc=document.createElement("canvas").getContext("2d");
  _pc.font=(fw||400)+" "+fs+"px Helvetica, Arial, sans-serif";
  var out=[],cur="";
  String(s).split(/\s+/).forEach(function(p){var t=cur?cur+" "+p:p;if(cur&&_pc.measureText(t).width>w){out.push(cur);cur=p}else cur=t});
  if(cur)out.push(cur);
  return out.length?out:[""];
}
function poBloque(p,i,ancho){   // título, explicación, dibujo, materiales y revisión de un paso, con su alto
  var partes=[],alto=0;
  function poner(h,fn){var y=alto;partes.push(function(g,x,y0){fn(g,x,y0+y)});alto+=h}
  poner(24,function(g,x,y){
    el(g,"circle",{cx:x+11,cy:y+11,r:11,fill:"#1f2fbf"});poTexto(g,x+11,y+15.5,String(i+1),12,{an:"middle",fw:700,col:"#fff"});
    poTexto(g,x+30,y+16,p.t,15,{fw:700});
    el(g,"rect",{x:x+ancho-66,y:y+3,width:14,height:14,rx:3,fill:poHecho(p.k)?"#1f8a4c":"#fff",stroke:"#55607f","stroke-width":1.2});
    poTexto(g,x+ancho-48,y+15,"Hecho",11,{col:"#55607f"});
  });
  var d=poLineas(p.d,11.5,ancho-6);
  poner(d.length*15+4,function(g,x,y){d.forEach(function(s,j){poTexto(g,x,y+11+j*15,s,11.5)})});
  if(p.fig){
    var tmp=document.createElementNS(NS,"g"),hf=0,max=p.fig.w?330:215;
    try{hf=p.fig.draw(tmp,0,0,ancho,max,10)}catch(e){try{console.error(e)}catch(_){}}
    if(hf)poner(hf+6,function(g,x,y){p.fig.draw(g,x,y,ancho,max,10)});
  }
  p.rows.slice(0,10).forEach(function(f){
    var l=poLineas(f[1],10.5,ancho-62);
    poner(l.length*13+3,function(g,x,y){poTexto(g,x+50,y+10,String(f[0]),10.5,{an:"end",fw:700});l.forEach(function(s,j){poTexto(g,x+56,y+10+j*13,s,10.5)});el(g,"line",{x1:x,y1:y+l.length*13+1.5,x2:x+ancho,y2:y+l.length*13+1.5,stroke:"#dfe3ee","stroke-width":.8})});
  });
  if(p.rows.length>10)poner(14,function(g,x,y){poTexto(g,x+56,y+10,"Y "+(p.rows.length-10)+" más: están en la lista de materiales.",10,{col:"#55607f"})});
  if(p.chk.length)poner(5,function(){});
  p.chk.forEach(function(s){
    var l=poLineas(s,11,ancho-24);
    poner(l.length*14+2,function(g,x,y){el(g,"rect",{x:x+2,y:y+2,width:9,height:9,rx:2,fill:"none",stroke:"#55607f","stroke-width":1});l.forEach(function(t,j){poTexto(g,x+18,y+10.5+j*14,t,11)})});
  });
  return{h:alto,draw:function(g,x,y){partes.forEach(function(fn){fn(g,x,y)})}};
}
function poPaginas(){
  var P=poPasos();if(!P.length)return[];
  var ANCHO=500,ARRIBA=72,ABAJO=815,hojas=[],hoja=[],col=0,y=ARRIBA;
  P.forEach(function(p,i){
    var bl=poBloque(p,i,ANCHO);
    if(y>ARRIBA&&y+bl.h>ABAJO){col++;y=ARRIBA;if(col>1){hojas.push(hoja);hoja=[];col=0}}
    hoja.push({bl:bl,x:col?565:35,y:y});y+=bl.h+20;
  });
  if(hoja.length)hojas.push(hoja);
  return hojas.map(function(hj,n){return{size:function(){return[1100,850]},draw:function(g){
    el(g,"rect",{x:0,y:0,width:1100,height:850,fill:"#fff"});
    poTexto(g,35,40,"Plan de obra paso a paso",22,{fw:700});
    poTexto(g,1065,40,"Hoja "+(n+1)+" de "+hojas.length,12,{an:"end",col:"#55607f"});
    el(g,"line",{x1:35,y1:52,x2:1065,y2:52,stroke:"#1f2a44","stroke-width":1});
    el(g,"line",{x1:550,y1:66,x2:550,y2:820,stroke:"#dfe3ee","stroke-width":1});
    hj.forEach(function(q){q.bl.draw(g,q.x,q.y)});
    poTexto(g,35,836,PO_NOTA,10,{col:"#55607f"});
  }}});
}
