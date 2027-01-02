/* ================= TRAMOS Y TUBOS: de dónde viene el tubo de cada caja, por dónde va y qué circuitos llevan juntos =================
   S.tr = {id de la caja de llegada: {f, v, z, o}}: el tubo que llega a esa caja.
     f = de dónde sale: "p" (directo del tablero) o el id de otra caja (de este circuito o de otro: así los circuitos van juntos por el mismo tubo)
     v = por dónde va: "t" techo (como siempre; la bajada a la caja se cuenta aparte), "p" pared (a la altura z; sube o baja por la pared a cada caja), "s" piso
     z = altura (m) del tramo por pared (sin ella: la de la caja de donde sale)
     o = orden de los circuitos dentro de ese tubo (el id de una caja de cada circuito, de la primera posición a la última)
   Nada de esto cambia los metros mientras no se use: sin S.tr el recorrido sale igual que siempre.
   Primera etapa (recTramos): con las rutas de todos los circuitos ya hechas, se cambia de dónde cuelga cada caja y, si cuelga de una caja de OTRO circuito,
   este circuito va dentro del tubo que lleva a esa caja: se copian los tramos del tablero a ella marcados «sh» (compartidos). Esos metros cuentan para el cable
   del circuito que va dentro, pero el tubo, sus abrazaderas y sus accesorios son del circuito dueño del tubo.
   Segunda etapa (tbBuild): ya con todo definido, se arma la capa de tubos: qué circuitos van en cada tubo y en qué orden (carriles), el diámetro por relleno de todos sus
   cables, y las cuentas exactas de tubos, cuplas, curvas, conectores, abrazaderas, tornillos y tarugos. */

/* ---------- primera etapa: los tramos que se definieron a mano ----------
   Se resuelve caja por caja (no circuito por circuito): así un mismo tubo puede llevar circuitos alternados (C1, C2, C1…), como un ducto de verdad. */
function recTramos(R,P,pend){
  var TR=S.tr;
  if(!TR||!Object.keys(TR).length)return;
  var cir={},nodo={},up={},byN={},hecho={},mano=[],AV=R.tr.avisos;      // up[caja] = el tramo que hoy llega a ella
  pend.forEach(function(u){byN[u.n]=u;u.todos.forEach(function(q){cir[q.id]=u;nodo[q.id]=q});u.edges.forEach(function(e){up[e.b.id]=e})});
  function sube(id){return up[id]?up[id].a.id||"":""}
  /* ¿la caja d está en el camino que hoy lleva del tablero a la caja id (o es ella)? */
  function enCamino(d,id){var g=0;while(id&&g++<600){if(id===d)return true;id=sube(id)}return false}
  function uno(d){
    if(hecho[d])return;hecho[d]=1;
    var t=TR[d],u=cir[d];if(!t||!u)return;
    if(!t.f&&t.v!=="p"&&t.v!=="s")return;
    var pe=up[d],q,g,i,fu,fa;
    /* sin «de dónde sale»: solo cambia por dónde va el tubo que ya llega a esa caja */
    if(!t.f){if(pe){pe.ln=1;pe.v=t.v;if(typeof t.z==="number")pe.z=t.z}return}
    /* primero lo que se cambió a mano más arriba del camino (al invertir una cadena, el orden de guardado no estorba) */
    if(t.f!=="p")for(q=t.f,g=0;q&&g++<600;q=sube(q))if(TR[q]&&TR[q].f)uno(q);
    if(t.f==="p"){fu=u;fa=u.root}
    else{
      fu=cir[t.f];
      if(!fu){AV[d]="La caja de donde sale este tubo ya no está en el plano (sale del techo como antes).";return}
      if(fu.h!==u.h){AV[d]="Ese tubo sale de una caja de otra hoja: los tubos solo se comparten dentro de una hoja.";return}
      if(fu.pn.id!==u.pn.id){AV[d]="Ese tubo sale de una caja de otro tablero: los circuitos solo van juntos si salen del mismo tablero.";return}
      if(enCamino(d,t.f)){AV[d]="Ese tubo saldría de una caja que cuelga de esta misma: elige otra.";return}
      fa=nodo[t.f];
    }
    var vv=(t.v==="t"||t.v==="p"||t.v==="s")?t.v:null;
    if(!vv)vv=(fa.id&&recHeight(fa.t,P,fa.hh)!=null&&recHeight(nodo[d].t,P,nodo[d].hh)!=null)?"p":"t";   // de una caja de pared a otra sigue por la pared; del tablero, o desde/hasta el techo, por el techo
    var le={a:fa,b:nodo[d],leaf:t.w?false:(pe?pe.leaf:false),ln:1,v:vv,on:u.n};
    if(typeof t.z==="number")le.z=t.z;
    if(t.w)le.w=t.w;                                                       // el camino dibujado
    if(fu!==u)le.fu=fu.n;
    if(pe){i=u.edges.indexOf(pe);if(i>=0)u.edges.splice(i,1)}
    u.edges.push(le);up[d]=le;mano.push(le);
  }
  pend.forEach(function(u){u.todos.forEach(function(q){uno(q.id)})});
  /* quién va dentro de qué: cada circuito usa todos los tramos que hay del tablero a sus cajas; los que no son suyos, compartidos */
  function camino(id){var out=[],g=0,e;while(id&&g++<600){e=up[id];if(!e)break;out.unshift(e);id=e.a.id||""}return out}
  mano.forEach(function(e){if(e.fu&&e.a.id)e.tk=camino(e.a.id).map(function(x){return x.on+"|"+x.b.id})});
  pend.forEach(function(u){
    var ya=[];
    u.todos.forEach(function(q){
      camino(q.id).forEach(function(e){
        if(e.on===u.n||ya.indexOf(e)>=0)return;
        ya.push(e);
        u.edges.push({a:e.a,b:e.b,leaf:e.leaf,ln:e.ln,v:e.v,z:e.z,w:e.w,fu:e.fu,sh:1,src:e,on:e.on});
        if(!e.rn)e.rn=[];if(e.rn.indexOf(u.n)<0)e.rn.push(u.n);
        var ow=byN[e.on];if(ow&&ow.rid.indexOf(u.n)<0)ow.rid.push(u.n);
      });
    });
    /* un tubo que sale por pared o piso de una caja de otro circuito: el cable de este pasa por su bajada */
    u.edges.forEach(function(e){
      if(!e.ln||!e.v||e.v==="t"||!e.a.id)return;
      var du=cir[e.a.id];if(!du||du===u)return;
      var sr=du.stubRid[e.a.id]||(du.stubRid[e.a.id]=[]);if(sr.indexOf(u.n)<0)sr.push(u.n);
    });
  });
}

