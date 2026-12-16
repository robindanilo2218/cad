/* ================= MACHOTE CON IA: el formato fácil (en metros) y el texto para la IA =================
   La IA arma un JSON sencillo, todo en metros: cuartos, paredes, puertas, ventanas, símbolos y textos.
   Aquí se convierte en un plano del editor: se escoge el papel y la escala, se unen las paredes, se abren las puertas
   y las tomas, interruptores y el tablero se pegan a la pared. También se limpia el texto que sale de un chat
   (bloques ```, comentarios, comillas curvas y comas de sobra) y los errores se dicen claro, para pasárselos a la IA. */
var FACIL={last:null,err:""};
var FC_TOL=.06;   // m: dos puntos más cerca que esto son el mismo punto
var FC_WALL={t120:13,gfci:13,t240:13,sw:13,sw2:13,sw3:13,tv:13,dat:13,timb:13,tab:11};   // px de la cara de la pared al centro
var FC_PAPERS=[[850,1100],[1100,850],[1100,1700],[1700,1100],[1700,2200],[2200,1700],[2400,3600],[3600,2400]];
var FC_SYN={
  paredes:["paredes","muros","walls"],puertas:["puertas","aberturas","doors"],ventanas:["ventanas","windows"],
  simbolos:["simbolos","símbolos","salidas","symbols"],textos:["textos","texts","etiquetas"],
  cuartos:["cuartos","habitaciones","rooms"],cotas:["cotas","dims"],niveles:["niveles","plantas","levels","hojas"],notas:["notas","notes"],
  cajetin:["cajetin","cajetín","bloque","title_block"],norte:["norte","north"]
};

/* ---------- limpiar el texto que viene de un chat ---------- */
function fcPase(s){
  var out="",i=0,n=s.length,q=false,c,j;
  while(i<n){
    c=s.charAt(i);
    if(q){out+=c;if(c==="\\"&&i+1<n){out+=s.charAt(i+1);i+=2;continue}if(c==='"')q=false;i++;continue}
    if(c==='"'){q=true;out+=c;i++;continue}
    if(c==="/"&&s.charAt(i+1)==="/"){while(i<n&&s.charAt(i)!=="\n")i++;continue}
    if(c==="/"&&s.charAt(i+1)==="*"){i+=2;while(i<n&&!(s.charAt(i)==="*"&&s.charAt(i+1)==="/"))i++;i+=2;continue}
    if(c===","){j=i+1;while(j<n&&/\s/.test(s.charAt(j)))j++;if(s.charAt(j)==="}"||s.charAt(j)==="]"){i++;continue}}
    out+=c;i++;
  }
  return out;
}
function fcLimpiar(txt){
  var s=String(txt||"").replace(/^﻿/,""),f=s.match(/```[A-Za-z]*[ \t]*\r?\n?([\s\S]*?)```/);
  if(f&&f[1].indexOf("{")>=0)s=f[1];
  var a=s.indexOf("{"),b=s.lastIndexOf("}");
  if(a>=0&&b>a)s=s.slice(a,b+1);
  return fcPase(fcPase(s));
}
function fcParse(txt){
  var s=fcLimpiar(txt),o;
  try{o=JSON.parse(s)}catch(e1){
    try{o=JSON.parse(s.replace(/[“”]/g,'"'))}catch(e2){
      return{err:"El texto no es un JSON válido ("+String(e1&&e1.message||e1).slice(0,110)+"). Pídele a la IA que lo corrija y que devuelva solo el JSON."};
    }
  }
  return{v:o};
}

