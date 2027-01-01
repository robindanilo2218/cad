/* ================= ¿CABE EL TABLERO? =================
   El ancho, el alto y el fondo de la caja del tablero se escriben en su tarjeta (páginas «Cabe», o el botón «¿Cabe?» en las barras completas).
   Se guardan en la pieza en metros (tw = ancho, th = alto, td = fondo), así que no cambian al cambiar la escala de la hoja.
   Con eso el editor revisa tres cosas, contando las paredes como se dibujan (medio grueso a cada lado del eje):
     · en la pared: el hueco libre entre esquinas, paredes que llegan y puertas o ventanas (las que están a la altura del tablero) contra su ancho;
     · hacia arriba: que quepa debajo del techo y sin hundirse en el piso y, NEC 240.24(A), que el interruptor más alto quede a 2.0 m o menos del piso;
     · hacia adelante: el espacio de trabajo libre del NEC 110.26(A): 0.9 m de fondo (3 ft en un plano en pies) por el ancho del tablero o 0.76 m (30 in), el que sea mayor,
       sin paredes ni muebles ni gradas (el espacio puede correrse hacia un lado mientras siga delante del tablero).
   Solo mide y avisa; «Acomodar» mueve el tablero a lo largo de la pared o cambia su altura. */
var TF_INT=.1,TF_MARGEN=.05;                       // cuánto baja el interruptor más alto desde el borde de arriba de la caja · margen bajo el techo al acomodar
/* las tres medidas de la norma: en metros, 900 mm de fondo, 762 mm de ancho y 2.0 m; con el plano en pies o pulgadas, las suyas: 3 ft, 30 in y 6 ft 7 in */
function tfUS(){var k=unKey();return k==="ft"||k==="in"||k==="fi"}
function tfProf(){return tfUS()?.9144:.9}
function tfAncho(){return .762}
function tfAlto(){return tfUS()?2.0066:2}
var tfOpen=false,TF_C={k:"",r:null};
var TF_KN={v:"la ventana",f:"la ventana fija",d:"la puerta",c:"la puerta corrediza",h:"el hueco"};

/* lo guardado: solo medidas buenas, y solo en el tablero */
function tfClean(s){
  if(s.t!=="tab"){delete s.tw;delete s.th;delete s.td;return}
  ["tw","th","td"].forEach(function(k){
    var v=s[k];
    if(typeof v==="number"&&v>0&&v<=(k==="td"?1.5:3))s[k]=Math.round(v*1000)/1000;else delete s[k];
  });
}
function tfLen(m){return lenTextM(m)}
/* el número de un campo, en la unidad chica del plano (cm, mm o pulgadas), sin unidad detrás */
function tfNum(m){var u=unSmall();return fmtLenM(m,u,u==="in"?unDec():(u==="mm"?0:1),false,false,u==="in"?unFr():0)}
function tfName(b){
  if(b.k==="o")return TF_KN[winKind(b.v)]||"la abertura";
  if(b.k==="w")return b.e?"la esquina":"otra pared";
  return"el final de la pared";
}

/* la pared donde está el tablero: la más cercana a su punto (se mide al eje) si no queda lejos */
function tfHost(o){
  var reach=pwFace()+Math.max(24,.6*S.ppm),best=null,i,w,g,t,qx,qy,d;
  for(i=0;i<S.walls.length;i++){
    w=S.walls[i];g=wallGeom(w);if(!g||g.L<8)continue;
    t=clamp((o.x-g.A.x)*g.ux+(o.y-g.A.y)*g.uy,0,g.L);qx=g.A.x+g.ux*t;qy=g.A.y+g.uy*t;d=Math.hypot(o.x-qx,o.y-qy);
    if(!best||d<best.d)best={w:w,g:g,qx:qx,qy:qy,d:d};
  }
  return(best&&best.d<=reach)?best:null;
}
/* de qué lado de la pared mira el tablero: del lado donde está su punto; si está justo sobre el eje, del lado del cuarto (como se dibuja pegado) */
function tfSide(o,ht){
  var g=ht.g,sd=(o.x-ht.qx)*g.nx+(o.y-ht.qy)*g.ny,off=pwFace()+8,fc,fa,fb;
  if(Math.abs(sd)>.6)return sd>0?1:-1;
  fc=rmFaces();fa=snFace(fc,ht.qx+g.nx*off,ht.qy+g.ny*off);fb=snFace(fc,ht.qx-g.nx*off,ht.qy-g.ny*off);
  return(fa&&(!fb||fa.area<=fb.area))?1:(fb?-1:1);
}
/* ejes de la pared: u a lo largo (desde su punto A) y v hacia afuera de la pared, por el lado del tablero */
function tfFrame(g,sg){
  var vx=g.nx*sg,vy=g.ny*sg;
  return{
    to:function(x,y){var dx=x-g.A.x,dy=y-g.A.y;return{u:dx*g.ux+dy*g.uy,v:dx*vx+dy*vy}},
    at:function(u,v){return{x:g.A.x+g.ux*u+vx*v,y:g.A.y+g.uy*u+vy*v}}
  };
}
/* los huecos libres de la pared (y de las que siguen en la misma línea), de esquina a esquina, sin lo que ocupan las paredes que llegan ni las aberturas
   que quedan a la altura del tablero (pb a pt; o solo ah si no se sabe el alto) */