/* ---------- segunda etapa: la capa de tubos ---------- */
var TB_AMP90={"14":25,"12":30,"10":40,"8":55,"6":75};          // A de un cable THHN a 90 °C (NEC 310.16), antes de bajarla por llevar varios hilos juntos
/* factor por cuántos hilos con corriente van juntos en un tubo (NEC 310.15(C)(1)) */
function tbDerate(n){return n<=3?1:n<=6?.8:n<=9?.7:n<=20?.5:n<=30?.45:n<=40?.4:.35}
/* diámetro de un tubo por el relleno de todos sus cables (40 %) */
function tbDia(list){
  var a=0;list.forEach(function(c){a+=(CAL_AREA[c.cab]||CAL_AREA["12"])*(c.nc||3)});
  for(var i=0;i<CAL_TUBOS.length;i++)if(a<=CAL_TUBOS[i][1]+1e-9)return CAL_TUBOS[i][0];
  return CAL_TUBOS[CAL_TUBOS.length-1][0];
}
function tbAmps(c){return parseInt(String(c.brk).replace(/^(2p|d)/,""),10)||15}
/* el orden de los circuitos de un tubo: el que se eligió a mano (S.tr[caja].o) y, para los demás, por número */
function tbOrden(R,T){
  var o=(S.tr&&S.tr[T.bid]&&S.tr[T.bid].o)||[],ord=[];
  o.forEach(function(id){var n=R.cOf[id];if(n&&T.ns.indexOf(n)>=0&&ord.indexOf(n)<0)ord.push(n)});
  T.ns.slice().sort(function(a,b){return a-b}).forEach(function(n){if(ord.indexOf(n)<0)ord.push(n)});
  return ord;
}
function tbBuild(R,P){
  var tl=tuboL(),tubes={},byN={},TB={runs:[],cup:{},cur:{},cb:{},ct:{},tor:0,tubes:[],byB:{},avisos:[],tot:{}};
  R.circuits.forEach(function(c){byN[c.n]=c});
  R.tb=TB;TB.byKey=tubes;R.tubo=0;R.abr=0;R.tuboD={};R.abrD={};
  /* 1) los tubos físicos: cada tramo propio, y los circuitos que van dentro de él */
  R.circuits.forEach(function(c){
    c.ed.forEach(function(e,i){
      var o=e.src||e,key=o.on+"|"+o.b.id,T=tubes[key];
      if(!T)T=tubes[key]={key:key,on:o.on,bid:o.b.id,ns:[o.on],seg:null,L:0};
      if(e.sh){if(T.ns.indexOf(c.n)<0)T.ns.push(c.n)}else{T.seg=c.segs[i];T.L=c.segs[i].m}
      c.segs[i].tk=key;
    });
  });
  Object.keys(tubes).forEach(function(k){
    var T=tubes[k];
    T.ord=tbOrden(R,T);
    T.dia=tbDia(T.ord.map(function(n){return byN[n]}));
    T.av=[];
    if(T.ord.length>1){
      var N=0;T.ord.forEach(function(n){N+=(byN[n].nc||3)-1});
      var f=tbDerate(N);T.N=N;T.f=f;
      if(T.ord.length>3)T.av.push("Van "+T.ord.length+" circuitos por el mismo tubo: lo normal es 3 o menos.");
      T.ord.forEach(function(n){
        var c=byN[n],a90=TB_AMP90[c.cab],am=tbAmps(c);
        if(a90&&a90*f<am-1e-9)T.av.push(c.name+": con "+N+" hilos con corriente en el mismo tubo el cable #"+c.cab+" aguanta "+Math.floor(a90*f)+" A y su pastilla es de "+am+" A (NEC 310.15): sube el cable o saca un circuito del tubo.");
      });
      TB.tubes.push(T);
    }
    if(T.seg){T.seg.dia=T.dia;TB.byB[T.bid]=T}
  });
  /* carriles: cada circuito en el tubo compartido tiene su posición, para dibujarlos en paralelo y en ese orden */
  R.circuits.forEach(function(c){
    c.segs.forEach(function(sg){
      var T=tubes[sg.tk];if(!T)return;
      sg.dia=T.dia;
      if(T.ord.length>1){sg.la=T.ord.indexOf(c.n);sg.lc=T.ord.length}
    });
  });
  /* 2) las piezas de cada tubo: tubos, cuplas, curvas, conectores y abrazaderas, por diámetro */
  var cd;
  function run(c,k,L,dia,ns,acc){
    if(!(L>.005)&&!acc)return null;
    var r={n:c.n,k:k,L:L,dia:dia,ns:ns,pz:0,cup:0,cur:0,cb:0,ct:0,abr:0};
    if(L>.005){
      r.pz=Math.ceil(L/tl-1e-9);r.cup=Math.max(0,r.pz-1);
      if(P.ab>0)r.abr=Math.max(P.abm*r.pz,Math.ceil(L/P.ab-1e-9));
    }
    if(acc){r.cur=acc.cur||0;r.cb=acc.cb||0;r.ct=acc.ct||0}
    TB.runs.push(r);
    cd[dia]=(cd[dia]||0)+L;
    R.abr+=r.abr;R.abrD[dia]=(R.abrD[dia]||0)+r.abr;
    TB.cup[dia]=(TB.cup[dia]||0)+r.cup;TB.cur[dia]=(TB.cur[dia]||0)+r.cur;TB.cb[dia]=(TB.cb[dia]||0)+r.cb;TB.ct[dia]=(TB.ct[dia]||0)+r.ct;
    return r;
  }
  R.circuits.forEach(function(c){
    var dm=c.dm||{};cd={};
    function nsStub(extra){var a=[c.n];(extra||c.rid).forEach(function(n){if(a.indexOf(n)<0)a.push(n)});return a}
    /* la bajada del tablero (sube del tablero hasta el techo): un tubo y un conector al tablero */
    if(c.pdo>0){var ns0=nsStub();run(c,"panel",c.pdo,tbDia(ns0.map(function(n){return byN[n]})),ns0,{cur:1,ct:1})}
    if(c.rzo>0){var ns1=nsStub();run(c,"subida",c.rzo,tbDia(ns1.map(function(n){return byN[n]})),ns1,{cur:2,ct:1})}
    /* cada tramo de caja a caja: sus vueltas en el plano y lo que pasa en cada extremo */
    c.segs.forEach(function(sg,i){
      if(sg.sh)return;
      var T=tubes[sg.tk],e=c.ed[i],el=Math.max(0,sg.pts.length-2),cb=0,ctb=0;
      var pared=!!(sg.ln&&sg.v!=="t");
      if(pared){
        if(sg.v==="s")el+=2;else{if(sg.l1>.005)el++;if(sg.l2>.005)el++}
        if(sg.a)cb++;else ctb++;                                   // el tubo sale por el costado de la caja de donde viene (o del tablero)
        cb++;                                                      // y entra por el costado a la caja de llegada
      }else{
        if(sg.a){
          var ow=e.fu?byN[e.fu]:c,sa=ow&&ow.dm&&ow.dm[e.a.id]?ow.dm[e.a.id]:0;
          if(sa>.005)el++;else cb++;                               // en una caja con bajada el tubo da la vuelta hacia ella; en una de techo se conecta
        }
        var sb=dm[sg.b]||0;if(sb>.005)el++;else cb++;
      }
      var rr0=run(c,pared?"enlace":"tramo",sg.m,T.dia,T.ord,{cur:el,cb:cb,ct:ctb});
      sg.abr=rr0?rr0.abr:0;if(rr0)rr0.bid=sg.b;
    });
    /* la bajada a cada caja de pared: un tubo y un conector a la caja */
    c.ids.concat(c.pasan).forEach(function(id){
      var L=dm[id]||0;if(!(L>.005))return;
      var sr=c.srd[id],ns2=nsStub(sr?sr:[]);
      var rb0=run(c,"bajada",L,tbDia(ns2.map(function(n){return byN[n]})),ns2,{cb:1});
      if(rb0)rb0.bid=id;
    });
    /* los registros: la caja de una luz cercana (o una nueva) por donde pasa el tubo: dos conectores y, si se desvía a la luz, dos curvas */
    if(c.reg.length){
      var rgd={};
      c.reg.forEach(function(r){
        var sq=c.segs[r.si],d=(sq&&sq.dia)||c.dia,o=rgd[d]||(rgd[d]={L:0,cur:0,cb:0});
        if(r.luz){o.L+=2*r.d;o.cur+=2}
        o.cb+=2;
      });
      Object.keys(rgd).forEach(function(d){run(c,"registro",rgd[d].L,d,[c.n],{cur:rgd[d].cur,cb:rgd[d].cb})});
    }
    /* el tubo de este circuito, por diámetro (si es uno solo, el total que ya traía el circuito, para que los números no cambien) */
    var kd=Object.keys(cd);
    if(kd.length<=1){var d1=kd[0]||c.dia;R.tubo+=c.tubo;R.tuboD[d1]=(R.tuboD[d1]||0)+c.tubo}
    else kd.forEach(function(d){R.tubo+=cd[d];R.tuboD[d]=(R.tuboD[d]||0)+cd[d]});
  });
  /* 3) totales */
  TB.tor=Math.round(R.abr)*P.tn;                                    // tornillos y tarugos: P.tn por cada abrazadera
  var dias={};
  [R.tuboD,R.abrD,TB.cup,TB.cur,TB.cb,TB.ct].forEach(function(o){Object.keys(o).forEach(function(d){dias[d]=1})});
  TB.dias=CAL_TUBOS.map(function(q){return q[0]}).filter(function(d){return dias[d]});
  TB.tubes.forEach(function(T){T.av.forEach(function(t){TB.avisos.push({bid:T.bid,t:t})})});
  Object.keys(R.tr.avisos).forEach(function(id){TB.avisos.push({bid:id,t:R.tr.avisos[id]})});
}

