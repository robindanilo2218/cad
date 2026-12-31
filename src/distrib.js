/* ---------- modelos de baño y de dormitorio según dónde está la puerta ---------- */
var DIS={id:null,kind:"bano",sel:0,duch:"90",cama:"mat",lavs:1,closet:true,elec:true};
var DB_ROT={u:0,d:180,l:-90,r:90};

/* el cuarto visto por dentro, en metros: sus medidas y sus aberturas (lado u/d/l/r, desde la esquina izquierda o de arriba) */
function dbRoom(inf){
  var rc=ambRect(inf),half=cotaHalf(),ppm=S.ppm,ab=[];
  if(!rc)return null;
  S.wins.forEach(function(v){
    var s=winSpan(v);if(!s)return;
    var mx=(s.x1+s.x2)/2,my=(s.y1+s.y2)/2,inX=mx>rc.x0-half&&mx<rc.x1+half,inY=my>rc.y0-half&&my<rc.y1+half,lado=null;
    if(inX&&Math.abs(my-(rc.y0-half))<=4)lado="u";else if(inX&&Math.abs(my-(rc.y1+half))<=4)lado="d";
    else if(inY&&Math.abs(mx-(rc.x0-half))<=4)lado="l";else if(inY&&Math.abs(mx-(rc.x1+half))<=4)lado="r";
    if(!lado)return;
    var hz=lado==="u"||lado==="d",a=((hz?Math.min(s.x1,s.x2)-rc.x0:Math.min(s.y1,s.y2)-rc.y0))/ppm,o={v:v,lado:lado,from:a,w:s.len/ppm,door:winIsDoor(v),k:winKind(v),in:false,hmin:true};
    if(o.k==="d"){
      var lf=doorLeaf(v,s),px=lf.Hx+(lf.Ex-lf.Hx)*.7,py=lf.Hy+(lf.Ey-lf.Hy)*.7;
      o.in=px>rc.x0&&px<rc.x1&&py>rc.y0&&py<rc.y1;o.hmin=(hz?lf.Hx<lf.Ox:lf.Hy<lf.Oy);
    }
    ab.push(o);
  });
  var out={rc:rc,W:rc.W,H:rc.H,ab:ab,door:ab.filter(function(o){return o.door&&o.in})[0]||ab.filter(function(o){return o.door})[0]||null},q;   // la de entrada es la que abre hacia adentro
  if(out.door){q=dbSwPos(out);out.sw=dbRect(out,q.side,q.c,.2,.12)}     // ahí va el interruptor: que no lo tape nada alto ni la ducha
  return out;
}
/* dónde va el interruptor: junto a la puerta, del lado de la chapa; sin puerta, en la pared de abajo */
function dbSwPos(R){
  var o=R.door;
  if(!o)return{side:"d",c:Math.min(.3,R.W/2)};
  var L=o.lado==="u"||o.lado==="d"?R.W:R.H,c=o.hmin?o.from+o.w+.15:o.from-.15;
  if(c<.08||c>L-.08)c=o.hmin?Math.max(.08,o.from-.15):Math.min(L-.08,o.from+o.w+.15);
  return{side:o.lado,c:c};
}
function dbTapaSw(R,r){return!!R.sw&&dbCross(R.sw,r)}
function dbRect(R,side,c,w,d){
  var g=.01;
  return side==="u"?[c-w/2,g,c+w/2,g+d]:side==="d"?[c-w/2,R.H-g-d,c+w/2,R.H-g]:side==="l"?[g,c-w/2,g+d,c+w/2]:[R.W-g-d,c-w/2,R.W-g,c+w/2];
}
function dbFront(R,side,r,f){
  return side==="u"?[r[0],r[3],r[2],r[3]+f]:side==="d"?[r[0],r[1]-f,r[2],r[1]]:side==="l"?[r[2],r[1],r[2]+f,r[3]]:[r[0]-f,r[1],r[0],r[3]];
}
function dbWide(side,r,e){return side==="u"||side==="d"?[r[0]-e,r[1],r[2]+e,r[3]]:[r[0],r[1]-e,r[2],r[3]+e]}
function dbIn(R,r){return r[0]>=-.015&&r[1]>=-.015&&r[2]<=R.W+.015&&r[3]<=R.H+.015}
function dbCross(a,b){return a[0]<b[2]-.008&&b[0]<a[2]-.008&&a[1]<b[3]-.008&&b[1]<a[3]-.008}
/* de qué grupo es un mueble que ya está en el cuarto (sirve también para los hechos con despiece, por su nombre) */
function dbGrupo(o,kind){
  var n=(obName(o)+" "+o.t).toLowerCase();
  if(kind==="bano"){
    if(o.t==="inod"||o.t==="duch"||o.t==="tina"||o.t==="lava")return o.t;
    if(/lavaman|lavabo|vanity|ba[ñn]o_colgado|mueble de ba[ñn]o/.test(n)&&!/columna/.test(n))return"lava";
    return"";
  }
  if(/cabecera/.test(n))return"cab";
  if(/noche/.test(n))return"noche";
  if(o.t==="cama"||o.t==="camas"||/(^|[^a-z])cama|litera/.test(n))return"cama";
  if(o.t==="arm"||/closet|cl[oó]set|armario|ropero/.test(n))return"arm";
  return"";
}
/* lo que hay en el cuarto: lo que el modelo acomoda (quitar), de qué medida es (ref) y lo que se queda donde está (fijos) */
function dbHay(R,kind){
  var rc=R.rc,ppm=S.ppm,g={},quitar=[],fijos=[],ref={};
  (S.objs||[]).forEach(function(o){
    if(!(o.x>rc.x0-1&&o.x<rc.x1+1&&o.y>rc.y0-1&&o.y<rc.y1+1))return;
    var k=dbGrupo(o,kind);(g[k]=g[k]||[]).push(o);
  });
  Object.keys(g).forEach(function(k){
    var L=g[k];
    if(!k||(k==="arm"&&(L.length>1||!DIS.closet))){L.forEach(function(o){
      if(typeof alzObAz==="function"&&alzObAz(o)>=1)return;
      var cs=obCorners(o,0),xs=cs.map(function(c){return(c[0]-rc.x0)/ppm}),ys=cs.map(function(c){return(c[1]-rc.y0)/ppm});
      fijos.push([Math.min.apply(null,xs),Math.min.apply(null,ys),Math.max.apply(null,xs),Math.max.apply(null,ys)]);
    });return}
    quitar=quitar.concat(L);
    ref[k]=L.filter(function(o){return UD[o.t]})[0]||L[0];
  });
  return{ref:ref,quitar:quitar,fijos:fijos,g:g,varios:!!(g.arm&&g.arm.length>1)};
}
/* lo que no se puede tapar: el barrido de la puerta que abre hacia adentro (un cuarto de círculo) o el paso frente al vano */
function dbZones(R){
  return R.ab.filter(function(o){return o.door}).map(function(o){
    var a=o.from,b=o.from+o.w,sw=o.k==="d"&&o.in,dp=sw?o.w:.6,
      sq=o.lado==="u"?[a,0,b,dp]:o.lado==="d"?[a,R.H-dp,b,R.H]:o.lado==="l"?[0,a,dp,b]:[R.W-dp,a,R.W,b],z={sq:sq};
    if(sw){var s=o.hmin?a:b;z.r=o.w;z.hx=o.lado==="l"?0:o.lado==="r"?R.W:s;z.hy=o.lado==="u"?0:o.lado==="d"?R.H:s}
    return z;
  });
}
function dbHits(z,r){
  var x0=Math.max(r[0],z.sq[0]),y0=Math.max(r[1],z.sq[1]),x1=Math.min(r[2],z.sq[2]),y1=Math.min(r[3],z.sq[3]);
  if(x1-x0<=.008||y1-y0<=.008)return false;
  if(z.hx==null)return true;
  return Math.hypot(clamp(z.hx,x0,x1)-z.hx,clamp(z.hy,y0,y1)-z.hy)<z.r-.03;
}
/* posiciones a probar a lo largo de una pared de largo L para algo de ancho w (es el centro) */
function dbPos(L,w){
  var lo=w/2+.01,hi=L-w/2-.01,out=[],c;
  if(L<w-.02)return out;
  if(hi<lo)return[L/2];
  for(c=lo;c<hi-.001;c+=.1)out.push(c);
  out.push(hi,L/2);return out;
}
/* todas las maneras de poner algo (w de ancho sobre la pared, d de fondo, f libre al frente, e libre a cada lado) sin tapar puertas */
function dbCands(R,Z,it){
  var out=[];
  ["u","r","d","l"].forEach(function(side){
    dbPos(side==="u"||side==="d"?R.W:R.H,it.w).forEach(function(c){
      var r=dbRect(R,side,c,it.w,it.d),fr=dbFront(R,side,r,it.f),wd=dbWide(side,r,it.e||0);
      if(!dbIn(R,r)||!dbIn(R,fr)||!dbIn(R,wd))return;
      if(Z.some(function(z){return dbHits(z,r)}))return;
      out.push({t:it.t,n:it.n,ref:it.ref,side:side,c:c,w:it.w,d:it.d,r:r,fr:fr,wd:wd});
    });
  });
  return out;
}
function dbClear(a,b){return!dbCross(a.r,b.r)&&!dbCross(a.fr,b.r)&&!dbCross(b.fr,a.r)&&!dbCross(a.wd,b.r)&&!dbCross(b.wd,a.r)}
function dbDoorPt(R){
  var o=R.door;if(!o)return[R.W/2,R.H];
  var c=o.from+o.w/2;
  return o.lado==="u"?[c,0]:o.lado==="d"?[c,R.H]:o.lado==="l"?[0,c]:[R.W,c];
}
/* lo que se ve de frente al abrir la puerta: la franja del vano hasta el fondo */
function dbPasillo(R){
  var o=R.door;if(!o)return null;
  return o.lado==="u"||o.lado==="d"?[o.from,0,o.from+o.w,R.H]:[0,o.from,R.W,o.from+o.w];
}
function dbCen(r){return[(r[0]+r[2])/2,(r[1]+r[3])/2]}
function dbDist(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}
function dbWinAt(R,side,r){
  var hz=side==="u"||side==="d",a=hz?r[0]:r[1],b=hz?r[2]:r[3];
  return R.ab.some(function(o){return!o.door&&o.lado===side&&o.from<b-.05&&o.from+o.w>a+.05});
}
/* las duchas van en esquina: «side» es la pared de arriba o abajo y «oth» la de un lado */
function dbCorners(R,Z,sizes){
  var out=[];
  sizes.forEach(function(sz){
    ["u","d"].forEach(function(v){["l","r"].forEach(function(hz){
      var w=sz[0],d=sz[1];
      if(w>R.W+.02||d>R.H+.02)return;
      var x=hz==="l"?.01:R.W-w-.01,y=v==="u"?.01:R.H-d-.01,r=[Math.max(0,x),Math.max(0,y),Math.min(R.W,x+w),Math.min(R.H,y+d)];
      if(Z.some(function(z){return dbHits(z,r)})||dbTapaSw(R,r))return;
      var f1r=v==="u"?[r[0],r[3],r[2],r[3]+.5]:[r[0],r[1]-.5,r[2],r[1]],f2r=hz==="l"?[r[2],r[1],r[2]+.5,r[3]]:[r[0]-.5,r[1],r[0],r[3]];
      out.push({t:sz[2]||"duch",side:v,oth:hz,w:r[2]-r[0],d:r[3]-r[1],r:r,fr1:f1r,fr2:f2r,fr:[0,0,0,0],wd:r});
    })});
  });
  return out;
}
function dbSolveBano(R,opt){
  var hay=dbHay(R,"bano"),Z=dbZones(R).concat(hay.fijos.map(function(q){return{sq:q}})),sh=[null],full=R.W<=1.25,sz,lv=hay.ref.lava,ppm=S.ppm,dos=DIS.lavs===2,
    mios=(hay.g.lava||[]).filter(function(o){return UD[o.t]}),una=[lv?lv.w/ppm:dos?.6:.5,lv?lv.h/ppm:.42],par=dos&&mios.length>1?[mios[0],mios[1]]:dos?[lv,lv]:null;
  if(opt!=="no"){
    var tn=hay.ref.tina,tl=tn?Math.max(tn.w,tn.h)/ppm:1.6,ta=tn?Math.min(tn.w,tn.h)/ppm:.7;
    sz=opt==="tina"?[[tl,ta,"tina"],[ta,tl,"tina"],[1.45,.7,"tina"]]:opt==="rect"?[[1.2,.8],[.8,1.2]]:opt==="80"?[[.8,.8]]:[[.9,.9]];
    if(full&&opt!=="tina")sz=sz.concat([[R.W,opt==="80"?.75:.85]]);
    sh=dbCorners(R,Z,sz);
  }
  var ino=dbCands(R,Z,{t:"inod",w:.4,d:.68,f:.52,e:.14}),best={},door=dbDoorPt(R),pas=dbPasillo(R),diag=Math.hypot(R.W,R.H),
    an=par?(par[0]?par[0].w/ppm+par[1].w/ppm:una[0]*2):una[0],lav=dbCands(R,Z,{t:lv?lv.t:"lava",n:lv?lv.n:undefined,ref:lv||undefined,w:an,d:una[1],f:.5,e:.02});
  if(!lav.length&&!par&&lv)lav=dbCands(R,Z,{t:"lava",w:.5,d:.42,f:.5,e:.02});
  lav.forEach(function(q){q.lv=1});
  /* dos lavamanos juntos: se busca el sitio como uno solo y luego se parten */
  function partir(q){
    if(!par)return[q];
    var w0=par[0]?par[0].w/ppm:una[0],w1=par[1]?par[1].w/ppm:una[0],c0=q.c-q.w/2+w0/2,c1=q.c+q.w/2-w1/2;
    return[[par[0],w0,c0],[par[1],w1,c1]].map(function(v){var o=v[0];return{t:o?o.t:"lava",n:o?o.n:undefined,ref:o||undefined,side:q.side,c:v[2],w:v[1],d:q.d,r:dbRect(R,q.side,v[2],v[1],q.d),lv:1}});
  }
  sh.forEach(function(du){
    ino.forEach(function(a){
      if(du&&(dbCross(du.r,a.r)||dbCross(du.r,a.fr)||dbCross(du.r,a.wd)))return;
      lav.forEach(function(b){
        var fv=true;
        if(!dbClear(a,b))return;
        if(du){
          if(dbCross(du.r,b.r)||dbCross(du.r,b.fr)||dbCross(du.r,b.wd))return;
          var libre=function(f){return dbIn(R,f)&&!dbCross(f,a.r)&&!dbCross(f,b.r)};
          fv=libre(du.fr1);
          if(!fv&&!libre(du.fr2))return;
        }
        var s=0,walls={},key=(du?du.side+du.oth+(du.w>du.d+.05?"h":du.d>du.w+.05?"v":""):"-")+"|"+a.side+"|"+b.side;
        walls[a.side]=1;walls[b.side]=1;if(du&&!walls[du.side]&&!walls[du.oth])walls[du.side]=1;
        s+=(3-Object.keys(walls).length)*1.4;                                              // menos paredes con tubo
        if(du){s+=dbDist(door,dbCen(du.r))/diag*4;if(dbWinAt(R,du.side,du.r)||dbWinAt(R,du.oth,du.r))s-=1.2;s+=du.w*du.d}
        s+=(1-dbDist(door,dbCen(b.r))/diag)*2;                                             // el lavamanos cerca de la puerta
        if(pas&&dbCross(pas,a.r))s-=2.2;                                                   // que no sea lo primero que se ve
        s+=dbDist(door,dbCen(a.r))/diag;
        var more=dbFront(R,a.side,a.r,.72);if(dbIn(R,more)&&!dbCross(more,b.r)&&(!du||!dbCross(more,du.r)))s+=.8;
        if(dbWinAt(R,b.side,b.r))s-=.6;
        var cor=function(q){var L=q.side==="u"||q.side==="d"?R.W:R.H;return q.c-q.w/2<.2||q.c+q.w/2>L-.2};
        if(cor(a))s+=.25;if(cor(b))s+=.25;
        if(!best[key]||best[key].s<s)best[key]={s:s,key:key,p:(du?[{t:du.t,side:du.side,oth:du.oth,w:du.w,d:du.d,r:du.r,fv:fv}]:[]).concat([a],partir(b))};
      });
    });
  });
  return dbTop(R,best,"bano");
}
function dbSolveDorm(R,opt){
  var hay=dbHay(R,"dorm"),ppm=S.ppm,Z=dbZones(R).concat(hay.fijos.map(function(q){return{sq:q}})),bw=opt==="queen"?1.6:opt==="ind"?1:1.4,bd=opt==="queen"?2:1.9,best={},door=dbDoorPt(R),pas=dbPasillo(R),diag=Math.hypot(R.W,R.H);
  var br=hay.ref.cama,cr=hay.ref.arm,nr=hay.ref.noche,arms=[];
  R.varios=hay.varios;
  if(opt!=="mia")br=null;                                        // «La que tengo»: tu cama, con su medida
  var beds=dbCands(R,Z,br?{t:br.t,n:br.n,ref:br,w:br.w/ppm,d:br.h/ppm,f:0,e:0}:{t:opt==="ind"?"camas":"cama",w:bw,d:bd,f:0,e:0});
  beds.forEach(function(q){q.bed=1});
  if(!hay.varios&&DIS.closet){
    if(cr)arms=dbCands(R,Z,{t:cr.t,n:cr.n,ref:cr,w:cr.w/ppm,d:cr.h/ppm,f:.55,e:0});
    if(!arms.length)[1.5,1.2,.9].forEach(function(w){if(w<Math.max(R.W,R.H)-.2)arms=arms.concat(dbCands(R,Z,{t:"arm",w:w,d:.6,f:.55,e:0}))});
    arms=arms.filter(function(q){return!dbTapaSw(R,q.r)});
    arms.forEach(function(q){q.clo=1});
  }
  beds.forEach(function(b){
    var hz=b.side==="u"||b.side==="d",L=hz?R.W:R.H,l0=b.c-b.w/2,l1=b.c+b.w/2,
      s0=hz?[l0-.5,b.r[1],l0,b.r[3]]:[b.r[0],l0-.5,b.r[2],l0],s1=hz?[l1,b.r[1],l1+.5,b.r[3]]:[b.r[0],l1,b.r[2],l1+.5],foot=dbFront(R,b.side,b.r,.45);
    (arms.length?arms:[null]).forEach(function(a){
      if(a&&(dbCross(a.r,b.r)||dbCross(a.fr,b.r)))return;
      var free=function(f){return dbIn(R,f)&&(!a||!dbCross(f,a.r))},n=(free(s0)?1:0)+(free(s1)?1:0),fo=free(foot);
      if(!n&&!fo)return;
      var p=[b].concat(a?[a]:[]),s=n*1.3+(fo?1:0);
      if(R.door&&b.side!==R.door.lado)s+=2;
      if(pas&&!dbCross(pas,b.r))s+=1;
      if(!dbWinAt(R,b.side,b.r))s+=1.6;
      s+=dbDist(door,dbCen(b.r))/diag*1.5;
      if(a){s+=2.5+(1-dbDist(door,dbCen(a.r))/diag)+a.w;if(dbWinAt(R,a.side,a.r))s-=1}
      /* mesas de noche pegadas a la cabecera, si caben */
      var nw=nr?nr.w/ppm:.45,nd=nr?nr.h/ppm:.4;
      [-1,1].forEach(function(k){
        var c=b.c+k*(b.w/2+nw/2+.02);if(c-nw/2<0||c+nw/2>L)return;
        var r=dbRect(R,b.side,c,nw,nd);
        if(a&&(dbCross(r,a.r)||dbCross(r,a.fr)))return;
        if(Z.some(function(z){return dbHits(z,r)}))return;
        p.push({t:nr?nr.t:"mue",n:nr?nr.n:"Mesa de noche",ref:nr,side:b.side,c:c,w:nw,d:nd,r:r});s+=.5;
      });
      /* la cabecera que ya tenías se va con la cama */
      var hb=hay.ref.cab;
      if(hb)p.push({t:hb.t,n:hb.n,ref:hb,side:b.side,c:b.c,w:hb.w/ppm,d:hb.h/ppm,r:dbRect(R,b.side,b.c,hb.w/ppm,hb.h/ppm)});
      var key=b.side+(b.c<L*.4?"0":b.c>L*.6?"2":"1")+"|"+(a?a.side:"-");
      if(!best[key]||best[key].s<s)best[key]={s:s,key:key,p:p};
    });
  });
  return dbTop(R,best,"dorm");
}
/* las seis mejores, sin repetir la misma idea */
function dbTop(R,best,kind){
  var all=Object.keys(best).map(function(k){return best[k]}).sort(function(a,b){return b.s-a.s}),out=[],seen={};
  all.forEach(function(q){
    if(out.length>=6)return;
    var name=dbName(R,q.p,kind);if(seen[name])return;seen[name]=1;q.name=name;out.push(q);
  });
  return out;
}
/* los lados se nombran como los ve quien entra por la puerta */
function dbRel(R,side){
  var d=R.door&&R.door.lado;
  if(!d)return{u:"arriba",d:"abajo",l:"a la izquierda",r:"a la derecha"}[side];
  var M={d:{u:"al fondo",d:"junto a la puerta",l:"a la izquierda",r:"a la derecha"},u:{d:"al fondo",u:"junto a la puerta",r:"a la izquierda",l:"a la derecha"},
         l:{r:"al fondo",l:"junto a la puerta",u:"a la izquierda",d:"a la derecha"},r:{l:"al fondo",r:"junto a la puerta",d:"a la izquierda",u:"a la derecha"}};
  return M[d][side];
}
function dbBy(p){var by={};p.forEach(function(q){var k=q.lv?"lava":q.bed?"cama":q.clo?"arm":q.t;if(!by[k])by[k]=q});return by}
function dbName(R,p,kind){
  var by=dbBy(p);
  if(kind==="dorm"){var b=by.cama,a=by.arm;return"Cabecera "+dbRel(R,b.side)+(a?" · closet "+dbRel(R,a.side):R.varios?" · closet donde está":DIS.closet?" · no cabe closet":"")}
  var du=by.duch||by.tina,out=[];
  if(du){var x=dbRel(R,du.side),y=dbRel(R,du.oth),fon=x==="al fondo"||x==="junto a la puerta"?x:y,lad=fon===x?y:x;out.push((by.tina?"Tina ":"Ducha ")+fon+(lad!==fon?" "+lad:""))}
  out.push("inodoro "+dbRel(R,by.inod.side));out.push("lavamanos "+dbRel(R,by.lava.side));
  var s=out.join(" · ");return s.charAt(0).toUpperCase()+s.slice(1);
}
function dbSolve(R){return DIS.kind==="dorm"?dbSolveDorm(R,DIS.cama):dbSolveBano(R,DIS.duch)}
function dbObj(R,q,i){
  var ppm=S.ppm,c=dbCen(q.r),o={},side=q.side,k;
  if(q.ref)for(k in q.ref)o[k]=q.ref[k];
  delete o.rot;
  o.id="tmp"+i;o.t=q.t;o.x=r1(R.rc.x0+c[0]*ppm);o.y=r1(R.rc.y0+c[1]*ppm);o.w=r1(q.w*ppm);o.h=r1(q.d*ppm);
  if(q.t==="duch"||q.t==="tina"){
    /* «w» va a lo largo de la cara de adelante: la que da al paso */
    var lado=q.t==="tina"?(q.r[3]-q.r[1]>q.r[2]-q.r[0]?q.oth:q.side):(q.fv===false?q.oth:q.side),ver=lado==="l"||lado==="r";
    o.w=r1((ver?q.r[3]-q.r[1]:q.r[2]-q.r[0])*ppm);o.h=r1((ver?q.r[2]-q.r[0]:q.r[3]-q.r[1])*ppm);
    if(DB_ROT[lado])o.rot=DB_ROT[lado];
  }else if(DB_ROT[side])o.rot=DB_ROT[side];
  if(q.n)o.n=q.n;
  return o;
}
/* el dibujito de un modelo: paredes, ventanas, puerta con su barrido y las piezas */
function dbThumb(R,p){
  var ppm=S.ppm,half=cotaHalf(),W=R.W*ppm,H=R.H*ppm,m=2*half+5;
  R.ab.forEach(function(o){if(o.k==="d"&&!o.in)m=Math.max(m,o.w*ppm+half+3)});
  var x0=R.rc.x0,y0=R.rc.y0,sv=ambSvg(x0-m,y0-m,W+2*m,H+2*m,"Modelo");
  el(sv,"rect",{x:x0-half,y:y0-half,width:W+2*half,height:H+2*half,fill:"#fffefb",stroke:INK,"stroke-width":2*half});
  R.ab.forEach(function(o){
    var a=o.from*ppm,b=(o.from+o.w)*ppm,hz=o.lado==="u"||o.lado==="d",ax=o.lado==="d"?y0+H+half:o.lado==="u"?y0-half:o.lado==="l"?x0-half:x0+W+half;
    function pt(s,t){return hz?[x0+s,ax+t]:[ax+t,y0+s]}
    function line(p1,p2,st,w){el(sv,"line",{x1:f1(p1[0]),y1:f1(p1[1]),x2:f1(p2[0]),y2:f1(p2[1]),stroke:st,"stroke-width":w})}
    line(pt(a,0),pt(b,0),"#fffefb",2*half+2);
    if(!o.door){line(pt(a,-2),pt(b,-2),ALZ_C.glassS,1.6);line(pt(a,2),pt(b,2),ALZ_C.glassS,1.6);return}
    if(o.k!=="d"){if(o.k==="c")line(pt(a,0),pt(b,0),ALZ_C.glassS,2);return}
    var inn=(o.lado==="u"||o.lado==="l"?1:-1)*(o.in?1:-1),s=o.hmin?a:b,e=o.hmin?b:a,H0=pt(s,inn*half),C=pt(e,inn*half),E=pt(s,inn*(half+o.w*ppm)),k,arc=[];
    for(k=0;k<=10;k++){var t=k/10*Math.PI/2;arc.push(f1(H0[0]+(C[0]-H0[0])*Math.cos(t)+(E[0]-H0[0])*Math.sin(t))+","+f1(H0[1]+(C[1]-H0[1])*Math.cos(t)+(E[1]-H0[1])*Math.sin(t)))}
    line(H0,E,ALZ_C.doorS,2.2);el(sv,"polyline",{points:arc.join(" "),fill:"none",stroke:ALZ_C.doorS,"stroke-width":1,"stroke-dasharray":"4 3"});
  });
  p.forEach(function(q,i){var o=dbObj(R,q,i);srand(hashStr("db"+i+q.t));drawObj(sv,o)});
  return sv;
}
function distribOpen(id,kind){
  var inf=ambList().filter(function(q){return q.r.id===id})[0];
  if(!inf)return false;
  if(!ambRect(inf)){toast("Los modelos funcionan en cuartos de cuatro paredes derechas");return false}
  DIS.id=id;DIS.kind=kind;DIS.sel=0;
  var R=dbRoom(inf),g;
  if(kind==="bano"){g=dbHay(R,kind).g;DIS.lavs=g.lava&&g.lava.length>1?2:1;if(DIS.duch==="90"&&!dbSolve(R).length)DIS.duch="80";if(!dbSolve(R).length)DIS.lavs=1}
  else{
    /* si ya hay closet al lado (un cuarto aparte), no se mete otro aquí */
    DIS.closet=true;g=dbHay(R,kind).g;
    if(!g.arm&&ambCaras(inf).some(function(c){return/cl[oó]set|vestidor|ropero/i.test(c.al)}))DIS.closet=false;
    DIS.cama=g.cama?"mia":DIS.cama==="mia"?"mat":DIS.cama;
    if(!dbSolve(R).length)DIS.cama=g.cama?"mat":"ind";
    if(!dbSolve(R).length)DIS.cama="ind";
  }
  sdGo(dbView);return true;
}
function dbView(root){
  function paint(){
    var inf=ambList().filter(function(q){return q.r.id===DIS.id})[0],old=root.querySelector(".sdb"),y=old?old.scrollTop:0;
    if(!inf){sdBack();return}
    root.textContent="";
    var R=dbRoom(inf),bano=DIS.kind==="bano",list=dbSolve(R),b=h("div",{class:"sdb"});
    if(DIS.sel>=list.length)DIS.sel=0;
    root.appendChild(sdHead((bano?"Modelos de baño":"Modelos de dormitorio")+" · "+(inf.r.n||"cuarto")));
    b.appendChild(h("p",{class:"sdi",text:lenTextM(R.W)+" × "+lenTextM(R.H)+" por dentro. "+(R.door?"Acomodados según la puerta"+(R.door.k==="d"?R.door.in?" (abre hacia adentro)":" (abre hacia afuera)":"")+".":"No tiene puerta todavía: ponle una para que salgan mejor.")}));
    var hay=dbHay(R,DIS.kind);
    b.appendChild(bano?mkSeg("Ducha",[["90","90×90"],["80","80×80"],["rect","120×80"],["tina","Tina"],["no","Sin"]],DIS.duch,function(v){DIS.duch=v;DIS.sel=0;paint()},"dbseg")
      :mkSeg("Cama",(hay.g.cama?[["mia","La que tengo"]]:[]).concat([["ind","Individual"],["mat","Matrimonial"],["queen","Queen"]]),DIS.cama,function(v){DIS.cama=v;DIS.sel=0;paint()},"dbseg"));
    b.appendChild(bano?mkSeg("Lavamanos",[[1,"Uno"],[2,"Dos juntos"]],DIS.lavs,function(v){DIS.lavs=v;DIS.sel=0;paint()},"dbseg")
      :mkSeg("Closet",[[true,"Con closet"],[false,"Sin closet"]],DIS.closet,function(v){DIS.closet=v;DIS.sel=0;paint()},"dbseg"));
    b.appendChild(h("div",{class:"sdrow"},[mkTog("Con luz, interruptor y tomas",DIS.elec,function(){DIS.elec=!DIS.elec;paint()},"Además de las piezas, poner o acomodar la parte eléctrica")]));
    if(!list.length)b.appendChild(h("p",{class:"sdi",text:bano?"Así no cabe. Prueba una ducha más chica o sin ducha.":"Así no cabe. Prueba una cama más chica."}));
    var gr=h("div",{class:"dbgrid"+(R.W>R.H*1.5?" wide":"")});
    list.forEach(function(q,i){
      var c=h("button",{type:"button",class:"dbcard"+(i===DIS.sel?" on":""),"aria-pressed":i===DIS.sel?"true":"false"});
      c.appendChild(dbThumb(R,q.p));c.appendChild(h("small",{text:q.name}));
      c.addEventListener("click",function(){DIS.sel=i;paint()});gr.appendChild(c);
    });
    b.appendChild(gr);
    if(hay.quitar.length){
      var n={},orden=[];
      hay.quitar.forEach(function(o){var k=obName(o).toLowerCase();if(!n[k]){n[k]=0;orden.push(k)}n[k]++});
      b.appendChild(h("p",{class:"fine",text:"Cambia lo que ya está en el cuarto: "+orden.map(function(k){return n[k]>1?k+" ("+n[k]+")":k}).join(", ")+". Lo puedes deshacer."}));
    }
    if(list.length)b.appendChild(h("div",{class:"dbfoot"},[mkBtn("Usar este","on big",function(){dbApply(R,list[DIS.sel].p);sdBack()},"Poner este acomodo en el plano")]));
    root.appendChild(b);b.scrollTop=y;
  }
  paint();
  return ambEsc();
}
/* pone el acomodo en el plano: cambia las piezas de ese tipo que ya estaban en el cuarto y, si se pide, la parte eléctrica */
function dbApply(R,p){
  var q=dbPut(R,p),bano=DIS.kind==="bano";
  commit();render();
  toast((bano?"Baño":"Dormitorio")+" acomodado"+(q.chocan.length?". Ojo: se monta con "+q.chocan.slice(0,2).join(" y "):"")+(q.tub?". La tubería no se movió: revísala":""),"Deshacer",function(){undo();if(AMB.paint)AMB.paint()});
}
function dbPut(R,p){
  var rc=R.rc,ppm=S.ppm,hay=dbHay(R,DIS.kind),old=hay.quitar,news=[];
  function dentro(o){return o.x>rc.x0-1&&o.x<rc.x1+1&&o.y>rc.y0-1&&o.y<rc.y1+1}
  S.objs=(S.objs||[]).filter(function(o){return old.indexOf(o)<0});
  /* las mesas de noche que el modelo no pudo acomodar se quedan donde estaban, si no estorban */
  if(!p.some(function(q){return q.ref&&dbGrupo(q.ref,DIS.kind)==="noche"||q.n==="Mesa de noche"}))old.forEach(function(o){
    if(dbGrupo(o,DIS.kind)!=="noche")return;
    var cs=obCorners(o,0),xs=cs.map(function(c){return(c[0]-rc.x0)/ppm}),ys=cs.map(function(c){return(c[1]-rc.y0)/ppm}),r=[Math.min.apply(null,xs),Math.min.apply(null,ys),Math.max.apply(null,xs),Math.max.apply(null,ys)];
    if(!p.some(function(q){return dbCross(q.r,r)}))S.objs.push(o);
  });
  p.forEach(function(q,i){
    var o=dbObj(R,q,i),prev=old.filter(function(x){return x.t===o.t})[0];
    o.id=newId("o");
    if(prev&&!q.ref){["ht","az","mm","pm","pv","fl"].forEach(function(k){if(prev[k]!=null)o[k]=prev[k]});if(prev.n&&!o.n)o.n=prev.n}
    S.objs.push(o);news.push(o);
  });
  if(DIS.elec)dbElec(R,p);
  var chocan=(S.objs||[]).filter(function(o){
    if(news.indexOf(o)>=0||!dentro(o))return false;
    var cs=obCorners(o,0),xs=cs.map(function(c){return(c[0]-rc.x0)/ppm}),ys=cs.map(function(c){return(c[1]-rc.y0)/ppm}),r=[Math.min.apply(null,xs),Math.min.apply(null,ys),Math.max.apply(null,xs),Math.max.apply(null,ys)];
    return p.some(function(q){return dbCross(q.r,r)});
  }).map(obName);
  var tub=(S.pipes||[]).some(function(q){var a=S.nodes[q.a],b=S.nodes[q.b],pt=a&&b?[[a.x,a.y],[b.x,b.y]]:[[q.x1,q.y1],[q.x2,q.y2]];return pt.some(function(c){return c[0]>rc.x0&&c[0]<rc.x1&&c[1]>rc.y0&&c[1]<rc.y1})});
  return{chocan:chocan,tub:tub};
}
/* luz al centro, interruptor junto a la puerta (del lado de la chapa), tomas donde tocan */
function dbElec(R,p){
  var rc=R.rc,ppm=S.ppm,W=R.W,H=R.H,bano=DIS.kind==="bano",half=cotaHalf();
  function cerca(s){return s.x>rc.x0-half&&s.x<rc.x1+half&&s.y>rc.y0-half&&s.y<rc.y1+half}
  function en(t){return S.syms.filter(function(s){return cerca(s)&&t(s)})}
  function XY(x,y){return[r1(rc.x0+x*ppm),r1(rc.y0+y*ppm)]}
  function wp(side,c){var g=.06;return side==="u"?XY(c,g):side==="d"?XY(c,H-g):side==="l"?XY(g,c):XY(W-g,c)}
  function add(t,q){return addSym(t,q[0],q[1])}
  function mueve(s,q){s.x=q[0];s.y=q[1]}
  var luces=en(function(s){return RV_LUZ[s.t]});
  if(!luces.length)luces=[add("luz",XY(W/2,H/2))];
  if(!en(function(s){return RV_SW[s.t]}).length){var sp=dbSwPos(R);rvEnlaza(add("sw",wp(sp.side,sp.c)),luces)}
  var by=dbBy(p);
  if(bano){
    var lv=by.lava,L2=lv.side==="u"||lv.side==="d"?W:H,cg=lv.c+lv.w/2+.18<=L2-.08?lv.c+lv.w/2+.18:Math.max(.08,lv.c-lv.w/2-.18),g=en(function(s){return s.t==="gfci"});
    if(g.length)mueve(g[0],wp(lv.side,cg));else add("gfci",wp(lv.side,cg));
    var du=by.duch||by.tina,cal=en(function(s){return s.t==="ducha"});
    if(du&&cal.length)mueve(cal[0],wp(du.side,(du.r[0]+du.r[2])/2));
  }else{
    var bed=by.cama,L3=bed.side==="u"||bed.side==="d"?W:H,tom=en(function(s){return s.t==="t120"});
    [-1,1].forEach(function(k,i){
      var c=bed.c+k*(bed.w/2+.2);if(c<.08||c>L3-.08)return;
      if(tom[i])mueve(tom[i],wp(bed.side,c));else add("t120",wp(bed.side,c));
    });
  }
}