function tfSegs(ht,fr,pb,pt,ah){
  var WH=cotaHalf();
  var g=ht.g,vf=WH+1,tol=1.5,seen={},ws=[ht.w],lo=0,hi=g.L,ch=true,bl=[],segs=[],cur,lb,i,w,h2,va,vb,ua,ub;
  seen[ht.w.id]=1;
  while(ch){                                                    // paredes en la misma línea que se tocan: son una sola pared larga
    ch=false;
    for(i=0;i<S.walls.length;i++){
      w=S.walls[i];if(seen[w.id])continue;h2=wallGeom(w);if(!h2)continue;
      va=(h2.A.x-g.A.x)*g.nx+(h2.A.y-g.A.y)*g.ny;vb=(h2.B.x-g.A.x)*g.nx+(h2.B.y-g.A.y)*g.ny;
      if(Math.abs(va)>tol||Math.abs(vb)>tol)continue;
      ua=(h2.A.x-g.A.x)*g.ux+(h2.A.y-g.A.y)*g.uy;ub=(h2.B.x-g.A.x)*g.ux+(h2.B.y-g.A.y)*g.uy;
      if(Math.max(ua,ub)<lo-tol||Math.min(ua,ub)>hi+tol)continue;
      seen[w.id]=1;ws.push(w);lo=Math.min(lo,ua,ub);hi=Math.max(hi,ua,ub);ch=true;
    }
  }
  S.walls.forEach(function(w2){                                 // otras paredes que cruzan la franja pegada a la pared: esquinas, paredes que llegan y cruces
    if(seen[w2.id])return;
    var q=wallGeom(w2);if(!q)return;
    var p1=fr.to(q.A.x,q.A.y),p2=fr.to(q.B.x,q.B.y),dv=p2.v-p1.v,uu,sn,hw;
    if((p1.v-vf)*(p2.v-vf)>0||Math.abs(dv)<1e-6)return;
    uu=p1.u+(p2.u-p1.u)*(vf-p1.v)/dv;sn=Math.abs(dv)/Math.hypot(p2.u-p1.u,dv);hw=WH/Math.max(sn,.25);
    bl.push({a:uu-hw,b:uu+hw,k:"w",e:(uu<lo+2*WH+tol||uu>hi-2*WH-tol)});
  });
  ws.forEach(function(w3){                                      // puertas y ventanas
    S.wins.forEach(function(v){
      if(v.w!==w3.id)return;
      var an=winAn(v),al=winAl(v),hit=(pb==null)?(ah>an&&ah<an+al):(pb<an+al-.001&&pt>an+.001),s,a,b;
      if(!hit)return;
      s=winSpan(v);if(!s)return;
      a=(s.x1-g.A.x)*g.ux+(s.y1-g.A.y)*g.uy;b=(s.x2-g.A.x)*g.ux+(s.y2-g.A.y)*g.uy;
      bl.push({a:Math.min(a,b),b:Math.max(a,b),k:"o",v:v});
    });
  });
  bl.sort(function(x,y){return x.a-y.a});
  cur=lo;lb={k:"e"};
  bl.forEach(function(b){
    if(b.b<=lo||b.a>=hi)return;
    if(b.a>cur+.5)segs.push({a:cur,b:Math.min(b.a,hi),l:lb,r:b});
    if(b.b>cur){cur=b.b;lb=b}
  });
  if(hi>cur+.5)segs.push({a:cur,b:hi,l:lb,r:{k:"e"}});
  return{segs:segs,blocks:bl,lo:lo,hi:hi};
}
/* ¿hay una pared o un mueble en ese punto de la hoja? (pisando el grueso de la pared o el mueble; el borde justo no cuenta) */
function tfHit(obs,p){
  var WH=cotaHalf();
  var i,b,q,t,d;
  for(i=0;i<obs.length;i++){
    b=obs[i];
    if(b.k==="w"){
      q=b.g;t=clamp((p.x-q.A.x)*q.ux+(p.y-q.A.y)*q.uy,0,q.L);
      d=Math.hypot(p.x-(q.A.x+q.ux*t),p.y-(q.A.y+q.uy*t));
      if(d<WH-.25)return b;
    }else if(obHit(b.o,p,-.25))return b;
  }
  return null;
}
/* el espacio de trabajo de enfrente: cuánto fondo queda libre (hasta 0.9 m) en el mejor lugar de un ancho de 0.76 m o del ancho del tablero que siga
   delante de él (se prueba corrido a cada lado) */
