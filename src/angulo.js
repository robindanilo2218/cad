/* ================= ÁNGULO DE LA PARED =================
   Se cuenta como una brújula: 0° es hacia arriba, 90° hacia la derecha, 180° hacia abajo y 270° hacia la izquierda
   (en el sentido del reloj), y va siempre del primer punto con que se dibujó la pared (A) al segundo (B).
   Al escribir otro ángulo la pared gira alrededor de su primer punto, que no se mueve, y conserva su largo.
   Las paredes que se juntan en el otro extremo lo siguen y las ventanas se quedan donde estaban sobre la pared. */
var angPivot="a";   // de qué punta gira: «a» el primer punto (lo normal) o «b» el segundo; no se guarda
function angNorm(d){d=((d%360)+360)%360;if(d>=359.99995)d=0;return d}
/* un decimal (las puntas de las paredes guardan décimas, así que más no es real); dos si pediste tres decimales */
function angDecs(){return unDec()>=3?2:1}
/* ángulo de una dirección (dx, dy en pantalla, con y hacia abajo) */
function angDir(dx,dy){return angNorm(Math.atan2(dx,-dy)*180/Math.PI)}
function angOf(w){var g=wallGeom(w);return g?angDir(g.B.x-g.A.x,g.B.y-g.A.y):0}
function angTxt(d){return fmtDec(d,angDecs(),false)}
/* «300», «300°», «87,5» → de 0 a 360; -60 vale 300 */
function parseAng(t){
  var s=String(t==null?"":t).trim().toLowerCase().replace(",",".").replace(/\s*(°|º|grados?|deg)$/,"");
  if(!/^-?(\d+(\.\d*)?|\.\d+)$/.test(s))return null;
  return angNorm(parseFloat(s));
}
/* hasta cuántos grados está de un ángulo recto (0, 90, 180 o 270) */
function angOff(a){var m=a%90;return Math.min(m,90-m)}
function angStraight(w){return angNorm(Math.round(angOf(w)/90)*90)}
/* dónde queda la punta que se mueve con ese ángulo (o null si la pared no existe) */
function angPlace(w,deg){
  var g=wallGeom(w);if(!g)return null;
  var rad=deg*Math.PI/180,sn=Math.sin(rad),cs=Math.cos(rad);
  if(Math.abs(sn)<1e-9)sn=0;if(Math.abs(cs)<1e-9)cs=0;
  var dx=sn*g.L,dy=-cs*g.L;
  return angPivot==="b"?{id:w.a,x:g.B.x-dx,y:g.B.y-dy}:{id:w.b,x:g.A.x+dx,y:g.A.y+dy};
}
function setWallAngle(w,deg){
  var q=angPlace(w,deg);if(!q)return false;
  if(q.x<2||q.y<2||q.x>PW-2||q.y>PH-2){toast("Con ese ángulo la pared se sale de la hoja");return false}
  moveNode(q.id,q.x,q.y);
  return true;
}
/* las otras paredes que salen del punto pivote, con el ángulo con que salen de él */
function angNeighbors(w){
  var pid=angPivot==="b"?w.b:w.a,P=S.nodes[pid],r=[];
  if(!P)return r;
  S.walls.forEach(function(o){
    if(o===w)return;
    var far=o.a===pid?o.b:(o.b===pid?o.a:null),F=far!=null&&S.nodes[far];
    if(F&&dist(P.x,P.y,F.x,F.y)>.5)r.push({w:o,ang:angDir(F.x-P.x,F.y-P.y)});
  });
  return r;
}
/* el ángulo que la deja perpendicular a una vecina, el más cercano al de ahora (null si no tiene vecinas) */
function angPerp(w){
  var nb=angNeighbors(w);if(!nb.length)return null;
  var cur=angOf(w),out=angPivot==="b"?angNorm(cur+180):cur,best=null,bd=1e9;
  nb.forEach(function(n){[90,270].forEach(function(s){
    var t=angNorm(n.ang+s),d=Math.abs(((t-out+540)%360)-180);
    if(d<bd-1e-9){bd=d;best=t}
  })});
  return angPivot==="b"?angNorm(best+180):best;
}
/* aplicar un ángulo a la pared elegida */
function angApply(deg){
  var c=selObj();
  if(!c||sel.kind!=="wall")return;
  if(setWallAngle(c,deg))commit();else renderInsp();
}
/* el aro del primer punto («1») y el segundo («2»): de ahí gira la pared y así se sabe desde dónde se dibujó */
function angMarks(g){
  var k=view.k,P=angPivot==="b"?g.B:g.A;
  /* la punta desde la que gira: un solo aro fino por fuera del de la punta, para no taparla */
  el(gOv,"circle",{cx:P.x,cy:P.y,r:17.5/k,fill:"none",stroke:SELC,"stroke-width":1.2/k,"stroke-opacity":.7,"stroke-dasharray":(4/k)+" "+(3/k)});
  pill(gOv,g.A.x-g.ux*(28/k),g.A.y-g.uy*(28/k),"1");
  pill(gOv,g.B.x+g.ux*(28/k),g.B.y+g.uy*(28/k),"2");
}
/* la fila «Ángulo» de «Ajustar» para una pared */
function angRow(o,row){
  var st=mkBtn("Enderezar","mini al",function(){var c=selObj();if(c)angApply(angStraight(c))},"Dejar la pared en el ángulo recto más cercano");
  var pp=angPerp(o),pe=mkBtn("⊥ a la vecina","mini al",function(){var c=selObj(),t=c&&angPerp(c);if(t!=null)angApply(t)},"Ponerla perpendicular a otra pared que sale del mismo punto");
  pe.disabled=pp==null;
  var pv=mkSeg("Gira desde el punto",[["a","1","Gira desde la primera punta de la pared"],["b","2","Gira desde la segunda punta de la pared"]],angPivot==="b"?"b":"a",function(v){angPivot=v;renderOverlay();renderInsp()});
  row("Ángulo",[st,pe,pv]);
}
