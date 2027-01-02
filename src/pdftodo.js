/* ================= PDF COMPLETO: todo el proyecto en un solo archivo =================
   Junta las hojas que antes salían en PDF separados: los planos de cada nivel, el unifilar y la lista de materiales, la casa (pisos,
   fachadas y cortes), las paredes de cada ambiente y los muebles (ficha, armado, piezas, para comprar y láminas de corte).
   Cada parte se puede quitar; se recuerda en este aparato. */
var PT_SEC=[["plano","Planos","Cada nivel o vista del plano"],["lista","Unifilar y lista","El diagrama unifilar y la lista de materiales eléctricos"],
  ["casa","Casa: fachadas y cortes","Los pisos en volumen, las cuatro fachadas y los cortes"],["paredes","Paredes de cada ambiente","Cada pared vista de frente, con alturas"],
  ["frame","Tabla yeso: frame y láminas","La estructura, los cortes de las láminas y los materiales de cada pared de tabla yeso"],
  ["madera","Madera: frame y lista de corte","El frame, la lista de corte y los materiales de cada pared de madera"],
  ["muebles","Muebles: ficha, piezas y cortes","Cada mueble armado, sus piezas, qué comprar y cómo cortar"],
  ["plan","Plan de obra paso a paso","Los pasos de la construcción, con dibujos, materiales y qué revisar"]];