function tfZona(fr,tc,hw,td){
  var WH=cotaHalf();
  var ppm=S.ppm,Wz=Math.max(hw*2,tfAncho()*ppm),Dz=tfProf()*ppm,vF=WH+(td||0)*ppm,st=Math.max(.03*ppm,1.2),
      smax=Math.max(0,(Wz-hw*2)/2),u0=tc-hw-Wz,u1=tc+hw+Wz,n=Math.ceil((u1-u0)/st)+1,nr=Math.ceil(Dz/st),
      obs=[],prof=[],who=[],c,r,v,b,m,best=null,cands=[],ms=Math.floor(smax/st),nc=Math.round(Wz/st),i;
  S.walls.forEach(function(w){
    var q=wallGeom(w);if(!q)return;
    var p1=fr.to(q.A.x,q.A.y),p2=fr.to(q.B.x,q.B.y);
    if(Math.max(p1.u,p2.u)<u0-WH||Math.min(p1.u,p2.u)>u1+WH||Math.max(p1.v,p2.v)<vF-WH||Math.min(p1.v,p2.v)>vF+Dz+WH)return;
    obs.push({k:"w",g:q});
  });
  objsList().forEach(function(o){
    var a=1e9,b2=-1e9,c2=1e9,d2=-1e9;
    obCorners(o,0).forEach(function(q){var p=fr.to(q[0],q[1]);a=Math.min(a,p.u);b2=Math.max(b2,p.u);c2=Math.min(c2,p.v);d2=Math.max(d2,p.v)});
    if(b2<u0||a>u1||d2<vF||c2>vF+Dz)return;
    obs.push({k:"o",o:o});
  });
  for(c=0;c<n;c++){
    prof.push(Dz);who.push(null);
    if(!obs.length)continue;
    for(r=0;r<=nr;r++){
      v=vF+r*st;if(v>vF+Dz+1e-6)break;
      b=tfHit(obs,fr.at(u0+c*st,v));
      if(b){prof[c]=Math.min(Dz,r*st);who[c]=b;break}
    }
  }
  for(i=0;i<=ms;i++){cands.push(i*st);if(i)cands.push(-i*st)}
  cands.forEach(function(sh){
    var c0=Math.round((tc-Wz/2+sh-u0)/st),k,mn=Dz,wb=null;
    for(k=Math.max(0,c0);k<=c0+nc&&k<n;k++)if(prof[k]<mn){mn=prof[k];wb=who[k]}
    if(!best||mn>best.fd+1e-9)best={fd:mn,sh:sh,who:wb};
  });
  return{fd:best.fd,who:best.who,full:best.fd>=Dz-1e-6,Wz:Wz,Dz:Dz,vF:vF,u0:tc-Wz/2+best.sh,u1:tc+Wz/2+best.sh};
}
function tfSig(o){
  var a=[o.id,o.x,o.y,o.tw,o.th,o.td,symAltura(o),S.ppm,recPar().H,symCeil(o),tfUS(),rmSig()];
  S.wins.forEach(function(v){a.push(v.w,v.off,v.len,v.k,v.al,v.an)});
  objsList().forEach(function(q){a.push(q.x,q.y,q.w,q.h,q.rot)});
  return a.join(",");
}