/* ---------- pequeñas ayudas ---------- */
function fcSin(s){return String(s==null?"":s).toLowerCase().replace(/[áàä]/g,"a").replace(/[éèë]/g,"e").replace(/[íìï]/g,"i").replace(/[óòö]/g,"o").replace(/[úùü]/g,"u").replace(/ñ/g,"n")}
function fcNum(v){
  if(typeof v==="number")return isFinite(v)?v:null;
  if(typeof v==="string"){var n=parseFloat(v.replace(",","."));return isFinite(n)?n:null}
  return null;
}
function fcR2(v){return Math.round(v*100)/100}
function fcPt(v){
  if(Array.isArray(v)&&v.length===2){var a=fcNum(v[0]),b=fcNum(v[1]);return a!=null&&b!=null?[a,b]:null}
  if(v&&typeof v==="object"){var x=fcNum(v.x),y=fcNum(v.y);return x!=null&&y!=null?[x,y]:null}
  return null;
}
function fcKey(o,k){var l=FC_SYN[k];for(var i=0;i<l.length;i++)if(o[l[i]]!==undefined)return o[l[i]];return undefined}
function fcLista(v,tag,av){
  if(v===undefined||v===null)return[];
  if(!Array.isArray(v)){av.push(tag+" tiene que ser una lista [ … ]; la salté.");return[]}
  return v;
}
var FC_TIPOS=null;
function fcTipos(){
  if(FC_TIPOS)return FC_TIPOS;
  var m={};
  function add(k,l){l.forEach(function(n){m[fcSin(n).replace(/[_\-]+/g," ").trim()]=k})}
  ["t120","t240","luz","sw","tab"].forEach(function(k){m[k]=k});
  XSYM_ORDER.forEach(function(k){m[k]=k;add(k,[SYMX[k].n,SYMX[k].s])});
  add("t120",["toma","tomacorriente","tomacorriente doble","toma 120","toma 120 v","enchufe","contacto"]);
  add("t240",["toma 240","toma 240 v","tomacorriente 240"]);
  add("luz",["luminaria","luz de techo","luminaria de techo","foco","lampara","plafon"]);
  add("sw",["interruptor","apagador","interruptor sencillo","switch"]);
  add("tab",["tablero","panel","centro de carga"]);
  FC_TIPOS=m;return m;
}
function fcTipo(s){
  var k=fcSin(s).replace(/[_\-]+/g," ").trim(),m=fcTipos();
  return m[k]||m[k.replace(/ /g,"")]||null;
}
/* punto p respecto a la recta a→b: t (0 a 1 a lo largo), d (distancia) y L (largo) */
function fcProj(p,a,b){
  var dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy;if(L2<1e-9)return null;
  var t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L2,qx=a[0]+dx*t,qy=a[1]+dy*t;
  return{t:t,d:Math.hypot(p[0]-qx,p[1]-qy),L:Math.sqrt(L2)};
}
/* la pared (pedazo) más cercana a (x,y), a menos de maxd metros */
function fcCerca(pieces,pts,x,y,maxd){
  var best=null,bd=maxd,i,p,A,B,q,t;
  for(i=0;i<pieces.length;i++){
    p=pieces[i];A=pts[p[0]];B=pts[p[1]];q=fcProj([x,y],A,B);if(!q)continue;
    t=q.t<0?0:(q.t>1?1:q.t);
    var d=Math.hypot(x-(A[0]+(B[0]-A[0])*t),y-(A[1]+(B[1]-A[1])*t));
    if(d<bd){bd=d;best={i:i,t:t,L:q.L,d:d}}
  }
  return best;
}

/* ---------- leer un nivel (o el plano entero) del JSON ---------- */
function fcSegs(list,tag,av,out){
  list.forEach(function(w,i){
    var t=tag+"["+i+"]",a=null,k,pl=null;
    if(Array.isArray(w)){
      if(w.length===4&&w.every(function(v){return fcNum(v)!=null}))a=[fcNum(w[0]),fcNum(w[1]),fcNum(w[2]),fcNum(w[3])];
      else if(w.length>=2&&w.every(function(v){return fcPt(v)}))pl=w.map(fcPt);
    }else if(w&&typeof w==="object"){
      var p1=fcPt(w.de||w.desde||w.from),p2=fcPt(w.a||w.hasta||w.to);
      if(p1&&p2)a=[p1[0],p1[1],p2[0],p2[1]];
      else if([w.x1,w.y1,w.x2,w.y2].every(function(v){return fcNum(v)!=null}))a=[fcNum(w.x1),fcNum(w.y1),fcNum(w.x2),fcNum(w.y2)];
      else{var arr=w.puntos||w.points;if(Array.isArray(arr)&&arr.length>=2&&arr.every(function(v){return fcPt(v)}))pl=arr.map(fcPt)}
    }
    if(pl){for(k=0;k<pl.length-1;k++)out.push([pl[k][0],pl[k][1],pl[k+1][0],pl[k+1][1]]);return}
    if(!a){av.push(t+": tiene que ser [x1,y1,x2,y2] en metros; la salté.");return}
    out.push(a);
  });
}
function fcLeer(o,tag,av){
  var R={segs:[],rooms:[],doors:[],wins:[],syms:[],txts:[],cotas:[],notas:[],nombre:""};
  var cuartos=fcLista(fcKey(o,"cuartos"),tag+"cuartos",av),k;
  cuartos.forEach(function(c,i){
    var x=fcNum(c&&c.x),y=fcNum(c&&c.y),w=fcNum(c&&(c.ancho!=null?c.ancho:c.w)),l=fcNum(c&&(c.largo!=null?c.largo:(c.alto!=null?c.alto:c.h)));
    if(x==null||y==null||w==null||l==null||w<.5||l<.5){av.push(tag+"cuartos["+i+"]: necesita nombre, x, y, ancho y largo en metros (mínimo 0.5); lo salté.");return}
    R.rooms.push({n:String(c.nombre||c.name||"").slice(0,30),x:x,y:y,w:w,l:l});
    R.segs.push([x,y,x+w,y],[x+w,y,x+w,y+l],[x+w,y+l,x,y+l],[x,y+l,x,y]);
  });
  fcSegs(fcLista(fcKey(o,"paredes"),tag+"paredes",av),tag+"paredes",av,R.segs);
  [["puertas","doors",.9],["ventanas","wins",1.2]].forEach(function(q){
    fcLista(fcKey(o,q[0]),tag+q[0],av).forEach(function(v,i){
      var x=fcNum(v&&v.x),y=fcNum(v&&v.y),w=fcNum(v&&(v.ancho!=null?v.ancho:v.w));
      if(x==null||y==null){av.push(tag+q[0]+"["+i+"]: necesita x e y (el centro, sobre la pared, en metros); la salté.");return}
      if(w==null||w<=0)w=q[2];
      R[q[1]].push({x:x,y:y,w:Math.min(w,12)});
    });
  });
  fcLista(fcKey(o,"simbolos"),tag+"simbolos",av).forEach(function(s,i){
    var x=fcNum(s&&s.x),y=fcNum(s&&s.y),t=s&&fcTipo(s.t!=null?s.t:(s.tipo!=null?s.tipo:s.type));
    if(!t){av.push(tag+"simbolos["+i+"]: el tipo «"+(s&&(s.t!=null?s.t:(s.tipo!=null?s.tipo:s.type)))+"» no existe; lo salté. Tipos: "+fcListaTipos()+".");return}
    if(x==null||y==null){av.push(tag+"simbolos["+i+"]: necesita x e y en metros; lo salté.");return}
    R.syms.push({t:t,x:x,y:y,giro:fcNum(s.giro!=null?s.giro:s.rot)});
  });
  fcLista(fcKey(o,"textos"),tag+"textos",av).forEach(function(s,i){
    var x=fcNum(s&&s.x),y=fcNum(s&&s.y),tt=s&&(s.s!=null?s.s:s.texto);
    if(x==null||y==null||tt==null||String(tt).trim()===""){av.push(tag+"textos["+i+"]: necesita x, y y s (el texto); lo salté.");return}
    R.txts.push({x:x,y:y,s:String(tt).slice(0,60),sz:fcNum(s.tam)||17});
  });
  var cot=fcKey(o,"cotas");
  if(cot===false)R.cotasOff=true;
  else if(Array.isArray(cot))cot.forEach(function(c,i){
    var a=fcPt(c&&(c.de||c.desde)),b=fcPt(c&&(c.a||c.hasta)),x1=fcNum(c&&c.x1),y1=fcNum(c&&c.y1),x2=fcNum(c&&c.x2),y2=fcNum(c&&c.y2);
    if(a&&b){x1=a[0];y1=a[1];x2=b[0];y2=b[1]}
    if(x1==null||y1==null||x2==null||y2==null){av.push(tag+"cotas["+i+"]: necesita de:[x,y] y a:[x,y]; la salté.");return}
    R.cotas.push({x1:x1,y1:y1,x2:x2,y2:y2,s:c.texto!=null?String(c.texto).slice(0,20):null});
  });
  var nt=fcKey(o,"notas");
  if(typeof nt==="string"&&nt.trim())R.notas=[nt.trim()];
  else if(Array.isArray(nt))R.notas=nt.filter(function(x){return typeof x==="string"&&x.trim()}).map(function(x){return x.trim()});
  R.nombre=String(o.nombre||o.name||o.titulo||"").trim().slice(0,40);
  for(k=0;k<R.segs.length;k++){var s=R.segs[k];if(Math.abs(s[0])>300||Math.abs(s[1])>300||Math.abs(s[2])>300||Math.abs(s[3])>300)return{err:"Hay paredes a más de 300 m: revisa que todo esté en metros (no en centímetros ni píxeles)."}}
  return R;
}
function fcListaTipos(){return["luz","t120","t240","sw","tab"].concat(XSYM_ORDER).join(", ")}

