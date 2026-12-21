/* ================= ATAJOS JUNTO AL ENGRANAJE (barra mínima del celular) =================
   A la derecha del engranaje, la píldora de abajo lleva la flecha de seleccionar (siempre la primera: suelta la herramienta y vuelve a Mover),
   de segundo SIEMPRE lo último que usaste (pese lo que pese; se guarda en el aparato) y, después, los botones que más usas, para tenerlos a un toque
   y no a un deslizamiento y otro toque.
   · Cada vez que eliges una herramienta o abres una opción (de la tira de una categoría, de la barra de siempre, del abanico o de una ventana
     como «Más símbolos») ese botón suma un punto. Lo que se busca en una ventana (más símbolos, muebles, tuberías) suma doble: costó más llegar.
   · Los puntos se olvidan de a poco (la mitad cada 14 días): lo que usabas hace un mes ya pesa poco y lo de esta semana manda.
   · Con poco uso mandan las importancias de siempre (toma, luz, interruptor, pared, puerta, ventana, medida…): desde el primer día hay buenos atajos.
   · El orden es estable: un botón solo sube, baja o entra si le gana con claridad (un punto) al de al lado, así no se barajan de un toque a otro
     y la mano se acostumbra. Una herramienta que no es de las de partida entra al lugar de atajos con unos dos usos y llega al primero con unos tres.
   · Cuántos caben depende del ancho: la flecha siempre y luego los que haya lugar (hasta cinco más en el celular y hasta nueve en el ordenador, donde cada uno lleva su nombre debajo): lo último que usaste primero y después los de más peso, sin repetirlo.
   · Lo que se usó y no está en ninguna tira (un símbolo de «Más símbolos») también se ofrece: se arma su botón con su dibujo.
   Lo aprendido se queda en este aparato; en Ajustes › «Atajos junto al engranaje» se apagan o se borran. */
var DKQK=KEY+"-atajos",DKQ={u:{},o:[],l:"",sc:{},w:0,cap:0,via:0,viaT:0,dirty:1};
var DKQ_HALF=14*864e5,DKQ_MAX=5,DKQ_WIDE=9,DKQ_H=1,DKQ_KEEP=80;
/* cuántos atajos caben de más junto a la flecha: cinco en el celular, nueve en una pantalla ancha */
function dkqMax(){return dockWide()?DKQ_WIDE:DKQ_MAX}
/* lo que no se ofrece como atajo: «Más» abre una ventana, el zoom lo hace el pellizco, la ayuda y lo de instalar casi no se usan, y las hojas ya están arriba */
var DKQ_NO={"mas":1,"a:Acercar":1,"a:Alejar":1,"a:Instalar":1,"a:Cómo se usa":1,"a:Hojas":1};
/* importancia de partida (un uso vale 1 punto): lo que pesa en un plano eléctrico va primero */
var DKQ_IMP={t120:2,luz:1.9,sw:1.8,wall:1.6,door:1.3,win:1.2,dim:1,tab:.9,txt:.9,room:.8,multi:.8,t240:.7,
  "a:Recorrido":.6,"a:Solo plano":.5,"a:Cargas":.5,"a:Ver todo":.4,arrow:.4};

