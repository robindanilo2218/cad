/* ---------- «Ambientes»: ver y completar cuarto por cuarto (planta, 3D, paredes, piso, cielo y block) ---------- */
var AMB={id:null,tab:"planta",rot:0,paint:null};
var AMB_TABS=[["planta","Planta"],["3d","3D"],["paredes","Paredes"],["piso","Piso"],["cielo","Cielo"],["block","Block"],["techo","Techo"]];
var AMB_LADO={arriba:"de arriba",abajo:"de abajo",izquierda:"de la izquierda",derecha:"de la derecha",diagonal:"en diagonal"};
var AMB_CARA={arriba:"arriba",abajo:"abajo",izquierda:"la izquierda",derecha:"la derecha"};

function ambList(){return rmInfos().filter(function(q){return q.ok&&!q.dup})}
function ambInf(){var L=ambList(),i;for(i=0;i<L.length;i++)if(L[i].r.id===AMB.id)return L[i];return L[0]||null}
function ambRoom(id){var r=null;rooms().forEach(function(x){if(x.id===id)r=x});return r}
/* el rectángulo por dentro (px y metros) si el cuarto es de cuatro paredes derechas; si no, null */
function ambRect(inf){
  var p=inf.poly,i,a,b,bb;
  if(p.length!==4)return null;
  for(i=0;i<4;i++){a=p[i];b=p[(i+1)%4];if(Math.abs(a[0]-b[0])>2&&Math.abs(a[1]-b[1])>2)return null}
  bb=rmBB(p);
  return{x0:bb.x0,y0:bb.y0,x1:bb.x1,y1:bb.y1,W:(bb.x1-bb.x0)/S.ppm,H:(bb.y1-bb.y0)/S.ppm};
}
function ambSize(inf){
  var rc=ambRect(inf);
  return(rc?lenTextM(rc.W)+" × "+lenTextM(rc.H)+" · ":"")+rmA(inf.area)+" "+rmAU()+" · alto "+lenTextM(inf.ht);
}
function ambOpen(id,tab){
  var det=detAct();
  if(det){if(!detIr())return false;if(!id)id=det.r}      // desde una hoja de detalle se abre su cuarto, en su nivel
  var L=ambList(),n=0;
  if(!L.length){n=roomsAuto();L=ambList()}
  if(!L.length){toast("Todavía no hay un ambiente cerrado: ármalo aquí");armOpen();return false}
  if(id&&L.some(function(q){return q.r.id===id}))AMB.id=id;
  else if(!L.some(function(q){return q.r.id===AMB.id}))AMB.id=L[0].r.id;
  if(tab)AMB.tab=tab;
  alzLoad();closeMenu();var d=$("dlg");if(d){d._room=null;d.hidden=true}
  SDG.stack=[];sdGo(ambView);
  if(n)toast(n+(n===1?" ambiente detectado":" ambientes detectados")+" · ponle nombre arriba");
  return true;
}
/* directo a los modelos de baño del primer baño que haya */
function ambBanos(){
  var q=ambList().filter(function(x){return/ba[ñn]o|sanitario|wc|aseo/i.test(x.r.n||"")})[0];
  if(ambOpen(q&&q.r.id,"planta")&&q)distribOpen(q.r.id,"bano");
}
function ambView(root){
  function paint(){
    var inf=ambInf(),old=root.querySelector(".sdb"),y=old?old.scrollTop:0;
    if(!inf){sdClose();return}
    root.textContent="";
    AMB.id=inf.r.id;
    var nm=h("input",{class:"sdname",type:"text",value:inf.r.n||"Cuarto",maxlength:"30","aria-label":"Nombre del ambiente"});
    nm.addEventListener("change",function(){var r=ambRoom(inf.r.id);if(r){r.n=nm.value.trim().slice(0,30);commit();render();paint()}});
    nm.addEventListener("keydown",function(e){e.stopPropagation();if(e.key==="Enter"){e.preventDefault();nm.blur()}});
    root.appendChild(sdHead("",{titleNode:nm,right:[mkBtn("+ Ambiente","mini on",function(){armOpen({from:inf.r.id})},"Armar otro ambiente pegado a este")]}));
    var b=h("div",{class:"sdb ambb"}),chips=h("div",{class:"sdchips"});
    ambList().forEach(function(q){
      var c=h("button",{type:"button",class:"sdchip"+(q.r.id===inf.r.id?" on":"")+(q.r.zona?" z"+q.r.zona:""),text:q.r.n||"Cuarto"});
      c.addEventListener("click",function(){AMB.id=q.r.id;paint()});chips.appendChild(c);
    });
    b.appendChild(chips);
    var tsa=tsAviso(inf,paint);if(tsa)b.appendChild(tsa);      // el de al lado tiene techo a un agua: ¿seguirlo aquí?
    var mm=miniAmb(inf,paint);if(mm)b.appendChild(mm);
    b.appendChild(mkSeg("",AMB_TABS.map(function(t){return[t[0],t[1],"Ver "+t[1]]}),AMB.tab,function(v){AMB.tab=v;paint()},"ambtabs"));
    b.appendChild(h("p",{class:"sdi ambsz",text:ambSize(inf)}));
    if(AMB.tab!=="techo")ambZonaBar(b,inf,paint);
    var c=h("div",{class:"ambc"});b.appendChild(c);
    root.appendChild(b);
    ({planta:ambPlanta,"3d":amb3D,paredes:ambParedes,piso:obraPiso,cielo:obraCielo,block:obraBlock,techo:techoTab})[AMB.tab](c,inf,paint);
    b.scrollTop=y;
    var on=chips.querySelector(".on");if(on)chips.scrollLeft=on.offsetLeft-60;
  }
  AMB.paint=paint;paint();
  var sinEsc=ambEsc(),sinTec=ambTeclas(paint);
  return function(){AMB.paint=null;sinEsc();sinTec()};
}
/* Esc en el ordenador: cierra la hoja de opciones o vuelve atrás; si se está escribiendo, solo sale del campo */
function ambEsc(){
  function k(e){
    if(e.key!=="Escape"||e.defaultPrevented||!sdOpen)return;
    var t=e.target,tg=t&&t.tagName;
    e.preventDefault();
    if(tg==="INPUT"||tg==="TEXTAREA"){try{t.blur()}catch(_){}return}
    atSd();
  }
  document.addEventListener("keydown",k);
  return function(){document.removeEventListener("keydown",k)};
}
function ambSvg(x,y,w,hh,lab){
  var s=document.createElementNS(NS,"svg");
  s.setAttribute("class","ambsv");s.setAttribute("role","img");s.setAttribute("aria-label",lab);
  s.setAttribute("viewBox",[x,y,w,hh].map(f1).join(" "));
  return s;
}
/* hacia adentro del cuarto: la normal de una cara */
function ambNormIn(inf,fc){
  var dx=fc.x2-fc.x1,dy=fc.y2-fc.y1,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
  if(!rmIn(inf.poly,(fc.x1+fc.x2)/2+nx*4,(fc.y1+fc.y2)/2+ny*4)){nx=-nx;ny=-ny}
  return[nx,ny];
}

