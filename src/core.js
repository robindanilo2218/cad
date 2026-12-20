/* ================= NÚCLEO: constantes, azar fijo, trazo a mano ================= */
var NS="http://www.w3.org/2000/svg";
var INK="#1f2fc2",RED="#d3202f",GRN="#2fa84a",DGRN="#1b7a33",RULE="#c3d5ea",MARG="#e8858c",SELC="#f59e0b",PAPER="#fffefb";
var PW=850,PH=1100,WT=11,WH=WT/2,WLW=2;
var seed=1;
function srand(s){seed=s|0}
function rnd(){seed=(seed+0x6D2B79F5)|0;var t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}
function rr(a,b){return a+(b-a)*rnd()}
function hashStr(s){var h=2166136261;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function f1(n){return n.toFixed(1)}
function r1(n){return Math.round(n*10)/10}
function $(id){return document.getElementById(id)}
function clamp(v,a,b){return v<a?a:(v>b?b:v)}
function dist(ax,ay,bx,by){return Math.hypot(ax-bx,ay-by)}
function snapTo(v,s){return Math.round(v/s)*s}
function distSeg(px,py,x1,y1,x2,y2){
  var dx=x2-x1,dy=y2-y1,L2=dx*dx+dy*dy,t=L2?((px-x1)*dx+(py-y1)*dy)/L2:0;t=clamp(t,0,1);
  var qx=x1+dx*t,qy=y1+dy*t;return{d:dist(px,py,qx,qy),t:t,x:qx,y:qy};
}
function el(p,n,a,txt){var e=document.createElementNS(NS,n);for(var k in a){e.setAttribute(k,a[k])}if(txt!=null)e.textContent=txt;if(p)p.appendChild(e);return e}
function h(tag,attrs,kids){
  var e=document.createElement(tag);
  if(attrs)for(var k in attrs){if(k==="text")e.textContent=attrs[k];else if(k==="class")e.className=attrs[k];else e.setAttribute(k,attrs[k])}
  if(kids)(Array.isArray(kids)?kids:[kids]).forEach(function(c){if(c==null)return;e.appendChild(typeof c==="string"?document.createTextNode(c):c)});
  return e;
}

/* ---------- trazo a mano (tinta con temblor suave) ---------- */
function sm(p){
  var d="M"+f1(p[0][0])+" "+f1(p[0][1]);
  for(var i=0;i<p.length-1;i++){
    var p0=p[i-1]||p[i],p1=p[i],p2=p[i+1],p3=p[i+2]||p2;
    d+="C"+f1(p1[0]+(p2[0]-p0[0])/6)+" "+f1(p1[1]+(p2[1]-p0[1])/6)+" "+f1(p2[0]-(p3[0]-p1[0])/6)+" "+f1(p2[1]-(p3[1]-p1[1])/6)+" "+f1(p2[0])+" "+f1(p2[1]);
  }
  return d;
}
function lp(x1,y1,x2,y2,amp,over){
  var dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,nx=-uy,ny=ux;
  var a=rr(0,over),b=rr(0,over),sx=x1-ux*a,sy=y1-uy*a,ex=x2+ux*b,ey=y2+uy*b,LL=L+a+b;
  var n=Math.max(2,Math.round(LL/32)),p1=rr(0,6.3),p2=rr(0,6.3),f1_=rr(.7,1.4),f2=rr(1.8,3),dr=rr(-1,1)*amp*.8,pts=[];
  for(var i=0;i<=n;i++){
    var t=i/n,o=amp*(.6*Math.sin(p1+t*f1_*LL/55)+.4*Math.sin(p2+t*f2*LL/55))+dr*t;
    pts.push([sx+(ex-sx)*t+nx*o,sy+(ey-sy)*t+ny*o]);
  }
  return pts;
}
function pen(g,pts,col,w,op){
  return el(g,"path",{d:sm(pts),fill:"none",stroke:col,"stroke-width":w,"stroke-linecap":"round","stroke-linejoin":"round","stroke-opacity":op==null?.9:op});
}
function ln(g,x1,y1,x2,y2,col,w,o){
  o=o||{};
  var amp=o.amp==null?.55:o.amp,ov=o.over==null?1.2:o.over;
  pen(g,lp(x1,y1,x2,y2,amp,ov),col,w,o.op);
  if(!o.single)pen(g,lp(x1,y1,x2,y2,amp*.8,ov*.6),col,w*.5,.4);
}
function circ(g,cx,cy,r,col,w,op){
  var a0=rr(0,6.28),n=14,tot=6.28*1.06,pts=[],k=rr(-.08,.08);
  for(var i=0;i<=n;i++){
    var t=i/n,a=a0+t*tot,rad=r*(1+rr(-.035,.035))*(1-.04*t);
    pts.push([cx+Math.cos(a)*rad*(1+k),cy+Math.sin(a)*rad*(1-k)]);
  }
  pen(g,pts,col,w,op);
}

/* ---------- texto: en pantalla es <text>; al exportar se junta aparte y se dibuja en el lienzo ---------- */
var TXSINK=null;
var LAY={lock:{},hide:{},grp:{},lyr:{},lyr0:{},act:null};   // capas bloqueadas u ocultas (solo para trabajar en pantalla); grp: grupos con nombre ocultos o bloqueados
function tx(g,x,y,s,o){
  o=o||{};
  var size=o.size||17,anchor=o.anchor||"start";
  var rot=(o.rot||0)+rr(-1,1)*(o.jit==null?.7:o.jit);
  if(TXSINK){TXSINK.push({x:x,y:y,s:String(s),size:size,anchor:anchor,hand:o.cls==="hand",fill:o.fill||INK,op:o.op==null?1:o.op,rot:rot,halo:o.halo||0});return null}
  var t=el(g,"text",{x:x,y:y,"font-size":size,"text-anchor":anchor},s);
  if(o.cls)t.setAttribute("class",o.cls);
  if(o.fill)t.style.fill=o.fill;
  if(o.op!=null)t.style.fillOpacity=o.op;
  if(o.halo){t.style.stroke=PAPER;t.style.strokeWidth=o.halo*2;t.style.strokeLinejoin="round";t.style.paintOrder="stroke"}   // borde del color del papel: se lee encima de una pared
  if(rot)t.setAttribute("transform","rotate("+rot.toFixed(2)+" "+f1(x)+" "+f1(y)+")");
  return t;
}
var _mc=null;
function textW(s,size,hand){
  if(!_mc)_mc=document.createElement("canvas").getContext("2d");
  _mc.font=(hand?"700 ":"400 ")+size+"px "+(hand?"Caveat":"'Patrick Hand'")+",cursive";
  return _mc.measureText(String(s)).width;
}

/* ---------- símbolos eléctricos (tinta roja) ---------- */
function outlet(g,cx,cy,op){
  var r=9,ang=-60*Math.PI/180,ux=Math.cos(ang),uy=Math.sin(ang),nx=-uy,ny=ux;   // círculo de 18 y rayitas de 28: ya no se pasa de la luz (26 × 28)
  circ(g,cx,cy,r,RED,1.8,op);
  [-1,1].forEach(function(s){
    var ox=nx*3.2*s,oy=ny*3.2*s;
    ln(g,cx+ox-ux*14.2,cy+oy-uy*14.2,cx+ox+ux*14.2,cy+oy+uy*14.2,RED,1.7,{amp:.3,over:.8,single:true,op:op});
  });
}
function light(g,cx,cy,r,op){
  circ(g,cx,cy,r,RED,1.9,op);
  var t=rr(-.12,.12),c=Math.cos(t),s=Math.sin(t);
  ln(g,cx-r*c,cy-r*s,cx+r*c,cy+r*s,RED,1.7,{amp:.25,single:true,over:.4,op:op});
  ln(g,cx+r*s,cy-r*c,cx-r*s,cy+r*c,RED,1.7,{amp:.25,single:true,over:.4,op:op});
}
/* el interruptor ($): la S mide unos 24 de ancho por 27 de alto (con la rayita vertical, 33), como el círculo de la luz (26 × 28); antes era flaca (12 de ancho, luego 20) y
   se veía más chica que los demás. kx y ky la estiran (el doble y el de tres vías llevan dos más chicas o una más la «3») */
var SW_KX=2.2,SW_KY=1.3;
function swc(g,cx,cy,op,kx,ky){
  kx=kx||SW_KX;ky=ky||SW_KY;
  var q=[[5,-8],[1,-11],[-4,-9],[-5,-4],[-1,-.5],[3,2],[5,6],[2,10],[-3,10],[-6,7]].map(function(p){return[cx+p[0]*kx,cy+p[1]*ky]}),hb=12.6*ky;
  pen(g,q,RED,1.9,op==null?.95:op);
  ln(g,cx+.5,cy-hb,cx-.5,cy+hb,RED,1.7,{amp:.25,single:true,over:.4,op:op});
}
function panelSym(g,cx,cy,op){
  var w=15,hh=10,o={amp:.25,single:true,over:.8,op:op};
  ln(g,cx-w,cy-hh,cx+w,cy-hh,RED,1.9,o);ln(g,cx+w,cy-hh,cx+w,cy+hh,RED,1.9,o);
  ln(g,cx+w,cy+hh,cx-w,cy+hh,RED,1.9,o);ln(g,cx-w,cy+hh,cx-w,cy-hh,RED,1.9,o);
  for(var i=-2;i<=2;i++){var x0=cx+i*7;ln(g,x0-5,cy+hh-1,x0+5,cy-hh+1,RED,1.1,{amp:.15,single:true,over:0,op:op==null?.8:op*.8})}
}
function scrib(g,cx,cy){
  var pts=[],n=7;
  for(var i=0;i<n;i++){var t=i/(n-1);pts.push([cx+(i%2?16:-16)+rr(-2,2),cy-16+t*32+rr(-2,2)])}
  pen(g,pts,RED,1.5,.9);
  ln(g,cx-17,cy+11,cx+17,cy-12,RED,1.5,{single:true,amp:.6});
}
function tagTx(g,x,y,s,anchor){tx(g,x,y,s,{size:11.5,fill:RED,op:.9,anchor:anchor||"start",jit:.3})}
