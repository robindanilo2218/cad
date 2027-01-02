/* ---------- «Editar o mover» un ambiente que ya está ----------
   Se abre el armador con sus medidas, puertas y ventanas. Si se queda donde está, al cambiar una medida se corre la pared entera
   (calzar.js), con quien la comparta. Si se mueve junto a otro, se quita de donde estaba (las paredes que comparte se quedan) y se
   vuelve a armar allá, con sus muebles, luces, tomas, textos y paredes internas. */
var ED_N={u:[0,-1],d:[0,1],l:[-1,0],r:[1,0]};
var ED_DE={u:"arriba",d:"abajo",l:"la izquierda",r:"la derecha"};

function edEje(rc){var e=cotaHalf();return{X0:rc.x0-e,Y0:rc.y0-e,X1:rc.x1+e,Y1:rc.y1+e}}
/* de qué lado del rectángulo está una pared, o null */
function edLado(g,E){
  var A=g.A,B=g.B,t=3.5;
  function en(p,q){return Math.abs(p-q)<=t}
  function pisa(a,b,lo,hi){return Math.max(a,b)>lo+t&&Math.min(a,b)<hi-t}
  if(en(A.y,B.y)&&pisa(A.x,B.x,E.X0,E.X1)){if(en(A.y,E.Y0))return"u";if(en(A.y,E.Y1))return"d"}
  if(en(A.x,B.x)&&pisa(A.y,B.y,E.Y0,E.Y1)){if(en(A.x,E.X0))return"l";if(en(A.x,E.X1))return"r"}
  return null;
}
/* qué hay al otro lado de cada pared: {u:{id,n}|null, …} */
function edVecinos(inf,rc){
  var e=cotaHalf(),E=edEje(rc),out={},infos=ambList(),f=inf.f;
  ["u","d","l","r"].forEach(function(k){
    var hz=k==="u"||k==="d",i,q,m,px,py,v;
    out[k]=null;
    for(i=1;i<8&&!out[k];i++){
      m=hz?E.X0+(E.X1-E.X0)*i/8:E.Y0+(E.Y1-E.Y0)*i/8;
      px=hz?m:(k==="l"?E.X0:E.X1);py=hz?(k==="u"?E.Y0:E.Y1):m;
      q=rmFaceAt(px+ED_N[k][0]*(e+5),py+ED_N[k][1]*(e+5));
      if(q&&q!==f){v=infos.filter(function(z){return z.f===q})[0];out[k]={id:v?v.r.id:null,n:v?(v.r.n||"Cuarto"):"un espacio sin nombre"}}
    }
  });
  return out;
}
/* llena el armador con el ambiente que ya está */
function edAbre(id){
  var inf=ambList().filter(function(q){return q.r.id===id})[0];
  if(!inf){toast("Este cuarto no está cerrado: junta sus paredes y vuelve a probar");return false}
  var rc=ambRect(inf);
  if(!rc&&endAlrededor(id)){     // casi es un rectángulo: se enderezan sus paredes y se prueba otra vez
    commit();render();
    inf=ambList().filter(function(q){return q.r.id===id})[0];rc=inf&&ambRect(inf);
    if(rc)toast("Enderecé las paredes de «"+(inf.r.n||"Cuarto")+"» para poder editarlo","Deshacer",function(){sdClose();undo()});
  }
  if(!rc){toast("Este ambiente tiene entrantes (no es un rectángulo): arrastra sus paredes en el plano o muévelo con «Varias»");return false}
  var R=dbRoom(inf),n=(inf.r.n||"").toLowerCase();
  ARM.tipo=/ba[ñn]o|sanitario|wc|aseo/.test(n)?"bano":/dorm|cuarto|habita/.test(n)?"dorm":/cocina/.test(n)?"cocina":"otro";
  ARM.n=inf.r.n||"";ARM.w=Math.round(rc.W*1000)/1000;ARM.l=Math.round(rc.H*1000)/1000;ARM.medidas=1;ARM.tocado=true;ARM.sel=-1;ARM.pega=null;
  ARM.ops=R.ab.map(function(a){
    var v=a.v,o={k:a.k,lado:a.lado,pos:null,from:Math.max(0,Math.round(a.from*1000)/1000),w:Math.round(a.w*1000)/1000,abre:"in",bis:"min",al:winAl(v),keep:v};
    if(winHasSill(a.k))o.an=winAn(v);
    if(a.k==="d"){o.abre=a.in?"in":"out";o.bis=a.hmin?"min":"max"}
    return o;
  });
  var vec=edVecinos(inf,rc);
  ARM.edit={id:id,n:inf.r.n||"Cuarto",E:edEje(rc),vec:vec,w0:ARM.w,h0:ARM.l,
    /* qué pared se corre al cambiar una medida: de preferencia la que no comparte */
    dir:{w:vec.r&&!vec.l?"l":"r",h:vec.d&&!vec.u?"u":"d"},
    puertas:R.ab.filter(function(a){return a.door}).map(function(a){return{id:a.v.id,lado:a.lado,from:a.from,w:a.w}})};
  return true;
}
/* dónde queda si no se junta a otro: en su lugar, sin despegarse de lo que comparte a la derecha o abajo */
function edPos(){
  var E=ARM.edit.E,v=ARM.edit.vec,e=cotaHalf(),TW=ARM.w*S.ppm+2*e,TH=ARM.l*S.ppm+2*e,x0=E.X0,y0=E.Y0;
  if(v.r&&!v.l)x0=E.X1-TW;
  if(v.d&&!v.u)y0=E.Y1-TH;
  return{x0:r1(x0),y0:r1(y0),x1:r1(x0+TW),y1:r1(y0+TH)};
}
/* lleva una posición del tamaño viejo al nuevo: lo que estaba junto a una pared sigue junto a ella */
function edMapa(a0,A,b0,B){return function(v){var t=v-a0;return t<A*.3?b0+t:(t>A*.7?b0+B-(A-t):b0+t*B/A)}}
/* al cambiar una medida, las aberturas se quedan junto a la misma esquina */
function edAjusta(eje,antes,ahora){
  if(!(antes>0)||Math.abs(antes-ahora)<.0005)return;
  ARM.ops.forEach(function(o){
    if((eje==="w")!==(o.lado==="u"||o.lado==="d")||o.from==null)return;
    var f=edMapa(0,antes,0,ahora)(o.from+o.w/2)-o.w/2;
    o.from=Math.round(clamp(f,0,Math.max(0,ahora-o.w))*1000)/1000;
  });
}
/* las puertas y ventanas del vecino que quedarían dando hacia adentro del que se mueve */
function edTapa(P){
  if(!P||!ARM.pega||!ARM.edit)return[];
  var k=ARM_OP[ARM.pega.lado],hz=k==="u"||k==="d",linea=k==="u"?P.y0:k==="d"?P.y1:k==="l"?P.x0:P.x1,a=hz?P.x0:P.y0,b=hz?P.x1:P.y1,mios={};
  ARM.ops.forEach(function(o){if(o.keep)mios[o.keep.id]=1});
  return S.wins.filter(function(v){
    if(mios[v.id])return false;
    var s=winSpan(v);if(!s)return false;
    var t0=hz?Math.min(s.x1,s.x2):Math.min(s.y1,s.y2),t1=hz?Math.max(s.x1,s.x2):Math.max(s.y1,s.y2),c=hz?s.y1:s.x1,c2=hz?s.y2:s.x2;
    return Math.abs(c-linea)<=6&&Math.abs(c2-linea)<=6&&t0<b-6&&t1>a+6;
  });
}
/* junto a cuál va: de preferencia abajo, sin montarse ni tapar las puertas y ventanas del vecino */
function edJunta(id){
  ARM.pega={id:id,lado:"d",al:"ini"};
  var mejor=null,ok=null,ya=edPos(),aqui=null;
  ["u","d","l","r"].forEach(function(k){var v=ARM.edit.vec[k];if(v&&v.id===id)aqui=ARM_OP[k]});   // de ese lado del otro ya está
  ["d","r","u","l"].filter(function(s){return s!==aqui}).forEach(function(s){["ini","fin","med"].forEach(function(al){
    if(ok)return;
    ARM.pega.lado=s;ARM.pega.al=al;
    var P=armPos();if(!P||armChoca(P).length)return;
    if(Math.abs(P.x0-ya.x0)<4&&Math.abs(P.y0-ya.y0)<4)return;          // donde ya está no es moverlo
    if(!edTapa(P).length)ok={s:s,al:al};
  })});
  var q=ok||mejor||{s:"d",al:"ini"};
  ARM.pega.lado=q.s;ARM.pega.al=q.al;
}
/* la puerta que habría que pasar a la pared compartida, si ninguna da al de al lado */
function edPaso(){
  if(!ARM.edit||!ARM.pega)return null;
  var lado=ARM_OP[ARM.pega.lado];
  function paso(o){return o.k==="d"||o.k==="h"||o.k==="c"||o.k==="g"}
  if(ARM.ops.some(function(o){return o.lado===lado&&paso(o)}))return null;
  return ARM.ops.filter(paso)[0]||null;
}
/* la puerta pasa a la pared compartida y las ventanas que estaban ahí se cambian a donde estaba la puerta */
function edPasar(o){
  var nuevo=ARM_OP[ARM.pega.lado],viejo=o.lado;
  function mueve(q,lado){q.lado=lado;q.from=null;q.pos="med";q.w=Math.min(q.w,Math.max(.4,armLargo(lado)-.2))}
  ARM.ops.forEach(function(q){if(q!==o&&q.lado===nuevo&&winHasSill(q.k))mueve(q,viejo)});
  mueve(o,nuevo);ARM.sel=ARM.ops.indexOf(o);
}
function edBloque(pg,paint){
  var E=ARM.edit,P=armPos(),otros=ambList().filter(function(q){return q.r.id!==E.id}),ch;
  function nombre(id){var q=otros.filter(function(z){return z.r.id===id})[0];return q?(q.r.n||"Cuarto"):"Cuarto"}
  if(!ARM.pega){
    var jun=["u","d","l","r"].filter(function(k){return E.vec[k]}).map(function(k){return ED_DE[k]+" «"+E.vec[k].n+"»"});
    pg.appendChild(h("p",{class:"sdi",text:jun.length?"Ahora está junto a: "+jun.join(", ")+".":"Ahora no está pegado a otro ambiente."}));
    if(otros.length){
      pg.appendChild(h("p",{class:"fine",text:"Se queda donde está. Para moverlo arriba, abajo o a un lado de otro, toca cuál:"}));
      pg.appendChild(h("div",{class:"ambdir edjunta"},otros.map(function(q){return mkBtn(q.r.n||"Cuarto","mini",function(){edJunta(q.r.id);paint()},"Moverlo junto a «"+(q.r.n||"Cuarto")+"»")})));
    }
    /* al cambiar una medida: cuál pared se corre y a quién más toca */
    [["w",ARM.w,E.w0,"El ancho cambia por",[["l","La izquierda"],["r","La derecha"]]],["h",ARM.l,E.h0,"El largo cambia por",[["u","Arriba"],["d","Abajo"]]]].forEach(function(q){
      var eje=q[0];if(Math.abs(q[1]-q[2])<.004)return;
      pg.appendChild(mkSeg(q[3],q[4],E.dir[eje],function(v){E.dir[eje]=v;paint()},"armcrece"));
      var p=czPlan(E.id,eje,q[1],E.dir[eje]);if(!p)return;
      if(p.tope)pg.appendChild(h("p",{class:"sdi armwarn",text:"Quedará de "+lenTextM(p.queda)+": «"+p.tope+"» no deja más."}));
      else if(p.otros.length)pg.appendChild(h("p",{class:"sdi armcalza",text:"Se corre la pared entera: también cambia «"+p.otros.join("», «")+"»."}));
    });
  }else{
    var lado=ARM.pega.lado,hz=lado==="u"||lado==="d",paso=edPaso();
    pg.appendChild(h("p",{class:"sdi",text:"Se mueve junto a «"+nombre(ARM.pega.id)+"»:"}));
    pg.appendChild(mkSeg("Va",[["u","Arriba"],["d","Abajo"],["l","Izquierda"],["r","Derecha"]],lado,function(v){ARM.pega.lado=v;paint()},"armlado"));
    pg.appendChild(mkSeg("Alineado",[["ini",hz?"Izquierda":"Arriba"],["med","Centro"],["fin",hz?"Derecha":"Abajo"]],ARM.pega.al,function(v){ARM.pega.al=v;paint()}));
    pg.appendChild(h("div",{class:"sdrow"},[mkBtn("Dejarlo donde está","mini",function(){ARM.pega=null;paint()},"No moverlo")]));
    ch=armChoca(P);
    if(ch.length)pg.appendChild(h("p",{class:"sdi armwarn",text:"Ojo: así se monta con «"+ch[0]+"». Prueba otro lado u otra alineación."}));
    var tp=edTapa(P);
    if(tp.length)pg.appendChild(h("p",{class:"sdi armwarn",text:"Ojo: en esa pared «"+nombre(ARM.pega.id)+"» ya tiene "+(winIsDoor(tp[0])?"una puerta":"una ventana")+", que quedaría dando hacia este. Prueba otra alineación."}));
    if(paso){
      pg.appendChild(h("p",{class:"fine",text:"Ninguna puerta da a «"+nombre(ARM.pega.id)+"»."}));
      pg.appendChild(h("div",{class:"sdrow"},[mkBtn("Pasar la puerta a esa pared","mini on",function(){edPasar(paso);paint()},"La puerta queda en la pared que comparten")]));
    }
  }
  pg.appendChild(h("p",{class:"fine",text:ARM.pega?"Sus puertas, ventanas, muebles, luces, tomas y textos se van con él; las paredes que comparte con otro se quedan.":"Lo que está pegado a la pared que se corre se va con ella."}));
}
/* quita el ambiente de donde está y devuelve lo que había en él */
function edSaca(id){
  var inf=ambList().filter(function(q){return q.r.id===id})[0],rc=inf&&ambRect(inf);
  if(!rc)return null;
  var e=cotaHalf(),E=edEje(rc),r=inf.r;
  [[E.X0,E.Y0],[E.X1,E.Y0],[E.X1,E.Y1],[E.X0,E.Y1]].forEach(function(c){nodeAt(c[0],c[1])});   // lo que sigue de largo se corta en las esquinas
  var f=rmFaceAt(r.x,r.y),C={r:r,rc:rc,muros:[],mat:{},mv:{},ac:{}},cotas=[],quitar={},quitarV={};
  function mio(x,y){
    if(!(x>rc.x0-e-3&&x<rc.x1+e+3&&y>rc.y0-e-3&&y<rc.y1+e+3))return false;
    var q=rmFaceAt(x,y);return!q||q===f;
  }
  C.objs=(S.objs||[]).filter(function(o){return mio(o.x,o.y)});
  C.syms=S.syms.filter(function(s){return mio(s.x,s.y)});
  C.txts=(S.txts||[]).filter(function(t){return mio(t.x,t.y)});
  C.pipes=(S.pipes||[]).filter(function(p){return p.x1!=null&&mio(p.x1,p.y1)&&mio(p.x2,p.y2)});
  C.dims=[];
  /* las medidas del cuarto (por fuera, de su largo exacto) se vuelven a poner solas; las de adentro se van con él */
  (S.dims||[]).forEach(function(d){
    var lo,hi,fuera;
    if(Math.abs(d.y1-d.y2)<2){lo=Math.min(d.x1,d.x2);hi=Math.max(d.x1,d.x2);fuera=(d.y1<E.Y0&&d.y1>E.Y0-50)||(d.y1>E.Y1&&d.y1<E.Y1+50);if(fuera&&Math.abs(lo-rc.x0)<6&&Math.abs(hi-rc.x1)<6){cotas.push(d);return}}
    if(Math.abs(d.x1-d.x2)<2){lo=Math.min(d.y1,d.y2);hi=Math.max(d.y1,d.y2);fuera=(d.x1<E.X0&&d.x1>E.X0-50)||(d.x1>E.X1&&d.x1<E.X1+50);if(fuera&&Math.abs(lo-rc.y0)<6&&Math.abs(hi-rc.y1)<6){cotas.push(d);return}}
    if(mio(d.x1,d.y1)&&mio(d.x2,d.y2))C.dims.push(d);
  });
  function dentro(p){return p.x>E.X0-4&&p.x<E.X1+4&&p.y>E.Y0-4&&p.y<E.Y1+4}
  S.walls.forEach(function(w){
    var g=wallGeom(w);if(!g)return;
    var k=edLado(g,E),mx=(g.A.x+g.B.x)/2,my=(g.A.y+g.B.y)/2;
    if(!k){
      /* una pared interna */
      if(mx>rc.x0+1&&mx<rc.x1-1&&my>rc.y0+1&&my<rc.y1-1&&dentro(g.A)&&dentro(g.B)){
        C.muros.push({ax:g.A.x,ay:g.A.y,bx:g.B.x,by:g.B.y,mat:w.mat,mv:w.mv,g:w.g,ac:w.ac,
          ab:S.wins.filter(function(v){return v.w===w.id}).map(function(v){var s=winSpan(v);return{v:v,x1:s.x1,y1:s.y1,x2:s.x2,y2:s.y2}})});
        quitar[w.id]=1;
      }
      return;
    }
    var hz=k==="u"||k==="d",a=hz?g.A.x:g.A.y,b=hz?g.B.x:g.B.y,lo0=hz?E.X0:E.Y0,hi0=hz?E.X1:E.Y1,m=(Math.max(lo0,Math.min(a,b))+Math.min(hi0,Math.max(a,b)))/2;
    var px=hz?m:(k==="l"?E.X0:E.X1),py=hz?(k==="u"?E.Y0:E.Y1):m,q=rmFaceAt(px+ED_N[k][0]*(e+5),py+ED_N[k][1]*(e+5));
    /* las puertas y ventanas de este lado se van con el ambiente */
    S.wins.forEach(function(v){if(v.w!==w.id)return;var s=winSpan(v),c=hz?(s.x1+s.x2)/2:(s.y1+s.y2)/2;if(c>lo0&&c<hi0)quitarV[v.id]=1});
    if(!(q&&q!==f)&&Math.min(a,b)>lo0-4&&Math.max(a,b)<hi0+4){
      quitar[w.id]=1;
      if(w.mat)C.mat[k]=w.mat;
      if(w.mv)C.mv[k]=w.mv;
      if(w.ac){var ai=edAdentro(g,rc);C.ac[k]={i:w.ac[ai],e:w.ac[ai==="p"?"m":"p"]}}      // el acabado de adentro y el de afuera
    }
  });
  S.wins=S.wins.filter(function(v){return!quitarV[v.id]&&!quitar[v.w]});
  S.walls=S.walls.filter(function(w){return!quitar[w.id]});
  cleanNodes();normWins();
  function fuera(a){return function(x){return a.indexOf(x)<0}}
  if(S.objs)S.objs=S.objs.filter(fuera(C.objs));
  S.syms=S.syms.filter(fuera(C.syms));
  if(S.txts)S.txts=S.txts.filter(fuera(C.txts));
  if(S.pipes)S.pipes=S.pipes.filter(fuera(C.pipes));
  S.dims=S.dims.filter(function(d){return cotas.indexOf(d)<0&&C.dims.indexOf(d)<0});
  S.rooms=rooms().filter(function(x){return x.id!==r.id});
  return C;
}
/* una abertura de pared interna, sobre la pared que quedó en ese punto */
function edAbertura(v,A,B){
  var mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,w=null,bd=6;
  S.walls.forEach(function(x){var g=wallGeom(x);if(!g)return;var q=distSeg(mx,my,g.A.x,g.A.y,g.B.x,g.B.y).d;if(q<bd){bd=q;w=x}});
  if(!w)return;
  var g=wallGeom(w),c=(mx-g.A.x)*g.ux+(my-g.A.y)*g.uy,l=Math.min(v.len,g.L);
  v.w=w.id;v.off=r1(clamp(c-l/2,0,g.L-l));v.len=r1(l);S.wins.push(v);
}
/* las puertas que pasaron a otra pared (dónde estaban, con las medidas de antes) */
function edCambiadas(rc){
  var ppm=S.ppm,W0=rc.x1-rc.x0,H0=rc.y1-rc.y0;
  return ARM.edit.puertas.map(function(p){
    var o=ARM.ops.filter(function(q){return q.keep&&q.keep.id===p.id})[0];
    if(!o||o.lado===p.lado)return null;
    var c=p.from+p.w/2,at=p.lado==="u"?[c,0]:p.lado==="d"?[c,H0/ppm]:p.lado==="l"?[0,c]:[W0/ppm,c];
    return{x:rc.x0+at[0]*ppm,y:rc.y0+at[1]*ppm,r:(p.w/2+.5)*ppm,o:o};
  }).filter(Boolean);
}
function edSwDe(s,cambiadas){return/^sw/.test(s.t)?cambiadas.filter(function(q){return Math.hypot(s.x-q.x,s.y-q.y)<q.r})[0]:null}
/* dónde va el interruptor junto a la puerta en su pared nueva */
function edSwJunto(p,rc1){
  var ppm=S.ppm,sp=armSpan(p.o),W=(rc1.x1-rc1.x0)/ppm,H=(rc1.y1-rc1.y0)/ppm,q=dbSwPos({W:W,H:H,door:{lado:p.o.lado,from:sp[0],w:sp[1]-sp[0],hmin:p.o.bis!=="max"}}),g=.06;
  var u=q.side==="u"?[q.c,g]:q.side==="d"?[q.c,H-g]:q.side==="l"?[g,q.c]:[W-g,q.c];
  return{x:r1(rc1.x0+u[0]*ppm),y:r1(rc1.y0+u[1]*ppm)};
}
/* quita las puertas y ventanas de los cuatro lados del ambiente (se vuelven a poner según el armador) */
function edSinAberturas(E){
  var quitar={};
  S.walls.forEach(function(w){
    var g=wallGeom(w),k=g&&edLado(g,E);if(!k)return;
    var hz=k==="u"||k==="d",lo=hz?E.X0:E.Y0,hi=hz?E.X1:E.Y1;
    S.wins.forEach(function(v){if(v.w!==w.id)return;var s=winSpan(v),c=hz?(s.x1+s.x2)/2:(s.y1+s.y2)/2;if(c>lo&&c<hi)quitar[v.id]=1});
  });
  S.wins=S.wins.filter(function(v){return!quitar[v.id]});
}
/* guardar sin mover de lugar: las paredes se corren lo que haga falta y las aberturas quedan como en el dibujo del armador */
function edAqui(){
  if(ARM.edit&&lkEnAmbiente(ARM.edit.id)){toast("Este ambiente tiene algo bloqueado: suelta su candado para cambiarlo");return}
  var E=ARM.edit,e=cotaHalf(),antes=snapshot(),inf=ambList().filter(function(q){return q.r.id===E.id})[0],rc0=inf&&ambRect(inf);
  if(!rc0){toast("No se pudo: el plano cambió. Vuelve a abrirlo");return}
  var c0=hjCaja(),cambiadas=edCambiadas(rc0),sw=S.syms.map(function(s){return{s:s,p:edSwDe(s,cambiadas)}}).filter(function(q){return q.p});
  var nada=Math.abs(ARM.w-E.w0)<.002&&Math.abs(ARM.l-E.h0)<.002;
  var a=!nada&&Math.abs(ARM.w-E.w0)>=.002?czMover(E.id,"w",ARM.w,E.dir.w):null,b=!nada&&Math.abs(ARM.l-E.h0)>=.002?czMover(E.id,"h",ARM.l,E.dir.h):null;
  inf=ambList().filter(function(q){return q.r.id===E.id})[0];
  var rc=inf&&ambRect(inf);
  if(!rc){S=JSON.parse(antes);render();toast("Con esas medidas el cuarto se deshace: prueba con otras");return}
  var w0=ARM.w,l0=ARM.l;ARM.w=Math.round(rc.W*1000)/1000;ARM.l=Math.round(rc.H*1000)/1000;
  if(Math.abs(ARM.w-w0)>.012||Math.abs(ARM.l-l0)>.012){edAjusta("w",w0,ARM.w);edAjusta("l",l0,ARM.l)}
  var EJ=edEje(rc);
  edSinAberturas(EJ);
  var ab=armAberturas({x0:EJ.X0,y0:EJ.Y0,x1:EJ.X1,y1:EJ.Y1});normWins();
  sw.forEach(function(q){var z=edSwJunto(q.p,rc);q.s.x=z.x;q.s.y=z.y});
  var r=inf.r;r.n=(ARM.n||"").trim().slice(0,30)||r.n;
  var c1=hjCaja(),hj=c0&&c1&&(c1.x0<c0.x0-1||c1.y0<c0.y0-1||c1.x1>c0.x1+1||c1.y1>c0.y1+1)?hjPonCaber(c1):null;   // si con las medidas nuevas se sale, la hoja crece
  commit();render();
  var dice=czDice(a)+(b?czDice(b):"");
  ARM.edit=null;ARM.tocado=false;ARM.ops=[];ARM.medidas=0;ARM.pega=null;
  AMB.id=r.id;AMB.tab="planta";
  SDG.stack=[];sdGo(ambView);
  toast("«"+(r.n||"Cuarto")+"» guardado"+dice+(ab.saltadas?" · una abertura no cupo":"")+hjDicho(hj),"Deshacer",function(){undo();if(AMB.paint)AMB.paint()});
}
/* qué lado de la pared mira hacia adentro del cuarto: "p" (sg>0) o "m" */
function edAdentro(g,rc){return alzFr(g,(rc.x0+rc.x1)/2,(rc.y0+rc.y1)/2).d>0?"p":"m"}
/* regresa al ambiente nuevo todo lo que tenía */
function edPone(C,rc1){
  var rc=C.rc,ppm=S.ppm,W0=rc.x1-rc.x0,H0=rc.y1-rc.y0,W1=rc1.x1-rc1.x0,H1=rc1.y1-rc1.y0,mx=edMapa(rc.x0,W0,rc1.x0,W1),my=edMapa(rc.y0,H0,rc1.y0,H1),ids={};
  var movio=Math.abs(rc1.x0-rc.x0)>.5||Math.abs(rc1.y0-rc.y0)>.5||Math.abs(W1-W0)>.5||Math.abs(H1-H0)>.5;
  /* los muros del lado nuevo recuperan su material y los muebles que se les quitaron de la vista */
  var E1=edEje(rc1);
  S.walls.forEach(function(w){var g=wallGeom(w),k=g&&edLado(g,E1);if(!k)return;if(C.mat[k]&&!w.mat)w.mat=C.mat[k];if(C.mv[k]&&!w.mv)w.mv=C.mv[k];if(C.ac[k]&&!w.ac){var ai=edAdentro(g,rc1),nu={};if(C.ac[k].i)nu[ai]=C.ac[k].i;if(C.ac[k].e)nu[ai==="p"?"m":"p"]=C.ac[k].e;w.ac=nu}});
  C.objs.forEach(function(o){
    var cs=obCorners(o,0),xs=cs.map(function(c){return c[0]}),ys=cs.map(function(c){return c[1]});
    var adentro=Math.min.apply(null,xs)>rc.x0-3&&Math.max.apply(null,xs)<rc.x1+3&&Math.min.apply(null,ys)>rc.y0-3&&Math.max.apply(null,ys)<rc.y1+3;
    o.x=r1(mx(o.x));o.y=r1(my(o.y));
    if(adentro){
      cs=obCorners(o,0);xs=cs.map(function(c){return c[0]});ys=cs.map(function(c){return c[1]});
      var x0=Math.min.apply(null,xs),x1=Math.max.apply(null,xs),y0=Math.min.apply(null,ys),y1=Math.max.apply(null,ys);
      if(x1-x0<=W1+2){if(x0<rc1.x0-1)o.x=r1(o.x+rc1.x0-x0);else if(x1>rc1.x1+1)o.x=r1(o.x-x1+rc1.x1)}
      if(y1-y0<=H1+2){if(y0<rc1.y0-1)o.y=r1(o.y+rc1.y0-y0);else if(y1>rc1.y1+1)o.y=r1(o.y-y1+rc1.y1)}
    }
    (S.objs||(S.objs=[])).push(o);
  });
  /* un interruptor junto a una puerta que cambió de pared se va con la puerta */
  var cambiadas=edCambiadas(rc);
  C.syms.forEach(function(s){
    var p=edSwDe(s,cambiadas),q;
    ids[s.id]=1;
    if(p){q=edSwJunto(p,rc1);s.x=q.x;s.y=q.y}
    else{s.x=r1(mx(s.x));s.y=r1(my(s.y))}
    S.syms.push(s);
  });
  C.txts.forEach(function(t){t.x=r1(mx(t.x));t.y=r1(my(t.y));(S.txts||(S.txts=[])).push(t)});
  C.pipes.forEach(function(p){p.x1=r1(mx(p.x1));p.y1=r1(my(p.y1));p.x2=r1(mx(p.x2));p.y2=r1(my(p.y2));(S.pipes||(S.pipes=[])).push(p)});
  C.dims.forEach(function(d){var s=dimSynced(d);d.x1=r1(mx(d.x1));d.y1=r1(my(d.y1));d.x2=r1(mx(d.x2));d.y2=r1(my(d.y2));if(s)d.s=dimRelabel(d);S.dims.push(d)});
  C.muros.forEach(function(m){
    var a=[mx(m.ax),my(m.ay)],b=[mx(m.bx),my(m.by)];
    addWall(a[0],a[1],b[0],b[1]);
    S.walls.forEach(function(w){
      var g=wallGeom(w);if(!g||distSeg(g.A.x,g.A.y,a[0],a[1],b[0],b[1]).d>3||distSeg(g.B.x,g.B.y,a[0],a[1],b[0],b[1]).d>3)return;
      if(m.mat)w.mat=m.mat;if(m.mv)w.mv=m.mv;if(m.g)w.g=m.g;
      if(m.ac)w.ac=g.ux*(b[0]-a[0])+g.uy*(b[1]-a[1])<0?{p:m.ac.m,m:m.ac.p}:m.ac;
    });
    m.ab.forEach(function(o){edAbertura(o.v,[mx(o.x1),my(o.y1)],[mx(o.x2),my(o.y2)])});
  });
  /* los tubos puestos a mano desde o hasta esas cajas ya no sirven en el lugar nuevo */
  if(movio&&S.tr){Object.keys(S.tr).forEach(function(k){if(ids[k]||(S.tr[k]&&ids[S.tr[k].f]))delete S.tr[k]});if(!Object.keys(S.tr).length)delete S.tr}
  normWins();
}
function edGuardar(){
  var E=ARM.edit,e=cotaHalf();
  if(!(ARM.w>=.6&&ARM.l>=.6)){toast("Escribe el ancho y el largo");return}
  if(lkEnAmbiente(E.id)){toast("Este ambiente tiene algo bloqueado: suelta su candado para cambiarlo");return}
  var R0=mcRoomOps(ARM.w,ARM.l,armAb(),e);
  if(R0.msg){toast(R0.msg);return}
  if(!ARM.pega){showTab("plan");edAqui();return}
  var P=armPos();
  if(!P){toast("Ese ambiente de al lado ya no está: elige otro");return}
  var antes=snapshot(),hj=hjPonCaber(P);
  if(!hj){toast(HJ_NO);return}
  showTab("plan");
  var lugar=rooms().map(function(x){return x.id}).indexOf(E.id),ende=ARM.pega?endAlrededor(ARM.pega.id):0,C=edSaca(E.id);
  if(C&&ARM.pega)P=armPos();
  if(!C||!P){S=JSON.parse(antes);syncSheet();render();toast("No se pudo: el plano cambió. Vuelve a abrirlo");return}
  var B=armCon(P,function(){return armBuild(P)}),nuevo=B.rm,r=C.r;
  czLimpia(P);
  S.rooms=S.rooms.filter(function(x){return x.id!==nuevo.id});
  r.n=(ARM.n||"").trim().slice(0,30)||r.n;r.x=nuevo.x;r.y=nuevo.y;delete r.ld;S.rooms.splice(lugar<0?S.rooms.length:lugar,0,r);                    // en su mismo lugar de la lista
  edPone(C,{x0:P.x0+e,y0:P.y0+e,x1:P.x1-e,y1:P.y1-e});
  commit();render();
  ARM.edit=null;ARM.tocado=false;ARM.ops=[];ARM.medidas=0;ARM.pega=null;
  AMB.id=r.id;AMB.tab="planta";
  SDG.stack=[];sdGo(ambView);
  toast("«"+(r.n||"Cuarto")+"» guardado"+(ende?" · enderecé "+ende+(ende===1?" pared":" paredes")+" del de al lado":"")+(B.saltadas?" · en la pared compartida ya había una abertura y se quedó esa":"")+hjDicho(hj),"Deshacer",function(){undo();if(AMB.paint)AMB.paint()});
}