/* ---------- lo guardado: solo cajas que existen ---------- */
function cleanTrIn(st){
  if(st.tr===undefined)return;
  var ids={};allSyms(st).forEach(function(q){ids[q.id]=1});
  var out={},any=false,src=(st.tr&&typeof st.tr==="object"&&!Array.isArray(st.tr))?st.tr:{};
  var tipo={};allSyms(st).forEach(function(q){tipo[q.id]=q.t});
  Object.keys(src).forEach(function(k){
    var t=src[k];if(!ids[k]||!t||typeof t!=="object"||Array.isArray(t))return;
    var o={},n=0,fok=typeof t.f==="string"&&(t.f==="p"||(ids[t.f]&&t.f!==k)),roto=t.f!==undefined&&t.f!==null&&!fok;
    if(fok){o.f=t.f;n++}
    /* si el enlace se rompió (borraste la caja de donde salía), también se va lo que dependía de él: por dónde iba y a qué altura */
    if(!roto&&(t.v==="p"||t.v==="s"||(t.v==="t"&&o.f))){o.v=t.v;n++}
    if(!roto&&typeof t.z==="number"&&isFinite(t.z)&&t.z>=0&&t.z<=12&&o.v==="p"){o.z=Math.round(t.z*100)/100;n++}
    if(t.x===1&&LAYBOX[tipo[k]]){o.x=1;n++}            // caja de registro quitada del recorrido
    if(o.f&&Array.isArray(t.w)){                        // el camino dibujado: puntos por donde pasa
      var w=t.w.filter(function(p){return Array.isArray(p)&&p.length===2&&isFinite(p[0])&&isFinite(p[1])}).slice(0,24).map(function(p){return[r1(+p[0]),r1(+p[1])]});
      if(w.length){o.w=w;n++}
    }
    if(Array.isArray(t.o)){
      var l=t.o.filter(function(x,i){return typeof x==="string"&&ids[x]&&t.o.indexOf(x)===i}).slice(0,8);
      if(l.length>1){o.o=l;n++}
    }
    if(n){out[k]=o;any=true}
  });
  if(any)st.tr=out;else delete st.tr;
}

