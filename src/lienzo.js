/* ================= EDITOR DE UN SÍMBOLO: el lienzo =================
   Hoja con cuadrícula gris y reglas, herramientas (mover, rectángulo, círculo, óvalo, línea, polilínea, lápiz, texto), imán a las
   esquinas, centros y puntos medios, pegar a la cuadrícula y la lupa de siempre. Las medidas salen del borde de arriba a la izquierda.
   Adentro todo está en milímetros (0,0 = esquina de arriba a la izquierda de la pieza); lo guardado va de -0.5 a 0.5. */
var SD_STEPS={mm:[1,2,5,10,20,25,50,100,250,500],cm:[5,10,20,50,100,250,500,1000],"in":[1.5875,3.175,6.35,12.7,25.4,50.8,76.2,152.4,304.8,609.6,914.4]};
var SD_TOOLS=[["mover","Mover"],["rect","Rectángulo"],["circ","Círculo"],["elip","Óvalo"],["linea","Línea"],["poli","Polilínea"],["lapiz","Lápiz"],["texto","Texto"]];
var SDTAB="dib",lupaDEl=null,lupaDSvg=null,SDX=null;

/* ---------- la lupa de esta pantalla (la misma que en el plano, se prende y apaga junto) ---------- */
function lupaDBuild(){
  lupaDEl=h("div",{id:"lupaD","aria-hidden":"true"});lupaDEl.hidden=true;
  lupaDSvg=document.createElementNS(NS,"svg");lupaDSvg.setAttribute("preserveAspectRatio","xMidYMid slice");
  var bg=el(lupaDSvg,"rect",{x:-100000,y:-100000,width:200000,height:200000});bg.style.fill="var(--desk)";
  el(lupaDSvg,"use",{href:"#sdWorld"});
  lupaDEl.appendChild(lupaDSvg);lupaDEl.appendChild(h("i",{class:"cx"}));
  document.body.appendChild(lupaDEl);
}
function lupaDHide(){if(lupaDEl&&!lupaDEl.hidden)lupaDEl.hidden=true}
function lupaDShow(e,f,k,rect){
  if(!lupaOn()||(e.pointerType!=="touch"&&e.pointerType!=="pen")){lupaDHide();return}
  if(!lupaDEl)lupaDBuild();
  var D=rect.width<520?116:140,K=clamp(k*2.4,.8,14),w=D/K,gap=62,cx=e.clientX,cy=e.clientY-gap-D/2;
  lupaDSvg.setAttribute("viewBox",(f.x-w/2).toFixed(2)+" "+(f.y-w/2).toFixed(2)+" "+w.toFixed(2)+" "+w.toFixed(2));
  ["--wlo","--wlm"].forEach(function(v){lupaDSvg.style.setProperty(v,svgEl.style.getPropertyValue(v))});   // las paredes, con la misma raya que en el plano
  if(cy-D/2<rect.top+6){cx=e.clientX+(e.clientX<rect.left+rect.width/2?1:-1)*(D/2+gap);cy=e.clientY-D*.2}
  cx=clamp(cx,rect.left+D/2+4,rect.right-D/2-4);cy=clamp(cy,rect.top+D/2+4,rect.bottom-D/2-4);
  lupaDEl.style.width=lupaDEl.style.height=D+"px";
  lupaDEl.style.transform="translate("+Math.round(cx-D/2)+"px,"+Math.round(cy-D/2)+"px)";
  lupaDEl.hidden=false;
}

/* ---------- campos de medida ---------- */
function sdNumF(mm,cb,label){
  var i=h("input",{type:"text",inputmode:dzUnit()==="in"?"text":"decimal",class:"num","aria-label":label,autocomplete:"off",autocapitalize:"off",spellcheck:"false"});
  i.value=dzFmt(mm);i._last=i.value;
  i.addEventListener("change",function(){var v=dzParse(i.value);if(v!=null&&isFinite(v))cb(v);else i.value=i._last});
  i.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();i.blur()}});
  return i;
}
function sdField(txt,inp){return h("label",{class:"rf"},[h("span",{text:txt}),inp])}
function sdIcon(k){
  var sv=document.createElementNS(NS,"svg"),P={
    mover:"M6 3l12 8-5.5 1.5L10 18z",rect:"M4 7h16v10H4z",circ:"M12 4a8 8 0 1 0 .01 0z",elip:"M12 7c5 0 9 2.2 9 5s-4 5-9 5-9-2.2-9-5 4-5 9-5z",
    linea:"M5 19L19 5",poli:"M4 18L9 7l6 8 5-9",lapiz:"M5 19l1-4L16 5l3 3L9 18z M14 7l3 3",texto:"M6 6h12M12 6v13M9 19h6"
  };
  sv.setAttribute("viewBox","0 0 24 24");sv.setAttribute("aria-hidden","true");sv.setAttribute("class","sdic");
  el(sv,"path",{d:P[k]||P.rect});
  return sv;
}
function sdClone(o){return JSON.parse(JSON.stringify(o))}
function sdBBox(f){
  switch(f.t){
    case"rect":return{x1:f.x1,y1:f.y1,x2:f.x2,y2:f.y2};
    case"elipse":return{x1:f.cx-f.rx,y1:f.cy-f.ry,x2:f.cx+f.rx,y2:f.cy+f.ry};
  }
  return null;
}
function sdSetBBox(f,b){
  var x1=Math.min(b.x1,b.x2),x2=Math.max(b.x1,b.x2),y1=Math.min(b.y1,b.y2),y2=Math.max(b.y1,b.y2);
  if(f.t==="rect"){f.x1=x1;f.x2=x2;f.y1=y1;f.y2=y2}
  else{f.cx=(x1+x2)/2;f.cy=(y1+y2)/2;f.rx=Math.max(.003,(x2-x1)/2);f.ry=Math.max(.003,(y2-y1)/2)}
}
/* a las cifras de siempre (4 decimales) y dentro de lo que se guarda */
function sdRound(f){
  function c(v){return simR4(clamp(v,-.75,.75))}
  switch(f.t){
    case"rect":case"linea":f.x1=c(f.x1);f.y1=c(f.y1);f.x2=c(f.x2);f.y2=c(f.y2);break;
    case"elipse":f.cx=c(f.cx);f.cy=c(f.cy);f.rx=simR4(clamp(f.rx,.003,.75));f.ry=simR4(clamp(f.ry,.003,.75));break;
    case"poli":f.p.forEach(function(q){q[0]=c(q[0]);q[1]=c(q[1])});break;
    case"texto":f.x=c(f.x);f.y=c(f.y);f.tam=simR4(clamp(f.tam,.03,1));break;
  }
}
function sdMoveShape(f,dx,dy){
  switch(f.t){
    case"rect":case"linea":f.x1+=dx;f.x2+=dx;f.y1+=dy;f.y2+=dy;break;
    case"elipse":f.cx+=dx;f.cy+=dy;break;
    case"poli":f.p.forEach(function(q){q[0]+=dx;q[1]+=dy});break;
    case"texto":f.x+=dx;f.y+=dy;break;
  }
  sdRound(f);
}
/* Ramer-Douglas-Peucker: del trazo libre quedan solo los puntos que importan */
function sdSimplify(pts,tol){
  if(pts.length<3)return pts.slice();
  var keep=[],i;for(i=0;i<pts.length;i++)keep.push(false);
  keep[0]=keep[pts.length-1]=true;
  (function rec(a,b){
    var md=0,mi=-1,i2,d;
    for(i2=a+1;i2<b;i2++){d=distSeg(pts[i2].x,pts[i2].y,pts[a].x,pts[a].y,pts[b].x,pts[b].y).d;if(d>md){md=d;mi=i2}}
    if(mi>=0&&md>tol){keep[mi]=true;rec(a,mi);rec(mi,b)}
  })(0,pts.length-1);
  return pts.filter(function(p,ix){return keep[ix]});
}
function sdPtIn(x,y,poly){
  var ins=false,i,j;
  for(i=0,j=poly.length-1;i<poly.length;j=i++){
    if(((poly[i][1]>y)!==(poly[j][1]>y))&&(x<(poly[j][0]-poly[i][0])*(y-poly[i][1])/(poly[j][1]-poly[i][1])+poly[i][0]))ins=!ins;
  }
  return ins;
}
function sdShapeName(f){return{rect:"Rectángulo",elipse:"Óvalo",linea:"Línea",poli:f&&f.c?"Figura cerrada":"Polilínea",texto:"Texto"}[f.t]||"Forma"}

