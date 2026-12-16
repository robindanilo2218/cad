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
function symAltura(s){return typeof s.ah==="number"?s.ah:symAlturaDef(s.t)}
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
  return ks.map(function(k){return cnt[k]+" a "+lenTextM(k)}).join(" \u00b7 ");
}
/* la altura escrita en la barra de una pieza (en la unidad del plano) */
function symSetAltura(s,m){
  m=Math.round(clamp(m,0,6)*100)/100;
  var d=symAlturaDef(s.t);
  if(d!=null&&Math.abs(m-d)<.005)delete s.ah;else s.ah=m;
}