/* ---- planta: el plano de siempre, recortado al cuarto, con lo de afuera apagado y las medidas por dentro ---- */
function ambPlanta(c,inf,paint){
  var ppm=S.ppm,half=cotaHalf(),bb=rmBB(inf.cor),m=Math.max(half+.3*ppm,26),vx=bb.x0-m,vy=bb.y0-m,vw=bb.x1-bb.x0+2*m,vh=bb.y1-bb.y0+2*m;
  var sv=ambSvg(vx,vy,vw,vh,"Planta de "+(inf.r.n||"el cuarto")),g=el(sv,"g",{});
  drawPlan(g,false);
  var out=rmInset(inf.cor,-(half+3));
  el(sv,"path",{d:"M"+f1(vx)+" "+f1(vy)+"h"+f1(vw)+"v"+f1(vh)+"h"+f1(-vw)+"Z M"+out.map(function(p){return f1(p[0])+" "+f1(p[1])}).join("L")+"Z","fill-rule":"evenodd",fill:"#fffefb","fill-opacity":.8});
  var fs=12*vw/Math.max(280,c.clientWidth||340);
  inf.faces.forEach(function(fc){
    var n=ambNormIn(inf,fc),tx=(fc.x1+fc.x2)/2+n[0]*fs*.85,ty=(fc.y1+fc.y2)/2+n[1]*fs*.85,a=Math.atan2(fc.y2-fc.y1,fc.x2-fc.x1)*180/Math.PI;
    if(a>90.5||a<-89.5)a+=180;
    el(sv,"text",{x:f1(tx),y:f1(ty),"text-anchor":"middle","dominant-baseline":"central",transform:"rotate("+f1(a)+" "+f1(tx)+" "+f1(ty)+")",class:"ambm",style:"font-size:"+f1(fs)+"px;stroke-width:"+f1(fs*.3)+"px"},lenTextM(fc.len));
  });
  ambMueEdit(inf,sv,paint);
  var sel=ambSel(inf);
  if(sel)sv.classList.add("consel");
  c.appendChild(sv);
  if(sel)ambMuePanel(c,inf,sel,paint);
  var nm=(inf.r.n||"").toLowerCase(),dorm=/dorm|cuarto|habita|rec[aá]mara/.test(nm);
  c.appendChild(h("div",{class:"sdrow"},[
    mkBtn("+ Agregar muebles","mini on",function(){ambAddSheet(inf,paint)},"Poner muebles en este ambiente"),
    mkBtn("¿Qué cabe aquí?","mini",function(){var r=ambRoom(inf.r.id);sdClose();if(r)ambCentrar(inf);qcArm()},"Tocar un hueco del plano y ver qué muebles caben, ya a la medida"),
    mkBtn("+ Pared interna","mini",function(){ambParedSheet(inf,paint)},"Dividir el ambiente con una pared o un divisor"),
    mkBtn("Editar o mover","mini",function(){armOpen({edit:inf.r.id})},"Cambiar sus medidas, puertas y ventanas, o ponerlo arriba, abajo o a un lado de otro ambiente"),
    grDeCuarto(inf)||/grada|escalera/.test(nm)?mkBtn("Gradas y vano","mini on grabrir",function(){var q=grDeCuarto(inf);if(q)grOpen(q.id,q.i,q.dest);else toast("Ponle primero las gradas a este ambiente (+ Agregar muebles)")},"Escalones, vano que hay que dejar arriba y lo que se le suma al clóset"):null,
    endCuenta()?mkBtn("Enderezar paredes","mini on",function(){endBoton();paint()},"Hay paredes chuecas, desalineadas o de sobra: dejarlas derechas y en línea"):null,
    mkBtn("Modelos de baño","mini"+(/ba[ñn]o|sanitario|wc|aseo/.test(nm)?" on":""),function(){distribOpen(inf.r.id,"bano")},"Acomodar inodoro, lavamanos y ducha según dónde está la puerta"),
    mkBtn("Modelos de dormitorio","mini"+(dorm?" on":""),function(){distribOpen(inf.r.id,"dorm")},"Acomodar cama, closet y mesas según dónde está la puerta"),
    mkBtn("Hoja de detalle","mini",function(){var r=inf.r.id;sdClose();var nm=detCrear(r);if(nm)toast("Hoja «"+nm+"»: planta, paredes y materiales","Volver",detIr)},"Una hoja aparte de este cuarto, con sus paredes y materiales, que se actualiza sola"),
    mkBtn("Ver en el plano","mini",function(){var r=ambRoom(inf.r.id);sdClose();if(r)ambCentrar(inf)},"Cerrar y dejar el cuarto a la vista en el plano")
  ]));
  acPinta(inf,sv,c,paint);
  ambMueLista(c,inf,paint);
}
/* deja el cuarto en medio de la pantalla */
function ambCentrar(inf){
  try{
    var bb=rmBB(inf.cor),sc=$("stage")||$("wrap");
    setTool("select");render();
    if(typeof verCaja==="function")verCaja(bb.x0,bb.y0,bb.x1,bb.y1);
  }catch(_){}
}