/* ---------- geometría en metros: unir paredes, partirlas en T, abrir puertas y poner ventanas ---------- */
function fcGeom(R,tag,av){
  var pts=[],segs=[],pieces=[],seen={};
  function P(x,y){for(var k=0;k<pts.length;k++)if(Math.abs(pts[k][0]-x)<=FC_TOL&&Math.abs(pts[k][1]-y)<=FC_TOL)return k;pts.push([x,y]);return pts.length-1}
  if(R.segs.length>1500)return{err:"Hay demasiadas paredes ("+R.segs.length+"): revisa el JSON."};
  R.segs.forEach(function(s){var a=P(s[0],s[1]),b=P(s[2],s[3]);if(a!==b)segs.push([a,b])});
  /* dos paredes que se cruzan sin compartir punto (un +): el cruce pasa a ser un punto de las dos */
  var i0,j0,sa,sb,x1,y1,dx1,dy1,dx2,dy2,den,tt,uu,E=.02;
  for(i0=0;i0<segs.length;i0++)for(j0=i0+1;j0<segs.length;j0++){
    sa=segs[i0];sb=segs[j0];x1=pts[sa[0]][0];y1=pts[sa[0]][1];
    dx1=pts[sa[1]][0]-x1;dy1=pts[sa[1]][1]-y1;dx2=pts[sb[1]][0]-pts[sb[0]][0];dy2=pts[sb[1]][1]-pts[sb[0]][1];
    den=dx1*dy2-dy1*dx2;if(Math.abs(den)<1e-9)continue;
    tt=((pts[sb[0]][0]-x1)*dy2-(pts[sb[0]][1]-y1)*dx2)/den;uu=((pts[sb[0]][0]-x1)*dy1-(pts[sb[0]][1]-y1)*dx1)/den;
    if(tt>E&&tt<1-E&&uu>E&&uu<1-E)P(x1+dx1*tt,y1+dy1*tt);
  }
  segs.forEach(function(s){
    var A=pts[s[0]],B=pts[s[1]],cuts=[],k,q,prev=s[0];
    for(k=0;k<pts.length;k++){
      if(k===s[0]||k===s[1])continue;
      q=fcProj(pts[k],A,B);
      if(q&&q.d<=FC_TOL&&q.t*q.L>FC_TOL&&(1-q.t)*q.L>FC_TOL)cuts.push({t:q.t,k:k});
    }
    cuts.sort(function(a,b){return a.t-b.t});
    cuts.push({t:1,k:s[1]});
    cuts.forEach(function(c){
      var key=Math.min(prev,c.k)+"-"+Math.max(prev,c.k);
      if(prev!==c.k&&!seen[key]){seen[key]=1;pieces.push([prev,c.k])}
      prev=c.k;
    });
  });
  var nPuertas=0;
  R.doors.forEach(function(d,i){
    var n=fcCerca(pieces,pts,d.x,d.y,.4);
    if(!n){av.push(tag+"puertas["+i+"]: no hay ninguna pared a menos de 0.4 m de ("+d.x+", "+d.y+"); la salté.");return}
    var p=pieces[n.i],A=pts[p[0]],B=pts[p[1]],L=n.L,s=n.t*L,w=Math.min(d.w,L),lo=s-w/2,hi=s+w/2,rep=[];
    if(lo<0){lo=0;hi=w}else if(hi>L){hi=L;lo=L-w}
    var ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L;
    if(lo>.04){pts.push([A[0]+ux*lo,A[1]+uy*lo]);rep.push([p[0],pts.length-1])}
    if(L-hi>.04){pts.push([A[0]+ux*hi,A[1]+uy*hi]);rep.push([pts.length-1,p[1]])}
    pieces.splice.apply(pieces,[n.i,1].concat(rep));nPuertas++;
  });
  var wins=[];
  R.wins.forEach(function(v,i){
    var n=fcCerca(pieces,pts,v.x,v.y,.4);
    if(!n){av.push(tag+"ventanas["+i+"]: no hay ninguna pared a menos de 0.4 m de ("+v.x+", "+v.y+"); la salté.");return}
    var L=n.L,w=Math.min(Math.max(v.w,.3),L),off=Math.max(0,Math.min(L-w,n.t*L-w/2));
    wins.push({p:pieces[n.i],off:off,len:w});
  });
  /* lo que cae lejos de las paredes se salta (una x o y mal puesta no debe encoger todo el plano) */
  var bb=null;
  pieces.forEach(function(p){[pts[p[0]],pts[p[1]]].forEach(function(q){
    if(!bb)bb=[q[0],q[1],q[0],q[1]];else{bb[0]=Math.min(bb[0],q[0]);bb[1]=Math.min(bb[1],q[1]);bb[2]=Math.max(bb[2],q[0]);bb[3]=Math.max(bb[3],q[1])}
  })});
  if(!bb)return{err:"No hay paredes"};
  function dentro(x,y){return x>=bb[0]-2.5&&x<=bb[2]+2.5&&y>=bb[1]-2.5&&y<=bb[3]+2.5}
  var syms=R.syms.filter(function(s,i){if(dentro(s.x,s.y))return true;av.push(tag+"simbolos: «"+s.t+"» en ("+s.x+", "+s.y+") queda fuera del plano; lo salté.");return false});
  var txts=R.txts.filter(function(s){if(dentro(s.x,s.y))return true;av.push(tag+"textos: «"+s.s+"» queda fuera del plano; lo salté.");return false});
  return{pts:pts,pieces:pieces,wins:wins,syms:syms,txts:txts,rooms:R.rooms,cotas:R.cotas,cotasOff:R.cotasOff,bb:bb,nPuertas:nPuertas,
    notas:R.notas,nombre:R.nombre}
}