/* ---------- dibujo: las líneas de los circuitos que van juntos van en paralelo, en el orden del tubo; «con tubo» agrega el tubo, sus abrazaderas y sus piezas ---------- */
var TB_LANE=5.5;                       // separación entre dos circuitos del mismo tubo (px de la hoja)
var TB_GRIS="#7d8696";
/* los puntos de una línea quebrada (de tramos rectos) corridos d hacia un lado */
function tbOff(pts,d){
  var n=pts.length,N=[],i,dx,dy,L;
  for(i=0;i<n-1;i++){
    dx=pts[i+1][0]-pts[i][0];dy=pts[i+1][1]-pts[i][1];L=Math.hypot(dx,dy);
    N.push(L>1e-6?[-dy/L,dx/L]:null);
  }
  var out=[];
  for(i=0;i<n;i++){
    var a=i>0?N[i-1]:null,b=i<n-1?N[i]:null,nx=0,ny=0;
    if(a&&b){nx=a[0]+b[0];ny=a[1]+b[1]}else if(a||b){var q=a||b;nx=q[0];ny=q[1]}
    out.push([pts[i][0]+nx*d,pts[i][1]+ny*d]);
  }
  return out;
}
/* el tramo tal como se dibuja: si va con otros circuitos por el mismo tubo, en su carril */
function tbLanePts(sg){
  if(!(sg.lc>1)||sg.la==null)return sg.pts;
  return tbOff(sg.pts,(sg.la-(sg.lc-1)/2)*TB_LANE);
}
function tbLen(pts){var L=0;for(var i=0;i<pts.length-1;i++)L+=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);return L}
/* el punto a t px del inicio y la dirección ahí */
function tbAt(pts,t){
  var acc=0;
  for(var i=0;i<pts.length-1;i++){
    var dx=pts[i+1][0]-pts[i][0],dy=pts[i+1][1]-pts[i][1],L=Math.hypot(dx,dy);
    if(t<=acc+L||i===pts.length-2){var f=L>0?clamp((t-acc)/L,0,1):0;return{x:pts[i][0]+dx*f,y:pts[i][1]+dy*f,nx:L>0?-dy/L:0,ny:L>0?dx/L:1}}
    acc+=L;
  }
  return{x:pts[0][0],y:pts[0][1],nx:0,ny:1};
}
/* con tubo: la banda del tubo (una vez por tubo), sus abrazaderas, las vueltas y el diámetro */
function tbDrawTube(g,R,sg,key,k){
  var T=R.tb&&R.tb.byKey&&R.tb.byKey[key];if(!T)return;
  var lc=Math.max(1,T.ord.length),w=Math.max(9,(lc-1)*TB_LANE+9),pts=sg.pts,pared=!!(sg.ln&&sg.v!=="t");
  if(tbLen(pts)<1)return;
  pen(g,pts,TB_GRIS,w,.16);
  [w/2,-w/2].forEach(function(d){
    var p=pen(g,tbOff(pts,d),TB_GRIS,1.2,.75);
    if(pared)p.setAttribute("stroke-dasharray",sg.v==="s"?"2 3":"7 3");
  });
  var seg=T.seg||sg,L=tbLen(pts),na=seg.abr||0,i,t;
  /* abrazaderas: marcas a lo ancho del tubo, parejas a lo largo (solo si a este zoom caben sin amontonarse) */
  if(na>0&&L/na*k>=9){
    for(i=0;i<na;i++){
      t=L*(i+.5)/na;var q=tbAt(pts,t);
      el(g,"line",{x1:q.x-q.nx*(w/2+2.5),y1:q.y-q.ny*(w/2+2.5),x2:q.x+q.nx*(w/2+2.5),y2:q.y+q.ny*(w/2+2.5),stroke:TB_GRIS,"stroke-width":2.2,"stroke-linecap":"round"});
    }
  }
  /* las vueltas del tubo en el plano */
  for(i=1;i<pts.length-1;i++)el(g,"circle",{cx:pts[i][0],cy:pts[i][1],r:2.6,fill:TB_GRIS});
  /* diámetro (y qué circuitos lleva) en el pedazo más largo */
  if(k>=.4){
    var bi=0,bl=-1;
    for(i=0;i<pts.length-1;i++){var l=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);if(l>bl){bl=l;bi=i}}
    if(bl>34){
      var mx=(pts[bi][0]+pts[bi+1][0])/2,my=(pts[bi][1]+pts[bi+1][1])/2,vert=Math.abs(pts[bi+1][0]-pts[bi][0])<1;
      var txt="Ø"+T.dia+(lc>1?" · "+T.ord.map(function(n){return"C"+n}).join("+"):"")+(pared?(sg.v==="s"?" · por el piso":" · pared "+recNum(sg.z)+" m"):"");
      var abajo=pared&&!vert;                  // el tramo por la pared sale del interruptor: su rótulo va debajo, lejos del nombre de la caja
      tx(g,mx+(vert?w/2+5:0),my+(vert?4:(abajo?w/2+15:-(w/2+5))),txt,{size:11.5,fill:"#4b5563",anchor:vert?"start":"middle",cls:"hand",jit:.3,halo:3});
    }
  }
}
/* con tubo: las bajadas a las cajas (un anillo y cuántos metros) y los conectores de las cajas de techo */
function tbDrawBoxes(g,R,c,k){
  var vs={};
  c.segs.forEach(function(sg){if(!sg.sh)vs[sg.b]=1});
  c.ids.concat(c.pasan).forEach(function(id){
    var s=symById(id);if(!s)return;
    var d=(c.dm&&c.dm[id])||0;
    if(d>.005){
      circ(g,s.x,s.y,7,TB_GRIS,1.6,.85);
      if(k>=.7)tx(g,s.x+9,s.y+19,"↓"+recNum(d),{size:11,fill:"#4b5563",anchor:"start",cls:"hand",jit:.3,halo:3});
    }else if(vs[id])el(g,"rect",{x:s.x-3,y:s.y-3,width:6,height:6,fill:TB_GRIS});
  });
}