function dkqOn(){return PAN.q!==0}
function dkqSet(v){PAN.q=v?1:0;panSave();DKQ.dirty=1;dockSync()}
function dkqId(it){return it.kind==="a"?"a:"+it.n:dkToolId(it)}
function dkqLoad(){
  var o=null,u,k,e,n=0;
  DKQ.u={};DKQ.o=[];DKQ.l="";
  try{o=JSON.parse(localStorage.getItem(DKQK)||"null")}catch(_){}
  if(!o||typeof o!=="object")return;
  u=(o.u&&typeof o.u==="object")?o.u:{};
  for(k in u){
    if(!Object.prototype.hasOwnProperty.call(u,k)||k.length>40)continue;
    e=u[k];
    if(!(e instanceof Array)||!(e[0]>0)||!(e[0]<1e4)||!(e[1]>0))continue;
    DKQ.u[k]=[+e[0],+e[1]];
    if(++n>=DKQ_KEEP)break;
  }
  if(o.o instanceof Array)DKQ.o=o.o.filter(function(k,i){return typeof k==="string"&&k.length<=40&&o.o.indexOf(k)===i}).slice(0,dkqMax());
  if(typeof o.l==="string"&&o.l.length<=40&&o.l!=="select"&&o.l!=="mas"&&!DKQ_NO[o.l])DKQ.l=o.l;      // lo último que usaste
}
function dkqSave(){try{localStorage.setItem(DKQK,JSON.stringify({u:DKQ.u,o:DKQ.o,l:DKQ.l}))}catch(_){}}
/* los puntos de un botón ahora: lo usado (con su olvido) más su importancia de partida */
function dkqScore(id,now){
  var e=DKQ.u[id],s=DKQ_IMP[id]||.3;
  if(e)s+=e[0]*Math.pow(.5,Math.max(0,now-e[1])/DKQ_HALF);
  return s;
}
/* suma un punto (o w) a un botón */
function dkqUse(id,w){
  if(!id||id==="select"||id==="mas")return;
  if(!DKQ_NO[id])DKQ.l=id;                   // lo último que usaste va siempre de segundo
  var now=Date.now(),e=DKQ.u[id],n=(e?e[0]*Math.pow(.5,Math.max(0,now-e[1])/DKQ_HALF):0)+(w||1),ks,i;
  DKQ.u[id]=[Math.round(n*1000)/1000,now];
  ks=Object.keys(DKQ.u);
  if(ks.length>DKQ_KEEP){          // se quedan los que más pesan
    ks.sort(function(a,b){return dkqScore(b,now)-dkqScore(a,now)});
    for(i=DKQ_KEEP;i<ks.length;i++)delete DKQ.u[ks[i]];
  }
  dkqRank();dkqSave();DKQ.dirty=1;
}
function dkqReset(){DKQ.u={};DKQ.o=[];DKQ.l="";dkqSave();DKQ.dirty=1;dockSync()}
/* todo lo que se puede ofrecer: lo de cada tira (nada se repite), como botón nuevo cada vez */
function dkqItems(){
  var map={},order=[];
  DKCAT.forEach(function(c){
    dkData(c.k).forEach(function(sec){sec.forEach(function(it){
      var id=dkqId(it);
      if(!id||DKQ_NO[id]||id==="select"||map[id])return;
      map[id]=it;order.push(id);
    })});
  });
  Object.keys(DKQ.u).concat(DKQ.l?[DKQ.l]:[]).forEach(function(id){        // lo usado que no está en ninguna tira (un símbolo de «Más símbolos»)
    var it;
    if(map[id])return;
    it=dkqMake(id);
    if(it){map[id]=it;order.push(id)}
  });
  return{map:map,order:order};
}
/* el botón de algo que se usó y no sale en las tiras: solo si de verdad existe (lo guardado en el aparato no se da por bueno) */
function dkqMake(id){
  var k;
  if(typeof id!=="string"||!id||id.length>40||id==="select"||id==="mas"||DKQ_NO[id]||id.indexOf("a:")===0)return null;
  if(id.indexOf("o:")===0){k=id.slice(2);return OB_T[k]?dkO(k):null}
  if(id.indexOf("pipe:")===0){k=id.slice(5);return pipeKind(k)?dkP(k):null}
  return fanOk(id)?dkT(id):null;
}
/* los mejores en orden: los de antes se quedan donde estaban salvo que otro les gane con claridad */
function dkqRank(reg){
  reg=reg||dkqItems();
  var now=Date.now(),sc={},L,rest,i,j,wk,sw,t;
  reg.order.forEach(function(k,ix){sc[k]=dkqScore(k,now)-ix*1e-4});
  L=DKQ.o.filter(function(k,ix){return!!reg.map[k]&&DKQ.o.indexOf(k)===ix});
  rest=reg.order.filter(function(k){return L.indexOf(k)<0}).sort(function(a,b){return sc[b]-sc[a]});
  while(L.length<dkqMax()&&rest.length)L.push(rest.shift());
  for(i=0;i<rest.length;i++){                 // el que llega entra si le gana con claridad al más flojo de los que están
    wk=0;
    for(j=1;j<L.length;j++)if(sc[L[j]]<sc[L[wk]])wk=j;
    if(sc[rest[i]]>sc[L[wk]]+DKQ_H)L[wk]=rest[i];else break;
  }
  for(i=0;i<dkqMax();i++){                    // y cada uno sube un lugar solo si le gana con claridad al de adelante
    sw=false;
    for(j=1;j<L.length;j++)if(sc[L[j]]>sc[L[j-1]]+DKQ_H){t=L[j];L[j]=L[j-1];L[j-1]=t;sw=true}
    if(!sw)break;
  }
  DKQ.o=L;DKQ.sc=sc;
  return L;
}
/* lo que se enseña, en este orden: la flecha, SIEMPRE lo último que usaste (pese lo que pese) y luego lo de más peso, sin repetirlo */
function dkqShown(reg){
  var o=dkqRank(reg),l=DKQ.l,ids=["select"],i;
  if(l&&reg.map[l])ids.push(l);else l="";
  for(i=0;i<o.length&&ids.length<=dkqMax();i++)if(o[i]!==l)ids.push(o[i]);
  return ids;
}
/* dibuja los atajos que quepan a la derecha del engranaje */
function dkqRender(){
  var E=DKEL;if(!E||!E.q)return;
  var q=E.q,W,reg,ids,lastOn,wide=dockWide();
  q.textContent="";E.qs.hidden=true;DKQ.dirty=0;DKQ.cap=0;
  if(!dkqOn()||!dockOn())return;
  W=E.wrap.clientWidth;DKQ.w=W;
  if(!W){DKQ.dirty=1;return}                  // todavía escondida: se arma cuando se vea
  reg=dkqItems();
  ids=dkqShown(reg);
  lastOn=ids.length>1&&!!DKQ.l&&ids[1]===DKQ.l;
  E.qs.hidden=false;
  ids.forEach(function(id){
    var it=id==="select"?{kind:"t",k:"select"}:reg.map[id],b=dkBtn(it),sp=b.querySelector("span");
    b.className="dq";b.setAttribute("data-q",id);
    if(sp){b.title=sp.textContent+tkSuf(b.getAttribute("data-tool"));if(wide)sp.className="dl";else b.removeChild(sp)}      // en pantalla ancha el nombre se queda debajo del icono
    if(id==="select"){b.title="Mover y seleccionar"+tkSuf("select");b.setAttribute("aria-label","Mover y seleccionar (la flecha): suelta la herramienta en uso")}
    else if(lastOn&&id===DKQ.l){b.setAttribute("data-last","1");b.title=(b.title||"")+" (lo último que usaste)";b.setAttribute("aria-label",(b.getAttribute("aria-label")||"")+": lo último que usaste")}
    q.appendChild(b);
  });
  /* se quitan de atrás hacia adelante los que no caben: la flecha queda mientras haya lugar para uno */
  while(q.lastChild&&E.dock.scrollWidth>E.dock.clientWidth+.5)q.removeChild(q.lastChild);
  DKQ.cap=q.children.length;
  if(!DKQ.cap)E.qs.hidden=true;
  dkqMark();
}
/* el atajo de lo que está en uso (o el estado de un interruptor como la cuadrícula) lleva el fondo marcado */
function dkqMark(){
  var E=DKEL;if(!E||!E.q)return;
  var bs=E.q.querySelectorAll(".dq"),i,b,t;
  for(i=0;i<bs.length;i++){
    b=bs[i];t=b.getAttribute("data-tool");
    b.classList.toggle("on",b._on?!!b._on():(!!t&&t===TOOL));
  }
}
/* de dónde viene el toque que elige una herramienta: la tira o los atajos (un punto; la tira, un poco más porque hubo que abrirla), las barras de
   siempre (un punto) o una ventana como «Más símbolos» (doble: costó llegar). Lo que se arma solo desde el programa no suma. */
function dkqVia(w){DKQ.via=w;DKQ.viaT=Date.now()}
function dkqClick(e){
  var n=e.target,w=0;
  while(n&&n.nodeType===1&&!w){
    if(n.id==="dockStrip")w=1.25;
    else if(n.id==="dockQ"||n.id==="tools")w=1;
    else if(n.id==="dlg")w=2;
    n=n.parentNode;
  }
  if(w)dkqVia(w);
}
function dkqTool(k){
  if(!DKQ.via)return;
  var w=DKQ.via,fresh=Date.now()-DKQ.viaT<800;
  DKQ.via=0;
  if(fresh&&k!=="select"&&!(w===2&&k==="multi"))dkqUse(k,w);
}
function dkqInit(){
  dkqLoad();
  document.addEventListener("click",dkqClick,true);
}
