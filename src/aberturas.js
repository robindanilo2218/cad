/* ================= ABERTURAS: ventanas, puertas y huecos =================
   Todas son entradas de S.wins, pegadas a una pared: {id, w (pared), off (desde el nodo A), len (ancho)} y, si no son una
   ventana corrediza de las de siempre:
     k  tipo: "f" ventana fija · "d" puerta (con hoja y arco) · "c" puerta corrediza · "h" hueco sin puerta
     al alto, en metros · an altura del antepecho (desde el piso), en metros, solo ventanas
     sd de qué lado de la pared abre la puerta (1 o -1) · hg bisagra: 0 junto al principio de la pared, 1 junto al final
   La pared se corta en la abertura, así los cuartos quedan cerrados y de ahí salen las caras, las áreas y la pintura. */
var DOORC="#b3641e";   // color de las puertas en los números y en la lista
var WIN_KINDS=[["v","Ventana"],["f","Ventana fija"],["d","Puerta"],["c","Puerta corrediza"],["h","Hueco sin puerta"]];
var WIN_AL={v:1.2,f:1.2,d:2.1,c:2.1,h:2.1};      // alto de siempre, en metros
var WIN_AN={v:.9,f:.9,d:0,c:0,h:0};              // antepecho de siempre, en metros
function winKind(v){var k=v&&v.k;return(k==="f"||k==="d"||k==="c"||k==="h")?k:"v"}
function winIsDoor(v){var k=winKind(v);return k==="d"||k==="c"||k==="h"}
function winKindName(v){var k=winKind(v);for(var i=0;i<WIN_KINDS.length;i++)if(WIN_KINDS[i][0]===k)return WIN_KINDS[i][1];return"Ventana"}
function winAl(v){return(v&&typeof v.al==="number")?v.al:WIN_AL[winKind(v)]}
function winAn(v){return(v&&typeof v.an==="number")?v.an:WIN_AN[winKind(v)]}
/* los campos de una abertura que se copian con ella (todo menos id, pared y lugar) */
function winExtra(v){
  var o={};
  if(v.k&&winKind(v)!=="v")o.k=v.k;
  if(typeof v.al==="number")o.al=v.al;
  if(typeof v.an==="number")o.an=v.an;
  if(v.sd===-1)o.sd=-1;
  if(v.hg===1)o.hg=1;
  return o;
}
function winCopyExtra(from,to){var x=winExtra(from);for(var k in x)to[k]=x[k];return to}
/* copia de una puerta o ventana: en la misma pared, en el primer hueco libre junto a la original
   (con 10 de aire si cabe; primero hacia donde crece la medida, si no hacia el otro lado) */
