/* ================= LA HOJA CRECE SOLA =================
   Si lo que se va a poner no cabe en el papel (sin salirse y sin tapar la leyenda y las notas de abajo), el papel pasa al más
   chico que alcance —vertical u horizontal, según la forma— y, si hace falta, el dibujo se corre. La escala no cambia.
   Los demás niveles se corren igual, para que gradas y vanos sigan uno encima del otro.
   Lo usan «Armar» un ambiente, cambiarle las medidas, «La casa por renglones», los machotes y las paredes con largo escrito. */
var HJ_NO="No cabe ni en la hoja más grande a esta escala: en «Hojas» pon una escala más chica.";
function hjUne(a,b){if(!a)return b;return{x0:Math.min(a.x0,b.x0),y0:Math.min(a.y0,b.y0),x1:Math.max(a.x1,b.x1),y1:Math.max(a.y1,b.y1)}}
function hjRect(ax,ay,bx,by){return{x0:Math.min(ax,bx),y0:Math.min(ay,by),x1:Math.max(ax,bx),y1:Math.max(ay,by)}}
/* hasta dónde llega el título de arriba */
function hjArriba(){var t=CAL_MT;S.txts.forEach(function(q){if(q.ch&&q.y<PH*.25)t=Math.max(t,Math.ceil(q.y+20))});return t}
/* lo que ocupa lo dibujado en la hoja, con los muebles; el terreno solo si se pide (puede salirse del papel). null: hoja en blanco */
function hjCaja(conTerreno){
  var b=planBox(0,0,0,!conTerreno),c=b.vacio?null:{x0:b.x0,y0:b.y0,x1:b.x1,y1:b.y1};
  (S.objs||[]).forEach(function(o){obCorners(o,0).forEach(function(p){c=hjUne(c,{x0:p[0],y0:p[1],x1:p[0],y1:p[1]})})});
  return c;
}
function hjDentro(b){return b.x0>=4&&b.y0>=4&&b.x1<=PW-4&&b.y1<=PH-LEG_H}
/* todos los papeles, del más chico al más grande; entre iguales, el de ahora y después el que tenga la forma del dibujo */
function hjLista(ancha){
  var L=[];
  SHEETS.forEach(function(z){L.push([z.w,z.h]);L.push([z.h,z.w])});
  function pref(p){return p[0]===PW&&p[1]===PH?0:((p[0]>p[1])===ancha?1:2)}
  return L.sort(function(p,q){return p[0]*p[1]-q[0]*q[1]||pref(p)-pref(q)});
}
/* para una hoja en blanco: el papel más chico (nunca más chico que el de ahora) donde quepan W × H, o undefined */
function hjHoja(W,H){return hjLista(W>H).filter(function(p){return p[0]*p[1]>=PW*PH&&W<=p[0]&&H<=p[1]})[0]}
/* el papel más chico (de área `min` para arriba) donde cabe la caja b dejando el título y la leyenda, y cuánto correr el dibujo */
function hjPapel(b,min,arriba){
  var bw=b.x1-b.x0,bh=b.y1-b.y0,L=hjLista(bw>bh),i,w,h;
  for(i=0;i<L.length;i++){
    w=L[i][0];h=L[i][1];
    if(w*h<min||bw>w-2*CAL_MX||bh>h-arriba-LEG_H)continue;
    return{w:w,h:h,dx:r1(b.x0<CAL_MX?CAL_MX-b.x0:(b.x1>w-CAL_MX?w-CAL_MX-b.x1:0)),dy:r1(b.y0<arriba?arriba-b.y0:(b.y1>h-LEG_H?h-LEG_H-b.y1:0))};
  }
  return null;
}
/* los otros niveles se corren lo mismo (en metros); si así se les sale algo, su papel también crece */
function hjNiveles(dx,dy){
  if(!S.hojas)return;
  var yo=S.cur,ppm=S.ppm;
  S.hojas.forEach(function(hj,i){
    if(i===yo||hj.det)return;
    var p=detEn(i,function(){
      if(!S.walls.length&&!S.syms.length&&!(S.objs||[]).length)return null;
      var k=S.ppm/ppm;moveAll(dx*k,dy*k,true);
      var c=hjCaja();if(!c||(c.x1<=PW-4&&c.y1<=PH-4))return null;
      var q=hjLista(c.x1>c.y1).filter(function(z){return z[0]*z[1]>=PW*PH&&c.x1<=z[0]-CAL_MX&&c.y1<=z[1]-LEG_H})[0];
      if(!q)return null;
      sheetApply(q[0],q[1]);return q;
    });
    if(p)putSize(S.hojas[i],p[0],p[1]);
  });
}
function hjPone(p){
  var crecio=p.w!==PW||p.h!==PH;
  if(crecio)sheetApply(p.w,p.h);
  if(p.dx||p.dy){moveAll(p.dx,p.dy);hjNiveles(p.dx,p.dy)}
  return{dx:p.dx,dy:p.dy,crecio:crecio};
}
/* que quepa lo nuevo (la caja b, en la hoja de ahora). Devuelve {dx,dy,crecio}, o null si ni el papel más grande alcanza.
   No guarda: quien llama hace commit junto con lo que puso, y así «Deshacer» quita las dos cosas de una vez. */