/* ---------- papel y escala: el papel más chico donde el plano se ve bien ---------- */
function fcLayout(gs){
  var gx=1e9,gy=1e9,mx=-1e9,my=-1e9;
  gs.forEach(function(g){gx=Math.min(gx,g.bb[0]);gy=Math.min(gy,g.bb[1]);mx=Math.max(mx,g.bb[2]);my=Math.max(my,g.bb[3])});
  var W=Math.max(1,mx-gx),H=Math.max(1,my-gy),ML=130,MR=90,MT=170,MB=300,best=null,i,pp,ppm;
  if(W>150||H>150)return null;
  for(i=0;i<FC_PAPERS.length;i++){
    pp=FC_PAPERS[i];
    ppm=Math.min((pp[0]-ML-MR)/W,(pp[1]-MT-MB)/H);
    if(ppm>=70){best={pw:pp[0],ph:pp[1],ppm:Math.min(110,Math.floor(ppm))};break}
    if(!best||ppm>best.raw)best={pw:pp[0],ph:pp[1],ppm:Math.max(15,Math.floor(ppm)),raw:ppm};
  }
  best.gx=gx;best.gy=gy;best.cx=(gx+mx)/2;best.cy=(gy+my)/2;
  best.x0=ML+Math.max(0,((best.pw-ML-MR)-W*best.ppm)/2);
  best.y0=MT+Math.min(40,Math.max(0,((best.ph-MT-MB)-H*best.ppm)/2));
  return best;
}