var PT_KEY=KEY+"-ptodo";
function ptOpc(){
  var o={},v=null;
  try{v=JSON.parse(localStorage.getItem(PT_KEY)||"null")}catch(_){}
  PT_SEC.forEach(function(s){o[s[0]]=!(v&&v[s[0]]===0)});
  return o;
}
function ptOpcPon(k,on){
  var o=ptOpc(),g={};o[k]=on;
  PT_SEC.forEach(function(s){g[s[0]]=o[s[0]]?1:0});
  try{localStorage.setItem(PT_KEY,JSON.stringify(g))}catch(_){}
}
/* cada parte devuelve sus hojas: {size() → [ancho, alto], draw(g)} */
function ptPlano(){
  var out=[],nH=hojaCount(),i;
  for(i=0;i<nH;i++)(function(i){out.push({size:function(){return withPage(i,nH,function(){return[PW,PH]})},draw:function(g){withPage(i,nH,function(){drawPlan(g)})}})})(i);
  return out;
}
function ptLista(){
  var pages=pdfPages().pages;
  return pages.map(function(_,j){return{size:function(){return[850,1100]},draw:function(g){drawListSheet(g,j,pages)}}});
}
function ptCasa(){
  var D=casaData();if(!D)return[];
  return casaTodas(D).map(function(p){return{size:function(){return[p.w,p.h]},draw:function(g){p.draw(g)}}});
}
/* las paredes de cada ambiente, nivel por nivel: hasta cuatro vistas por hoja */
function ptParedes(){
  var out=[];
  grPisos().forEach(function(v){
    var cuartos=detEn(v.i,function(){
      return ambList().map(function(inf){return{id:inf.r.id,n:inf.r.n||"Cuarto",k:ambCaras(inf).length}});
    });
    cuartos.forEach(function(c){
      var n=Math.ceil(c.k/4),j;
      for(j=0;j<n;j++)(function(j){
        out.push({size:function(){return[850,1100]},draw:function(g){detEn(v.i,function(){ptDibPared(g,c,v.n,j,n)})}});
      })(j);
    });
  });
  return out;
}
function ptDibPared(g,c,nivel,j,n){
  var inf=null;
  ambList().forEach(function(q){if(q.r.id===c.id)inf=q});
  el(g,"rect",{x:0,y:0,width:850,height:1100,fill:PAPER});
  tx(g,40,56,"Paredes de "+c.n+(n>1?" ("+(j+1)+" de "+n+")":""),{size:32,cls:"hand",jit:0});
  tx(g,40,80,(nivel?nivel+" · ":"")+"vistas de frente desde adentro, con alturas",{size:15,fill:"#55607f",jit:0});
  if(!inf)return;
  var caras=ambCaras(inf).slice(j*4,j*4+4),cortas=caras.every(function(q){return q.len<=4.2});      // paredes cortas: dos por fila, se ven al doble
  caras.forEach(function(q,i){
    var x=cortas?40+(i%2)*395:40,y=cortas?100+Math.floor(i/2)*488:100+i*244,an=cortas?375:802,al=cortas?430:212;
    var t="Pared "+AMB_LADO[q.lado]+" · "+lenTextM(q.len),c2=q.al?"contiguo: "+q.al:"";
    var sv=el(g,"svg",{x:x-16,y:y+(cortas?44:26),width:an,height:al});
    tx(g,x,y+18,cortas||!c2?t:t+" · "+c2,{size:17,jit:0});
    if(cortas&&c2)tx(g,x,y+36,c2,{size:14,fill:"#55607f",jit:0});
    alzMini(sv,q.wid,q.sg,an,al,q.xa,q.xb);
    sv.setAttribute("font-family","Helvetica, Arial, sans-serif");
  });
}
function ptMuebles(){
  var all=dzPlacedAll(),items,G,P;
  if(!all.length)return[];
  items=all.map(function(a){return{lab:a.lab+(a.sheet?" ("+a.sheet+")":""),res:dzRunOf(a.o,a.ud,a.ppm),o:a.o,ud:a.ud}});
  G=dzGroups(items,dzKerf(),dzTrim());G.multi=true;G.mue=dzvMue(items);
  P=dzpBuild(G,"el plano",400);      // aquí van todas las láminas de corte
  return P.map(function(p,j){return{size:function(){return[p.w,p.h]},draw:function(g){dzpDraw(g,P,j)}}});
}
var PT_FN={plano:ptPlano,lista:ptLista,casa:ptCasa,paredes:ptParedes,frame:frPaginas,madera:madPaginas,muebles:ptMuebles,plan:poPaginas};
/* todas las partes ya armadas: {k: [hojas]}; la que falle queda vacía y se avisa */
function ptPartes(){
  var out={},mal=[];
  PT_SEC.forEach(function(s){try{out[s[0]]=PT_FN[s[0]]()}catch(e){out[s[0]]=[];mal.push(s[1]);try{console.error(e)}catch(_){}}});
  return{p:out,mal:mal};
}
function ptSrc(partes,opc){
  var P=[];
  PT_SEC.forEach(function(s){if(opc[s[0]])P=P.concat(partes[s[0]])});
  return{total:P.length,size:function(i){return P[i].size()},draw:function(i,g){P[i].draw(g)},k:1.6,q:.84};   // k y q: para que un archivo de cientos de hojas no pese de más
}
function openPdfTodo(){closeMenu();SDG.stack=[];sdGo(ptView)}
function ptView(root){
  var R=ptPartes(),body=h("div",{class:"sdb"}),msg=h("p",{class:"msg"});
  function say(t,bad){msg.textContent=t||"";msg.className="msg"+(bad?" bad":"")}
  root.appendChild(sdHead("PDF completo",{back:sdClose,backTxt:"✕",backLabel:"Cerrar"}));
  root.appendChild(body);
  function draw(){
    var opc=ptOpc(),src=ptSrc(R.p,opc),list=h("div",{class:"ptl"}),acts=h("div",{class:"sdrow"});
    body.textContent="";
    body.appendChild(h("p",{class:"sdi",text:"Todo el proyecto en un solo archivo. Toca una parte para quitarla o ponerla."}));
    PT_SEC.forEach(function(s){
      var n=R.p[s[0]].length,row=h("div",{class:"sdrow ptr"});
      row.appendChild(mkTog(s[1],opc[s[0]]&&n>0,function(){ptOpcPon(s[0],!opc[s[0]]);draw()},s[2],""));
      row.appendChild(h("small",{class:"fine",text:n?(n+(n===1?" hoja":" hojas")):"nada todavía"}));
      list.appendChild(row);
    });
    body.appendChild(list);
    if(R.mal.length)body.appendChild(h("p",{class:"sdinfo bad",text:"No se pudo preparar: "+R.mal.join(", ")+"."}));
    body.appendChild(h("p",{class:"sdi",text:"En total: "+src.total+(src.total===1?" hoja.":" hojas.")}));
    if(DL||!dlAsked)acts.appendChild(mkBtn("Guardar PDF","on",function(){ptGuardar(ptSrc(R.p,ptOpc()),say)},"Guardar todo en un solo PDF"));
    acts.appendChild(mkBtn("Imprimir",DL?"":"on",function(){ptImprimir(ptSrc(R.p,ptOpc()),say)},"Imprimir todas las hojas elegidas"));
    body.appendChild(acts);body.appendChild(msg);
    body.appendChild(h("p",{class:"fine",text:"La cotización va aparte porque es para el cliente."}));
  }
  draw();
}
function ptGuardar(src,say,nombre){
  if(!src.total){say("No hay hojas elegidas.",true);return}
  if(!DL){ptImprimir(src,say);return}
  if(exporting){say("Espera un momento: se está armando otro PDF.",true);return}
  exporting=true;say("Preparando el PDF…");
  cpFree0(function(){
    pdfBlob(function(i,n){say("Preparando el PDF… hoja "+i+" de "+n)},function(){return false},src).then(function(b){
      exporting=false;saveFile(cpName(nombre||"Proyecto completo","pdf"),b,say,"PDF guardado, con "+src.total+" hojas.");
    },function(e){exporting=false;try{console.error(e)}catch(_){}say("No se pudo hacer el PDF. Prueba quitando una parte.",true)});
  });
}
/* un respiro para que se pinte el aviso antes de ponerse a dibujar */
function cpFree0(fn){setTimeout(fn,30)}
function ptImprimir(src,say){
  if(!src.total){say("No hay hojas elegidas.",true);return}
  if(exporting){say("Espera un momento: se está armando otro PDF.",true);return}
  try{buildPrint(src);window.print();say("Se abrió la impresión: ahí puedes guardar como PDF.")}
  catch(e){try{console.error(e)}catch(_){}say("Aquí no se puede imprimir: usa «Guardar PDF».",true)}
}
