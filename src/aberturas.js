/* ================= ABERTURAS: ventanas, puertas y huecos =================
   Todas son entradas de S.wins, pegadas a una pared: {id, w (pared), off (desde el nodo A), len (ancho)} y, si no son una
   ventana corrediza de las de siempre:
     k  tipo: "f" ventana fija · "l" celosía · "m" malla de metal · "d" puerta (con hoja y arco) · "c" puerta corrediza · "h" hueco sin puerta
        "b" desayunador: media pared de cemento (an) con una losa de barra que vuela ov metros hacia el lado sd, y hueco arriba (al)
     al alto, en metros · an altura del antepecho (desde el piso), en metros, solo ventanas
     sd de qué lado de la pared abre la puerta (1 o -1) · hg bisagra: 0 junto al principio de la pared, 1 junto al final
   La pared se corta en la abertura, así los cuartos quedan cerrados y de ahí salen las caras, las áreas y la pintura. */
var DOORC="#b3641e";   // color de las puertas en los números y en la lista
var WIN_KINDS=[["v","Ventana"],["f","Ventana fija"],["l","Celosía"],["m","Malla de metal"],["d","Puerta"],["c","Puerta corrediza"],["h","Hueco sin puerta"],["b","Desayunador"],["g","Portón de cochera"]];
var WIN_AL={v:1.2,f:1.2,l:1.2,m:1.2,d:2.1,c:2.1,h:2.1,b:1.05,g:2.13};      // alto de siempre, en metros
var WIN_AN={v:.9,f:.9,l:.9,m:.9,d:0,c:0,h:0,b:1.05,g:0};              // antepecho de siempre, en metros
function winKind(v){var k=v&&v.k;return(typeof k==="string"&&k.length===1&&"flmdchbg".indexOf(k)>=0)?k:"v"}
function winIsDoor(v){var k=winKind(v);return k==="d"||k==="c"||k==="h"||k==="g"}
function winHasSill(k){return k!=="d"&&k!=="c"&&k!=="h"&&k!=="g"}      // lleva antepecho (en el desayunador, la media pared)
function winOv(v){return v&&typeof v.ov==="number"?v.ov:.3}   // cuánto vuela la barra del desayunador (m)
function winFamilia(k){return k==="b"?"b":winHasSill(k)?"v":"p"}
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
  if(typeof v.ov==="number")o.ov=v.ov;
  if(v.nc===1)o.nc=1;
  if(v.ar)o.ar=v.ar;
  if(typeof v.fl==="number")o.fl=v.fl;
  if(typeof v.al0==="number")o.al0=v.al0;
  return o;
}
/* ---------- arcos: el borde de arriba de una ventana, puerta o hueco ----------
   ar: "mp" medio punto · "eli" elíptico · "reb" rebajado (sin él, recto). fl: cuánto sube el arco (m; el medio punto siempre
   sube la mitad del ancho). «Alto» sigue siendo hasta la punta del arco; los lados arrancan en alto − flecha. */