/* ---------- de metros a un plano del editor ---------- */
function fcContenido(g,lay,ctx,titulo,sub){
  var c={nodes:{},walls:[],wins:[],syms:[],txts:[],dims:[]},ppm=lay.ppm,nid={};
  function X(m){return r1(lay.x0+(m-lay.gx)*ppm)}
  function Y(m){return r1(lay.y0+(m-lay.gy)*ppm)}
  function id(p){return p+(ctx.seq++)}
  function Tx(x,y,s,sz,an,hand,ch,ul,jit){c.txts.push({id:id("t"),x:r1(x),y:r1(y),s:s,sz:sz,an:an,col:"ink",hand:hand?1:0,rot:0,ch:ch?1:0,ul:ul?1:0,jit:jit})}
  g.pieces.forEach(function(p){
    var ids=[p[0],p[1]].map(function(k){
      if(!nid[k]){nid[k]=id("n");c.nodes[nid[k]]={x:X(g.pts[k][0]),y:Y(g.pts[k][1])}}
      return nid[k];
    });
    var w={id:id("w"),a:ids[0],b:ids[1]};c.walls.push(w);p.wid=w.id;
  });
  g.wins.forEach(function(v){if(v.p.wid)c.wins.push({id:id("v"),w:v.p.wid,off:r1(v.off*ppm),len:r1(v.len*ppm)})});
  g.syms.forEach(function(s){
    var o={id:id("s"),t:s.t,x:X(s.x),y:Y(s.y),on:1,tg:[14,-13,"start"]},rot=s.giro,n,q,A,B,ux,uy,nx,ny,side,off,sx,sy;
    if(FC_WALL[s.t]){
      n=fcCerca(g.pieces,g.pts,s.x,s.y,.45);
      if(n){
        A=g.pts[g.pieces[n.i][0]];B=g.pts[g.pieces[n.i][1]];ux=(B[0]-A[0])/n.L;uy=(B[1]-A[1])/n.L;nx=-uy;ny=ux;
        q=(s.x-A[0])*nx+(s.y-A[1])*ny;
        side=Math.abs(q)<.02?(((lay.cx-A[0])*nx+(lay.cy-A[1])*ny)>=0?1:-1):(q>0?1:-1);
        off=(WH+FC_WALL[s.t])/ppm;
        sx=A[0]+ux*n.t*n.L+nx*side*off;sy=A[1]+uy*n.t*n.L+ny*side*off;
        o.x=X(sx);o.y=Y(sy);
        var qx=nx*side,qy=ny*side;
        if(Math.abs(qx)>=Math.abs(qy))o.tg=qx>0?[14,-12,"start"]:[-14,-12,"end"];
        else o.tg=qy>0?[14,13,"start"]:[14,-12,"start"];
        if(s.t==="tab"&&rot==null&&Math.abs(ux)<Math.abs(uy))rot=90;
      }
    }
    if(s.t==="luz")o.r=13;
    if(rot!=null&&isFinite(rot)){var rr=Math.round(((rot%360)+360)%360);if(rr>180)rr-=360;if(rr)o.rot=rr}
    c.syms.push(o);
  });
  g.rooms.forEach(function(r){
    var cx=X(r.x+r.w/2),cy=Y(r.y+r.l/2);
    /* el nombre y la medida van arriba del centro: ahí abajo suele ir la luz */
    if(r.n)Tx(cx,cy-46,r.n,22,"middle",1,0,0,.6);
    Tx(cx,cy-(r.n?26:30),fcR2(r.w)+" × "+fcR2(r.l)+" m",14.5,"middle",0,0,0,.6);
  });
  g.txts.forEach(function(t){Tx(X(t.x),Y(t.y),t.s,t.sz,"start",0,0,0,.7)});
  function Dm(x1,y1,x2,y2,s){c.dims.push({id:id("d"),x1:r1(x1),y1:r1(y1),x2:r1(x2),y2:r1(y2),s:s,sz:16})}
  if(g.cotas.length)g.cotas.forEach(function(d){Dm(X(d.x1),Y(d.y1),X(d.x2),Y(d.y2),d.s!=null?d.s:fcR2(Math.hypot(d.x2-d.x1,d.y2-d.y1))+" m")});
  else if(!g.cotasOff){
    Dm(X(g.bb[0]),Y(g.bb[1])-26,X(g.bb[2]),Y(g.bb[1])-26,fcR2(g.bb[2]-g.bb[0])+" m");
    Dm(X(g.bb[0])-26,Y(g.bb[1]),X(g.bb[0])-26,Y(g.bb[3]),fcR2(g.bb[3]-g.bb[1])+" m");
  }
  Tx(108,78,titulo,46,"start",1,1,1,.4);
  Tx(108,114,sub,15.5,"start",0,1,0,.7);
  return c;
}

/* cajetín y marcas de la hoja: un plano hecho con IA es una estimación, así que sale con escala gráfica y con el aviso;
   el cajetín solo si la IA trae sus datos, y el norte solo si da los grados */