function hjPonCaber(b){
  if(detAct()||hjDentro(b))return{dx:0,dy:0,crecio:false};
  var p=hjPapel(hjUne(hjCaja(),b),PW*PH,hjArriba());
  return p?hjPone(p):null;
}
/* lo que se agrega al aviso, y se muestra la hoja entera */
function hjDicho(r){
  if(!r||!(r.crecio||r.dx||r.dy))return"";
  goOrigin();
  return r.crecio?" · la hoja pasó a "+sheetName(PW,PH):" · corrí el dibujo para que quepa";
}
/* un cuarto suelto de TW × TH cuando ya no hay hueco: a la derecha o debajo de lo dibujado, lo que pida menos papel */
function hjAlLado(TW,TH){
  var c=hjCaja(),arr=hjArriba(),best=null;
  if(!c){
    var p=hjPapel({x0:CAL_MX,y0:arr,x1:CAL_MX+TW,y1:arr+TH},PW*PH,arr);
    return p?{x0:r1(Math.max(CAL_MX,(p.w-TW)/2)),y0:arr}:null;
  }
  [[c.x1+30,Math.max(arr,c.y0)],[Math.max(CAL_MX,c.x0),c.y1+30]].forEach(function(q){
    var p=hjPapel(hjUne(c,{x0:q[0],y0:q[1],x1:q[0]+TW,y1:q[1]+TH}),PW*PH,arr);
    if(p&&(!best||p.w*p.h<best.area))best={x0:r1(q[0]),y0:r1(q[1]),area:p.w*p.h};
  });
  return best;
}
/* paredes, medidas o tubos con el largo escrito: ¿habría un papel donde quepa ese tramo junto con lo ya dibujado? */
function hjCabe(b){return!!hjPapel(hjUne(hjCaja(),b),PW*PH,hjArriba())}
/* ya puesto y con la punta fuera del papel: la hoja crece (llamar antes de guardar) */
function hjSiSeSale(x,y){return x>=2&&y>=2&&x<=PW-2&&y<=PH-2?null:hjPonCaber({x0:x,y0:y,x1:x,y1:y})}
/* «Ajustar al dibujo»: el papel más justo para todo (con el terreno), más grande o más chico, vertical u horizontal */
function hjAjusta(){
  var u=hjCaja(true);
  if(!u)return{ok:false,msg:"Todavía no hay nada dibujado en esta hoja."};
  var p=hjPapel(u,0,hjArriba());
  if(!p)return{ok:false,msg:HJ_NO};
  if(p.w===PW&&p.h===PH&&!p.dx&&!p.dy)return{ok:true,igual:true};
  hjPone(p);commit();goOrigin();
  return{ok:true};
}