/* el veredicto de un tablero: {rows:[{s,t,n}], fix:[…], sum:{s,t}, geo}   s = ok | no | aw | in (solo informa), n = viene de la norma */
function tabFit(o){
  var key=tfSig(o);if(TF_C.k===key&&TF_C.r)return TF_C.r;
  var ppm=S.ppm,P=recPar(),H=symCeil(o),tw=o.tw,th=o.th,td=o.td,ah=symAltura(o),rows=[],fix=[],G=null,ht=tfHost(o),tol=.004*ppm,wallS="in",zoneS="in",zr=null,any=!!(tw||th||td),pb,pt,sum;
  if(ah==null)ah=P.hp;
  if(H==null)H=P.H;                                   // sin techo inclinado ahí vale el alto de toda la casa
  pb=th?ah-th/2:null;pt=th?ah+th/2:null;
  function add(s,t,n){rows.push({s:s,t:t,n:!!n})}
  if(!any)add("in","Escribe el ancho, el alto y el fondo de la caja (de su ficha o con la cinta) y te digo si cabe en la pared, bajo el techo y con el espacio de trabajo al frente.");
  /* 1. en la pared */
  if(!ht){
    add("in","El tablero no está junto a una pared: acércalo a una para revisar el hueco de la pared y el espacio al frente.");
  }else{
    var g=ht.g,sg=tfSide(o,ht),fr=tfFrame(g,sg),sf=tfSegs(ht,fr,pb,pt,ah),tc=fr.to(o.x,o.y).u,hw=tw?tw*ppm/2:0,need=tw?tw*ppm:0,seg=null,blk=null,near=null,L,Z,
        side=function(du){return du*sg>0?"derecha":"izquierda"},
        nm=function(s){return sg>0?[tfName(s.l),tfName(s.r)]:[tfName(s.r),tfName(s.l)]};
    sf.segs.forEach(function(s){if(tc>=s.a-tol&&tc<=s.b+tol)seg=s});
    if(!seg)sf.blocks.forEach(function(b){if(!blk&&tc>b.a-tol&&tc<b.b+tol)blk=b});
    if(tw)sf.segs.forEach(function(s){
      if(s.b-s.a<need-tol)return;
      var t2=clamp(tc,s.a+hw,s.b-hw),d2=Math.abs(t2-tc);
      if(!near||d2<near.d)near={s:s,t:t2,d:d2};
    });
    function otro(){return near?" Sí cabe en un hueco de "+tfLen((near.s.b-near.s.a)/ppm)+", a "+tfLen(near.d/ppm)+" hacia la "+side(near.t-tc)+".":""}
    function mover(t){fix.push({k:"w",t:t,dx:g.ux*(near.t-tc),dy:g.uy*(near.t-tc)})}
    if(seg){
      L=seg.b-seg.a;
      var ab=nm(seg),lft=tc-hw-seg.a,rgt=seg.b-(tc+hw),mL=sg>0?lft:rgt,mR=sg>0?rgt:lft;
      if(!tw){
        add("in","Pared: hueco libre de "+tfLen(L/ppm)+" ("+ab[0]+" a "+ab[1]+"). Escribe el ancho del tablero para saber si cabe.");
      }else if(L<need-tol){
        wallS="no";
        add("no","Pared: no cabe. El hueco libre mide "+tfLen(L/ppm)+" ("+ab[0]+" a "+ab[1]+") y el tablero "+tfLen(tw)+": faltan "+tfLen((need-L)/ppm)+"."+otro());
        if(near)mover("Llevarlo al otro hueco");
      }else if(lft<-tol||rgt<-tol){
        wallS="aw";
        add("aw","Pared: el hueco alcanza ("+tfLen(L/ppm)+") pero el tablero se sale "+tfLen((lft<-tol?-lft:-rgt)/ppm)+" por la "+(lft<-tol?(sg>0?"izquierda":"derecha"):(sg>0?"derecha":"izquierda"))+".");
        mover("Acomodar en el hueco");
      }else{
        wallS="ok";
        add("ok","Pared: cabe. Hueco libre de "+tfLen(L/ppm)+" ("+ab[0]+" a "+ab[1]+") y el tablero ocupa "+tfLen(tw)+": sobran "+tfLen(mL/ppm)+" a la izquierda y "+tfLen(mR/ppm)+" a la derecha.");
      }
    }else if(blk){
      wallS="no";
      add("no","Pared: el tablero queda sobre "+(blk.k==="o"?tfName(blk):"el grueso de otra pared que llega ahí")+"."+otro());
      if(near)mover("Llevarlo a un hueco");
    }else{
      wallS="no";
      add("no","Pared: el tablero queda pasado del final de la pared."+otro());
      if(near)mover("Llevarlo a un hueco");
    }
    /* 3. espacio de trabajo al frente (su renglón va al final, después de la altura) */
    Z=tfZona(fr,tc,hw,td);
    if(Z.full){
      zoneS="ok";
      zr={s:"ok",n:true,t:"Espacio al frente: libre ("+tfLen(Z.Dz/ppm)+" de fondo por "+tfLen(Z.Wz/ppm)+" de ancho), como pide el NEC 110.26(A)."};
    }else{
      zoneS="no";
      zr={s:"no",n:true,t:"Espacio al frente: solo hay "+tfLen(Z.fd/ppm)+" libres y el NEC 110.26(A) pide "+tfLen(Z.Dz/ppm)+" de fondo por "+tfLen(Z.Wz/ppm)+" de ancho. Estorba "+(Z.who?(Z.who.k==="w"?"una pared":"«"+obName(Z.who.o)+"»"):"algo")+"."+(td?"":" Cuenta desde la pared; escribe el fondo del tablero para afinarlo.")};
    }
    G={fr:fr,tc:tc,hw:hw,td:td?td*ppm:0,ws:wallS,zs:zoneS,z:Z};
  }
  /* 2. hacia arriba */
  if(th){
    var bad=false,brk=pt-TF_INT,lo2,hi2,t3;
    if(pb<-.001){bad=true;add("no","Altura: el tablero se hunde "+tfLen(-pb)+" bajo el piso.")}
    else if(pt>H+.001){bad=true;add("no","Altura: no cabe bajo el techo: llega a "+tfLen(pt)+" y el techo está a "+tfLen(H)+".")}
    else add("ok","Altura: ocupa de "+tfLen(pb)+" a "+tfLen(pt)+"; el techo está a "+tfLen(H)+".");
    if(brk>tfAlto()+.001){bad=true;add("no","Interruptor más alto a ≈ "+tfLen(brk)+": el NEC 240.24(A) permite hasta "+tfLen(tfAlto())+".",true)}
    else add("ok","Interruptor más alto a ≈ "+tfLen(brk)+" (el NEC 240.24(A) permite hasta "+tfLen(tfAlto())+").",true);
    if(bad){
      lo2=Math.ceil(th/2*100)/100;hi2=Math.floor(Math.min(H-th/2-TF_MARGEN,tfAlto()+TF_INT-th/2)*100)/100;
      if(hi2>=lo2-.001){t3=clamp(ah,lo2,hi2);fix.push({k:"h",t:(t3<ah?"Bajar":"Subir")+" el centro a "+tfLen(t3),ah:t3})}
    }
  }else if(tw||td)add("in","Altura: el centro está a "+tfLen(ah)+" y el techo a "+tfLen(H)+". Escribe el alto del tablero para saber si cabe.");
  if(zr)rows.push(zr);
  var nNo=0,nNor=0,nAw=0,nOk=0;
  rows.forEach(function(r){if(r.s==="no"){if(r.n)nNor++;else nNo++}else if(r.s==="aw")nAw++;else if(r.s==="ok")nOk++});
  if(nNo)sum={s:"no",t:"No cabe"};
  else if(nNor)sum={s:"aw",t:"Cabe, pero no cumple el NEC"};
  else if(nAw)sum={s:"aw",t:"Casi: acomódalo"};
  else if(tw&&th)sum={s:"ok",t:"Cabe"};
  else if(tw||th)sum={s:"ok",t:(tw?"Cabe en la pared (falta el alto)":"Cabe en altura (falta el ancho)")};
  else sum={s:"in",t:"Escribe las medidas del tablero"};
  var R={rows:rows,fix:fix,sum:sum,geo:G};
  TF_C={k:key,r:R};
  return R;
}
/* «Acomodar»: mover el tablero a lo largo de la pared o cambiar su altura, según el veredicto de ahora */
function tfApply(k){
  var c=selObj();if(!c||c.t!=="tab")return;
  var r=tabFit(c),f=null;
  r.fix.forEach(function(q){if(q.k===k&&!f)f=q});
  if(!f)return;
  if(k==="w"){c.x=r1(c.x+f.dx);c.y=r1(c.y+f.dy)}
  else symSetAltura(c,f.ah);
  commit();
}