function fcCajetin(o,av){
  var cj={ve:1,va:1},c=fcKey(o,"cajetin"),n=fcKey(o,"norte");
  if(c!==undefined){
    if(!c||typeof c!=="object"||Array.isArray(c))av.push("«cajetin» tiene que ser un objeto { \"obra\", \"ubicacion\", \"dibujo\", \"fecha\", \"rev\" }; lo salté.");
    else{
      var m={ob:["obra","proyecto","nombre"],ub:["ubicacion","ubicación","direccion","dirección"],dr:["dibujo","dibujó","dibujante","autor"],fe:["fecha"],rv:["rev","revision","revisión"]};
      Object.keys(m).forEach(function(k){
        for(var i=0;i<m[k].length;i++){var v=c[m[k][i]];if(v!=null&&String(v).trim()){cj[k]=String(v);break}}
      });
      if(cj.ob||cj.ub||cj.dr||cj.fe||cj.rv)cj.vc=1;
    }
  }
  if(n!==undefined&&n!==null&&n!==false){
    var g=fcNum(n);
    if(g==null)av.push("«norte» tiene que ser un número de grados (0 = arriba, 90 = derecha); lo salté.");
    else{cj.vn=1;cj.ng=g}
  }
  return cj;
}

/* ---------- el JSON fácil entero → plano del editor ---------- */
function facilArmar(o){
  var av=[],niv=fcKey(o,"niveles"),raws=[],i,gs=[],g,R;
  if(Array.isArray(niv)&&niv.length){
    niv.forEach(function(n,j){
      if(!n||typeof n!=="object"||Array.isArray(n)){av.push("niveles["+j+"] tiene que ser un objeto { … }; lo salté.");return}
      var r=fcLeer(n,"niveles["+j+"]."+"",av);
      if(r.err){raws.push({err:r.err});return}
      r.nivel=String(n.nombre||n.name||"").trim().slice(0,40)||("Nivel "+(raws.length+1));
      raws.push(r);
    });
  }else{
    R=fcLeer(o,"",av);
    if(R.err)return{err:R.err,errores:[R.err]};
    R.nivel="Nivel 1";raws.push(R);
  }
  for(i=0;i<raws.length;i++)if(raws[i].err)return{err:raws[i].err,errores:[raws[i].err]};
  if(!raws.length)return{err:"No hay niveles con paredes.",errores:["No hay niveles con paredes."]};
  var nombre=(o.nombre||o.name||o.titulo||"").toString().trim().slice(0,40);
  for(i=0;i<raws.length;i++){
    g=fcGeom(raws[i],raws.length>1?"niveles["+i+"].":"",av);
    if(g.err){
      var m="No hay paredes"+(raws.length>1?" en «"+raws[i].nivel+"»":"")+": pon al menos un cuarto en «cuartos» o paredes en «paredes».";
      return{err:m,errores:[m].concat(av)};
    }
    g.nivel=raws[i].nivel;gs.push(g);
  }
  var lay=fcLayout(gs);
  if(!lay){var m2="El plano mide más de 150 m: revisa que todo esté en metros (no en centímetros ni píxeles).";return{err:m2,errores:[m2]}}
  var ctx={seq:1},fecha=fechaCorta(),multi=gs.length>1,conts=[];
  gs.forEach(function(gg){
    conts.push(fcContenido(gg,lay,ctx,multi?gg.nivel:(nombre||"Plano eléctrico"),
      (multi&&nombre?nombre+" · ":"")+"croquis con IA · "+fecha+" · medidas en metros"));
  });
  var c0=conts[0],notas=[];
  gs.forEach(function(gg){gg.notas.forEach(function(x){notas.push(x)})});
  var st={v:1,seq:ctx.seq,ppm:lay.ppm,nodes:c0.nodes,walls:c0.walls,wins:c0.wins,syms:c0.syms,txts:c0.txts,dims:c0.dims,extras:[],ticks:{},
    par:{m:6,mar:10},listNotes:notas.join("\n")};
  putSize(st,lay.pw,lay.ph);
  if(multi){
    st.hojas=conts.map(function(c,j){
      var hj={id:"h"+(st.seq++),n:gs[j].nivel};
      if(j>0){HKEYS.forEach(function(k){hj[k]=c[k]});hj.ppm=lay.ppm;putSize(hj,lay.pw,lay.ph)}
      return hj;
    });
    st.cur=0;
  }
  st.cj=fcCajetin(o,av);
  var ok=ensureShape(st);
  if(!ok){var m3="No se pudo armar el plano con ese JSON.";return{err:m3,errores:[m3].concat(av)}}
  var nW=0,nV=0,nS=0,nP=0;
  gs.forEach(function(gg){nW+=gg.pieces.length;nV+=gg.wins.length;nS+=gg.syms.length;nP+=gg.nPuertas});
  var res=nW+" paredes"+(nV?", "+nV+(nV===1?" ventana":" ventanas"):"")+(nP?", "+nP+(nP===1?" puerta":" puertas"):"")+(nS?", "+nS+" símbolos":"")+(multi?", "+gs.length+" niveles":"");
  return{st:ok,avisos:av,resumen:res};
}

/* ---------- cualquier texto → plano (copia del editor, plano interno o formato fácil) ---------- */
function planDesdeTexto(text){
  var s=String(text||"").trim();
  if(!s)return{err:"No hay nada que abrir: el recuadro está vacío."};
  if(s.length>600000)return{err:"Ese texto es demasiado grande para ser un plano."};
  var r=fcParse(s);
  if(r.err)return{err:r.err,errores:[r.err]};
  var x=r.v,st;
  var pre=null;
  if(x&&x.tipo==="plano-electrico"&&x.plano){pre=x.precios||null;x=x.plano}
  if(!x||typeof x!=="object"||Array.isArray(x))return{err:"El JSON no es un plano: tiene que ser un objeto { … }.",errores:["El JSON no es un plano."]};
  if(x.nodes&&x.walls){
    st=ensureShape(x);
    return st?{st:st,avisos:[],precios:pre}:{err:"Eso parece un plano de este editor, pero está dañado (paredes o puntos que no existen).",errores:["Plano dañado."]};
  }
  return facilArmar(x);
}