function winDup(v){
  var sp=winSpan(v);if(!sp)return;
  var L=sp.L,len=sp.len,occ=[],off,c;
  S.wins.forEach(function(q){if(q.w===v.w)occ.push([q.off,q.off+q.len])});
  function libre(x){
    if(x<-.01||x+len>L+.01)return false;
    for(var i=0;i<occ.length;i++)if(x<occ[i][1]-.01&&x+len>occ[i][0]+.01)return false;
    return true;
  }
  function mejor(g,bordes){
    var best=null,bd=1e9,cs=[];
    occ.forEach(function(r){cs.push(r[1]+g,r[0]-len-g)});
    if(bordes)cs.push(0,L-len);
    cs.forEach(function(x){x=r1(x);if(!libre(x))return;var d=Math.abs(x-sp.off);if(d<bd-.001){bd=d;best=x}});
    return best;
  }
  off=mejor(10,false);if(off==null)off=mejor(0,true);
  if(off==null){toast("No cabe otra igual en esta pared. Hazla más corta o cámbiala de pared.");return}
  c={id:newId("v"),w:v.w,off:off,len:r1(len)};winCopyExtra(v,c);lyrCopy(v,c);
  S.wins.push(c);normWins();lyrSeqReset();commit();selectObj({kind:"win",id:c.id});
}
/* deja una abertura con valores válidos (se usa al cargar un plano de afuera) */
function winClean(v){
  var k=winKind(v);if(k==="v")delete v.k;else v.k=k;
  if(typeof v.al==="number"&&v.al>=.1&&v.al<=6)v.al=Math.round(v.al*100)/100;else delete v.al;
  if(typeof v.an==="number"&&v.an>=0&&v.an<=5&&(k==="v"||k==="f"))v.an=Math.round(v.an*100)/100;else delete v.an;
  if(v.sd!==-1)delete v.sd;
  if(v.hg!==1)delete v.hg;
  if(k!=="d"){delete v.sd;delete v.hg}
}
function winSetKind(v,k){
  v.k=k;winClean(v);
}
/* alto o antepecho: lo que se escribe; si queda igual al de siempre se borra */
function winSetAl(v,m){
  m=Math.round(clamp(m,.1,6)*100)/100;
  if(Math.abs(m-WIN_AL[winKind(v)])<.0005)delete v.al;else v.al=m;
}
function winSetAn(v,m){
  m=Math.round(clamp(m,0,5)*100)/100;
  if(Math.abs(m-WIN_AN[winKind(v)])<.0005)delete v.an;else v.an=m;
}
/* de qué lado abre y dónde está la bisagra: devuelve {Hx,Hy: bisagra, Ox,Oy: el otro extremo, Ex,Ey: punta de la hoja abierta} */
function doorLeaf(v,s){
  var sd=v.sd===-1?-1:1,hg=v.hg===1?1:0,L=s.len;
  var Hx=hg?s.x2:s.x1,Hy=hg?s.y2:s.y1,Ox=hg?s.x1:s.x2,Oy=hg?s.y1:s.y2;
  return{Hx:Hx,Hy:Hy,Ox:Ox,Oy:Oy,Ex:Hx+s.nx*sd*L,Ey:Hy+s.ny*sd*L,L:L,
    sweep:((Ox-Hx)*(s.ny*sd*L)-(Oy-Hy)*(s.nx*sd*L))>0?1:0};
}
/* ---------- dibujo ---------- */
function winJambs(g,s){
  var ex=s.nx*(WH+1.5),ey=s.ny*(WH+1.5);
  ln(g,s.x1-ex,s.y1-ey,s.x1+ex,s.y1+ey,INK,1.7,{amp:.15,single:true,over:.2});
  ln(g,s.x2-ex,s.y2-ey,s.x2+ex,s.y2+ey,INK,1.7,{amp:.15,single:true,over:.2});
}
function doorGlyph(g,v,s){
  var k=winKind(v);
  winJambs(g,s);
  if(k==="h")return;
  if(k==="c"){
    /* corrediza: dos hojas, una un poco hacia cada cara, que se traslapan al medio */
    var o=WH*.42,L=s.len,m1=L*.56,m0=L*.44;
    ln(g,s.x1+s.nx*o,s.y1+s.ny*o,s.x1+s.ux*m1+s.nx*o,s.y1+s.uy*m1+s.ny*o,INK,1.9,{amp:.2,single:true});
    ln(g,s.x1+s.ux*m0-s.nx*o,s.y1+s.uy*m0-s.ny*o,s.x2-s.nx*o,s.y2-s.ny*o,INK,1.9,{amp:.2,single:true});
    return;
  }
  var d=doorLeaf(v,s);
  ln(g,d.Hx,d.Hy,d.Ex,d.Ey,INK,1.9,{amp:.2,single:true});
  el(g,"path",{d:"M"+f1(d.Ox)+" "+f1(d.Oy)+" A"+f1(d.L)+" "+f1(d.L)+" 0 0 "+d.sweep+" "+f1(d.Ex)+" "+f1(d.Ey),fill:"none",stroke:INK,"stroke-width":1.1,"stroke-dasharray":"4 3","stroke-linecap":"round",opacity:.7});
}
function winDraw(g,v){
  var s=winSpan(v);if(!s)return;
  var k=winKind(v);
  if(k==="d"||k==="c"||k==="h"){doorGlyph(g,v,s);return}
  if(k==="f"){winGlyph(g,s.x1,s.y1,s.x2,s.y2,s.nx,s.ny,true);return}
  winGlyph(g,s.x1,s.y1,s.x2,s.y2,s.nx,s.ny);
}
/* ---------- poner una ---------- */
/* ancho de siempre de cada tipo, en metros */
var WIN_W={v:.9,f:.9,d:.9,c:1.8,h:.9};
/* la que se agrega al tocar el plano cerca de una pared (null si no hay paredes) */
function addOpeningNear(x,y,k){
  var best=null,bd=1e9,q=null;
  S.walls.forEach(function(w){var g=wallGeom(w);if(!g)return;var r=distSeg(x,y,g.A.x,g.A.y,g.B.x,g.B.y);if(r.d<bd){bd=r.d;best=w;q=r}});
  if(!best)return null;
  var g=wallGeom(best),cap=(k==="v"||k==="f")?.6:.85,len=Math.min(snapTo(WIN_W[k]*S.ppm,5),Math.max(10,g.L*cap)),c=q.t*g.L;
  var off=clamp(snapTo(c-len/2,5),0,Math.max(0,g.L-len));
  var v={id:newId("v"),w:best.id,off:r1(off),len:r1(len)};
  if(k!=="v")v.k=k;
  /* una puerta abre hacia el lado de la pared donde se tocó (se cambia con un botón) */
  if(k==="d"&&((x-g.A.x)*g.nx+(y-g.A.y)*g.ny)<0)v.sd=-1;
  winClean(v);
  S.wins.push(v);normWins();return v;
}
/* el dibujo chiquito de la leyenda: cada tipo con su forma, centrado en (x, y) */
function winLegendGlyph(g,k,x,y){
  if(k==="v"||k==="f"){winGlyph(g,x-15,y,x+15,y,0,1,k==="f");return}
  var v={k:k,sd:-1,hg:0},s={x1:x-11,y1:y+4,x2:x+11,y2:y+4,ux:1,uy:0,nx:0,ny:1,len:22};
  doorGlyph(g,v,s);
}
/* campos de la abertura elegida: alto, antepecho y, en las puertas, de qué lado abre y dónde está la bisagra */
function winInsp(box,o){
  var k=winKind(o);
  var al=mkNum(lenNumM(winAl(o)),function(n){var c=selObj();if(!c)return;winSetAl(c,n);commit()},"Alto de la abertura en "+unName(),"len");
  box.appendChild(h("label",{class:"f"},["Alto ("+unAb()+")",al]));
  if(k==="v"||k==="f"){
    var an=mkNum(lenNumM(winAn(o)),function(n){var c=selObj();if(!c)return;winSetAn(c,n);commit()},"Altura del antepecho (del piso al borde de abajo del vidrio) en "+unName(),"len");
    box.appendChild(h("label",{class:"f"},["Antepecho ("+unAb()+")",an]));
  }
  if(k==="d"){
    box.appendChild(mkBtn("Abre al otro lado","",function(){var c=selObj();if(c){if(c.sd===-1)delete c.sd;else c.sd=-1;commit()}},"Cambiar hacia qué lado de la pared abre la puerta"));
    box.appendChild(mkBtn("Bisagra al otro lado","",function(){var c=selObj();if(c){if(c.hg===1)delete c.hg;else c.hg=1;commit()}},"Pasar la bisagra al otro extremo de la puerta"));
  }
}