var WIN_ARCOS=[["","Recto"],["mp","Arco de medio punto"],["eli","Arco elíptico"],["reb","Arco rebajado"]];
function winArco(v){var a=v&&v.ar;return a==="mp"||a==="eli"||a==="reb"?a:""}
function arcoNombre(a){return a==="mp"?"arco de medio punto":a==="eli"?"arco elíptico":a==="reb"?"arco rebajado":""}
function arcoFlecha(tipo,w,al,fl){
  if(!tipo)return 0;
  var f=tipo==="mp"?w/2:(typeof fl==="number"?fl:w/(tipo==="eli"?4:6));
  return Math.max(0,Math.min(f,w/2,al-.05));
}
function winFlecha(v){var w=v.len/S.ppm;return arcoFlecha(winArco(v),w,winAl(v),v.fl)}
/* alto del borde de arriba (desde el piso del hueco) en la posición t (0..1) del ancho */
function arcoZ(tipo,w,al,f,t){
  if(!tipo||f<=0)return al;
  var x=(Math.max(0,Math.min(1,t))-.5)*w;
  if(tipo==="eli")return al-f+f*Math.sqrt(Math.max(0,1-4*x*x/(w*w)));
  var R=(w*w/4+f*f)/(2*f);
  return al-R+Math.sqrt(Math.max(0,R*R-x*x));
}
/* el contorno del hueco como puntos [t, z]: t a lo ancho (0..1), z en metros desde el piso (recortado a H) */
function arcoPts(tipo,w,z0,z1,fl,H,n){
  var al=z1-z0,f=arcoFlecha(tipo,w,al,fl),out=[[0,z0],[1,z0]],i,t;
  if(!f)out.push([1,z1],[0,z1]);
  else for(n=n||16,i=0;i<=n;i++){t=1-i/n;out.push([t,z0+arcoZ(tipo,w,al,f,t)])}
  if(H!=null)out.forEach(function(p){p[1]=Math.min(p[1],H)});
  return out;
}
/* cuánta superficie (m²) le quita a la pared */
function arcoArea(tipo,w,al,fl){
  var f=arcoFlecha(tipo,w,al,fl);
  if(!f)return w*al;
  if(tipo==="eli")return w*(al-f)+Math.PI/4*w*f;
  var R=(w*w/4+f*f)/(2*f);
  return w*(al-f)+R*R*Math.asin(Math.min(1,w/(2*R)))-w/2*(R-f);
}
/* qué parte del rectángulo ancho × alto ocupa de verdad (1 si es recto) */
function winLleno(v){var a=winArco(v),w=v.len/S.ppm,al=winAl(v);return a&&w>0?arcoArea(a,w,al,v.fl)/(w*al):1}
/* poner o quitar el arco. Puertas y huecos suben hasta dar la punta (si cabe) para no quedar bajos en los lados */
function winSetArco(v,tipo){
  var old=winArco(v),H=(S.par&&S.par.ht>0)?S.par.ht:2.6;
  if(!old&&tipo&&winIsDoor(v)){
    var a=winAl(v),f=arcoFlecha(tipo,v.len/S.ppm,9,v.fl),b=Math.max(a,Math.min(H-.1,a+f));
    if(b>a+.005){v.al0=a;winSetAl(v,b)}
  }
  if(old&&!tipo&&typeof v.al0==="number"){winSetAl(v,v.al0);delete v.al0}
  if(tipo){v.ar=tipo;if(tipo==="mp")delete v.fl}else{delete v.ar;delete v.fl;delete v.al0}
}
/* qué avisar: a qué altura arrancan los lados */
function winArranque(v){return Math.max(0,(winIsDoor(v)?0:winAn(v))+winAl(v)-winFlecha(v))}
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
  if(typeof v.an==="number"&&v.an>=0&&v.an<=5&&winHasSill(k))v.an=Math.round(v.an*100)/100;else delete v.an;
  if(v.sd!==-1)delete v.sd;
  if(v.hg!==1)delete v.hg;
  if(k!=="d"){if(k!=="b")delete v.sd;delete v.hg}
  if(k==="b"&&typeof v.ov==="number"&&v.ov>=0&&v.ov<=1)v.ov=Math.round(v.ov*100)/100;else delete v.ov;
  if(k!=="h"||v.nc!==1)delete v.nc;        // nc=1: este hueco no lleva columnas en las esquinas
  if(k==="b"||!winArco(v)){delete v.ar;delete v.fl;delete v.al0}
  else{if(v.ar!=="mp"&&typeof v.fl==="number"&&v.fl>0&&v.fl<=3)v.fl=Math.round(v.fl*100)/100;else delete v.fl;
    if(!(typeof v.al0==="number"&&v.al0>=.1&&v.al0<=6))delete v.al0}
}
function winSetKind(v,k){
  if(winFamilia(winKind(v))!==winFamilia(k)){delete v.al;delete v.an}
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
function winJambs(g,s,a,b){
  var WH=cotaHalf(),ex=s.nx*(WH+1.5),ey=s.ny*(WH+1.5);
  if(a!==false)ln(g,s.x1-ex,s.y1-ey,s.x1+ex,s.y1+ey,INK,1.7,{amp:.15,single:true,over:.2});
  if(b!==false)ln(g,s.x2-ex,s.y2-ey,s.x2+ex,s.y2+ey,INK,1.7,{amp:.15,single:true,over:.2});
}
function doorGlyph(g,v,s){
  var k=winKind(v);
  if(k==="h"){
    var w=v.w&&wallOf(v.w),sin=w?winSinPoste():null;
    winJambs(g,s,!(sin&&v.off<=.6&&sin[w.a]),!(sin&&v.off+v.len>=s.L-.6&&sin[w.b]));return;
  }
  winJambs(g,s);
  if(k==="g"){portonGlyph(g,v,s);return}
  if(k==="c"){
    /* corrediza: dos hojas, una un poco hacia cada cara, que se traslapan al medio */
    var o=cotaHalf()*.42,L=s.len,m1=L*.56,m0=L*.44;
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
  if(k==="d"||k==="c"||k==="h"||k==="g"){doorGlyph(g,v,s);return}
  if(k==="b"){barraGlyph(g,v,s);return}
  winGlyph(g,s.x1,s.y1,s.x2,s.y2,s.nx,s.ny,k);
}
/* portón seccional: la hoja cerrada en la pared y, punteado hacia adentro (sd), por donde sube */
function portonGlyph(g,v,s){
  var sd=v.sd===-1?-1:1,o=cotaHalf()+.35*S.ppm,nx=s.nx*sd,ny=s.ny*sd,L=s.len,i,t;
  function P(u,q){return[s.x1+s.ux*u+nx*q,s.y1+s.uy*u+ny*q]}
  ln(g,s.x1,s.y1,s.x2,s.y2,INK,2.2,{amp:.15,single:true});
  var a=P(0,0),b=P(0,o),c=P(L,o),d=P(L,0);
  el(g,"path",{d:"M"+f1(a[0])+" "+f1(a[1])+"L"+f1(b[0])+" "+f1(b[1])+"L"+f1(c[0])+" "+f1(c[1])+"L"+f1(d[0])+" "+f1(d[1]),fill:"none",stroke:INK,"stroke-width":1.1,"stroke-dasharray":"5 4",opacity:.75});
  for(i=1;i<4;i++){t=L*i/4;var p=P(t,0),q=P(t,o);el(g,"line",{x1:f1(p[0]),y1:f1(p[1]),x2:f1(q[0]),y2:f1(q[1]),stroke:INK,"stroke-width":.8,"stroke-dasharray":"3 4",opacity:.6})}
}
/* desayunador: la media pared y, encima, la losa de la barra que vuela hacia un lado */
function barraGlyph(g,v,s){
  var hf=cotaHalf(),sd=v.sd===-1?-1:1,o=hf+winOv(v)*S.ppm,nx=s.nx*sd,ny=s.ny*sd;
  function P(x,y,q){return f1(x+nx*q)+","+f1(y+ny*q)}
  el(g,"polygon",{points:[P(s.x1,s.y1,-hf),P(s.x2,s.y2,-hf),P(s.x2,s.y2,hf),P(s.x1,s.y1,hf)].join(" "),fill:"#aab1c0"});
  el(g,"polygon",{points:[P(s.x1,s.y1,-hf),P(s.x2,s.y2,-hf),P(s.x2,s.y2,o),P(s.x1,s.y1,o)].join(" "),fill:"#e4c89a","fill-opacity":.55,stroke:"#8a6d3b","stroke-width":1.3});
  el(g,"line",{x1:f1(s.x1+nx*hf),y1:f1(s.y1+ny*hf),x2:f1(s.x2+nx*hf),y2:f1(s.y2+ny*hf),stroke:INK,"stroke-width":1,"stroke-dasharray":"4 3"});
  ln(g,s.x1-nx*hf,s.y1-ny*hf,s.x2-nx*hf,s.y2-ny*hf,INK,1.6,{amp:.15,single:true});
  winJambs(g,s);
}
/* ---------- esquinas abiertas del todo ----------
   Puntos donde todas las paredes que llegan tienen un hueco sin puerta hasta ahí: en ellos no se dibuja el poste de la esquina. */
/* ---------- las columnas de las esquinas ----------
   Un hueco que ocupa toda la pared, o una esquina que queda sin ninguna pared, deja una columna: nunca se queda sin nada.
   S.par.col = lado en cm (15 si no se ha escrito; 0: sin columnas). Un hueco con nc=1 no las pone. */
function colCm(){var c=S.par&&S.par.col;return typeof c==="number"&&c>=0?c:15}
function colLado(){var c=colCm();return c>0?Math.max(c/100*S.ppm,wallT()):0}
function colTol(v){var l=v.nc?0:colLado();return l?l/2+1.6:.6}      // a cuánto del punto de la esquina llega el hueco
function colNodos(){
  var C={};if(!colLado())return C;
  var sin=winSinPoste();
  S.wins.forEach(function(v){
    if(winKind(v)!=="h"||v.nc)return;var w=wallOf(v.w),g=w&&wallGeom(w);if(!g)return;
    var t=colTol(v),a=v.off<=t,b=v.off+v.len>=g.L-t;
    if(a&&(b||sin[w.a]))C[w.a]=1;
    if(b&&(a||sin[w.b]))C[w.b]=1;
  });
  return C;
}
/* las columnas de las paredes de block: en cada esquina o punta y, en medio, cada 3 m o menos. Es la misma lista que dibuja el
   plano y que cuenta la cotización de albañilería. Si en medio cae una puerta o ventana, la columna se corre a su orilla.
   Devuelve [{x, y, g}] en unidades del dibujo; g es la pared que le da la dirección. */
function colBlock(){
  var R=[],lado=colLado()||Math.max(.15*S.ppm,wallT()),h=lado/2,cols=colNodos(),sin=colCm()>0?winSinPoste():{},vistas={},tiras=[];
  function libre(x,y,d){return R.every(function(c){return Math.hypot(c.x-x,c.y-y)>=d})}
  function esquina(nid,g){
    var n=S.nodes[nid];
    if(n&&!(sin[nid]&&!cols[nid])&&libre(n.x,n.y,8))R.push({x:n.x,y:n.y,g:g});
  }
  S.walls.forEach(function(w){
    if(vistas[w.id]||obraMat(w)!=="block"||!wallGeom(w))return;
    if(!w.cv){vistas[w.id]=1;tiras.push([w]);return}
    /* una pared curva son muchos tramos cortos: se mide entera, de punta a punta */
    var q=S.walls.filter(function(x){return x.cv&&x.cv.g===w.cv.g&&obraMat(x)==="block"&&wallGeom(x)}),t=[],nid=w.cv.a,i;
    q.forEach(function(x){vistas[x.id]=1});
    while(q.length){
      for(i=0;i<q.length&&q[i].a!==nid&&q[i].b!==nid;i++);
      if(i===q.length)i=0;
      var s=q.splice(i,1)[0];nid=s.a===nid?s.b:s.a;t.push(s);
    }
    tiras.push(t);
  });
  tiras.forEach(function(t){
    var w=t[0],u=t[t.length-1];
    if(!w.cv){esquina(w.a,wallGeom(w));esquina(w.b,wallGeom(w));return}
    esquina(w.cv.a,wallGeom(w));esquina(w.cv.b,wallGeom(u));
  });
  tiras.forEach(function(t){
    var T=t.reduce(function(a,w){return a+wallGeom(w).L},0),n=Math.ceil(T/S.ppm/3-1e-9),k;
    for(k=1;k<n;k++){
      var d=T*k/n,i=0,g=wallGeom(t[0]),nid=t[0].cv?t[0].cv.a:t[0].a;
      while(i<t.length-1&&d>g.L){d-=g.L;nid=t[i].a===nid?t[i].b:t[i].a;i++;g=wallGeom(t[i])}
      if(t[i].a!==nid)d=g.L-d;
      var ab=S.wins.filter(function(v){return v.w===t[i].id}).map(function(v){return[v.off-h,v.off+v.len+h]}),cabe=function(s){return ab.every(function(o){return s<=o[0]+.01||s>=o[1]-.01})};
      var op=[d];ab.forEach(function(o){op.push(o[0],o[1])});
      op=op.filter(function(s){return s===d?cabe(s):s>=0&&s<=g.L&&cabe(s)}).sort(function(a,b){return Math.abs(a-d)-Math.abs(b-d)});
      if(!op.length)continue;
      var x=g.A.x+g.ux*op[0],y=g.A.y+g.uy*op[0];
      if(libre(x,y,lado))R.push({x:x,y:y,g:g});
    }
  });
  return R;
}
function winSinPoste(){
  var N={},ok={};
  S.wins.forEach(function(v){
    if(winKind(v)!=="h")return;var w=wallOf(v.w),g=w&&wallGeom(w);if(!g)return;
    var t=colTol(v);
    if(v.off<=t)(N[w.a]=N[w.a]||{})[w.id]=1;
    if(v.off+v.len>=g.L-t)(N[w.b]=N[w.b]||{})[w.id]=1;
  });
  Object.keys(N).forEach(function(nid){
    var n=S.nodes[nid],abre=N[nid];
    if(n&&S.walls.every(function(w){
      if(abre[w.id])return true;
      var g=wallGeom(w);if(!g)return true;
      return w.a!==nid&&w.b!==nid&&distSeg(n.x,n.y,g.A.x,g.A.y,g.B.x,g.B.y).d>.8;
    }))ok[nid]=1;
  });
  return ok;
}
/* ¿en ese punto de la pared llega otra que no va en la misma línea? */
function winCruza(w,nid){
  var n=S.nodes[nid],g=wallGeom(w);if(!n||!g)return false;
  return S.walls.some(function(o){
    if(o===w)return false;var q=wallGeom(o);if(!q||Math.abs(q.ux*g.uy-q.uy*g.ux)<.3)return false;
    return o.a===nid||o.b===nid||distSeg(n.x,n.y,q.A.x,q.A.y,q.B.x,q.B.y).d<.8;
  });
}
/* «De esquina a esquina»: la abertura llega hasta las esquinas (o hasta la abertura de al lado). Un hueco sin puerta llega hasta la
   columna de la esquina (o de punto a punto si no lleva columnas), y los huecos de las paredes de al lado que ya llegaban a esa
   esquina también. Lo demás, de cara a cara. */
function winAEsquinas(v){
  var w=wallOf(v.w),g=w&&wallGeom(w);if(!g)return;
  var hueco=winKind(v)==="h",hf=cotaHalf(),col=hueco&&!v.nc?colLado()/2:0,t0=col,t1=g.L-col,mid=v.off+v.len/2;
  if(!hueco){if(winCruza(w,w.a))t0=hf;if(winCruza(w,w.b))t1=g.L-hf}
  S.wins.forEach(function(q){
    if(q.w!==v.w||q===v)return;
    if(q.off+q.len<=mid)t0=Math.max(t0,q.off+q.len);else if(q.off>=mid)t1=Math.min(t1,q.off);
  });
  v.off=r1(t0);v.len=r1(Math.max(6,t1-t0));
  if(hueco)[[w.a,v.off<=col+.6],[w.b,v.off+v.len>=g.L-col-.6]].forEach(function(e){
    if(!e[1])return;
    S.wins.forEach(function(u){
      if(u===v||u.w===w.id||winKind(u)!=="h")return;
      var o=wallOf(u.w),q=o&&wallGeom(o);if(!q)return;
      var lim=u.nc?0:colLado()/2,cerca=Math.max(hf,lim)+1.6,gap=q.L-u.off-u.len;
      if(o.a===e[0]&&u.off<=cerca){u.len=r1(u.len+u.off-lim);u.off=r1(lim)}
      else if(o.b===e[0]&&gap<=cerca)u.len=r1(q.L-lim-u.off);
    });
  });
  normWins();
}
/* el tramo libre más largo de una pared pasa a ser un desayunador, con la barra hacia el lado que no es la cocina */
function winPonerBarra(w){
  var g=w&&wallGeom(w);if(!g)return;
  var hf=cotaHalf(),t0=winCruza(w,w.a)?hf:0,t1=g.L-(winCruza(w,w.b)?hf:0),s=t0,best=null;
  S.wins.filter(function(v){return v.w===w.id}).map(function(v){return[v.off,v.off+v.len]}).sort(function(a,b){return a[0]-b[0]})
    .concat([[t1,t1]]).forEach(function(q){var e=Math.min(q[0],t1);if(e-s>(best?best[1]-best[0]:0))best=[s,e];s=Math.max(s,q[1])});
  if(!best||best[1]-best[0]<.4*S.ppm){toast("Esa pared no tiene un tramo libre para la barra. Achica o borra un hueco y prueba otra vez.");return}
  var v={id:newId("v"),w:w.id,off:r1(best[0]),len:r1(best[1]-best[0]),k:"b"};
  var m=(best[0]+best[1])/2,px=g.A.x+g.ux*m,py=g.A.y+g.uy*m,d=hf+.4*S.ppm;
  var a=roomAt({x:px+g.nx*d,y:py+g.ny*d}),b=roomAt({x:px-g.nx*d,y:py-g.ny*d});
  if(a&&/cocina/i.test(a.n||""))v.sd=-1;
  var hacia=v.sd===-1?b:a;
  S.wins.push(v);normWins();commit();selectObj({kind:"win",id:v.id});
  toast("Desayunador: media pared de "+lenTextM(winAn(v))+" con barra que vuela "+lenTextM(winOv(v))+(hacia&&hacia.n?" hacia "+hacia.n:""),"Deshacer",undo);
}
/* ---------- poner una ---------- */
/* ancho de siempre de cada tipo, en metros */
var WIN_W={v:.9,f:.9,l:1.2,m:1.2,d:.9,c:1.8,h:.9,b:1.5};
/* la que se agrega al tocar el plano cerca de una pared (null si no hay paredes) */
function addOpeningNear(x,y,k){
  var best=null,bd=1e9,q=null;
  S.walls.forEach(function(w){var g=wallGeom(w);if(!g)return;var r=distSeg(x,y,g.A.x,g.A.y,g.B.x,g.B.y);if(r.d<bd){bd=r.d;best=w;q=r}});
  if(!best)return null;
  var g=wallGeom(best),cap=(winHasSill(k)&&k!=="b")?.6:.85,len=Math.min(snapTo(WIN_W[k]*S.ppm,5),Math.max(10,g.L*cap)),c=q.t*g.L;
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
  if(k==="v"||k==="f"||k==="l"||k==="m"){winGlyph(g,x-15,y,x+15,y,0,1,k);return}
  var v={k:k,sd:-1,hg:0},s={x1:x-11,y1:y+4,x2:x+11,y2:y+4,ux:1,uy:0,nx:0,ny:1,len:22};
  if(k==="b"){v.sd=1;v.ov=7/S.ppm;s.y1=s.y2=y-2;barraGlyph(g,v,s);return}
  if(k==="g"){ln(g,s.x1,y+4,s.x2,y+4,INK,2.2,{amp:.15,single:true});el(g,"path",{d:"M"+f1(s.x1)+" "+f1(y+4)+"V"+f1(y-5)+"H"+f1(s.x2)+"V"+f1(y+4)+"M"+f1(x-4)+" "+f1(y-5)+"V"+f1(y+4)+"M"+f1(x+4)+" "+f1(y-5)+"V"+f1(y+4),fill:"none",stroke:INK,"stroke-width":.9,"stroke-dasharray":"3 3"});return}
  doorGlyph(g,v,s);
}
/* campos de la abertura elegida: alto, antepecho y, en las puertas, de qué lado abre y dónde está la bisagra */
function winInsp(box,o){
  var k=winKind(o);
  var al=mkNum(lenNumM(winAl(o)),function(n){var c=selObj();if(!c)return;winSetAl(c,n);commit()},"Alto de la abertura en "+unName(),"len");
  box.appendChild(h("label",{class:"f"},[(k==="b"?"Hueco de arriba (":"Alto (")+unAb()+")",al]));
  if(winHasSill(k)){
    var an=mkNum(lenNumM(winAn(o)),function(n){var c=selObj();if(!c)return;winSetAn(c,n);commit()},k==="b"?"Alto de la media pared, hasta la barra, en "+unName():"Altura del antepecho (del piso al borde de abajo del vidrio) en "+unName(),"len");
    box.appendChild(h("label",{class:"f"},[(k==="b"?"Alto de la barra (":"Antepecho (")+unAb()+")",an]));
  }
  if(k!=="b"){
    var as=h("select",{"aria-label":"Forma de arriba",class:"tipo"});
    WIN_ARCOS.forEach(function(q){var op=h("option",{value:q[0],text:q[0]?q[1]:"Arriba recto (sin arco)"});if(q[0]===winArco(o))op.selected=true;as.appendChild(op)});
    as.addEventListener("change",function(){var c=selObj();if(c){winSetArco(c,as.value);commit()}});
    box.appendChild(h("label",{class:"f"},["Forma de arriba",as]));
    if(winArco(o)){
      if(winArco(o)!=="mp"){
        var fl=mkNum(lenNumM(winFlecha(o)),function(n){var c=selObj();if(!c)return;c.fl=Math.round(clamp(n,.05,c.len/S.ppm/2)*100)/100;commit()},"Cuánto sube el arco desde donde arrancan los lados, en "+unName(),"len");
        box.appendChild(h("label",{class:"f"},["Flecha del arco ("+unAb()+")",fl]));
      }
      box.appendChild(h("p",{class:"fine arcoinfo",text:"Los lados arrancan a "+lenTextM(winArranque(o))+" del piso; la punta queda a "+lenTextM((winIsDoor(o)?0:winAn(o))+winAl(o))+"."}));
    }
  }
  if(k==="b"){
    var ov=mkNum(lenNumM(winOv(o)),function(n){var c=selObj();if(!c)return;var m=Math.round(clamp(n,0,1)*100)/100;if(Math.abs(m-.3)<.005)delete c.ov;else c.ov=m;commit()},"Cuánto vuela la barra desde la pared, en "+unName(),"len");
    box.appendChild(h("label",{class:"f"},["Vuelo de la barra ("+unAb()+")",ov]));
    box.appendChild(mkBtn("Barra al otro lado","",function(){var c=selObj();if(c){if(c.sd===-1)delete c.sd;else c.sd=-1;commit()}},"Pasar el vuelo de la barra al otro lado de la pared"));
  }
  box.appendChild(mkBtn("De esquina a esquina","",function(){var c=selObj();if(c){winAEsquinas(c);commit()}},"Que llegue hasta las esquinas, sin dejar pedacitos de pared"));
  if(k==="h"&&colCm()>0)box.appendChild(mkTog("Columnas en las esquinas",!o.nc,function(){var c=selObj();if(c){if(c.nc)delete c.nc;else c.nc=1;commit()}},"Dejar una columna en cada esquina que este hueco dejaría sin apoyo","mini"));
  if(k==="d"){
    box.appendChild(mkBtn("Abre al otro lado","",function(){var c=selObj();if(c){if(c.sd===-1)delete c.sd;else c.sd=-1;commit()}},"Cambiar hacia qué lado de la pared abre la puerta"));
    box.appendChild(mkBtn("Bisagra al otro lado","",function(){var c=selObj();if(c){if(c.hg===1)delete c.hg;else c.hg=1;commit()}},"Pasar la bisagra al otro extremo de la puerta"));
  }
}