/* ---------- el texto que se le pega a la IA ---------- */
var FACIL_EJEMPLO=[
  '{',
  '  "formato": "plano-facil",',
  '  "nombre": "Ejemplo",',
  '  "cuartos": [',
  '    {"nombre": "Sala", "x": 0, "y": 0, "ancho": 4, "largo": 3.5},',
  '    {"nombre": "Cuarto", "x": 4, "y": 0, "ancho": 3, "largo": 3.5}',
  '  ],',
  '  "puertas": [{"x": 1.5, "y": 3.5, "ancho": 0.9}, {"x": 4, "y": 2.5, "ancho": 0.9}],',
  '  "ventanas": [{"x": 2, "y": 0, "ancho": 1.5}, {"x": 5.5, "y": 0, "ancho": 1.2}],',
  '  "simbolos": [',
  '    {"t": "luz", "x": 2, "y": 1.75}, {"t": "luz", "x": 5.5, "y": 1.75},',
  '    {"t": "sw", "x": 0.9, "y": 3.5}, {"t": "sw", "x": 4, "y": 1.9},',
  '    {"t": "t120", "x": 0, "y": 1}, {"t": "t120", "x": 3.95, "y": 1}, {"t": "t120", "x": 7, "y": 2.5},',
  '    {"t": "tab", "x": 0, "y": 2.8}',
  '  ],',
  '  "cajetin": {"obra": "Casa de ejemplo", "ubicacion": "Guatemala"},',
  '  "notas": ["Medidas de ejemplo"]',
  '}'
].join("\n");
function facilTexto(){
  return[
    "Ayúdame a hacer un machote de plano eléctrico para mi editor. Te voy a mandar la foto o las medidas de un plano. Respóndeme SOLO con un JSON, en un único bloque de código, con comillas dobles, sin comentarios ni comas sobrantes y sin explicaciones.",
    "",
    "FORMATO (todo en METROS; el punto (0,0) es la esquina de arriba a la izquierda de la casa; x crece hacia la derecha e y hacia abajo):",
    "- \"nombre\": título del plano.",
    "- \"cuartos\": cuartos rectangulares {\"nombre\",\"x\",\"y\",\"ancho\",\"largo\"}; x,y es su esquina de arriba a la izquierda. Ya traen sus 4 paredes y su nombre.",
    "- \"paredes\": las demás paredes, cada una [x1,y1,x2,y2] por su línea central. Las paredes que se tocan se unen solas y una pared repetida se junta; no hace falta partirlas.",
    "- \"puertas\": {\"x\",\"y\",\"ancho\"} con x,y en el centro de la puerta, sobre la pared. Abren un hueco en la pared (no la dibujes partida).",
    "- \"ventanas\": {\"x\",\"y\",\"ancho\"} con x,y en el centro de la ventana, sobre la pared.",
    "- \"simbolos\": {\"t\",\"x\",\"y\"}. Tipos de \"t\": luz (luminaria de techo), t120 (toma 120 V), t240 (toma 240 V), sw (interruptor sencillo), tab (tablero), sw2 (interruptor doble), sw3 (interruptor de 3 vías), gfci (toma GFCI), tv, dat (datos), apl (luz de pared), ac (aire acondicionado), vent (ventilador de techo), ext (extractor), ducha, cal (calentador de agua), bomba, est (estufa eléctrica), ref (reflector exterior), emerg (luz de emergencia), lin (luminaria lineal), timb (timbre), caja (caja de paso), med (medidor). Las tomas, los interruptores y el tablero se pegan solos a la pared más cercana.",
    "- \"textos\": {\"x\",\"y\",\"s\"} para notas sueltas (el nombre de cada cuarto ya sale de \"cuartos\").",
    "- \"notas\": lista de textos con lo que supusiste o no se leía bien (salen en la Lista).",
    "- \"cajetin\" (opcional, solo si el plano lo trae): {\"obra\",\"ubicacion\",\"dibujo\",\"fecha\",\"rev\"} con el nombre de la obra, la dirección, quién lo dibujó, la fecha y la revisión. Si no se leen, no inventes: omite el campo.",
    "- \"norte\" (opcional, solo si el plano trae flecha de norte): grados hacia donde apunta el norte medidos desde arriba del plano en sentido del reloj (0 = arriba, 90 = derecha, 180 = abajo, 270 = izquierda).",
    "- Varios pisos: en vez de todo lo anterior, \"niveles\": [{\"nombre\":\"Planta baja\", \"cuartos\":[…], \"paredes\":[…], \"puertas\":[…], \"ventanas\":[…], \"simbolos\":[…]}, {\"nombre\":\"Planta alta\", …}] con las mismas coordenadas de la casa.",
    "",
    "MEDIDAS:",
    "- Las paredes van por su línea central. Si el plano da medidas libres (de cara a cara), suma unos 0.10 m por pared.",
    "- Si no se lee una medida, estímala y anótalo en \"notas\".",
    "",
    "INSTALACIÓN (solo si te lo pido; si solo quiero el boceto, deja \"simbolos\" vacío):",
    "- luz: una al centro de cada cuarto (dos si pasa de 20 m² o es muy largo).",
    "- sw: dentro del cuarto, junto a cada puerta, a unos 0.2 m de la jamba.",
    "- t120: una cada 3 m de pared libre y mínimo 2 por cuarto; en cocina y baños usa gfci junto al fregadero o lavamanos.",
    "- tab: uno solo, cerca de la entrada o del medidor, en una pared interior.",
    "- Los equipos que traiga el plano (aire, ducha, calentador, estufa, bomba) con su tipo.",
    "",
    "EJEMPLO:",
    FACIL_EJEMPLO
  ].join("\n");
}