/* ============ la pantalla del editor ============ */
function sdEditView(root,def,isNew){
  var W=simClean(def)||simClean({id:simNewId(),nombre:"Símbolo nuevo",ancho:.5,fondo:.5,formas:[]}),
      tab="dib",tool="mover",sel=-1,vsel=-1,poly=null,txtPend=null,hist=[JSON.stringify(W)],hx=0,dirty=!!isNew,opts=sdOpts(),
      view={cx:0,cy:0,k:1,w:300,h:300},ptrs={},drag=null,pinch=null,mag=null,guides=[],hud="",rafId=0,ro=null,
      svg=null,gV=null,gW=null,gRul=null,gHud=null,cv=null,panEl=null,toolEl=null,optEl=null,undoB=null,redoB=null,saveB=null,
      mainEl=h("div",{class:"sdmain"}),tabsEl=h("div",{class:"sdtabs"}),nameIn=h("input",{type:"text",class:"sdname","aria-label":"Nombre del símbolo",maxlength:"40",placeholder:"Nombre"}),
      barEl=h("div",{class:"sdbar",hidden:"hidden"}),fitted=false,keyF=null,dzOpenState=null;
  function A(){return W.ancho*1000}
  function F(){return W.fondo*1000}
  function wx(n){return(n+.5)*A()}
  function wy(n){return(n+.5)*F()}
  function nx(x){return simR4(x/A()-.5)}
  function ny(y){return simR4(y/F()-.5)}
  function scp(){return(S.ppm||100)/1000}

  /* ---------- historial y guardado ---------- */
  function syncBtns(){
    if(undoB)undoB.disabled=hx<=0;
    if(redoB)redoB.disabled=hx>=hist.length-1;
    if(saveB){saveB.textContent=dirty?"Guardar":"Guardado";saveB.className="bt"+(dirty?" on":"")}
  }
  function pushH(){
    var s=JSON.stringify(W);
    if(s===hist[hx])return;
    hist=hist.slice(0,hx+1);hist.push(s);if(hist.length>80)hist.shift();
    hx=hist.length-1;dirty=true;syncBtns();
  }
  function restore(i){
    W=JSON.parse(hist[i]);hx=i;dirty=true;sel=-1;vsel=-1;poly=null;txtPend=null;
    nameIn.value=W.nombre;syncBtns();showTab(tab,true);
  }
  function save(quiet){
    var raw=sdClone(W);raw.nombre=nameIn.value.trim()||W.nombre||"Símbolo";
    var d=simClean(raw);
    if(!d){sdSay("No se pudo guardar: revisa el nombre y las medidas.",true);return null}
    d.mod=W.mod||0;simPut(d);
    W=sdClone(d);dirty=false;hist[hx]=JSON.stringify(W);syncBtns();
    if(!quiet)sdSay("Guardado en tu biblioteca.");
    return d;
  }
  function leave(){
    if(!dirty){sdBack();return}
    barEl.textContent="";barEl.hidden=false;
    barEl.appendChild(h("span",{text:"Hay cambios sin guardar."}));
    barEl.appendChild(mkBtn("Guardar y salir","on",function(){if(save(true))sdBack()}));
    barEl.appendChild(mkBtn("Salir sin guardar","red",function(){sdBack()}));
    barEl.appendChild(mkBtn("Seguir","",function(){barEl.hidden=true}));
  }

  /* ---------- vista ---------- */
  function sizeCv(){if(!svg)return;var r=svg.getBoundingClientRect();view.w=r.width||300;view.h=r.height||300}
  function fit(){
    sizeCv();
    var pad=44,k=Math.min((view.w-pad*2)/A(),(view.h-pad*2)/F());
    view.k=clamp(isFinite(k)?k:1,.01,80);view.cx=A()/2;view.cy=F()/2;
  }
  function toW(cx,cy){var r=svg.getBoundingClientRect();return{x:view.cx+(cx-r.left-r.width/2)/view.k,y:view.cy+(cy-r.top-r.height/2)/view.k}}
  function toS(x,y){return[(x-view.cx)*view.k+view.w/2,(y-view.cy)*view.k+view.h/2]}
  function stepList(){return SD_STEPS[dzUnit()]}
  function gridStep(){
    var l=stepList(),i,s;
    if(typeof opts.step==="number"&&opts.step>0){
      for(i=0;i<l.length;i++)if(Math.abs(l[i]-opts.step)<1e-6)break;
      if(i<l.length){for(;i<l.length-1&&l[i]*view.k<7;i++);return l[i]}
    }
    for(i=0;i<l.length;i++)if(l[i]*view.k>=14)return l[i];
    s=l[l.length-1];return s;
  }
  function zoomAt(f,cx,cy){
    var r=svg.getBoundingClientRect(),w0=toW(cx==null?r.left+r.width/2:cx,cy==null?r.top+r.height/2:cy),k1=clamp(view.k*f,.02,80);
    view.k=k1;
    view.cx=w0.x-((cx==null?r.left+r.width/2:cx)-r.left-r.width/2)/k1;view.cy=w0.y-((cy==null?r.top+r.height/2:cy)-r.top-r.height/2)/k1;
    render();
  }

  /* ---------- puntos para el imán y pegado ---------- */
  function shPts(f,ex,i){
    var o=[],a,b,p,j;
    function P(x,y){o.push([wx(x),wy(y)])}
    switch(f.t){
      case"rect":case"elipse":
        b=sdBBox(f);
        P(b.x1,b.y1);P(b.x2,b.y1);P(b.x2,b.y2);P(b.x1,b.y2);P((b.x1+b.x2)/2,b.y1);P(b.x2,(b.y1+b.y2)/2);P((b.x1+b.x2)/2,b.y2);P(b.x1,(b.y1+b.y2)/2);P((b.x1+b.x2)/2,(b.y1+b.y2)/2);
        break;
      case"linea":P(f.x1,f.y1);P(f.x2,f.y2);P((f.x1+f.x2)/2,(f.y1+f.y2)/2);break;
      case"poli":
        p=f.p;
        for(j=0;j<p.length;j++){
          if(ex&&ex.i===i&&ex.v===j)continue;
          P(p[j][0],p[j][1]);
          if(j<p.length-1)P((p[j][0]+p[j+1][0])/2,(p[j][1]+p[j+1][1])/2);
        }
        break;
      case"texto":P(f.x,f.y);break;
    }
    return o;
  }
  function keyPts(ex){
    var a=A(),b=F(),o=[[0,0],[a,0],[a,b],[0,b],[a/2,0],[a,b/2],[a/2,b],[0,b/2],[a/2,b/2]];
    W.formas.forEach(function(f,i){
      if(ex&&ex.i===i&&ex.v==null)return;
      shPts(f,ex,i).forEach(function(q){o.push(q)});
    });
    return o;
  }
  function gridRound(v,st){return Math.round(v/st)*st}
  /* el punto al que se pega lo que se está poniendo: imán, líneas guía o rejilla */
  function snapAt(x,y,ex){
    var thr=14/view.k,best=null,bd=thr,kp,i,gx=thr*.6,gy=thr*.6,sx=null,sy=null,st;
    mag=null;guides=[];
    x=clamp(x,-A()*.25,A()*1.25);y=clamp(y,-F()*.25,F()*1.25);
    if(opts.mag){
      kp=keyPts(ex);
      for(i=0;i<kp.length;i++){var d=Math.hypot(kp[i][0]-x,kp[i][1]-y);if(d<bd){bd=d;best=kp[i]}}
      if(best){mag={x:best[0],y:best[1]};return{x:best[0],y:best[1]}}
      for(i=0;i<kp.length;i++){
        var ddx=Math.abs(kp[i][0]-x),ddy=Math.abs(kp[i][1]-y);
        if(ddx<gx){gx=ddx;sx=kp[i][0]}
        if(ddy<gy){gy=ddy;sy=kp[i][1]}
      }
      if(sx!=null||sy!=null){
        st=gridStep();
        if(sx!=null){x=sx;guides.push({v:1,x:sx})}else if(opts.snap)x=gridRound(x,st);
        if(sy!=null){y=sy;guides.push({v:0,y:sy})}else if(opts.snap)y=gridRound(y,st);
        return{x:x,y:y};
      }
    }
    if(opts.snap){st=gridStep();return{x:gridRound(x,st),y:gridRound(y,st)}}
    return{x:x,y:y};
  }
  /* al mover una figura entera: sus esquinas y su centro buscan un punto, o su esquina de arriba busca la rejilla */
  function snapMove(f,dxW,dyW,ex){
    var pts=shPts(f,null,-1),thr=14/view.k,best=null,bd=thr,kp,i,j,st,tl;
    mag=null;guides=[];
    if(!pts.length)return{dx:dxW,dy:dyW};
    if(opts.mag){
      kp=keyPts(ex);
      for(i=0;i<pts.length;i++){
        var px=pts[i][0]+dxW,py=pts[i][1]+dyW;
        for(j=0;j<kp.length;j++){
          var d=Math.hypot(kp[j][0]-px,kp[j][1]-py);
          if(d<bd){bd=d;best={dx:kp[j][0]-pts[i][0],dy:kp[j][1]-pts[i][1],m:kp[j]}}
        }
      }
      if(best){mag={x:best.m[0],y:best.m[1]};return{dx:best.dx,dy:best.dy}}
    }
    if(opts.snap){
      st=gridStep();tl=pts[0];
      return{dx:gridRound(tl[0]+dxW,st)-tl[0],dy:gridRound(tl[1]+dyW,st)-tl[1]};
    }
    return{dx:dxW,dy:dyW};
  }

  /* ---------- tocar una figura ---------- */
  function dSeg(px,py,x1,y1,x2,y2){return distSeg(px,py,x1,y1,x2,y2).d}
  function shHit(f,x,y){
    var a=A(),b=F(),r={d:1e9,inn:false,area:0},p,m,j,q,X1,Y1,X2,Y2,cx,cy,rx,ry,dx,dy,sz,tw;
    switch(f.t){
      case"rect":
        X1=wx(f.x1);Y1=wy(f.y1);X2=wx(f.x2);Y2=wy(f.y2);
        r.d=Math.min(dSeg(x,y,X1,Y1,X2,Y1),dSeg(x,y,X2,Y1,X2,Y2),dSeg(x,y,X2,Y2,X1,Y2),dSeg(x,y,X1,Y2,X1,Y1));
        r.inn=x>=X1&&x<=X2&&y>=Y1&&y<=Y2;r.area=(X2-X1)*(Y2-Y1);
        if(f.f&&r.inn)r.d=0;
        break;
      case"elipse":
        cx=wx(f.cx);cy=wy(f.cy);rx=f.rx*a;ry=f.ry*b;
        dx=(x-cx)/rx;dy=(y-cy)/ry;q=Math.hypot(dx,dy);
        r.d=Math.abs(q-1)*Math.min(rx,ry);r.inn=q<=1;r.area=Math.PI*rx*ry;
        if(f.f&&r.inn)r.d=0;
        break;
      case"linea":r.d=dSeg(x,y,wx(f.x1),wy(f.y1),wx(f.x2),wy(f.y2));break;
      case"poli":
        p=f.p;m=p.length;
        for(j=0;j<m-1;j++)r.d=Math.min(r.d,dSeg(x,y,wx(p[j][0]),wy(p[j][1]),wx(p[j+1][0]),wy(p[j+1][1])));
        if(f.c&&m>2){
          r.d=Math.min(r.d,dSeg(x,y,wx(p[m-1][0]),wy(p[m-1][1]),wx(p[0][0]),wy(p[0][1])));
          q=p.map(function(v){return[wx(v[0]),wy(v[1])]});
          r.inn=sdPtIn(x,y,q);r.area=Math.abs(q.reduce(function(s,v,i){var w2=q[(i+1)%q.length];return s+(v[0]*w2[1]-w2[0]*v[1])},0)/2);
          if(f.f&&r.inn)r.d=0;
        }
        break;
      case"texto":
        sz=clamp(f.tam*Math.min(a,b)*scp(),7,48)/scp();tw=f.s.length*sz*.55;
        X1=wx(f.x)-tw/2;X2=wx(f.x)+tw/2;Y1=wy(f.y)-sz/2;Y2=wy(f.y)+sz/2;
        r.d=(x>=X1&&x<=X2&&y>=Y1&&y<=Y2)?0:1e9;
        break;
    }
    return r;
  }
  function hitShape(x,y){
    var tol=12/view.k,best=-1,bd=1e9,inn=-1,ia=1e18,i,r;
    for(i=W.formas.length-1;i>=0;i--){
      r=shHit(W.formas[i],x,y);
      if(r.d<=tol&&r.d<bd){bd=r.d;best=i}
      else if(r.inn&&r.area<ia){ia=r.area;inn=i}
    }
    return best>=0?best:inn;
  }
  function handles(f){
    var o=[],b,j,p;
    switch(f.t){
      case"rect":case"elipse":
        b=sdBBox(f);
        o.push({id:"tl",x:wx(b.x1),y:wy(b.y1)},{id:"tr",x:wx(b.x2),y:wy(b.y1)},{id:"br",x:wx(b.x2),y:wy(b.y2)},{id:"bl",x:wx(b.x1),y:wy(b.y2)});
        break;
      case"linea":o.push({id:"p1",x:wx(f.x1),y:wy(f.y1)},{id:"p2",x:wx(f.x2),y:wy(f.y2)});break;
      case"poli":
        p=f.p;
        for(j=0;j<p.length;j++)o.push({id:"v"+j,v:j,x:wx(p[j][0]),y:wy(p[j][1])});
        for(j=0;j<p.length-(f.c?0:1);j++){
          var q=p[(j+1)%p.length];
          o.push({id:"m"+j,v:j,mid:1,x:wx((p[j][0]+q[0])/2),y:wy((p[j][1]+q[1])/2)});
        }
        break;
    }
    return o;
  }
  function handleAt(x,y){
    var f=W.formas[sel],hs,i,best=null,bd=18/view.k;
    if(!f)return null;
    hs=handles(f);
    /* los puntos van antes que los de en medio */
    for(i=0;i<hs.length;i++){
      var d=Math.hypot(hs[i].x-x,hs[i].y-y)+(hs[i].mid?4/view.k:0);
      if(d<bd){bd=d;best=hs[i]}
    }
    return best;
  }
  function applyHandle(f,h0,p){
    var nxv=nx(p.x),nyv=ny(p.y),b,id=h0.id;
    switch(f.t){
      case"rect":case"elipse":{
        b=sdBBox(drag.orig);
        if(id==="tl"){b.x1=nxv;b.y1=nyv}else if(id==="tr"){b.x2=nxv;b.y1=nyv}else if(id==="br"){b.x2=nxv;b.y2=nyv}else{b.x1=nxv;b.y2=nyv}
        sdSetBBox(f,b);break;
      }
      case"linea":if(id==="p1"){f.x1=nxv;f.y1=nyv}else{f.x2=nxv;f.y2=nyv}break;
      case"poli":f.p[h0.v]=[nxv,nyv];break;
    }
    sdRound(f);
  }

  /* ---------- dibujar ---------- */
  function render(){if(rafId)return;rafId=requestAnimationFrame(function(){rafId=0;paint()})}
  function flush(){if(rafId){cancelAnimationFrame(rafId);rafId=0}paint()}
  function paint(){if(!svg||tab!=="dib")return;paintWorld();paintScreen()}
  function paintWorld(){
    var a=A(),b=F(),k=view.k,st=gridStep(),x0=view.cx-view.w/2/k,x1=view.cx+view.w/2/k,y0=view.cy-view.h/2/k,y1=view.cy+view.h/2/k,x,y,n,i,f,g,col,sw=1.8/k;
    gW.textContent="";
    gV.setAttribute("transform","translate("+(view.w/2-view.cx*k).toFixed(3)+" "+(view.h/2-view.cy*k).toFixed(3)+") scale("+k+")");
    /* la pieza */
    el(gW,"rect",{x:0,y:0,width:a,height:b,fill:"#fff","fill-opacity":.9});
    /* la cuadrícula: puntos grises, un poco más marcada cada 5 cuadros */
    if(opts.grid){
      var maj=5;
      for(n=Math.ceil(x0/st-1e-9);n*st<=x1;n++){
        x=n*st;
        el(gW,"line",{x1:x,y1:y0,x2:x,y2:y1,stroke:"#8c96b0","stroke-width":(n%maj===0?1.2:.8)/k,"stroke-dasharray":(1.3/k)+" "+(3.4/k),"stroke-opacity":n%maj===0?.85:.55,"stroke-linecap":"round"});
      }
      for(n=Math.ceil(y0/st-1e-9);n*st<=y1;n++){
        y=n*st;
        el(gW,"line",{x1:x0,y1:y,x2:x1,y2:y,stroke:"#8c96b0","stroke-width":(n%maj===0?1.2:.8)/k,"stroke-dasharray":(1.3/k)+" "+(3.4/k),"stroke-opacity":n%maj===0?.85:.55,"stroke-linecap":"round"});
      }
    }
    /* el borde de la pieza */
    if(W.base==="oval")el(gW,"ellipse",{cx:a/2,cy:b/2,rx:a/2,ry:b/2,fill:"none",stroke:OBC,"stroke-width":sw*1.1});
    else if(W.base==="none")el(gW,"rect",{x:0,y:0,width:a,height:b,fill:"none",stroke:"#8a93a8","stroke-width":sw,"stroke-dasharray":(6/k)+" "+(4/k)});
    else el(gW,"rect",{x:0,y:0,width:a,height:b,fill:OBC,"fill-opacity":.06,stroke:OBC,"stroke-width":sw*1.1});
    /* las formas */
    for(i=0;i<W.formas.length;i++){
      f=W.formas[i];col=i===sel?"#e0561d":OBC;
      g=el(gW,"g",{transform:"translate("+(a/2).toFixed(3)+","+(b/2).toFixed(3)+")"});
      simPrims({formas:[f]},a,b,scp()).forEach(function(p){simPrimSvg(g,p,col,sw,.14)});
    }
    /* lo que se está poniendo */
    if(drag&&drag.k==="new")paintNew(drag);
    if(poly)paintPoly();
    /* lo que está elegido */
    if(sel>=0&&W.formas[sel]&&tool==="mover"){
      f=W.formas[sel];
      handles(f).forEach(function(hh){
        var on=(hh.v!=null&&!hh.mid&&hh.v===vsel);
        if(hh.mid)el(gW,"circle",{cx:hh.x,cy:hh.y,r:4.5/k,fill:"#fff","fill-opacity":.7,stroke:"#e0561d","stroke-width":1.6/k});
        else aroPunta(gW,hh.x,hh.y,9.5/k,1/k,"#e0561d",on?4:2);      // la esquina elegida, con el aro grueso
      });
    }
    guides.forEach(function(gd){
      if(gd.v)el(gW,"line",{x1:gd.x,y1:y0,x2:gd.x,y2:y1,stroke:MAGC,"stroke-width":1/k,"stroke-dasharray":(4/k)+" "+(3/k),"stroke-opacity":.8});
      else el(gW,"line",{x1:x0,y1:gd.y,x2:x1,y2:gd.y,stroke:MAGC,"stroke-width":1/k,"stroke-dasharray":(4/k)+" "+(3/k),"stroke-opacity":.8});
    });
    if(mag){
      el(gW,"circle",{cx:mag.x,cy:mag.y,r:9/k,fill:"none",stroke:MAGC,"stroke-width":2.2/k});
      el(gW,"circle",{cx:mag.x,cy:mag.y,r:2.2/k,fill:MAGC});
    }
  }
  function paintNew(d){
    var k=view.k,a=d.a,b=d.b,sw=1.8/k,col="#e0561d",da=(5/k)+" "+(3/k),r,x1,y1,x2,y2;
    if(d.t==="rect")el(gW,"rect",{x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),width:Math.abs(b.x-a.x),height:Math.abs(b.y-a.y),fill:"none",stroke:col,"stroke-width":sw,"stroke-dasharray":da});
    else if(d.t==="elip")el(gW,"ellipse",{cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,rx:Math.abs(b.x-a.x)/2,ry:Math.abs(b.y-a.y)/2,fill:"none",stroke:col,"stroke-width":sw,"stroke-dasharray":da});
    else if(d.t==="circ"){r=Math.hypot(b.x-a.x,b.y-a.y);el(gW,"circle",{cx:a.x,cy:a.y,r:r,fill:"none",stroke:col,"stroke-width":sw,"stroke-dasharray":da})}
    else if(d.t==="linea")el(gW,"line",{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:col,"stroke-width":sw,"stroke-dasharray":da});
    else if(d.t==="lapiz"&&d.pts.length>1)el(gW,"polyline",{points:d.pts.map(function(p){return p.x.toFixed(2)+","+p.y.toFixed(2)}).join(" "),fill:"none",stroke:col,"stroke-width":sw,"stroke-linecap":"round","stroke-linejoin":"round"});
  }
  function paintPoly(){
    var k=view.k,pts=poly.pts.slice();
    if(poly.cur)pts.push(poly.cur);
    if(pts.length>1)el(gW,"polyline",{points:pts.map(function(p){return p.x.toFixed(2)+","+p.y.toFixed(2)}).join(" "),fill:"none",stroke:"#e0561d","stroke-width":1.8/k,"stroke-dasharray":(5/k)+" "+(3/k)});
    poly.pts.forEach(function(p,i){aroPunta(gW,p.x,p.y,(i===0?9:6.5)/k,1/k,"#e0561d",i===0?3:1.6)});      // el primero, más grande: tocarlo cierra
  }
  function paintScreen(){
    var k=view.k,st=gridStep(),lab,mul=[1,2,5,10,20,50,100,200,500,1000],m=0,ls,x,y,s,n,tw=18;
    gRul.textContent="";gHud.textContent="";
    el(gRul,"rect",{x:0,y:0,width:view.w,height:tw,fill:"#fff","fill-opacity":.92});
    el(gRul,"rect",{x:0,y:0,width:tw,height:view.h,fill:"#fff","fill-opacity":.92});
    el(gRul,"line",{x1:0,y1:tw,x2:view.w,y2:tw,stroke:"#c9d0e2","stroke-width":1});
    el(gRul,"line",{x1:tw,y1:0,x2:tw,y2:view.h,stroke:"#c9d0e2","stroke-width":1});
    while(m<mul.length-1&&st*mul[m]*k<46)m++;
    ls=st*mul[m];
    var x0=view.cx-view.w/2/k,x1=view.cx+view.w/2/k,y0=view.cy-view.h/2/k,y1=view.cy+view.h/2/k;
    for(n=Math.ceil(x0/ls-1e-9);n*ls<=x1;n++){
      x=toS(n*ls,0)[0];if(x<tw+2)continue;
      el(gRul,"line",{x1:x,y1:tw-6,x2:x,y2:tw,stroke:"#6b7690","stroke-width":1});
      el(gRul,"text",{x:x+2,y:tw-8,"font-size":10,fill:"#4a5470",class:"sdrt"},dzFmt(n*ls));
    }
    for(n=Math.ceil(y0/ls-1e-9);n*ls<=y1;n++){
      y=toS(0,n*ls)[1];if(y<tw+2)continue;
      el(gRul,"line",{x1:tw-6,y1:y,x2:tw,y2:y,stroke:"#6b7690","stroke-width":1});
      s=el(gRul,"text",{x:tw-8,y:y-2,"font-size":10,fill:"#4a5470",class:"sdrt",transform:"rotate(-90 "+(tw-8)+" "+(y-2)+")"},dzFmt(n*ls));
    }
    el(gRul,"text",{x:3,y:tw-5,"font-size":9.5,"font-weight":700,fill:OBC},dzUnit());
    lab=opts.grid?"cada cuadro = "+dzFmt(st)+" "+dzUnit():"";
    if(lab){
      el(gHud,"rect",{x:tw+6,y:view.h-26,width:lab.length*6.3+14,height:20,rx:10,fill:"#fff","fill-opacity":.88,stroke:"#c9d0e2"});
      el(gHud,"text",{x:tw+13,y:view.h-12,"font-size":11.5,fill:"#2b3350",class:"sdrt"},lab);
    }
    if(hud){
      el(gHud,"rect",{x:tw+6,y:tw+6,width:hud.length*6.6+16,height:22,rx:11,fill:"#1b2a63","fill-opacity":.92});
      el(gHud,"text",{x:tw+14,y:tw+21,"font-size":12.5,"font-weight":700,fill:"#fff",class:"sdrt"},hud);
    }
  }

  /* ---------- gestos ---------- */
  function ptrCount(){return Object.keys(ptrs).length}
  function cancelDrag(){
    if(drag&&(drag.k==="move"||drag.k==="handle")&&drag.orig&&W.formas[drag.i])W.formas[drag.i]=drag.orig;
    drag=null;mag=null;guides=[];hud="";lupaDHide();render();
  }
  function startPinch(){
    var ids=Object.keys(ptrs),p=ptrs[ids[0]],q=ptrs[ids[1]];
    pinch={d0:Math.max(10,Math.hypot(p.x-q.x,p.y-q.y)),mx:(p.x+q.x)/2,my:(p.y+q.y)/2,k0:view.k,w0:toW((p.x+q.x)/2,(p.y+q.y)/2)};
    lupaDHide();
  }
  function doPinch(){
    var ids=Object.keys(ptrs),p=ptrs[ids[0]],q=ptrs[ids[1]];
    if(!p||!q)return;
    var d=Math.hypot(p.x-q.x,p.y-q.y),mx=(p.x+q.x)/2,my=(p.y+q.y)/2,r=svg.getBoundingClientRect(),k1=clamp(pinch.k0*d/pinch.d0,.02,80);
    view.k=k1;
    view.cx=pinch.w0.x-(mx-r.left-r.width/2)/k1;view.cy=pinch.w0.y-(my-r.top-r.height/2)/k1;
    render();
  }
  function selectTool(t){
    if(poly&&poly.pts.length>=2&&t!=="poli")finishPoly(false);
    poly=null;txtPend=null;drag=null;mag=null;guides=[];hud="";
    tool=t;if(t!=="mover"){sel=-1;vsel=-1}
    buildTools();panel();render();
  }
  function onDown(e){
    if(ptrs[e.pointerId])return;
    try{svg.setPointerCapture(e.pointerId)}catch(_){}
    ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
    var n=ptrCount();
    if(n===2){cancelDrag();startPinch();return}
    if(n>2)return;
    var w=toW(e.clientX,e.clientY),hh,i,p;
    if(tool==="mover"){
      hh=sel>=0?handleAt(w.x,w.y):null;
      if(hh){
        drag={k:"handle",i:sel,h:hh,orig:sdClone(W.formas[sel]),sx:e.clientX,sy:e.clientY,moved:false};
        if(hh.mid){
          var f=W.formas[sel],q=f.p[(hh.v+1)%f.p.length];
          f.p.splice(hh.v+1,0,[simR4((f.p[hh.v][0]+q[0])/2),simR4((f.p[hh.v][1]+q[1])/2)]);
          drag.h={id:"v"+(hh.v+1),v:hh.v+1};drag.orig=sdClone(f);vsel=hh.v+1;
        }else if(hh.v!=null)vsel=hh.v;
        panel();render();return;
      }
      i=hitShape(w.x,w.y);
      if(i>=0){
        if(sel!==i){sel=i;vsel=-1}
        drag={k:"move",i:i,orig:sdClone(W.formas[i]),w0:w,sx:e.clientX,sy:e.clientY,moved:false};
        panel();render();return;
      }
      sel=-1;vsel=-1;panel();
      drag={k:"pan",sx:e.clientX,sy:e.clientY,cx:view.cx,cy:view.cy,moved:false};render();return;
    }
    if(tool==="poli"||tool==="texto"){drag={k:tool==="poli"?"polytap":"texttap",sx:e.clientX,sy:e.clientY,cx:view.cx,cy:view.cy,moved:false,w:w};return}
    p=snapAt(w.x,w.y);
    drag={k:"new",t:tool,a:p,b:p,pts:[tool==="lapiz"?w:p],sx:e.clientX,sy:e.clientY,moved:false};
    lupaDShow(e,p,view.k,svg.getBoundingClientRect());
    render();
  }
  function onMove(e){
    if(!ptrs[e.pointerId])return;
    ptrs[e.pointerId].x=e.clientX;ptrs[e.pointerId].y=e.clientY;
    if(pinch){doPinch();return}
    if(!drag)return;
    var w=toW(e.clientX,e.clientY),mv=Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy),p,f,r,dxW,dyW,sn,rect=svg.getBoundingClientRect();
    if(drag.k==="pan"||drag.k==="polytap"||drag.k==="texttap"){
      if(mv>5||drag.moved){
        drag.moved=true;
        view.cx=drag.cx-(e.clientX-drag.sx)/view.k;view.cy=drag.cy-(e.clientY-drag.sy)/view.k;render();
      }
      return;
    }
    if(drag.k==="move"){
      if(mv<4&&!drag.moved)return;
      drag.moved=true;
      f=sdClone(drag.orig);
      dxW=w.x-drag.w0.x;dyW=w.y-drag.w0.y;
      sn=snapMove(f,dxW,dyW,{i:drag.i});
      sdMoveShape(f,sn.dx/A(),sn.dy/F());
      W.formas[drag.i]=f;
      hud="X "+dzFmt(sn.dx+shPts(drag.orig,null,-1)[0][0])+" · Y "+dzFmt(sn.dy+shPts(drag.orig,null,-1)[0][1])+" "+dzUnit();
      lupaDShow(e,{x:w.x,y:w.y},view.k,rect);
      render();return;
    }
    if(drag.k==="handle"){
      if(mv<3&&!drag.moved)return;
      drag.moved=true;
      p=snapAt(w.x,w.y,{i:drag.i,v:drag.h.v});
      f=sdClone(drag.orig);applyHandle(f,drag.h,p);W.formas[drag.i]=f;
      r=sdBBox(f);
      hud=r?dzFmt((r.x2-r.x1)*A())+" × "+dzFmt((r.y2-r.y1)*F())+" "+dzUnit():"X "+dzFmt(p.x)+" · Y "+dzFmt(p.y)+" "+dzUnit();
      lupaDShow(e,p,view.k,rect);
      render();return;
    }
    if(drag.k==="new"){
      drag.moved=true;
      if(drag.t==="lapiz"){
        var last=drag.pts[drag.pts.length-1];
        if(Math.hypot(w.x-last.x,w.y-last.y)>=3/view.k)drag.pts.push({x:w.x,y:w.y});
        drag.b={x:w.x,y:w.y};mag=null;
        hud="";lupaDShow(e,w,view.k,rect);
      }else{
        p=snapAt(w.x,w.y);drag.b=p;
        if(drag.t==="circ")hud="Radio "+dzFmt(Math.hypot(p.x-drag.a.x,p.y-drag.a.y))+" "+dzUnit();
        else if(drag.t==="linea")hud="Largo "+dzFmt(Math.hypot(p.x-drag.a.x,p.y-drag.a.y))+" "+dzUnit();
        else hud=dzFmt(Math.abs(p.x-drag.a.x))+" × "+dzFmt(Math.abs(p.y-drag.a.y))+" "+dzUnit();
        lupaDShow(e,p,view.k,rect);
      }
      render();
    }
  }
  function onUp(e){
    if(!ptrs[e.pointerId])return;
    delete ptrs[e.pointerId];
    if(pinch){if(ptrCount()<2)pinch=null;return}
    lupaDHide();
    if(!drag)return;
    var d=drag;drag=null;mag=null;guides=[];hud="";
    if(d.k==="pan"){render();return}
    if(d.k==="polytap"){
      if(d.moved){render();return}
      polyAdd(d.w);return;
    }
    if(d.k==="texttap"){
      if(d.moved){render();return}
      var p=snapAt(d.w.x,d.w.y);
      txtPend={x:p.x,y:p.y};panel();render();return;
    }
    if(d.k==="move"||d.k==="handle"){
      if(d.moved)pushH();
      panel();render();return;
    }
    if(d.k==="new")finishNew(d);
  }
  function finishNew(d){
    var a=d.a,b=d.b,tol=4/view.k,f=null,pts,i,r,sp;
    if(d.t==="rect"||d.t==="elip"){
      if(Math.abs(b.x-a.x)<tol||Math.abs(b.y-a.y)<tol){render();return}
      var bb={x1:nx(a.x),y1:ny(a.y),x2:nx(b.x),y2:ny(b.y)};
      f=d.t==="rect"?{t:"rect",x1:0,y1:0,x2:0,y2:0}:{t:"elipse",cx:0,cy:0,rx:.1,ry:.1};
      sdSetBBox(f,bb);
    }else if(d.t==="circ"){
      r=Math.hypot(b.x-a.x,b.y-a.y);
      if(r<tol){render();return}
      f={t:"elipse",cx:nx(a.x),cy:ny(a.y),rx:r/A(),ry:r/F()};
    }else if(d.t==="linea"){
      if(Math.hypot(b.x-a.x,b.y-a.y)<tol){render();return}
      f={t:"linea",x1:nx(a.x),y1:ny(a.y),x2:nx(b.x),y2:ny(b.y)};
    }else if(d.t==="lapiz"){
      pts=sdSimplify(d.pts,2.2/view.k);
      if(pts.length<2||Math.hypot(pts[pts.length-1].x-pts[0].x,pts[pts.length-1].y-pts[0].y)<tol&&pts.length<3){render();return}
      var cl=pts.length>=4&&Math.hypot(pts[pts.length-1].x-pts[0].x,pts[pts.length-1].y-pts[0].y)<12/view.k;
      if(cl)pts.pop();
      f={t:"poli",p:pts.map(function(q){return[nx(q.x),ny(q.y)]})};
      if(cl)f.c=1;
    }
    if(!f){render();return}
    sdRound(f);
    W.formas.push(f);sel=W.formas.length-1;vsel=-1;tool="mover";
    pushH();buildTools();panel();render();
  }
  function polyAdd(w){
    var p=snapAt(w.x,w.y);
    if(!poly)poly={pts:[]};
    if(poly.pts.length>=3&&Math.hypot(p.x-poly.pts[0].x,p.y-poly.pts[0].y)<14/view.k){finishPoly(true);return}
    if(poly.pts.length>=SIM_PTS){sdSay("Son muchos puntos; termina esta línea.",true);return}
    poly.pts.push({x:p.x,y:p.y});poly.cur=null;
    panel();render();
  }
  function finishPoly(closed){
    if(!poly||poly.pts.length<2){poly=null;panel();render();return}
    var f={t:"poli",p:poly.pts.map(function(q){return[nx(q.x),ny(q.y)]})};
    if(closed&&f.p.length>=3)f.c=1;
    sdRound(f);W.formas.push(f);sel=W.formas.length-1;vsel=-1;poly=null;tool="mover";
    pushH();buildTools();panel();render();
  }

  /* ---------- la barra de herramientas y los ajustes de abajo ---------- */
  function buildTools(){
    if(!toolEl)return;
    toolEl.textContent="";
    SD_TOOLS.forEach(function(t){
      var b=h("button",{type:"button",class:"sdtool"+(tool===t[0]?" on":""),"aria-label":t[1],"aria-pressed":tool===t[0]?"true":"false"});
      b.appendChild(sdIcon(t[0]));b.appendChild(h("span",{text:t[1]}));
      b.addEventListener("click",function(){selectTool(t[0])});
      toolEl.appendChild(b);
    });
  }
  function chip(txt,on,fn,label){
    var b=h("button",{type:"button",class:"sdchip"+(on?" on":""),text:txt,"aria-pressed":on?"true":"false"});
    if(label)b.setAttribute("aria-label",label);
    b.addEventListener("click",fn);return b;
  }
  function buildOpts(){
    optEl.textContent="";
    optEl.appendChild(chip("Rejilla",opts.grid,function(){opts.grid=opts.grid?0:1;sdOptsSave();buildOpts();render()},"Mostrar la cuadrícula gris"));
    optEl.appendChild(chip("Pegar",opts.snap,function(){opts.snap=opts.snap?0:1;sdOptsSave();buildOpts()},"Pegar lo que dibujas a la cuadrícula"));
    optEl.appendChild(chip("Imán",opts.mag,function(){opts.mag=opts.mag?0:1;sdOptsSave();buildOpts()},"Imán: se pega a esquinas, centros y puntos medios"));
    optEl.appendChild(chip("Lupa",lupaOn(),function(){lupaSet(!lupaOn());buildOpts()},"Lupa sobre el dedo al arrastrar"));
    var sl=h("select",{class:"sdsel","aria-label":"Tamaño de cada cuadro"}),l=stepList(),i;
    sl.appendChild(h("option",{value:"auto",text:"Cuadro: auto"}));
    for(i=0;i<l.length;i++)sl.appendChild(h("option",{value:String(l[i]),text:"Cuadro: "+dzFmt(l[i])+" "+dzUnit()}));
    sl.value=(typeof opts.step==="number"&&l.some(function(v){return Math.abs(v-opts.step)<1e-6}))?String(l.filter(function(v){return Math.abs(v-opts.step)<1e-6})[0]):"auto";
    sl.addEventListener("change",function(){opts.step=sl.value==="auto"?"auto":Number(sl.value);sdOptsSave();render()});
    optEl.appendChild(sl);
    optEl.appendChild(chip(dzUnit(),0,function(){
      dzUnitNext();
      if(typeof opts.step==="number")opts.step="auto";
      sdOptsSave();showTab(tab,true);
    },"Cambiar la unidad: milímetros, centímetros o pulgadas"));
  }
  function flag(txt,on,fn){var b=h("button",{type:"button",class:"sdchip"+(on?" on":""),text:txt,"aria-pressed":on?"true":"false"});b.addEventListener("click",fn);return b}
  function edit(fn){
    var f=W.formas[sel];if(!f)return;
    fn(f);sdRound(f);pushH();panel();render();
  }
  function bound(lab,get,set){
    return sdField(lab+" ("+dzUnit()+")",sdNumF(get(),function(v){edit(function(){set(v)})},lab));
  }
  function panel(){
    if(!panEl)return;
    panEl.textContent="";
    var f=sel>=0?W.formas[sel]:null,row,grid,a=A(),b=F();
    if(poly){
      panEl.appendChild(h("p",{class:"sdhint",text:poly.pts.length<2?"Toca el plano para poner los puntos. Toca el primero para cerrar la figura.":poly.pts.length+" puntos. Sigue tocando, o termina."}));
      row=h("div",{class:"sdrow"});
      row.appendChild(mkBtn("Listo","on",function(){finishPoly(false)}));
      row.appendChild(mkBtn("Cerrar figura","",function(){finishPoly(true)}));
      row.appendChild(mkBtn("Quitar último","",function(){poly.pts.pop();if(!poly.pts.length)poly=null;panel();render()}));
      row.appendChild(mkBtn("Cancelar","",function(){poly=null;panel();render()}));
      panEl.appendChild(row);return;
    }
    if(txtPend){
      var ti=h("input",{type:"text",class:"sdtxt",maxlength:"24",placeholder:"Texto (ej. A, Gas, ★)","aria-label":"Texto"});
      var sz=h("select",{class:"sdsel","aria-label":"Tamaño del texto"});
      [["Chico",.12],["Mediano",.2],["Grande",.32]].forEach(function(o){sz.appendChild(h("option",{value:String(o[1]),text:o[0]}))});sz.value="0.2";
      panEl.appendChild(h("p",{class:"sdhint",text:"Escribe el texto y toca Poner."}));
      panEl.appendChild(h("div",{class:"sdrow"},[ti,sz]));
      function put(){
        var s=ti.value.trim();if(!s){ti.focus();return}
        var g={t:"texto",x:nx(txtPend.x),y:ny(txtPend.y),s:s.slice(0,24),tam:Number(sz.value)||.2};
        sdRound(g);W.formas.push(g);sel=W.formas.length-1;txtPend=null;tool="mover";pushH();buildTools();panel();render();
      }
      ti.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();put()}});
      panEl.appendChild(h("div",{class:"sdrow"},[mkBtn("Poner","on",put),mkBtn("Cancelar","",function(){txtPend=null;panel();render()})]));
      setTimeout(function(){try{ti.focus()}catch(_){}},30);
      return;
    }
    if(f){
      panEl.appendChild(h("div",{class:"sdph"},[h("b",{text:sdShapeName(f)}),
        mkBtn("Duplicar","mini",function(){var c=sdClone(f);sdMoveShape(c,.04,.04);W.formas.push(c);sel=W.formas.length-1;vsel=-1;pushH();panel();render()}),
        mkBtn("Borrar","mini red",function(){W.formas.splice(sel,1);sel=-1;vsel=-1;pushH();panel();render()})]));
      row=h("div",{class:"sdrow"});
      if(f.t!=="texto"&&f.t!=="linea")row.appendChild(flag("Relleno",!!f.f&&(f.t!=="poli"||!!f.c),function(){
        if(f.t==="poli"&&!f.c){sdSay("Primero cierra la figura.",true);return}
        edit(function(g){if(g.f)delete g.f;else g.f=1});
      }));
      if(f.t!=="texto")row.appendChild(flag("Raya",!!f.d,function(){edit(function(g){if(g.d)delete g.d;else g.d=1})}));
      if(f.t==="poli")row.appendChild(flag("Cerrada",!!f.c,function(){edit(function(g){if(g.c){delete g.c;delete g.f}else if(g.p.length>=3)g.c=1;else sdSay("Faltan puntos para cerrarla.",true)})}));
      if(f.t==="rect")row.appendChild(flag("Esquinas redondas",f.r>0,function(){edit(function(g){if(g.r>0)delete g.r;else g.r=.12})}));
      if(row.childNodes.length)panEl.appendChild(row);
      grid=h("div",{class:"rgrid"});
      if(f.t==="rect"){
        grid.appendChild(bound("X",function(){return wx(f.x1)},function(v){var w0=f.x2-f.x1;f.x1=nx(v);f.x2=f.x1+w0}));
        grid.appendChild(bound("Y",function(){return wy(f.y1)},function(v){var h0=f.y2-f.y1;f.y1=ny(v);f.y2=f.y1+h0}));
        grid.appendChild(bound("Ancho",function(){return(f.x2-f.x1)*a},function(v){f.x2=f.x1+Math.max(.003,v/a)}));
        grid.appendChild(bound("Alto",function(){return(f.y2-f.y1)*b},function(v){f.y2=f.y1+Math.max(.003,v/b)}));
      }else if(f.t==="elipse"){
        grid.appendChild(bound("Centro X",function(){return wx(f.cx)},function(v){f.cx=nx(v)}));
        grid.appendChild(bound("Centro Y",function(){return wy(f.cy)},function(v){f.cy=ny(v)}));
        grid.appendChild(bound("Ancho",function(){return f.rx*2*a},function(v){f.rx=Math.max(.003,v/a/2)}));
        grid.appendChild(bound("Alto",function(){return f.ry*2*b},function(v){f.ry=Math.max(.003,v/b/2)}));
      }else if(f.t==="linea"){
        grid.appendChild(bound("X1",function(){return wx(f.x1)},function(v){f.x1=nx(v)}));
        grid.appendChild(bound("Y1",function(){return wy(f.y1)},function(v){f.y1=ny(v)}));
        grid.appendChild(bound("X2",function(){return wx(f.x2)},function(v){f.x2=nx(v)}));
        grid.appendChild(bound("Y2",function(){return wy(f.y2)},function(v){f.y2=ny(v)}));
      }else if(f.t==="poli"){
        var vi=(vsel>=0&&vsel<f.p.length)?vsel:-1;
        if(vi>=0){
          grid.appendChild(bound("Punto "+(vi+1)+" X",function(){return wx(f.p[vi][0])},function(v){f.p[vi][0]=nx(v)}));
          grid.appendChild(bound("Punto "+(vi+1)+" Y",function(){return wy(f.p[vi][1])},function(v){f.p[vi][1]=ny(v)}));
        }
      }else if(f.t==="texto"){
        var ti2=h("input",{type:"text",class:"num",maxlength:"24","aria-label":"Texto"});ti2.value=f.s;
        ti2.addEventListener("change",function(){var s=ti2.value.trim().slice(0,24);if(s)edit(function(g){g.s=s});else ti2.value=f.s});
        grid.appendChild(h("label",{class:"rf"},[h("span",{text:"Texto"}),ti2]));
        grid.appendChild(bound("X",function(){return wx(f.x)},function(v){f.x=nx(v)}));
        grid.appendChild(bound("Y",function(){return wy(f.y)},function(v){f.y=ny(v)}));
        var sq=h("select",{class:"num","aria-label":"Tamaño del texto"});
        [["Chico",.12],["Mediano",.2],["Grande",.32]].forEach(function(o){sq.appendChild(h("option",{value:String(o[1]),text:o[0]}))});
        var near=[.12,.2,.32].reduce(function(p,q){return Math.abs(q-f.tam)<Math.abs(p-f.tam)?q:p});sq.value=String(near);
        sq.addEventListener("change",function(){edit(function(g){g.tam=Number(sq.value)})});
        grid.appendChild(h("label",{class:"rf"},[h("span",{text:"Tamaño"}),sq]));
      }
      if(grid.childNodes.length)panEl.appendChild(grid);
      if(f.t==="poli"){
        var r2=h("div",{class:"sdrow"});
        r2.appendChild(h("small",{class:"fine",text:f.p.length+" puntos. Toca uno para elegirlo; arrastra los círculos chicos de en medio para agregar más."}));
        if(vsel>=0&&f.p.length>2)r2.appendChild(mkBtn("Quitar punto","mini",function(){edit(function(g){g.p.splice(vsel,1);vsel=-1;if(g.p.length<3){delete g.c;delete g.f}})}));
        panEl.appendChild(r2);
      }
      return;
    }
    var hints={mover:"Toca una figura para elegirla y arrástrala. Arrastra en vacío para mover la hoja; con dos dedos haces zoom.",
      rect:"Arrastra en la hoja de una esquina a la opuesta.",circ:"Arrastra desde el centro hacia afuera.",elip:"Arrastra de una esquina a la opuesta: el óvalo queda adentro.",
      linea:"Arrastra de un punto a otro.",poli:"Toca para poner cada punto. Toca el primero para cerrar.",lapiz:"Dibuja con el dedo; al soltar se acomoda en líneas rectas.",texto:"Toca donde va el texto."};
    panEl.appendChild(h("p",{class:"sdhint",text:hints[tool]}));
    panEl.appendChild(h("div",{class:"rgrid"},[
      sdField("Ancho de la pieza ("+dzUnit()+")",sdNumF(W.ancho*1000,function(v){W.ancho=simR4(clamp(v/1000,.02,12));pushH();fit();panel();render()},"Ancho de la pieza")),
      sdField("Fondo de la pieza ("+dzUnit()+")",sdNumF(W.fondo*1000,function(v){W.fondo=simR4(clamp(v/1000,.02,12));pushH();fit();panel();render()},"Fondo de la pieza"))
    ]));
    if(tool==="mover"&&!W.formas.length)panEl.appendChild(h("p",{class:"fine",text:"Este símbolo todavía no tiene dibujo: solo se verá su contorno. Escoge una herramienta de arriba."}));
    if(tool==="mover"&&W.formas.length)panEl.appendChild(h("div",{class:"sdrow"},[mkBtn("Quitar todo el dibujo","mini",function(){
      W.formas=[];sel=-1;pushH();panel();render();
    })]));
  }

  /* ---------- la hoja de dibujo ---------- */
  function buildDib(){
    var wrap=h("div",{class:"sdtabc"}),zb;
    toolEl=h("div",{class:"sdtools",role:"toolbar","aria-label":"Herramientas"});
    cv=h("div",{class:"sdcv"});
    svg=document.createElementNS(NS,"svg");svg.setAttribute("class","sdc");svg.setAttribute("aria-label","Hoja de dibujo del símbolo");svg.setAttribute("role","img");
    gV=el(svg,"g",{});gW=el(gV,"g",{id:"sdWorld"});gRul=el(svg,"g",{});gHud=el(svg,"g",{});
    cv.appendChild(svg);
    zb=h("div",{class:"sdzoom"});
    zb.appendChild(mkBtn("＋","sq",function(){zoomAt(1.4)},"Acercar"));
    zb.appendChild(mkBtn("−","sq",function(){zoomAt(1/1.4)},"Alejar"));
    zb.appendChild(mkBtn("⤢","sq",function(){fit();render()},"Ajustar a la pantalla"));
    cv.appendChild(zb);
    optEl=h("div",{class:"sdopts"});panEl=h("div",{class:"sdpan"});
    wrap.appendChild(toolEl);wrap.appendChild(cv);wrap.appendChild(optEl);wrap.appendChild(panEl);
    mainEl.appendChild(wrap);
    svg.addEventListener("pointerdown",onDown);svg.addEventListener("pointermove",onMove);
    svg.addEventListener("pointerup",onUp);
    svg.addEventListener("pointercancel",function(e){delete ptrs[e.pointerId];if(pinch&&ptrCount()<2)pinch=null;cancelDrag()});
    svg.addEventListener("wheel",function(e){e.preventDefault();zoomAt(e.deltaY<0?1.15:1/1.15,e.clientX,e.clientY)},{passive:false});
    svg.addEventListener("contextmenu",function(e){e.preventDefault()});
    buildTools();buildOpts();panel();
    if(window.ResizeObserver){
      ro=new ResizeObserver(function(){var w0=view.w,h0=view.h;sizeCv();if(!fitted||Math.abs(w0-view.w)>1||Math.abs(h0-view.h)>1){if(!fitted){fit();fitted=true}render()}});
      ro.observe(cv);
    }
    sizeCv();
    if(!fitted||view.w<10){fit();fitted=true}
    flush();
    requestAnimationFrame(function(){if(svg){sizeCv();render()}});
  }

  /* ---------- Medidas ---------- */
  function buildMed(){
    var box=h("div",{class:"sdform"}),pv=h("div",{class:"sdprev"}),cats=simCats(),dl=h("datalist",{id:"sdcats"});
    function prev(){
      pv.textContent="";
      var d=simClean(sdClone(W));if(!d)return;
      pv.appendChild(simThumbSvg(d));
      pv.appendChild(h("p",{text:"Así se ve en el plano al ponerlo: "+sdSizeTxt(d)+(d.alto?" × "+dzFmt(d.alto*1000)+" de alto":"")+". El dibujo se estira si le cambias el tamaño."}));
    }
    cats.forEach(function(c){dl.appendChild(h("option",{value:c}))});
    var cin=h("input",{type:"text",list:"sdcats",maxlength:"30",placeholder:"Ej. Cocina, Muebles, Eléctrico","aria-label":"Colección",class:"num"});cin.value=W.categoria||"";
    cin.addEventListener("change",function(){W.categoria=cin.value.trim().slice(0,30);pushH()});
    box.appendChild(pv);prev();
    box.appendChild(h("div",{class:"rgrid"},[
      sdField("Nombre",(function(){var i=h("input",{type:"text",maxlength:"40",class:"num","aria-label":"Nombre"});i.value=W.nombre;i.addEventListener("change",function(){var v=i.value.trim();if(v){W.nombre=v.slice(0,40);nameIn.value=W.nombre;pushH();prev()}else i.value=W.nombre});return i})()),
      h("label",{class:"rf"},[h("span",{text:"Colección"}),cin,dl]),
      sdField("Ancho ("+dzUnit()+")",sdNumF(W.ancho*1000,function(v){W.ancho=simR4(clamp(v/1000,.02,12));pushH();showTab("med",true)},"Ancho")),
      sdField("Fondo ("+dzUnit()+")",sdNumF(W.fondo*1000,function(v){W.fondo=simR4(clamp(v/1000,.02,12));pushH();showTab("med",true)},"Fondo")),
      sdField("Alto ("+dzUnit()+") opcional",sdNumF(W.alto?W.alto*1000:0,function(v){if(v>0)W.alto=simR4(clamp(v/1000,.005,6));else delete W.alto;pushH();showTab("med",true)},"Alto"))
    ]));
    box.appendChild(h("p",{class:"fine",text:"Ancho: de izquierda a derecha. Fondo: de arriba a abajo (el frente del mueble es el lado de abajo). El alto sirve para el despiece y las listas."}));
    var bs=h("select",{class:"num","aria-label":"Contorno"});
    [["rect","Rectángulo"],["oval","Óvalo"],["none","Sin contorno (solo el dibujo)"]].forEach(function(o){bs.appendChild(h("option",{value:o[0],text:o[1]}))});
    bs.value=W.base;bs.addEventListener("change",function(){W.base=bs.value;pushH();prev()});
    box.appendChild(h("div",{class:"rgrid"},[h("label",{class:"rf"},[h("span",{text:"Contorno"}),bs])]));
    var rt=h("input",{type:"checkbox","aria-label":"Escribir el nombre sobre la pieza en el plano"});rt.checked=W.rotulo!==0;
    rt.addEventListener("change",function(){if(rt.checked)delete W.rotulo;else W.rotulo=0;pushH()});
    box.appendChild(h("label",{class:"cpck"},[rt,"Escribir el nombre sobre la pieza en el plano (si no tiene texto propio)"]));
    var acts=h("div",{class:"sdrow end"});
    acts.appendChild(mkBtn("Guardar y poner en el plano","on",function(){var d=save(true);if(d)sdPlace(d.id)}));
    acts.appendChild(mkBtn("Exportar este símbolo","",function(){
      var raw=sdClone(W);raw.nombre=nameIn.value.trim()||raw.nombre;var d=simClean(raw);
      if(d)sdOutSheet("Exportar «"+d.nombre+"»",simJsonOne(d),simFileName(d.nombre,".json"),"Un solo símbolo, listo para importarlo en otro teléfono o pasárselo a alguien.");
    }));
    box.appendChild(acts);
    mainEl.appendChild(box);
  }

  /* ---------- pestañas ---------- */
  function showTab(t,keep){
    if(ro){try{ro.disconnect()}catch(_){}ro=null}
    lupaDHide();
    tab=t;SDTAB=t;
    mainEl.textContent="";svg=null;toolEl=null;optEl=null;panEl=null;cv=null;
    tabsEl.textContent="";
    [["dib","Dibujo"],["med","Medidas"],["dz","Despiece"]].forEach(function(p){
      var b=h("button",{type:"button",class:"sdtab"+(tab===p[0]?" on":""),text:p[1]+((p[0]==="dz"&&W.despiece)?" ●":"")});
      b.addEventListener("click",function(){if(tab!==p[0])showTab(p[0])});
      tabsEl.appendChild(b);
    });
    if(t==="dib")buildDib();
    else if(t==="med")buildMed();
    else dzEditor(mainEl,{get:function(){return W},onEdit:function(){pushH()},refreshTab:function(){showTab("dz",true)},setFormas:function(list){W.formas=list;if(list&&list.nt)W.base="none";sel=-1;vsel=-1;pushH()},isNew:isNew});
    syncBtns();
  }

  /* ---------- armar la pantalla ---------- */
  undoB=mkBtn("↶","sq",function(){if(hx>0)restore(hx-1)},"Deshacer");
  redoB=mkBtn("↷","sq",function(){if(hx<hist.length-1)restore(hx+1)},"Rehacer");
  saveB=mkBtn("Guardar","on",function(){save()});
  nameIn.value=W.nombre;
  nameIn.addEventListener("change",function(){var v=nameIn.value.trim();if(v){W.nombre=v.slice(0,40);pushH()}else nameIn.value=W.nombre});
  nameIn.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();nameIn.blur()}});
  root.appendChild(sdHead("",{back:leave,titleNode:nameIn,right:[undoB,redoB,saveB]}));
  root.appendChild(barEl);root.appendChild(tabsEl);root.appendChild(mainEl);
  keyF=function(e){
    var tg=e.target&&e.target.tagName;
    if(tg==="INPUT"||tg==="TEXTAREA"||tg==="SELECT"||tab!=="dib")return;
    var mod=e.ctrlKey||e.metaKey;
    if(mod&&e.key.toLowerCase()==="z"){e.preventDefault();if(e.shiftKey){if(hx<hist.length-1)restore(hx+1)}else if(hx>0)restore(hx-1);return}
    if((e.key==="Delete"||e.key==="Backspace")&&sel>=0){e.preventDefault();W.formas.splice(sel,1);sel=-1;vsel=-1;pushH();panel();render();return}
    if(e.key==="Escape"){if(poly||txtPend){poly=null;txtPend=null;panel();render()}else if(tool!=="mover")selectTool("mover");else{sel=-1;panel();render()}}
  };
  document.addEventListener("keydown",keyF);
  SDX={get:function(){return W},state:function(){return{tab:tab,tool:tool,sel:sel,vsel:vsel,dirty:dirty,hx:hx,n:hist.length,view:{cx:view.cx,cy:view.cy,k:view.k,w:view.w,h:view.h},step:gridStep(),poly:poly?poly.pts.length:-1,txt:!!txtPend}},
    tool:selectTool,flush:flush,save:save,fit:function(){fit();flush()},restore:restore,undo:function(){if(hx>0)restore(hx-1)},redo:function(){if(hx<hist.length-1)restore(hx+1)},
    toW:function(x,y){return toW(x,y)},toS:toS,tab:function(t){showTab(t)},leave:leave,
    down:function(x,y,id,type){onDown({pointerId:id||1,clientX:x,clientY:y,pointerType:type||"mouse",button:0})},
    move:function(x,y,id,type){onMove({pointerId:id||1,clientX:x,clientY:y,pointerType:type||"mouse"})},
    up:function(x,y,id,type){onUp({pointerId:id||1,clientX:x,clientY:y,pointerType:type||"mouse"})},
    pushH:pushH,panel:panel,setSel:function(i){sel=i;vsel=-1;panel();render()},grid:gridStep,flag:function(){return{mag:mag,guides:guides.length}}};
  showTab(tab);
  return function(){
    document.removeEventListener("keydown",keyF);
    if(ro){try{ro.disconnect()}catch(_){}ro=null}
    if(rafId){cancelAnimationFrame(rafId);rafId=0}
    lupaDHide();SDX=null;
  };
}