/* ---------- ventana «Tubo de esta caja»: de dónde viene, por dónde va y qué circuitos lleva (y en qué orden) ---------- */
/* guarda un cambio de S.tr (null borra ese dato); sin nada que decir, la caja vuelve a ser automática */
function trMerge(bid,p){
  var T=S.tr||(S.tr={}),o=T[bid]||(T[bid]={});
  Object.keys(p).forEach(function(k){if(p[k]==null)delete o[k];else o[k]=p[k]});
  if(o.v==="t"&&!o.f)delete o.v;
  if(o.v!=="p")delete o.z;
  if(!o.f)delete o.w;
  if(!o.f&&!o.v&&!o.o&&!o.x)delete T[bid];
  if(!Object.keys(T).length)delete S.tr;
}
/* hace el cambio y mira si el motor lo aceptó: si no (otra hoja, otro tablero, un circuito dentro de otro…), lo deshace y dice por qué */
function trTry(bid,p){
  var prev=S.tr?JSON.parse(JSON.stringify(S.tr)):null,a0=recResult().tr.avisos,antes={};
  Object.keys(a0).forEach(function(k){antes[k]=a0[k]});
  trMerge(bid,p);
  /* si el cambio trae un aviso nuevo (en esta caja o en otra: un ciclo se avisa en la primera que lo cierra), no se guarda */
  var a1=recResult().tr.avisos,msg="";
  Object.keys(a1).forEach(function(k){if(!msg&&antes[k]!==a1[k])msg=a1[k]});
  if(msg){if(prev)S.tr=prev;else delete S.tr;toast(msg);return false}
  commit();return true;
}
function tbRef(refs,id,c){return id?(refs[id]||"caja"):"Tablero "+(c?c.panel:"")}
function openTubo(bid,back){
  var d=$("dlg"),prev=d.hidden?null:d.querySelector(".box[data-tubo]"),sc=prev?prev.scrollTop:0;
  d.textContent="";
  var R=recResult(),P=recPar(),refs=computeRefs(),n=R.ok?R.cOf[bid]:0,c=n?R.circuits[n-1]:null;
  function volver(){if(back==="rec")openRec();else d.hidden=true}
  if(!c||!R.tb){
    d.appendChild(h("div",{class:"box"},[h("h3",{text:"Tubo de esta caja"}),h("p",{class:"msg bad",text:"Esta pieza no tiene recorrido todavía: pon el tablero en el plano."}),h("div",{class:"acts"},[mkBtn("Cerrar","on",function(){d.hidden=true})])]));
    d.hidden=false;return;
  }
  function otra(){openTubo(bid,back)}
  var ei=-1;c.ed.forEach(function(e,i){if(!e.sh&&e.b.id===bid)ei=i});
  var e=ei>=0?c.ed[ei]:null,sg=ei>=0?c.segs[ei]:null,T=sg?R.tb.byKey[sg.tk]:null,tr=(S.tr&&S.tr[bid])||{};
  var kids=[h("h3",{text:"Tubo de «"+(refs[bid]||"caja")+"»"}),
    h("p",{class:"fine",text:c.name+" · "+c.label+(R.nPan>1?" · tablero "+c.panel:"")+". Es el tubo que llega a esta caja: dices de dónde viene, por dónde va y qué circuitos lleva juntos."})];
  /* de dónde viene */
  kids.push(h("div",{class:"sec",text:"Viene de"}));
  var de=e?tbRef(refs,e.a.id,c):"",av=R.tr.avisos[bid];
  kids.push(h("div",{class:"rc"},[h("div",{class:"rt"},[h("b",{text:de}),h("small",{text:tr.f&&!av?"lo elegiste tú":"automático: el camino más corto"})]),
    mkBtn("Cambiar…","mini",function(){tbPick(bid,"de",back)},"Elegir en el plano la caja de donde sale este tubo"),
    mkBtn("Del tablero","mini",function(){if(trTry(bid,{f:"p",w:null}))otra()},"Que el tubo salga directo del tablero")]));
  if(av)kids.push(h("p",{class:"msg bad",text:av}));
  /* por dónde va */
  kids.push(h("div",{class:"sec",text:"Va por"}));
  var v=sg&&sg.ln?sg.v:"t",row=h("div",{class:"vrow"});
  [["t","Techo"],["p","Pared"],["s","Piso"]].forEach(function(q){
    row.appendChild(mkBtn(q[1],v===q[0]?"on":"",function(){
      if(q[0]==="t"){if(trTry(bid,tr.f?{v:"t"}:{v:null,z:null}))otra()}
      else if(trTry(bid,{v:q[0],z:q[0]==="p"?(typeof tr.z==="number"?tr.z:null):null}))otra();
    }));
  });
  kids.push(row);
  if(sg&&sg.ln&&sg.v==="p"){
    var zi=h("input",{type:"text",inputmode:"decimal","aria-label":"Altura del tramo por la pared (m)"});zi.value=recNum(sg.z);
    zi.addEventListener("change",function(){
      var q=parseNum(zi.value);
      if(q==null||q<0||q>12){zi.value=recNum(sg.z);return}
      if(trTry(bid,{v:"p",z:Math.round(q*100)/100}))otra();
    });
    kids.push(h("label",{class:"rf"},["Altura del tramo horizontal por la pared (m)",zi]));
  }
  kids.push(h("p",{class:"fine",text:v==="t"?"Por el techo el tubo cruza por arriba y baja a la caja (la bajada se cuenta aparte).":v==="p"?"Por la pared el tubo sube o baja hasta esa altura, sigue horizontal y llega a la caja por el costado.":"Por el piso el tubo baja al piso, cruza y sube a la caja."}));
  /* qué circuitos lleva */
  kids.push(h("div",{class:"sec",text:"Lleva"}));
  if(T){
    var ns=T.ord.slice();
    ns.forEach(function(k,i){
      var q=R.circuits[k-1],btns=[];
      if(ns.length>1){
        btns.push(mkBtn("▲","mini",function(){tbMover(T,ns,i,-1);otra()},"Subir un lugar en el orden del tubo"));
        btns.push(mkBtn("▼","mini",function(){tbMover(T,ns,i,1);otra()},"Bajar un lugar en el orden del tubo"));
        if(k!==c.n)btns.push(mkBtn("Sacar","mini",function(){tbSacar(R,q,sg.tk);otra()},"Sacar este circuito de este tubo"));
      }
      kids.push(h("div",{class:"rc"},[h("i",{class:"dot",style:"background:"+q.col}),
        h("div",{class:"rt"},[h("b",{text:(ns.length>1?(i+1)+". ":"")+q.name+" · "+q.label}),h("small",{text:REC_BRK[q.brk]+" · cable #"+q.cab+" ("+(q.nc||3)+" hilos)"+(k===c.n?" · es el suyo":" · va dentro")})])].concat(btns)));
    });
    if(ns.length>1)kids.push(h("p",{class:"fine",text:"El orden es el de los carriles que se dibujan en el plano, de un lado al otro del tubo (en el sentido del tablero a la caja). Ø del tubo por los cables juntos: "+T.dia+(T.N?"; "+T.N+" hilos con corriente (factor "+recNum(T.f)+")":"")+"."}));
    T.av.forEach(function(t){kids.push(h("p",{class:"msg bad",text:t}))});
  }
  kids.push(mkBtn("Meter otro circuito en este tubo…","",function(){tbPick(bid,"en",back)},"Elegir en el plano una caja de otro circuito para que su cable vaya por este tubo"));
  kids.push(mkBtn("Dibujar un ducto en el plano…","",ducStart,"Tocar por dónde pasa el ducto y enganchar en él las cajas cercanas"));
  /* lo que cuesta este tubo */
  kids.push(h("div",{class:"sec",text:"Este tubo"}));
  var rs=R.tb.runs.filter(function(r){return r.bid===bid&&(r.k==="tramo"||r.k==="enlace")}),bj=R.tb.runs.filter(function(r){return r.bid===bid&&r.k==="bajada"});
  if(sg&&rs.length){
    var r0=rs[0];
    kids.push(h("p",{class:"fine",text:"Tramo: "+lenTextM(sg.hz)+" por el plano"+(sg.vz>.005?" + "+lenTextM(sg.vz)+" verticales":"")+(sg.sl>.005?" + "+lenTextM(sg.sl)+" por la pendiente del techo":"")+" = "+lenTextM(sg.m)+" de tubo "+r0.dia+" ("+r0.pz+(r0.pz===1?" ducto":" ductos")+" de "+tuboLTxt()+" m)."}));
    kids.push(h("p",{class:"fine rda",text:tbPiezasTxt(r0,P)}));
  }
  bj.forEach(function(r){
    kids.push(h("p",{class:"fine",text:"Bajada a la caja: "+lenTextM(r.L)+" de tubo "+r.dia+". "+tbPiezasTxt(r,P)}));
  });
  if(!rs.length&&!bj.length)kids.push(h("p",{class:"fine",text:"Esta caja no tiene tubo propio (el cable llega por el tubo de otro circuito)."}));
  kids.push(h("p",{class:"fine",text:tbReglaTxt(P)}));
  var acts=[];
  if(S.tr&&S.tr[bid])acts.push(mkBtn("Automático","",function(){delete S.tr[bid];if(!Object.keys(S.tr).length)delete S.tr;commit();otra()},"Volver al recorrido automático de esta caja"));
  acts.push(mkBtn("Listo","on",volver));
  kids.push(h("div",{class:"acts"},acts));
  var box=h("div",{class:"box","data-tubo":"1"},kids);
  d.appendChild(box);d.hidden=false;box.scrollTop=sc;
}
/* las piezas de un tramo en una frase */
function tbPiezasTxt(r,P){
  var t=[];
  if(P.ab>0)t.push(r.abr+(r.abr===1?" abrazadera":" abrazaderas")+(P.tn>0?" con "+(r.abr*P.tn)+(r.abr*P.tn===1?" tornillo y taco":" tornillos y tacos"):""));
  t.push(r.cup+(r.cup===1?" cupla":" cuplas"));
  t.push(r.cur+(r.cur===1?" curva de 90°":" curvas de 90°"));
  t.push(r.cb+(r.cb===1?" conector a caja":" conectores a caja")+(r.ct?" y "+r.ct+(r.ct===1?" a tablero":" a tablero"):""));
  return t.join(" · ")+".";
}
function tbReglaTxt(P){
  return "Cómo se cuenta: una cupla por cada unión de dos tubos de "+tuboLTxt()+" m; una curva de 90° por cada vuelta del tubo en el plano y por cada subida o bajada; un conector por cada extremo del tubo que entra a una caja o al tablero; "+(P.ab>0?"abrazaderas: mínimo "+P.abm+" por tubo y una cada "+recNum(P.ab)+" m"+(P.tn>0?", con "+P.tn+(P.tn===1?" tornillo y taco":" tornillos y tacos")+" cada una":"")+".":"abrazaderas apagadas.");
}
/* sube o baja un circuito dentro del tubo (se guarda el orden en la caja a donde llega el tubo) */
function tbMover(T,ns,i,dir){
  var j=i+dir;if(j<0||j>=ns.length)return;
  var a=ns.slice(),t=a[i];a[i]=a[j];a[j]=t;
  var R=recResult();
  trMerge(T.bid,{o:a.map(function(k){return R.circuits[k-1].ids[0]})});
  commit();
}
/* saca de este tubo a un circuito que va dentro: se borran los enlaces que lo hacen pasar por aquí */
function tbSacar(R,q,key){
  var hit=false;
  q.ed.forEach(function(e){if(!e.sh&&e.tk&&e.tk.indexOf(key)>=0){trMerge(e.b.id,{f:null,v:null,z:null,w:null});hit=true}});
  if(hit)commit();
}
/* elegir en el plano: dir «de» = de dónde sale el tubo que llega a la caja; «en» = una caja de otro circuito cuyo cable entra a este tubo */
function tbPick(bid,dir,back){
  var o=symById(bid);if(!o)return;
  $("dlg").hidden=true;
  selectObj({kind:"sym",id:bid},true);
  alignMode={tubo:{id:bid,dir:dir,back:back||""}};
  renderInsp();render();
}
function tbPickInsp(box){
  var m=alignMode.tubo;
  box.appendChild(h("div",{class:"alt",text:m.dir==="de"?"Toca la caja de donde sale este tubo (o el tablero, para que salga de él).":"Toca una caja de OTRO circuito: su cable irá por este tubo hasta esta caja."}));
  box.appendChild(mkBtn("Cancelar","",function(){var b=m.id,bk=m.back;cancelAlign();render();openTubo(b,bk)}));
}
function tbApplyPick(p){
  var m=alignMode.tubo,hit=pickObj(p,true),R=recResult();
  if(!hit||hit.kind!=="sym"){toast("Toca una caja del plano");return}
  var o=symById(hit.id);if(!o)return;
  var c=R.cOf[m.id]?R.circuits[R.cOf[m.id]-1]:null,done=false;
  if(!c){cancelAlign();render();return}
  if(m.dir==="de"){
    if(o.t==="tab"){
      if(o.id!==c.pid){toast("Ese es otro tablero: el tubo sale del tablero de este circuito ("+c.panel+")");return}
      done=trTry(m.id,{f:"p",w:null});
    }else{
      if(!R.cOf[o.id]){toast("Toca una luz, toma, interruptor o equipo que tenga circuito");return}
      if(o.id===m.id){toast("Toca otra caja, no la misma");return}
      done=trTry(m.id,{f:o.id,w:null});
    }
  }else{
    if(!R.cOf[o.id]||R.cOf[o.id]===c.n){toast("Toca una caja de otro circuito");return}
    done=trTry(o.id,{f:m.id,w:null});
  }
  if(!done)return;
  var b=m.id,bk=m.back;
  cancelAlign();render();openTubo(b,bk);
}