/* ---------- la pantalla «Machote con IA» ---------- */
function facilFallo(lista){
  return"El JSON que me diste tiene estos problemas:\n"+lista.map(function(x){return"- "+x}).join("\n")+"\n\nCorrígelo y devuélveme el JSON completo, solo en un bloque de código.";
}
function openFacil(){
  var d=$("dlg");d.textContent="";
  var msg=h("p",{class:"msg"}),av=h("div",{class:"fcav"}),vista=h("textarea",{readonly:"readonly",class:"sm","aria-label":"Instrucciones para la IA"});
  vista.hidden=true;
  var inp=h("textarea",{class:"sm",placeholder:"Pega aquí el JSON que te dio la IA","aria-label":"JSON que te dio la IA"});
  function say(t,bad){msg.textContent=t;msg.className="msg"+(bad?" bad":"")}
  function copiar(txt,ok,mostrar){
    function fb(){
      var done=false;
      if(mostrar){vista.value=txt;vista.hidden=false;vista.focus();vista.select();try{vista.setSelectionRange(0,txt.length)}catch(_){}}
      try{done=document.execCommand("copy")}catch(_){}
      say(done?ok:"Mantén presionado el texto de abajo y elige Copiar.",!done);
    }
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(function(){say(ok)},fb);else fb();
  }
  function pinta(lista,esError){
    av.textContent="";
    if(!lista||!lista.length)return;
    av.appendChild(h("div",{class:"sec",text:esError?"Qué falló":"Avisos del último machote"}));
    var ul=h("ul",{class:"fl"});lista.forEach(function(x){ul.appendChild(h("li",{text:x}))});
    av.appendChild(ul);
    av.appendChild(h("div",{class:"acts l"},[mkBtn("Copiar esto para la IA","",function(){copiar(facilFallo(lista),"Copiado. Pégaselo a la IA para que lo corrija.")})]));
  }
  function abrir(){
    var r=planDesdeTexto(inp.value);
    if(!r.st){say(r.err,true);pinta(r.errores&&r.errores.length?r.errores:[r.err],true);return}
    FACIL.last={avisos:r.avisos||[]};
    d.hidden=true;
    replacePlan(r.st,"Machote abierto"+(r.resumen?": "+r.resumen:"")+(r.avisos&&r.avisos.length?" · "+r.avisos.length+(r.avisos.length===1?" aviso":" avisos")+" (menú ⋯ › Machote con IA)":""));
  }
  var bCopy=mkBtn("Copiar instrucciones","on",function(){copiar(facilTexto(),"Instrucciones copiadas. Pégalas en tu chat con la IA y manda la foto del plano.",true)});
  var bPega=mkBtn("Pegar","",function(){
    if(navigator.clipboard&&navigator.clipboard.readText)navigator.clipboard.readText().then(function(t){inp.value=t;say("Pegado. Toca «Abrir plano».")},function(){say("Mantén presionado el recuadro y elige Pegar.",true)});
    else say("Mantén presionado el recuadro y elige Pegar.",true);
  });
  var bEj=mkBtn("Probar con el ejemplo","",function(){inp.value=FACIL_EJEMPLO;say("Ejemplo puesto. Toca «Abrir plano».")});
  var bAbre=mkBtn("Abrir plano","on",abrir);
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Machote con IA"}),
    h("p",{text:"La IA arma el plano en un JSON y aquí lo abres. Todo se hace en tu aparato, sin servidor."}),
    h("div",{class:"sec",text:"1 · Instrucciones para la IA"}),
    h("p",{class:"fine",text:"Cópialas y pégalas en tu chat con la IA, junto con la foto del plano. Traen el formato en metros y un ejemplo."}),
    h("div",{class:"acts l"},[bCopy]),
    vista,
    h("div",{class:"sec",text:"2 · Lo que te devolvió la IA"}),
    inp,
    h("div",{class:"acts l"},[bPega,bEj,bAbre]),
    h("p",{class:"fine",text:"Sirve con o sin el bloque de código. Se abre como plano nuevo; antes se guarda el de ahora y puedes tocar Deshacer."}),
    msg,av,
    h("div",{class:"acts"},[mkBtn("Cerrar","",function(){d.hidden=true})])
  ]));
  if(FACIL.last&&FACIL.last.avisos&&FACIL.last.avisos.length)pinta(FACIL.last.avisos,false);
  d.hidden=false;
}