/* un campo de medida del tablero (en la unidad chica del plano: cm, mm o pulgadas) */
function tfInput(key,label){
  var o=selObj(),i=h("input",{type:"text",inputmode:unTecladoTexto()?"text":"decimal",class:"num","aria-label":label}),mx=key==="td"?1.5:3;
  i.value=(o&&o[key]>0)?tfNum(o[key]):"";i._last=i.value;
  i.addEventListener("change",function(){
    var c=selObj(),t=String(i.value).trim(),n;
    if(!c||c.t!=="tab")return;
    if(t===""||parseNum(t)===0){delete c[key];commit();return}
    n=parseLen(t,unSmall());
    if(n==null||!(n>0)||n>mx){toast("Escribe la medida en "+unSmallName()+" (hasta "+tfLen(mx)+"), por ejemplo "+(unSmall()==="in"?"14":"40")+".");i.value=i._last;return}
    c[key]=n;tfClean(c);commit();
  });
  i.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();i.blur()}});
  return i;
}
var TF_IC={ok:"✓",no:"✗",aw:"⚠",in:"•"};
/* lo que va en la tarjeta del tablero: el botón «¿Cabe?» (en las barras completas) o la página «Cabe» (en la tarjeta por páginas) */
function tabFitBlock(box,o){
  var r=tabFit(o),pg=tjWant(),u=unSmall();
  if(!pg){
    var lb=r.sum.s==="ok"?"Cabe ✓":(r.sum.s==="no"?"No cabe ✗":(r.sum.s==="aw"?"¿Cabe? ⚠":"¿Cabe?"));
    box.appendChild(mkBtn(lb+(tfOpen?" ▴":" ▾"),r.sum.s==="no"?"red":(tfOpen?"on":""),function(){tfOpen=!tfOpen;renderInsp();ensureVisible()},"Medidas del tablero y si cabe en la pared, bajo el techo y con el espacio de trabajo al frente"));
    if(!tfOpen)return;
  }
  var wrap=h("div",{class:"tabfit",role:"group","aria-label":"Medidas del tablero y si cabe"}),
      fl=h("div",{class:"tfi"},[
        h("label",{class:"f"},["Ancho ("+u+")",tfInput("tw","Ancho del tablero en "+unSmallName())]),
        h("label",{class:"f"},["Alto ("+u+")",tfInput("th","Alto del tablero en "+unSmallName())]),
        h("label",{class:"f"},["Fondo ("+u+")",tfInput("td","Fondo del tablero en "+unSmallName())])
      ]);
  wrap.appendChild(fl);
  wrap.appendChild(h("div",{class:"tfs "+r.sum.s,role:"status"},[h("b",{text:TF_IC[r.sum.s]}),h("span",{text:r.sum.t})]));
  r.rows.forEach(function(q){wrap.appendChild(h("div",{class:"tfr "+q.s},[h("b",{text:TF_IC[q.s],"aria-hidden":"true"}),h("span",{text:q.t})]))});
  if(r.fix.length){
    var ac=h("div",{class:"tfa"});
    r.fix.forEach(function(f){ac.appendChild(mkBtn(f.t,"",function(){tfApply(f.k)},f.k==="w"?"Mover el tablero a lo largo de la pared hasta donde quepa":"Cambiar la altura del tablero hasta donde quepa"))});
    wrap.appendChild(ac);
  }
  box.appendChild(wrap);
}
/* en el plano, con el tablero elegido: lo que ocupa en la pared (verde si cabe, rojo si no) y el espacio de trabajo de enfrente (punteado) */
function tfMark(o){
  var WH=cotaHalf();
  if(!(o.tw||o.th||o.td))return;
  var r=tabFit(o),G=r.geo;if(!G)return;
  var k=view.k,fr=G.fr,cl={ok:"#1d7a3a",no:"#c0222d",aw:"#c47f00","in":"#5b6580"},Z=G.z;
  function poly(u0,u1,va,vb){
    var a=fr.at(u0,va),b=fr.at(u1,va),c=fr.at(u1,vb),d=fr.at(u0,vb);
    return"M"+a.x+" "+a.y+"L"+b.x+" "+b.y+"L"+c.x+" "+c.y+"L"+d.x+" "+d.y+"Z";
  }
  if(Z)el(gOv,"path",{d:poly(Z.u0,Z.u1,Z.vF,Z.vF+Z.Dz),fill:cl[G.zs],"fill-opacity":.07,stroke:cl[G.zs],"stroke-width":1.4/k,"stroke-dasharray":(6/k)+" "+(4/k),"stroke-linejoin":"round"});
  if(o.tw)el(gOv,"path",{d:poly(G.tc-G.hw,G.tc+G.hw,WH,WH+Math.max(G.td,3/k)),fill:cl[G.ws],"fill-opacity":.5,stroke:cl[G.ws],"stroke-width":1.6/k,"stroke-linejoin":"round"});
}