/* ---------- cómo se dibuja: sin tubo (solo las líneas de los circuitos) o con tubo (con el tubo, sus abrazaderas y piezas) ---------- */
function tbModo(k){
  if(k==="c")S.par.rm="c";else delete S.par.rm;
  if(k==="c"&&!S.par.rv&&!RVF.m)S.par.rv=1;                    // para ver los tubos, el recorrido tiene que estar a la vista
  if(k==="c"&&LAY.hide.rec){LAY.hide.rec=0;saveLayers();layersUI()}
  commit();
}
function tbModoRow(despues){
  var P=recPar(),row=h("div",{class:"tbr"},[h("span",{class:"rvl",text:"Dibujo:"})]),sg=h("div",{class:"seg rvs",role:"group"});
  sg.setAttribute("aria-label","Cómo se dibuja el recorrido en el plano");
  [["s","Sin tubo"],["c","Con tubo"]].forEach(function(q){
    var on=(q[0]==="c")===P.cm,b=h("button",{type:"button","data-rm":q[0],text:q[1]});
    b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false");
    b.setAttribute("aria-label",q[0]==="c"?"Dibujar el recorrido con el tubo, sus abrazaderas y piezas":"Dibujar solo las líneas de los circuitos, sin el tubo");
    b.addEventListener("click",function(){tbModo(q[0]);if(despues)despues()});
    sg.appendChild(b);
  });
  row.appendChild(sg);return row;
}
/* en la ventana «Recorrido»: la cuenta exacta de tubos y piezas por diámetro y los tubos hechos a mano o compartidos */
function tbSecciones(R,P,kids){
  var TB=R.tb;if(!TB)return;
  var tl=tuboL(),refs=computeRefs();
  kids.push(h("div",{class:"sec",text:"Tubos y piezas (cuenta exacta)"}));
  function fila(a,b){return h("div",{class:"tbq"},[h("b",{text:a}),h("span",{text:b})])}
  if(!TB.dias.length)kids.push(h("p",{class:"fine",text:"Todavía no hay tubo que contar."}));
  TB.dias.forEach(function(dd){
    var m=R.tuboD[dd]||0,ab=R.abrD[dd]||0,bx=[h("h4",{text:"Tubo "+dd})];
    bx.push(fila("Tubo",lenTextM(m)+" · "+Math.max(Math.ceil(m/tl-1e-9),tuboCortes(tl,(R.tb&&R.tb.runs||[]).filter(function(r){return r.dia===dd}).map(function(r){return r.L})))+" ductos de "+tuboLTxt()+" m"));
    bx.push(fila("Cuplas (uniones)",String(TB.cup[dd]||0)));
    bx.push(fila("Curvas de 90°",String(TB.cur[dd]||0)));
    bx.push(fila("Conectores a caja",String(TB.cb[dd]||0)));
    if(TB.ct[dd])bx.push(fila("Conectores a tablero",String(TB.ct[dd])));
    if(P.ab>0){bx.push(fila("Abrazaderas",String(ab)));if(P.tn>0)bx.push(fila("Tornillos y tacos",String(ab*P.tn)))}
    kids.push(h("div",{class:"tbd"},bx));
  });
  kids.push(h("p",{class:"fine",text:tbReglaTxt(P)+" La Lista suma además la baja tensión y el "+S.par.mar+" % de margen."}));
  /* tubos hechos a mano */
  var ks=Object.keys(S.tr||{}).filter(function(k){return R.cOf[k]});
  kids.push(h("div",{class:"sec",text:"Tubos hechos a mano y compartidos"}));
  if(!ks.length)kids.push(h("p",{class:"fine",text:"Ninguno: todos los tubos son automáticos. Para juntar circuitos usa «Dibujar un ducto» o «Sugerir juntar circuitos», o toca una caja, en su página «Recorrido» elige «Tubo de esta caja…» y ahí dices de dónde viene, por dónde va (techo, pared o piso) y qué circuitos van juntos."}));
  ks.forEach(function(k){
    var n=R.cOf[k],c=R.circuits[n-1],t=S.tr[k],sq=null,T=null;
    c.ed.forEach(function(e,i){if(!e.sh&&e.b.id===k)sq=c.segs[i]});
    if(sq)T=TB.byKey[sq.tk];
    var q=[];
    if(t.f)q.push("viene de "+(t.f==="p"?"el tablero":(refs[t.f]||"otra caja")));
    if(sq&&sq.ln)q.push(sq.v==="p"?"por la pared a "+recNum(sq.z)+" m":sq.v==="s"?"por el piso":"por el techo");
    if(T&&T.ord.length>1)q.push("lleva "+T.ord.map(function(x){return"C"+x}).join(" + "));
    kids.push(h("div",{class:"rc"},[h("div",{class:"rt"},[h("b",{text:"Tubo a «"+(refs[k]||"caja")+"»"}),h("small",{text:c.name+" · "+(q.join(" · ")||"orden elegido")})]),
      mkBtn("Editar","mini",function(){openTubo(k,"rec")},"Editar el tubo que llega a esta caja")]));
  });
  TB.avisos.forEach(function(a){kids.push(h("p",{class:"msg bad",text:(a.bid&&refs[a.bid]?"«"+refs[a.bid]+"»: ":"")+a.t}))});
}