/* ---- 3D: el cuarto en isométrica, con las paredes de atrás completas y las de adelante bajitas ---- */
function amb3D(c,inf){
  var sv=ambSvg(0,0,100,100,"Vista en 3D de "+(inf.r.n||"el cuarto"));
  ambIso(sv,inf,AMB.rot);
  c.appendChild(sv);
  c.appendChild(h("div",{class:"sdrow"},[
    mkBtn("↻ Girar","mini on",function(){AMB.rot=(AMB.rot+1)%4;AMB.paint()},"Girar la vista un cuarto de vuelta"),
    nivViews().length>1?mkBtn("Ver en torre","mini on ambtorre",function(){torreDesde(inf)},"Este ambiente con lo que tiene arriba y abajo, todos los pisos juntos en isométrica"):null,
    h("span",{class:"fine",text:"Las paredes de adelante se ven bajitas para no tapar."})
  ]));
}
function ambIso(sv,inf,rot){
  var ppm=S.ppm,half=cotaHalf(),bb=rmBB(inf.poly),cx=(bb.x0+bb.x1)/2,cy=(bb.y0+bb.y1)/2,H=inf.ht,K=.866,pts=[],poly=inf.poly,cor=inf.cor,n=poly.length,i,out=rmInset(poly,-2*half);
  function uv(px,py){var u=(px-cx)/ppm,v=(py-cy)/ppm,k,t;for(k=0;k<rot;k++){t=u;u=-v;v=t}return[u,v]}
  function uvN(x,y){var k,t;for(k=0;k<rot;k++){t=x;x=-y;y=t}return[x,y]}
  function P(u,v,z){var r=[(u-v)*K*100,((u+v)*.5-z)*100];pts.push(r);return r}
  function Q(p,z){var q=uv(p[0],p[1]);return P(q[0],q[1],z)}
  function quad(g,a,b,z0,z1,fill,stroke,extra){return alzPoly(g,[Q(a,z0),Q(b,z0),Q(b,z1),Q(a,z1)],fill,stroke||"#77808f",1,extra)}
  var g=el(sv,"g",{});
  alzPoly(g,poly.map(function(p){return Q(p,0)}),inf.r.zona==="c"?"#f5e7cb":(inf.r.zona==="p"?"#e8e2f5":"#efe9dc"),"#8a8f9f",1.2);
  obraLineas(inf).forEach(function(s){var a=Q([s[0],s[1]],0),b=Q([s[2],s[3]],0);el(g,"line",{x1:f1(a[0]),y1:f1(a[1]),x2:f1(b[0]),y2:f1(b[1]),stroke:"#c3b9a2","stroke-width":.8})});
  /* las paredes: cuál queda atrás (se ve entera) y cuál adelante */
  var walls=[];
  for(i=0;i<n;i++){
    var p1=poly[i],p2=poly[(i+1)%n],dx=p2[0]-p1[0],dy=p2[1]-p1[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
    if(rmIn(poly,(p1[0]+p2[0])/2+nx*4,(p1[1]+p2[1])/2+ny*4)){nx=-nx;ny=-ny}           // n apunta hacia afuera
    var nr=uvN(nx,ny),mid=uv((p1[0]+p2[0])/2,(p1[1]+p2[1])/2);
    walls.push({i:i,a:p1,b:p2,oa:out[i],ob:out[(i+1)%n],c1:cor[i],c2:cor[(i+1)%n],nx:nx,ny:ny,front:nr[0]+nr[1]>.05,depth:mid[0]+mid[1],side:Math.abs(nr[0])>Math.abs(nr[1]),ops:[]});
  }
  S.wins.forEach(function(v){
    var s=winSpan(v);if(!s)return;var mx=(s.x1+s.x2)/2,my=(s.y1+s.y2)/2;
    walls.some(function(w){if(distSeg(mx,my,w.c1[0],w.c1[1],w.c2[0],w.c2[1]).d>3.5)return false;w.ops.push({v:v,s:s});return true});
  });
  walls.sort(function(a,b){return a.depth-b.depth});
  function on(w,x,y){return[x-w.nx*half,y-w.ny*half]}                                   // del eje de la pared a la cara del cuarto
  walls.forEach(function(w){
    if(w.front)return;
    quad(g,w.a,w.b,0,H,w.side?"#e3ddce":"#f2eee3");
    alzPoly(g,[Q(w.a,H),Q(w.b,H),Q(w.ob,H),Q(w.oa,H)],"#bdb6a6","#77808f",1);
    w.ops.forEach(function(o){
      var v=o.v,k=winKind(v),door=winIsDoor(v),an=door?0:Math.min(winAn(v),H),top=Math.min(an+winAl(v),H),a=on(w,o.s.x1,o.s.y1),b=on(w,o.s.x2,o.s.y2);
      var fll=k==="h"||k==="b"?"#cfc8b8":k==="g"?"#f3ede2":(door&&k!=="c"?ALZ_C.door:k==="m"?"#dfe4ea":ALZ_C.glass),stk=door&&k!=="c"?ALZ_C.doorS:k==="m"?"#4d586b":ALZ_C.glassS;
      if(winArco(v)){
        var pz=arcoPts(winArco(v),v.len/ppm,an,an+winAl(v),v.fl,H,20).map(function(p){var q=Q([a[0]+(b[0]-a[0])*p[0],a[1]+(b[1]-a[1])*p[0]],p[1]);return f1(q[0])+","+f1(q[1])});
        el(g,"polygon",{points:pz.join(" "),fill:fll,stroke:stk,"stroke-width":1,"stroke-linejoin":"round","data-arco":winArco(v)});
        top=Math.min(an+winAl(v)-winFlecha(v),H);
      }else quad(g,a,b,an,top,fll,stk);
      if(k==="g"){for(var pg=1;pg<4;pg++){var za=an+(top-an)*pg/4,p0=Q(a,za),p1=Q(b,za);el(g,"line",{x1:f1(p0[0]),y1:f1(p0[1]),x2:f1(p1[0]),y2:f1(p1[1]),stroke:ALZ_C.doorS,"stroke-width":1})}}
      if(k==="l"||k==="m")alzRejas3(g,function(u,z){return Q([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u],an+(top-an)*z)},Math.hypot(b[0]-a[0],b[1]-a[1])/ppm,top-an,k);
      else if(k==="b"){
        /* la losa de la barra, de un lado al otro de la media pared y lo que vuela */
        var sd=v.sd===-1?-1:1,ux=o.s.nx*sd,uy=o.s.ny*sd,far=half+winOv(v)*ppm;
        var pts=[[o.s.x1-ux*half,o.s.y1-uy*half],[o.s.x2-ux*half,o.s.y2-uy*half],[o.s.x2+ux*far,o.s.y2+uy*far],[o.s.x1+ux*far,o.s.y1+uy*far]].map(function(p){return Q(p,an)});
        el(g,"polygon",{points:pts.map(function(p){return f1(p[0])+","+f1(p[1])}).join(" "),fill:"#e4c89a",stroke:"#8a6d3b","stroke-width":1.2,"stroke-linejoin":"round"});
      }else if(!door||k==="c"){var mm=[(a[0]+b[0])/2,(a[1]+b[1])/2],x=Q(mm,an),y=Q(mm,top);el(g,"line",{x1:f1(x[0]),y1:f1(x[1]),x2:f1(y[0]),y2:f1(y[1]),stroke:ALZ_C.glassS,"stroke-width":1})}
    });
  });
  /* interruptores, tomas y demás en las paredes de atrás; luces en el techo */
  var lights=[];
  S.syms.forEach(function(s){
    if(s.on===0)return;
    if(symTecho(s.t)){if(rmIn(poly,s.x,s.y))lights.push(s);return}
    walls.some(function(w){
      if(distSeg(s.x,s.y,w.c1[0],w.c1[1],w.c2[0],w.c2[1]).d>half+.2*ppm)return false;
      var ex=(w.b[0]-w.a[0]),ey=(w.b[1]-w.a[1]),l=Math.hypot(ex,ey)||1;ex/=l;ey/=l;
      var t=(s.x-w.a[0])*ex+(s.y-w.a[1])*ey;if(t<-half||t>l+half)return false;
      if((s.x-w.a[0])*w.nx+(s.y-w.a[1])*w.ny>half*1.2)return false;                      // está del otro lado
      if(w.front)return true;
      var z=symAltura(s);if(z==null)z=1;z=Math.min(z,H-.05);
      var c1=[w.a[0]+ex*clamp(t-.06*ppm,0,l),w.a[1]+ey*clamp(t-.06*ppm,0,l)],c2=[w.a[0]+ex*clamp(t+.06*ppm,0,l),w.a[1]+ey*clamp(t+.06*ppm,0,l)];
      quad(g,c1,c2,z-.06,z+.06,"#fff","#1f2a44");
      return true;
    });
  });
  /* el barrido de las puertas que abren hacia adentro */
  walls.forEach(function(w){w.ops.forEach(function(o){
    if(!winIsDoor(o.v)||winKind(o.v)!=="d")return;
    var lf=doorLeaf(o.v,o.s);if(!lf||!rmIn(poly,lf.Hx+(lf.Ex-lf.Hx)*.7,lf.Hy+(lf.Ey-lf.Hy)*.7))return;
    var arc=[],k;for(k=0;k<=10;k++){var t=k/10*Math.PI/2;arc.push(Q([lf.Hx+(lf.Ox-lf.Hx)*Math.cos(t)+(lf.Ex-lf.Hx)*Math.sin(t),lf.Hy+(lf.Oy-lf.Hy)*Math.cos(t)+(lf.Ey-lf.Hy)*Math.sin(t)],0))}
    el(g,"polyline",{points:arc.map(function(p){return f1(p[0])+","+f1(p[1])}).join(" "),fill:"none",stroke:ALZ_C.doorS,"stroke-width":1.2,"stroke-dasharray":"5 4"});
    o.leaf=lf;
  })});
  /* los muebles, por piezas, de lo más lejano a lo más cercano */
  var solids=[];
  (S.objs||[]).forEach(function(o){
    if(!rmIn(poly,o.x,o.y)||o.t==="vano")return;
    var az=alzObAz(o),ht=alzObH(o),m=alzModel(o,ht,az),M=obMap(o),parts=m&&m.p&&m.p.length?m.p:[{x1:-o.w/2,x2:o.w/2,y1:-o.h/2,y2:o.h/2,z1:0,z2:ht,k:"c"}];
    parts.forEach(function(p){
      var f=(p.pg?p.pg.map(function(c){return M(c[0],c[1])}):[M(p.x1,p.y1),M(p.x2,p.y1),M(p.x2,p.y2),M(p.x1,p.y2)]).map(function(q){return uv(q[0],q[1])}),u=f.map(function(q){return q[0]}),v=f.map(function(q){return q[1]});
      solids.push({f:f,z1:az+p.z1,z2:az+p.z2,k:p.k,r:p.r,u1:Math.min.apply(null,u),u2:Math.max.apply(null,u),v1:Math.min.apply(null,v),v2:Math.max.apply(null,v),id:o.id});
    });
  });
  /* un disco de cara (puerta redonda de lavadora, rueda, cabeza de ventilador): se ve en la cara que mira hacia acá */
  function ambDisco(f,z1,z2,col,ex){
    var cara=(f[3][0]-f[0][0])+(f[3][1]-f[0][1])>0,vis=cara?[f[3],f[2]]:[f[0],f[1]],ocu=cara?[f[0],f[1]]:[f[3],f[2]];
    function aro(c){var out=[],i,a,k;for(i=0;i<18;i++){a=i/18*2*Math.PI;k=(1+Math.cos(a))/2;out.push(P(c[0][0]+(c[1][0]-c[0][0])*k,c[0][1]+(c[1][1]-c[0][1])*k,(z1+z2)/2+(z2-z1)/2*Math.sin(a)))}return out}
    var t=aro(vis);
    alzPoly(g,alzHull(t.concat(aro(ocu))),dzvShade(col,.82),"#4f5f93",.8,ex);
    alzPoly(g,t,col,"#4f5f93",.8,ex);
  }
  /* las paredes sueltas de adentro */
  ambMurosInt(inf).forEach(function(m){
    var r=ambMuroRect(m.g),f=[[r.x0,r.y0],[r.x1,r.y0],[r.x1,r.y1],[r.x0,r.y1]].map(function(p){return uv(p[0],p[1])}),u=f.map(function(q){return q[0]}),v=f.map(function(q){return q[1]});
    solids.push({f:f,z1:0,z2:H,k:"muro",u1:Math.min.apply(null,u),u2:Math.max.apply(null,u),v1:Math.min.apply(null,v),v2:Math.max.apply(null,v),id:m.w.id});
  });
  /* las columnas de las esquinas de este cuarto */
  var cn=colNodos(),cl=colLado()/2;
  Object.keys(cn).forEach(function(id){
    var p=S.nodes[id];if(!p||!cor.some(function(c){return Math.hypot(c[0]-p.x,c[1]-p.y)<4}))return;
    var f=[[p.x-cl,p.y-cl],[p.x+cl,p.y-cl],[p.x+cl,p.y+cl],[p.x-cl,p.y+cl]].map(function(q){return uv(q[0],q[1])}),u=f.map(function(q){return q[0]}),v=f.map(function(q){return q[1]});
    solids.push({f:f,z1:0,z2:H,k:"col",u1:Math.min.apply(null,u),u2:Math.max.apply(null,u),v1:Math.min.apply(null,v),v2:Math.max.apply(null,v),id:id});
  });
  var order=dzvIsoOrder(solids.map(function(s){return{x1:s.u1*1000,x2:s.u2*1000,y1:-s.v2*1000,y2:-s.v1*1000,z1:s.z1*1000,z2:s.z2*1000}}),1);
  order.forEach(function(k){
    var s=solids[k],col=s.k==="muro"?"#ded8c8":(s.k==="col"?"#a7b0c6":(ALZ_MC[s.k]||ALZ_C.ob)),op=s.k==="g"?.4:(s.k==="muro"?.93:1),ex=op<1?{"fill-opacity":op}:null;
    if(s.r&&s.r!==1){alzIsoRound(g,function(x,y,z){return P(x,y,z)},{x1:s.u1,x2:s.u2,y1:s.v1,y2:s.v2,z1:s.z1,z2:s.z2,r:s.r,pk:"obj",id:s.id},col,op);return}
    if(s.r===1){ambDisco(s.f,s.z1,s.z2,col,ex);return}
    var f=s.f,n=f.length,A=0,caras=[],j,a,b;
    for(j=0;j<n;j++){a=f[j];b=f[(j+1)%n];A+=a[0]*b[1]-b[0]*a[1]}
    for(j=0;j<n;j++){
      a=f[j];b=f[(j+1)%n];var nu=b[1]-a[1],nv=a[0]-b[0];if(A<0){nu=-nu;nv=-nv}
      if(nu+nv<=1e-6)continue;
      caras.push({a:a,b:b,d:a[0]+a[1]+b[0]+b[1],lado:Math.abs(nu)>Math.abs(nv)});
    }
    caras.sort(function(p,q){return p.d-q.d}).forEach(function(c){
      alzPoly(g,[P(c.a[0],c.a[1],s.z1),P(c.b[0],c.b[1],s.z1),P(c.b[0],c.b[1],s.z2),P(c.a[0],c.a[1],s.z2)],dzvShade(col,c.lado?.82:.97),"#4f5f93",.8,ex);
    });
    alzPoly(g,f.map(function(q){return P(q[0],q[1],s.z2)}),s.k==="muro"?"#bdb6a6":dzvShade(col,1.15),"#4f5f93",.8,ex);
  });
  /* las hojas de las puertas abiertas y las paredes de adelante, bajitas */
  walls.forEach(function(w){w.ops.forEach(function(o){
    if(!o.leaf)return;
    if(!winArco(o.v)){quad(g,[o.leaf.Hx,o.leaf.Hy],[o.leaf.Ex,o.leaf.Ey],0,Math.min(winAl(o.v),H),ALZ_C.door,ALZ_C.doorS,{"fill-opacity":.45});return}
    var a=[o.leaf.Hx,o.leaf.Hy],b=[o.leaf.Ex,o.leaf.Ey],pts=arcoPts(winArco(o.v),o.v.len/ppm,0,winAl(o.v),o.v.fl,H,20).map(function(p){var q=Q([a[0]+(b[0]-a[0])*p[0],a[1]+(b[1]-a[1])*p[0]],p[1]);return f1(q[0])+","+f1(q[1])});
    el(g,"polygon",{points:pts.join(" "),fill:ALZ_C.door,stroke:ALZ_C.doorS,"stroke-width":1,"fill-opacity":.45,"stroke-linejoin":"round","data-arco":winArco(o.v)});
  })});
  walls.forEach(function(w){
    if(!w.front)return;
    var ex=w.b[0]-w.a[0],ey=w.b[1]-w.a[1],l=Math.hypot(ex,ey)||1;ex/=l;ey/=l;
    var gaps=w.ops.filter(function(o){return winIsDoor(o.v)}).map(function(o){
      var t1=(o.s.x1-w.a[0])*ex+(o.s.y1-w.a[1])*ey,t2=(o.s.x2-w.a[0])*ex+(o.s.y2-w.a[1])*ey;return[Math.min(t1,t2),Math.max(t1,t2)];
    }).sort(function(a,b){return a[0]-b[0]}),s=0,seg=[];
    gaps.forEach(function(q){if(q[0]>s+1)seg.push([s,q[0]]);s=Math.max(s,q[1])});
    if(l>s+1)seg.push([s,l]);
    seg.forEach(function(q){quad(g,[w.a[0]+ex*q[0],w.a[1]+ey*q[0]],[w.a[0]+ex*q[1],w.a[1]+ey*q[1]],0,.18,"#d9d3c4","#77808f")});
  });
  lights.forEach(function(s){var p=Q([s.x,s.y],H),f=Q([s.x,s.y],0);el(g,"line",{x1:f1(p[0]),y1:f1(p[1]),x2:f1(f[0]),y2:f1(f[1]),stroke:"#d9a400","stroke-width":.7,"stroke-dasharray":"2 6",opacity:.7});el(g,"circle",{cx:f1(p[0]),cy:f1(p[1]),r:7,fill:"#ffe27a",stroke:"#8a6a00","stroke-width":1.2})});
  var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;pts.forEach(function(p){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])});
  sv.setAttribute("viewBox",[x0-14,y0-14,x1-x0+28,y1-y0+28].map(f1).join(" "));
}

