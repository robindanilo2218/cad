/* ================= PRECIOS DE LAS TIENDAS =================
   build.py llena PROV con lo que cada catálogo de la carpeta «catalogos» marca con «para» (a qué fila de la Lista sirve).
   Un catálogo que subas con «para» le gana a lo que trae la app para esa tienda. Los precios están en quetzales. */
var PROV=@@PROVEEDORES@@;   // {f:"AAAA-MM-DD", t:[tiendas], i:{fila:[[tienda,precio,nombre,nota]]}}
var PROV_M=null;            // fila → {tienda en minúsculas: oferta}; se rehace si cambian tus catálogos

function provBase(){
  if(PROV_M)return PROV_M;
  var m={};
  Object.keys(PROV.i).forEach(function(k){
    var r=m[k]={};
    PROV.i[k].forEach(function(a){var l=PROV.t[a[0]];r[l.toLowerCase()]={l:l,p:a[1],n:a[2],o:a[3]||"",f:PROV.f,ref:1}});
  });
  catOwn().forEach(function(c){
    var lk=c.tienda.toLowerCase(),visto={};
    c.items.forEach(function(x){
      if(!x.x||!(x.p>0))return;
      var p=x.p/(x.q>1?x.q:1);
      String(x.x).split(",").forEach(function(k){
        k=k.trim();if(!k)return;
        var r=m[k]||(m[k]={});
        if(!visto[k]||p<r[lk].p){r[lk]={l:c.tienda,p:p,n:x.n,o:x.d||"",f:c.fecha||"",ref:1};visto[k]=1}
      });
    });
  });
  return PROV_M=m;
}
function provR(n){return Math.round(n*100)/100}
/* cuántos metros trae el tubo del catálogo («… × 3 m»); si no lo dice, 3 */
function provLargo(n){var m=/(\d+(?:[.,]\d+)?)\s*m\b/.exec(n||""),v=m?parseFloat(m[1].replace(",",".")):3;return v>=.5&&v<=12?v:3}
function provEsTubo(k){return/^tubo(34|1|114|112|2)?$/.test(k)}
function provOfertas(f){
  if(f.key==="cc")return provCentro(f);
  var r=provBase()[f.key];
  if(!r)return[];
  return Object.keys(r).map(function(k){
    var o=r[k];
    if(!provEsTubo(f.key))return o;
    /* tu lista cuenta piezas del largo que elegiste: el precio va en proporción */
    var L=provLargo(o.n);
    return{l:o.l,p:provR(o.p*tuboL()/L),n:o.n,o:o.o,f:o.f,ref:1,p0:o.p,largo:L};
  });
}
/* el renglón del tablero: en cada tienda, el tablero más barato donde caben los circuitos, más un flipón por circuito */
function provCentro(f){
  var br=f.r.br;
  if(!br)return[];
  var m=provBase(),pide={},polos=0,tab=Math.max(1,f.r.tab||0);
  Object.keys(br).forEach(function(b){
    var n=br[b],k="fl"+(b==="d20"?"20":b);
    if(!n)return;
    pide[k]=(pide[k]||0)+n;polos+=n*(/^2p/.test(b)?2:1);
  });
  var claves=Object.keys(pide),hay=claves.filter(function(k){return m[k]}),sin=claves.filter(function(k){return!m[k]}),tiendas={},orden=[];
  Object.keys(m).forEach(function(k){
    var t=/^cc(\d+)$/.exec(k);
    if(t)Object.keys(m[k]).forEach(function(lk){if(!tiendas[lk]){tiendas[lk]=[];orden.push(lk)}tiendas[lk].push({n:+t[1],o:m[k][lk]})});
  });
  return orden.map(function(lk){
    if(!hay.every(function(k){return m[k][lk]}))return null;
    var cs=tiendas[lk],max=Math.max.apply(null,cs.map(function(c){return c.n})),np=Math.max(tab,Math.ceil(polos/max)),best=null;
    cs.forEach(function(c){if(c.n*np>=polos&&(!best||c.o.p<best.o.p||(c.o.p===best.o.p&&c.n>best.n)))best=c});
    if(!best)return null;
    var sum=best.o.p*np,nf=0;
    hay.forEach(function(k){sum+=m[k][lk].p*pide[k];nf+=pide[k]});
    var det=np+(np===1?" tablero de ":" tableros de ")+best.n+" espacios"+(nf?" + "+nf+(nf===1?" flipón":" flipones"):"");
    if(sin.length)det+=" · aparte: "+sin.map(function(k){return pide[k]+" de "+(REC_BRK[k.slice(2)]||k.slice(2)+" A")}).join(", ");
    return{l:best.o.l,p:provR(sum),n:det,o:"",f:best.o.f,ref:1};
  }).filter(Boolean);
}
