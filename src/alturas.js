/* ================= ALTURA DE CADA PIEZA =================
   Cada símbolo puede llevar la altura (m) a la que se monta, S.syms[].ah; sin ella vale la de los parámetros del recorrido
   (tomas 0.40, interruptores 1.20, tablero 1.50…). La usan el recorrido (las bajadas de tubo), la lista de materiales, el PDF,
   el texto para compartir y las tablas de medidas. */
/* la altura de siempre de ese tipo de pieza (m), o null si no tiene */
function symAlturaDef(t){
  var P=recPar(),h=recHeight(t,P);
  if(h!=null)return h;
  if(recKind(t)==="luz")return P.H;                   // las luces de techo van en el techo
  switch(t){
    case"caja":case"cro":return P.H;                  // cajas de paso y registros octagonales: en el techo
    case"crr":case"tv":case"dat":return P.hc;         // a la altura de las tomas
    case"reg":return 0;                               // el registro de concreto está en el suelo
    case"med":return P.hp;
    case"timb":return 1.5;
  }
  return null;
}
/* en qué hoja está una pieza (-1 si no está en el plano) */
function symHoja(s){
  var k;
  if(S.syms.indexOf(s)>=0)return S.hojas?S.cur:0;
  if(S.hojas)for(k=0;k<S.hojas.length;k++)if(k!==S.cur&&S.hojas[k].syms&&S.hojas[k].syms.indexOf(s)>=0)return k;
  return -1;
}
/* el alto del techo (m) donde está esa pieza, o null si ahí vale el de toda la casa (techo plano) */
function symCeil(s){var i=symHoja(s);return i<0?null:rmCeilAt(i,s.x,s.y)}
/* las piezas de techo (luces, cajas de paso y registros octagonales) van pegadas al techo */
/* el techo sobre un mueble puesto: el de su cuarto (si es inclinado, el punto más bajo sobre el mueble); fuera de un cuarto, el de la casa.
   El mismo que se ve en la vista de cada pared. propio = el cuarto tiene su alto definido */
function obHojaDe(o){
  if(S.objs&&S.objs.indexOf(o)>=0)return{act:1};
  var vs=hojaViews(),i;for(i=0;i<vs.length;i++)if((vs[i].objs||[]).indexOf(o)>=0)return vs[i];
  return null;
}
function obTecho(o){
  var t={h:(S.par&&S.par.ht>0)?S.par.ht:2.6,propio:false,r:null,incl:false},prev=S;
  try{
    var v=o&&o.x!=null&&obHojaDe(o),f,infos,inf=null,i;
    if(!v)return t;
    if(!v.act)S=viewHoja(v.i,prev);
    f=rmFaceAt(o.x,o.y);
    if(f){infos=rmInfos();for(i=0;i<infos.length;i++)if(infos[i].ok&&infos[i].f===f&&!infos[i].dup){inf=infos[i];break}}
    if(inf){
      t.r=inf.r;t.h=rmHt(inf.r);t.propio=inf.r.ht>0||rmRoofOn(inf.r);
      if(rmRoofOn(inf.r)&&inf.bb){t.h=Math.min.apply(null,obCorners(o,0).map(function(p){return rmRoofH(inf.r,inf.bb,p[0],p[1])}));t.incl=true}
    }
  }catch(_){}
  finally{S=prev}
  return t;
}
function symTecho(t){return recHeight(t,recPar())==null&&(recKind(t)==="luz"||t==="caja"||t==="cro"||t==="humo")}
/* la altura de siempre de esa pieza donde está: las de techo, a la altura del techo de ese punto (si el cuarto tiene techo inclinado) */
function symAlturaDefAt(s){
  var d=symAlturaDef(s.t),c;
  if(d!=null&&symTecho(s.t)){c=symCeil(s);if(c!=null)return c}
  return d;
}
function symAltura(s){return typeof s.ah==="number"?s.ah:symAlturaDefAt(s)}
/* «0.4 m» si todas van a la misma altura o «6 a 0.4 m · 2 a 1.1 m» si hay varias */
function alturaTxt(syms){
  var cnt={},ks=[];
  syms.forEach(function(s){
    var a=symAltura(s);if(a==null)return;
    var k=Math.round(a*100)/100;
    if(cnt[k]==null){cnt[k]=0;ks.push(k)}cnt[k]++;
  });
  if(!ks.length)return"";
  ks.sort(function(a,b){return a-b});
  if(ks.length===1)return lenTextM(ks[0]);
  if(ks.length>3)return ks.reduce(function(t,k){return t+cnt[k]},0)+" entre "+lenTextM(ks[0])+" y "+lenTextM(ks[ks.length-1]);      // por ejemplo, las luces de un techo inclinado: cada una a su altura
  return ks.map(function(k){return cnt[k]+" a "+lenTextM(k)}).join(" \u00b7 ");
}
/* la altura escrita en la barra de una pieza (en la unidad del plano) */
function symSetAltura(s,m){
  m=Math.round(clamp(m,0,6)*100)/100;
  var d=symAlturaDefAt(s);
  if(d!=null&&Math.abs(m-d)<.005)delete s.ah;else s.ah=m;
}