/* ---- paredes: una por una, de frente, con los muebles que se elijan y lo que hay al otro lado ---- */
function ambCaras(inf){
  var out=[],half=cotaHalf(),ppm=S.ppm,infos=rmInfos();
  inf.faces.forEach(function(fc){
    var dx=fc.x2-fc.x1,dy=fc.y2-fc.y1,l=Math.hypot(dx,dy);if(l<6)return;
    var ex=dx/l,ey=dy/l,n=ambNormIn(inf,fc),mx=(fc.x1+fc.x2)/2,my=(fc.y1+fc.y2)/2,pz=[];
    S.walls.forEach(function(w){
      var g=wallGeom(w);if(!g||Math.abs(ex*g.uy-ey*g.ux)>.05)return;
      if(Math.abs(Math.abs(alzFr(g,mx,my).d)-half)>3)return;
      var t1=(g.A.x-fc.x1)*ex+(g.A.y-fc.y1)*ey,t2=(g.B.x-fc.x1)*ex+(g.B.y-fc.y1)*ey,a=Math.max(0,Math.min(t1,t2)),b=Math.min(l,Math.max(t1,t2));
      if(b-a<8)return;
      var sg=alzFr(g,mx+n[0]*6,my+n[1]*6).d>0?1:-1,s1=alzFr(g,fc.x1+ex*a,fc.y1+ey*a).s,s2=alzFr(g,fc.x1+ex*b,fc.y1+ey*b).s,L=g.L/ppm,lo=Math.min(s1,s2)/ppm,hi=Math.max(s1,s2)/ppm;
      pz.push({a:a,b:b,wid:w.id,sg:sg,xa:sg>0?lo:L-hi,xb:sg>0?hi:L-lo});
    });
    pz.sort(function(p,q){return p.a-q.a});
    pz.forEach(function(p){
      var pm=(p.a+p.b)/2,f2=rmFaceAt(fc.x1+ex*pm-n[0]*(2*half+6),fc.y1+ey*pm-n[1]*(2*half+6)),al="",alId=null;
      if(f2){infos.forEach(function(q){if(q.ok&&q.f===f2&&!alId){al=q.r.n||"Cuarto";alId=q.r.id}});if(!al)al="un espacio sin nombre"}
      out.push({i:fc.i,wid:p.wid,sg:p.sg,xa:p.xa,xb:p.xb,len:(p.b-p.a)/ppm,lado:rmSide(fc),al:al,alId:alId});
    });
  });
  return out;
}
function ambParedes(c,inf){
  var W=Math.round(Math.max(280,Math.min(640,c.clientWidth||340)));
  c.appendChild(alzDpSeg(function(){AMB.paint()}));
  var caras=ambCaras(inf);
  caras.forEach(function(q){
    var card=h("div",{class:"ambw","data-lado":q.lado}),sv=ambSvg(0,0,W,190,"Pared "+AMB_LADO[q.lado]);
    card.appendChild(h("div",{class:"ambwh"},[h("b",{text:"Pared "+AMB_LADO[q.lado]+" · "+lenTextM(q.len)}),h("small",{text:q.al?"contiguo: "+q.al:"da hacia afuera"})]));
    var sc=alzMini(sv,q.wid,q.sg,W,190,q.xa,q.xb),w=wallOf(q.wid),mv=(w&&w.mv)||{},nq=Object.keys(mv).filter(function(k){return mv[k]===0}).length;
    sv.addEventListener("click",function(){alzVerDesde(q.wid,q.sg)});
    card.appendChild(sv);
    card.appendChild(h("div",{class:"sdrow"},[
      mkBtn("Ver pared","mini on",function(){alzVerDesde(q.wid,q.sg)},"Abrir esta pared en grande, con medidas, para mover y cambiar"),
      mkBtn("Muebles ("+(sc?sc.ob.length:0)+(nq?" · "+nq+" quitados":"")+")","mini",function(){alzElegirSheet(q.wid,q.sg,AMB.paint)},"Elegir qué muebles salen en esta pared"),
      q.alId?mkBtn("Ir a "+q.al,"mini",function(){AMB.id=q.alId;AMB.paint()},"Ver el ambiente del otro lado")
        :(q.al?null:mkBtn("+ Ambiente al otro lado","mini",function(){armOpen({from:inf.r.id,side:q.lado})},"Armar un ambiente pegado a esta pared"))
    ]));
    c.appendChild(card);
  });
  if(!caras.length)c.appendChild(h("p",{class:"sdi",text:"Este ambiente no tiene paredes rectas que se puedan ver de frente."}));
  /* las paredes internas, por sus dos caras */
  ambCarasMuro(inf).forEach(function(f){
    var lado=f.n[0]<0?"izquierda":(f.n[0]>0?"derecha":(f.n[1]<0?"arriba":"abajo")),g=f.g,L=g.L/S.ppm,
        sg=alzFr(g,(f.x1+f.x2)/2+f.n[0]*6,(f.y1+f.y2)/2+f.n[1]*6).d>0?1:-1,
        card=h("div",{class:"ambw","data-interna":lado}),sv=ambSvg(0,0,W,190,"Pared interna, cara de "+lado),sc;
    card.appendChild(h("div",{class:"ambwh"},[h("b",{text:"Pared interna · cara de "+AMB_CARA[lado]+" · "+lenTextM(Math.hypot(f.x2-f.x1,f.y2-f.y1)/S.ppm)})]));
    sc=alzMini(sv,f.wid,sg,W,190,0,L);
    sv.addEventListener("click",function(){alzVerDesde(f.wid,sg)});card.appendChild(sv);
    card.appendChild(h("div",{class:"sdrow"},[
      mkBtn("Ver pared","mini on",function(){alzVerDesde(f.wid,sg)},"Abrir esta cara en grande, con medidas"),
      mkBtn("Muebles ("+(sc?sc.ob.length:0)+")","mini",function(){alzElegirSheet(f.wid,sg,AMB.paint)},"Elegir qué muebles salen en esta cara")
    ]));
    c.appendChild(card);
  });
}
