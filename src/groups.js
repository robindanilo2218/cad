/* ================= VARIAS PIEZAS Y GRUPOS =================
   Varias: se elige un conjunto de piezas (tocando, con un recuadro o con «Todas») y se mueven, giran,
   copian, alinean, reparten o borran juntas.
   Agrupar: el conjunto queda unido (cada pieza guarda el mismo campo g). Al tocar una pieza del grupo
   se elige todo el grupo. Las ventanas van pegadas a su pared: se mueven con ella. */
var ms=null;   // {items:[{kind,id}], g: el grupo, si lo elegido es justo un grupo entero}
var MKINDS=["sym","txt","dim","win","wall","obj"];
var MNAME={sym:["símbolo","símbolos"],txt:["texto","textos"],dim:["medida","medidas"],win:["ventana","ventanas"],wall:["pared","paredes"],room:["cuarto","cuartos"],obj:["mueble o grada","muebles o gradas"]};
function mkey(k,id){return k+":"+id}
function msHas(o){
  if(!ms||!o)return false;
  for(var i=0;i<ms.items.length;i++)if(ms.items[i].kind===o.kind&&ms.items[i].id===o.id)return true;
  return false;
}
/* las piezas elegidas que todavía existen: [{kind,id,o}] */
function msObjs(){
  var r=[];if(!ms)return r;
  ms.items.forEach(function(it){var o=objOf(it.kind,it.id);if(o)r.push({kind:it.kind,id:it.id,o:o})});
  return r;
}
function groupItems(g){
  var r=[];
  MKINDS.forEach(function(k){(S[OBJCOLL[k]]||[]).forEach(function(o){if(o.g===g)r.push({kind:k,id:o.id})})});
  return r;
}
/* todas las piezas del grupo de esta pieza (si tiene uno de 2 o más) */
function groupSet(hit){
  var o=hit&&objOf(hit.kind,hit.id);if(!o||!o.g)return null;
  var l=groupItems(o.g);return l.length>=2?l:null;
}
/* ms.g solo vale si lo elegido es exactamente un grupo entero */
function msSyncG(){
  if(!ms)return;
  var g=null,same=true,n=0;
  msObjs().forEach(function(x){
    n++;
    if(!x.o.g)same=false;else if(g===null)g=x.o.g;else if(g!==x.o.g)same=false;
  });
  ms.g=(same&&g&&groupItems(g).length===n)?g:null;
}
function fixMs(){
  if(!ms)return;
  ms.items=ms.items.filter(function(it){return!!objOf(it.kind,it.id)});
  if(!ms.items.length)ms=null;else msSyncG();
}
function selectMulti(items,noScroll){
  TOQ=null;
  cancelAlign();sel=null;calib=false;
  items=(items||[]).filter(function(it){var o=objOf(it.kind,it.id);return!o||!o.lk});      // lo bloqueado no entra en lo elegido
  ms=items.length?{items:items.slice(),g:null}:null;
  msSyncG();
  renderOverlay();renderInsp();
  if(ms&&!noScroll)ensureVisible();
}
function msDone(){selectObj(null);if(TOOL==="multi")setTool("select")}

/* ---------- geometría de lo elegido ---------- */
function bboxOf(pts){
  if(!pts.length)return null;
  var b={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};
  pts.forEach(function(p){b.x0=Math.min(b.x0,p.x);b.y0=Math.min(b.y0,p.y);b.x1=Math.max(b.x1,p.x);b.y1=Math.max(b.y1,p.y)});
  return b;
}
/* puntos que mandan para hallar el centro del conjunto (las ventanas no cuentan: van con su pared) */
function anchorPts(){
  var pts=[];
  msObjs().forEach(function(x){
    var o=x.o;
    if(x.kind==="sym"||x.kind==="txt")pts.push({x:o.x,y:o.y});
    else if(x.kind==="dim"){pts.push({x:o.x1,y:o.y1});pts.push({x:o.x2,y:o.y2})}
    else if(x.kind==="obj")pts.push({x:o.x,y:o.y});
    else if(x.kind==="wall"){var g=wallGeom(o);if(g){pts.push({x:g.A.x,y:g.A.y});pts.push({x:g.B.x,y:g.B.y})}}
  });
  return pts;
}
/* esquinas aproximadas de una pieza, para dibujar el recuadro del conjunto */
function extentPts(kind,o){
  if(kind==="sym")return[{x:o.x-17,y:o.y-17},{x:o.x+17,y:o.y+17}];
  if(kind==="txt"){
    var w=textW(o.s,o.sz,!!o.hand),x0=o.an==="middle"?-w/2:(o.an==="end"?-w:0),y0=-o.sz*.85,y1=o.sz*.3;
    var a=(o.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    return[[x0,y0],[x0+w,y0],[x0+w,y1],[x0,y1]].map(function(q){return{x:o.x+q[0]*c-q[1]*s,y:o.y+q[0]*s+q[1]*c}});
  }
  if(kind==="dim")return[{x:o.x1,y:o.y1},{x:o.x2,y:o.y2}];
  if(kind==="obj")return obCorners(o,0).map(function(p){return{x:p[0],y:p[1]}});
  if(kind==="wall"){var g=wallGeom(o);return g?[{x:g.A.x-WH,y:g.A.y-WH},{x:g.A.x+WH,y:g.A.y+WH},{x:g.B.x-WH,y:g.B.y-WH},{x:g.B.x+WH,y:g.B.y+WH}]:[]}
  if(kind==="win"){var s2=winSpan(o);return s2?[{x:s2.x1-WH,y:s2.y1-WH},{x:s2.x1+WH,y:s2.y1+WH},{x:s2.x2-WH,y:s2.y2-WH},{x:s2.x2+WH,y:s2.y2+WH}]:[]}
  return[];
}
/* un punto dentro de la pieza, para saber si cae dentro de un recuadro */
function pieceCenter(kind,o){
  if(kind==="sym"||kind==="obj")return{x:o.x,y:o.y};
  if(kind==="txt"){
    var w=textW(o.s,o.sz,!!o.hand),dx=o.an==="middle"?0:(o.an==="end"?-w/2:w/2),dy=-o.sz*.3;
    if(o.rot){var a=o.rot*Math.PI/180,c=Math.cos(a),s=Math.sin(a),rx=dx*c-dy*s,ry=dx*s+dy*c;dx=rx;dy=ry}
    return{x:o.x+dx,y:o.y+dy};
  }
  if(kind==="dim")return{x:(o.x1+o.x2)/2,y:(o.y1+o.y2)/2};
  if(kind==="win"){var sp=winSpan(o);return sp?{x:(sp.x1+sp.x2)/2,y:(sp.y1+sp.y2)/2}:null}
  return null;
}

/* ---------- cómo se elige ---------- */
function inRect(p,r){return!!p&&p.x>=r.x0&&p.x<=r.x1&&p.y>=r.y0&&p.y<=r.y1}
/* lo que queda dentro del recuadro (solo capas visibles y sin bloquear); las paredes, si entran enteras */
function marqueeItems(a,b){
  var r={x0:Math.min(a.x,b.x),y0:Math.min(a.y,b.y),x1:Math.max(a.x,b.x),y1:Math.max(a.y,b.y)},out=[];
  MKINDS.forEach(function(k){
    if(k!=="sym"&&k!=="dim"&&k!=="txt"&&!layerOn(k,false))return;      // símbolos, medidas y textos se miran pieza por pieza (el título de la hoja tiene su capa)
    (S[OBJCOLL[k]]||[]).forEach(function(o){
      var hit;
      if(!objOn(k,o,false))return;
      if(k==="wall"){var g=wallGeom(o);hit=!!g&&inRect(g.A,r)&&inRect(g.B,r)}
      else hit=inRect(pieceCenter(k,o),r);
      if(hit)out.push({kind:k,id:o.id});
    });
  });
  return out;
}
/* suma piezas a lo elegido; si alguna es de un grupo, entra el grupo completo */
function msAddItems(list){
  var cur=ms?ms.items.slice():[],seen={};
  cur.forEach(function(it){seen[mkey(it.kind,it.id)]=1});
  function add(it){var k=mkey(it.kind,it.id);if(!seen[k]){seen[k]=1;cur.push({kind:it.kind,id:it.id})}}
  list.forEach(function(it){var gs=groupSet(it);if(gs)gs.forEach(add);else add(it)});
  selectMulti(cur,true);
}
/* tocar una pieza (o su grupo) la suma; tocarla de nuevo la quita */
function msToggle(hit){
  var set=(groupSet(hit)||[{kind:hit.kind,id:hit.id}]).filter(function(it){var o=objOf(it.kind,it.id);return!!o&&!o.lk});
  if(!set.length)return;
  if(!set.every(function(it){return msHas(it)})){msAddItems(set);return}
  var drop={};set.forEach(function(it){drop[mkey(it.kind,it.id)]=1});
  selectMulti(ms.items.filter(function(it){return!drop[mkey(it.kind,it.id)]}),true);
}
function msAll(){
  var out=[];
  MKINDS.forEach(function(k){
    if(k!=="sym"&&k!=="dim"&&k!=="txt"&&!layerOn(k,false))return;      // símbolos, medidas y textos se miran pieza por pieza (el título de la hoja tiene su capa)
    (S[OBJCOLL[k]]||[]).forEach(function(o){if(!objOn(k,o,false))return;out.push({kind:k,id:o.id})});
  });
  selectMulti(out,true);
  toast(out.length?(out.length+" piezas elegidas"):"No hay piezas libres. Revisa «Capas»");
}

/* ---------- mover ---------- */
/* foto de cómo estaba todo al empezar: de ahí se calcula cada movimiento (así el arrastre es exacto) */
function msSnapshot(){
  var sn={sym:{},txt:{},dim:{},node:{},win:{},room:{},obj:{},geo:null},selWall={};
  msObjs().forEach(function(x){
    var o=x.o;
    if(x.kind==="sym"||x.kind==="txt")sn[x.kind][o.id]={x:o.x,y:o.y};
    else if(x.kind==="dim")sn.dim[o.id]={x1:o.x1,y1:o.y1,x2:o.x2,y2:o.y2};
    else if(x.kind==="obj")sn.obj[o.id]={x:o.x,y:o.y};
    else if(x.kind==="wall"){selWall[o.id]=1;[o.a,o.b].forEach(function(n){var q=S.nodes[n];if(q)sn.node[n]={x:q.x,y:q.y}})}
  });
  /* una ventana elegida sin su pared solo se desliza por esa pared; con su pared, viaja con ella */
  msObjs().forEach(function(x){if(x.kind==="win"&&!selWall[x.o.w])sn.win[x.o.id]={off:x.o.off}});
  /* un cuarto con todas sus paredes elegidas lleva su nombre, su área y sus muebles */
  var ow=rmOwned(selWall);
  ow.rooms.forEach(function(id){var r=byId(S.rooms||[],id);if(r)sn.room[id]={x:r.x,y:r.y}});
  ow.objs.forEach(function(id){var o=byId(S.objs||[],id);if(o&&!o.lk)sn.obj[id]={x:o.x,y:o.y}});
  sn.geo=cloneGeo();
  return sn;
}
function msApply(sn,dx,dy,hold){
  restoreGeo(sn.geo);
  var id,o,q,list,ok=true;
  function nodos(){var l=[],k;for(k in sn.node)l.push([k,sn.node[k].x+dx,sn.node[k].y+dy]);return l.length&&hold?holdAngles(sn.geo.nodes,l):l}     // hold: las paredes que no van en la selección no giran
  list=nodos();
  if(list.length&&lkFrena(list)){if(!sn.lkd){sn.lkd=1;lkAvisoPared()}dx=dy=0;list=[];ok=false}     // una pared bloqueada no se deja arrastrar: no se mueve nada
  for(id in sn.sym){o=byId(S.syms,id);if(o){o.x=r1(sn.sym[id].x+dx);o.y=r1(sn.sym[id].y+dy)}}
  for(id in sn.txt){o=byId(S.txts,id);if(o){o.x=r1(sn.txt[id].x+dx);o.y=r1(sn.txt[id].y+dy)}}
  for(id in sn.dim){o=byId(S.dims,id);q=sn.dim[id];if(o){o.x1=r1(q.x1+dx);o.y1=r1(q.y1+dy);o.x2=r1(q.x2+dx);o.y2=r1(q.y2+dy)}}
  if(list.length)moveNodes(list);
  for(id in sn.room){o=byId(S.rooms||[],id);if(o){o.x=r1(sn.room[id].x+dx);o.y=r1(sn.room[id].y+dy)}}
  for(id in sn.obj){o=byId(S.objs||[],id);if(o){o.x=r1(sn.obj[id].x+dx);o.y=r1(sn.obj[id].y+dy)}}
  for(id in sn.win){
    o=byId(S.wins,id);if(!o)continue;
    var sp=winSpan(o);if(!sp)continue;
    o.off=r1(clamp(sn.win[id].off+dx*sp.ux+dy*sp.uy,0,Math.max(0,sp.L-o.len)));
  }
  return ok;
}
function startMultiMove(p,hit){return{kind:"multimove",p0:p,hit:hit,sn:msSnapshot(),lx:0,ly:0}}
function nudgeMulti(d){
  var cm=parseCm(adjAmt);
  if(cm==null||!(cm>0)){toast("Escribe cuánto mover: "+unNudgeEj());return}
  var u=cm*S.ppm/100,v=dirVec(d);
  if(!msApply(msSnapshot(),v[0]*u,v[1]*u))return;
  if(commit())ensureVisible();else toast("No se pudo mover en esa dirección");
}

/* ---------- girar el conjunto alrededor de su centro ---------- */
function msRotate(deg){
  var b=bboxOf(anchorPts());
  if(!b){toast("Las ventanas giran junto con su pared");return false}
  var cx=r1((b.x0+b.x1)/2),cy=r1((b.y0+b.y1)/2),a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  if(Math.abs(c)<1e-9)c=0;if(Math.abs(s)<1e-9)s=0;
  function rot(x,y){var dx=x-cx,dy=y-cy;return{x:r1(cx+dx*c-dy*s),y:r1(cy+dx*s+dy*c)}}
  var seen={},list=[],selW={},selO={};
  msObjs().forEach(function(it){if(it.kind==="wall")selW[it.id]=1;if(it.kind==="obj")selO[it.id]=1});
  var ow=rmOwned(selW);
  msObjs().forEach(function(it){if(it.kind==="wall")[it.o.a,it.o.b].forEach(function(n){if(seen[n])return;seen[n]=1;var nn=S.nodes[n];if(nn){var q=rot(nn.x,nn.y);list.push([n,q.x,q.y])}})});
  if(lkFrena(list)){lkAvisoPared();return false}
  ow.rooms.forEach(function(id){var r=byId(S.rooms||[],id),q;if(r){q=rot(r.x,r.y);r.x=q.x;r.y=q.y;delete r.ld;rmRoofRot(r,deg)}});
  ow.objs.forEach(function(id){var o=byId(S.objs||[],id),q,v;if(o&&!o.lk&&!selO[id]){q=rot(o.x,o.y);o.x=q.x;o.y=q.y;v=normRot((o.rot||0)+deg);if(v)o.rot=v;else delete o.rot}});
  msObjs().forEach(function(it){
    var o=it.o,q,v;
    if(it.kind==="sym"||it.kind==="obj"){q=rot(o.x,o.y);o.x=q.x;o.y=q.y;v=normRot((o.rot||0)+deg);if(v)o.rot=v;else delete o.rot}
    else if(it.kind==="txt"){q=rot(o.x,o.y);o.x=q.x;o.y=q.y;o.rot=normRot((o.rot||0)+deg)}
    else if(it.kind==="dim"){
      q=rot(o.x1,o.y1);o.x1=q.x;o.y1=q.y;q=rot(o.x2,o.y2);o.x2=q.x;o.y2=q.y;
      if(o.st)o.st=[r1(o.st[0]*c-o.st[1]*s),r1(o.st[0]*s+o.st[1]*c)];
      delete o.lb;
    }
  });
  if(list.length)moveNodes(list);
  var ok=commit();if(ok)ensureVisible();
  return ok;
}

/* ---------- copiar, borrar, agrupar ---------- */
function msDuplicate(){
  var objs=msObjs();if(!objs.length)return;
  var DX=25,DY=25,ng=ms.g?newId("g"):null,out=[],nodeMap={},wallMap={},selW={};
  objs.forEach(function(x){if(x.kind==="wall")selW[x.id]=1});
  var ow=rmOwned(selW);
  /* si lleva un cuarto completo, la copia se pone en un lugar libre (un cuarto sobre otro pierde su nombre y su área) */
  if(ow.rooms.length){
    var bp=[];objs.forEach(function(x){bp=bp.concat(extentPts(x.kind,x.o))});
    var bb=bboxOf(bp);
    if(bb){
      var fr=mcFreeRect(bb.x1-bb.x0,bb.y1-bb.y0,bb.x1+24,bb.y0,14);
      if(fr){DX=r1(fr[0]-bb.x0);DY=r1(fr[1]-bb.y0)}
    }
  }
  if(ng&&gName(ms.g))gSetName(ng,gName(ms.g)+" (copia)");
  function dn(id){if(!nodeMap[id]){var q=S.nodes[id];nodeMap[id]=newNode(q.x+DX,q.y+DY)}return nodeMap[id]}
  function tag(o){if(ng)o.g=ng;else delete o.g}
  function clone(o,p){var c=JSON.parse(JSON.stringify(o));c.id=newId(p);delete c.lk;hshStrip(c);return c}
  var copiado={};
  if(ng&&S.lyg&&S.lyg[ms.g])S.lyg[ng]=S.lyg[ms.g];       // el grupo copiado queda en la misma capa
  objs.forEach(function(x){
    var o=x.o,c;
    if(x.kind==="obj"){c=clone(o,"o");c.x=r1(o.x+DX);c.y=r1(o.y+DY);tag(c);lyrCopy(o,c);S.objs.push(c);out.push({kind:"obj",id:c.id});copiado[o.id]=1}
    else if(x.kind==="sym"){c=clone(o,"s");c.x=r1(o.x+DX);c.y=r1(o.y+DY);tag(c);lyrCopy(o,c);S.syms.push(c);out.push({kind:"sym",id:c.id})}
    else if(x.kind==="txt"){c=clone(o,"t");c.x=r1(o.x+DX);c.y=r1(o.y+DY);c.ch=0;tag(c);lyrCopy(o,c);S.txts.push(c);out.push({kind:"txt",id:c.id})}
    else if(x.kind==="dim"){c=clone(o,"d");c.x1=r1(o.x1+DX);c.y1=r1(o.y1+DY);c.x2=r1(o.x2+DX);c.y2=r1(o.y2+DY);tag(c);lyrCopy(o,c);S.dims.push(c);out.push({kind:"dim",id:c.id})}
    else if(x.kind==="wall"){
      if(!S.nodes[o.a]||!S.nodes[o.b])return;
      c={id:newId("w"),a:dn(o.a),b:dn(o.b)};if(o.mat)c.mat=o.mat;if(o.mx!=null)c.mx=o.mx;if(o.ac)c.ac=JSON.parse(JSON.stringify(o.ac));tag(c);lyrCopy(o,c);S.walls.push(c);wallMap[o.id]=c.id;out.push({kind:"wall",id:c.id});
    }
  });
  /* las ventanas de las paredes copiadas viajan con la copia */
  S.wins.slice().forEach(function(v){
    if(!wallMap[v.w])return;
    var c={id:newId("v"),w:wallMap[v.w],off:v.off,len:v.len};winCopyExtra(v,c);tag(c);lyrCopy(v,c);S.wins.push(c);out.push({kind:"win",id:c.id});
  });
  if(!out.length){toast("Las ventanas se copian junto con su pared");return}
  /* los cuartos completos copian también su nombre y sus muebles */
  ow.rooms.forEach(function(id){var r=byId(S.rooms||[],id);if(!r)return;var c=clone(r,"r");c.x=r1(r.x+DX);c.y=r1(r.y+DY);S.rooms.push(c)});
  ow.objs.forEach(function(id){var o=byId(S.objs||[],id);if(!o||copiado[id])return;var c=clone(o,"o");c.x=r1(o.x+DX);c.y=r1(o.y+DY);delete c.g;S.objs.push(c)});
  lyrSeqReset();commit();
  selectMulti(out);
  toast("Copia hecha ("+out.length+(out.length===1?" pieza":" piezas")+")","Deshacer",undo);
}
function msDelete(){
  var objs=msObjs();if(!objs.length)return;
  var dead={},selW={};objs.forEach(function(x){dead[mkey(x.kind,x.id)]=1;if(x.kind==="wall")selW[x.id]=1});
  var ow=rmOwned(selW);
  S.syms=S.syms.filter(function(o){return!dead["sym:"+o.id]});
  S.txts=S.txts.filter(function(o){return!dead["txt:"+o.id]});
  S.dims=S.dims.filter(function(o){return!dead["dim:"+o.id]});
  S.wins=S.wins.filter(function(o){return!dead["win:"+o.id]});
  if(S.objs)S.objs=S.objs.filter(function(o){return!dead["obj:"+o.id]});
  objs.forEach(function(x){if(x.kind==="wall")deleteWall(x.id)});
  /* un cuarto sin ninguna de sus paredes ya no existe; sus muebles se quedan */
  if(ow.rooms.length&&S.rooms){
    S.rooms=S.rooms.filter(function(r){return ow.rooms.indexOf(r.id)<0});
    if(!S.rooms.length)delete S.rooms;
  }
  var n=objs.length;
  ms=null;commit();renderInsp();renderOverlay();
  toast(n+(n===1?" pieza borrada":" piezas borradas"),"Deshacer",undo);
}
function msGroup(){
  var objs=msObjs();if(objs.length<2){toast("Elige al menos 2 piezas para agrupar");return}
  /* si entre lo elegido ya hay un grupo, las piezas nuevas se suman a ese (con su nombre); si hay varios, gana el que tiene nombre */
  var g=null;
  objs.forEach(function(x){if(x.o.g&&(!g||(!gName(g)&&gName(x.o.g))))g=x.o.g});
  var suma=!!g;if(!g)g=newId("g");
  objs.forEach(function(x){x.o.g=g});
  commit();
  toast(gName(g)?"Agrupadas en «"+gName(g)+"»":(suma?"Sumadas al grupo":"Agrupadas: ahora se mueven juntas"),"Deshacer",undo);
}
function msUngroup(){
  msObjs().forEach(function(x){delete x.o.g});
  commit();
  toast("Desagrupadas");
}

/* ---------- nombres, lista de grupos y sacar una pieza ---------- */
function gName(g){return(S.gn&&S.gn[g])||""}
function gSetName(g,t){
  t=String(t||"").trim().slice(0,40);
  if(t){if(!S.gn)S.gn={};S.gn[g]=t}
  else if(S.gn){delete S.gn[g];if(!Object.keys(S.gn).length)delete S.gn}
  grpRename(g,t);   // si el grupo estaba oculto o bloqueado, sigue así con su nombre nuevo
}
function cntResumen(cnt){
  return MKINDS.filter(function(k){return cnt[k]}).map(function(k){var n=cnt[k];return n+" "+MNAME[k][n===1?0:1]}).join(", ");
}
/* los grupos de esta hoja: [{g,name,items,resumen}] */
function gAll(){
  var by={},order=[];
  MKINDS.forEach(function(k){
    (S[OBJCOLL[k]]||[]).forEach(function(o){
      if(!o.g)return;
      if(!by[o.g]){by[o.g]={g:o.g,items:[],cnt:{}};order.push(o.g)}
      by[o.g].items.push({kind:k,id:o.id});by[o.g].cnt[k]=(by[o.g].cnt[k]||0)+1;
    });
  });
  return order.filter(function(g){return by[g].items.length>=2}).map(function(g){
    var b=by[g];b.name=gName(g);b.resumen=cntResumen(b.cnt);return b;
  });
}
/* deja lo elegido como lo que está en el grupo y lo lleva a la vista */
function gElegir(x){
  var lib=grpFree(x.g);   // un grupo oculto o bloqueado se suelta para poder elegirlo
  if(lib)toast("Grupo «"+lib.n+"» activado para poder elegirlo");
  var lyn=lyrFreeGroup(x.g);if(lyn&&!lib)toast("Capa «"+lyn+"» activada para poder elegirlo");
  if(listOn)showTab("plan");
  setTool("select");
  selectMulti(x.items,true);
  var pts=[];msObjs().forEach(function(q){pts=pts.concat(extentPts(q.kind,q.o))});
  var b=bboxOf(pts);
  if(b){view.cx=(b.x0+b.x1)/2;view.cy=(b.y0+b.y1)/2;clampView();applyView()}
  renderOverlay();ensureVisible();
}
function gSoltar(g){
  var n=0;grpClear(g);
  MKINDS.forEach(function(k){(S[OBJCOLL[k]]||[]).forEach(function(o){if(o.g===g){delete o.g;n++}})});
  if(n)commit();
  return n;
}
function sacarDelGrupo(){
  var o=selObj();if(!o||!o.g)return;
  var nm=gName(o.g);delete o.g;
  commit();
  toast("Sacada del grupo"+(nm?" «"+nm+"»":""),"Deshacer",undo);
}
function openGroupName(g,done){
  var d=$("dlg");d.textContent="";
  var inp=h("input",{type:"text",maxlength:"40","aria-label":"Nombre del grupo",placeholder:"Por ejemplo: Cocina"});inp.value=gName(g);
  function cerrar(){d.hidden=true;if(done)done()}
  function save(){gSetName(g,inp.value);commit();renderInsp();renderOverlay();cerrar()}
  inp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();save()}});
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Nombre del grupo"}),
    h("p",{text:"Un nombre corto para reconocerlo en la lista de grupos. Con nombre, el grupo sale en «Capas» para ocultarlo o bloquearlo."}),
    h("div",{class:"vrow"},[inp,mkBtn("Guardar","on",save)]),
    h("div",{class:"acts"},[mkBtn("Cancelar","",cerrar)])
  ]));
  d.hidden=false;setTimeout(function(){try{inp.focus();inp.select()}catch(_){}},60);
}
function openGrupos(){
  var d=$("dlg");d.textContent="";
  var L=gAll(),kids=[
    h("h3",{text:"Grupos"}),
    h("p",{text:"Un grupo junta varias piezas (símbolos, textos, medidas, paredes) para moverlas, girarlas y copiarlas juntas."})
  ];
  if(!L.length)kids.push(h("div",{class:"msg",text:"Todavía no hay grupos en esta hoja."}));
  L.forEach(function(x){
    var fl=grpFlag(x.g),yid=S.lyg&&S.lyg[x.g]?S.lyg[x.g]:"",yfl=yid?lyrFlagOf(yid):null,est=fl?(fl.h?" · oculto":" · bloqueado"):"";
    if(!est&&yfl)est=yfl.h?" · capa oculta":" · capa bloqueada";
    if(yid&&lyrById(yid))est+=" · capa «"+lyrName(yid)+"»";
    var row=h("div",{class:"vi","data-g":x.g},[h("b",{text:x.name||"Sin nombre"}),h("small",{text:x.resumen+est})]);
    row.appendChild(h("div",{class:"acts l"},[
      mkBtn("Elegir","on",function(){d.hidden=true;gElegir(x)},"Elegir este grupo en el plano"),
      mkBtn("Nombre","",function(){openGroupName(x.g,openGrupos)},"Ponerle o cambiarle el nombre"),
      mkBtn("Soltar","",function(){gSoltar(x.g);openGrupos()},"Deshacer el grupo: las piezas quedan libres")
    ]));
    kids.push(row);
  });
  kids.push(h("div",{class:"sec",text:"Cómo se hace"}));
  kids.push(h("ul",{class:"help"},[
    h("li",{text:"Toca «Varias». Toca las piezas para sumarlas o quitarlas, o arrastra un recuadro para tomar todo lo de adentro (textos también)."}),
    h("li",{text:"Con 2 o más elegidas, toca «Agrupar». Desde ahí se mueven juntas. «Nombre» le pone nombre."}),
    h("li",{text:"Para sumarle piezas: elige el grupo, toca «Varias» abajo, toca las piezas nuevas y «Agrupar» otra vez."}),
    h("li",{text:"Para sacar una: tócala dos veces (la segunda la elige sola) y «Sacar del grupo»."}),
    h("li",{text:"Los grupos con nombre salen en «Capas»: ahí los ocultas o los bloqueas mientras trabajas en otra cosa. Y en «Mis capas» puedes meter varios grupos en una misma capa."})
  ]));
  kids.push(h("div",{class:"acts"},[mkBtn("Cerrar","on",function(){d.hidden=true})]));
  d.appendChild(h("div",{class:"box"},kids));d.hidden=false;
}

/* ---------- alinear y repartir (solo símbolos y textos) ---------- */
function pointPieces(){return msObjs().filter(function(x){return x.kind==="sym"||x.kind==="txt"})}
function msAlign(axis){
  var l=pointPieces();
  if(l.length<2){toast("Elige al menos 2 símbolos o textos");return}
  var lo=1e9,hi_=-1e9;
  l.forEach(function(x){lo=Math.min(lo,x.o[axis]);hi_=Math.max(hi_,x.o[axis])});
  var c=r1((lo+hi_)/2);
  l.forEach(function(x){x.o[axis]=c});
  if(commit()){toast("Alineadas");ensureVisible()}else toast("Ya estaban alineadas");
}
function msDistribute(axis){
  var l=pointPieces();
  if(l.length<3){toast("Para repartir, elige al menos 3 símbolos o textos");return}
  l.sort(function(p,q){return p.o[axis]-q.o[axis]});
  var a=l[0].o[axis],b=l[l.length-1].o[axis],st=(b-a)/(l.length-1);
  l.forEach(function(x,i){x.o[axis]=r1(a+st*i)});
  if(commit()){toast("Repartidas parejo");ensureVisible()}else toast("Ya estaban repartidas parejo");
}

/* ---------- lo que se ve ---------- */
function msSummary(){
  var cnt={};msObjs().forEach(function(x){cnt[x.kind]=(cnt[x.kind]||0)+1});
  return MKINDS.filter(function(k){return cnt[k]}).map(function(k){var n=cnt[k];return n+" "+MNAME[k][n===1?0:1]}).join(", ");
}
function drawMultiOverlay(){
  var k=view.k,objs=msObjs(),pts=[];
  objs.forEach(function(x){selMark(x.kind,x.o,true);pts=pts.concat(extentPts(x.kind,x.o))});
  var b=bboxOf(pts);if(!b)return;
  var pd=8/k;
  el(gOv,"rect",{x:b.x0-pd,y:b.y0-pd,width:b.x1-b.x0+pd*2,height:b.y1-b.y0+pd*2,rx:4/k,fill:"none",stroke:SELC,"stroke-width":1.6/k,"stroke-dasharray":(7/k)+" "+(5/k),"stroke-opacity":.9});
  pill(gOv,(b.x0+b.x1)/2,b.y0-pd-14/k,(ms.g?(gName(ms.g)?"«"+gName(ms.g)+"» · ":"Grupo · "):"")+objs.length+(objs.length===1?" pieza":" piezas"));
}
function multiAdjBlock(){
  var w=h("div",{class:"adjw"}),nPt=pointPieces().length;
  function row(label,items){
    var r=h("div",{class:"adj"});r.appendChild(h("span",{class:"lb",text:label}));
    items.forEach(function(x){r.appendChild(x)});w.appendChild(r);
  }
  var ai=h("input",{type:"text",inputmode:"decimal",class:"num sm","aria-label":"Cuánto mover, en "+unSmallName()});
  ai.value=adjAmt;
  ai.addEventListener("input",function(){adjAmt=ai.value});
  ai.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();ai.blur()}});
  var mv=[ai,h("span",{class:"un",text:unSmall()})];
  [["l","←","izquierda"],["r","→","derecha"],["u","↑","arriba"],["d","↓","abajo"]].forEach(function(d){
    var b=mkBtn(d[1],"sq ar",function(){nudgeMulti(d[0])},"Mover todo hacia "+d[2]);b.setAttribute("data-d",d[0]);mv.push(b);
  });
  row("Mover",mv);
  row("A pared",wallBtnRow(toWallMulti,"Llevar todo hasta la pared de la "));
  row("Girar",[
    mkBtn("↺ 90°","",function(){msRotate(-90)},"Girar todo 90 grados a la izquierda"),
    mkBtn("↻ 90°","",function(){msRotate(90)},"Girar todo 90 grados a la derecha")
  ]);
  var a1=mkBtn("↔ Misma fila","mini al",function(){msAlign("y")},"Poner todas en la misma fila"),
      a2=mkBtn("↕ Misma columna","mini al",function(){msAlign("x")},"Poner todas en la misma columna");
  a1.disabled=a2.disabled=nPt<2;
  row("Alinear",[a1,a2]);
  var d1=mkBtn("↔ En fila","mini al",function(){msDistribute("x")},"Repartir parejo de izquierda a derecha"),
      d2=mkBtn("↕ En columna","mini al",function(){msDistribute("y")},"Repartir parejo de arriba a abajo");
  d1.disabled=d2.disabled=nPt<3;
  row("Repartir",[d1,d2]);
  return w;
}
function renderMultiInsp(box){
  box.hidden=false;
  var objs=msObjs(),n=objs.length,ti=h("div",{class:"ti"});
  var gn=n&&ms.g?gName(ms.g):"";
  ti.appendChild(h("span",{text:ms&&ms.g&&n?(gn?"«"+gn+"»":"Grupo"):(n?(n+(n===1?" pieza":" piezas")):"Varias piezas")}));
  if(n)ti.appendChild(h("i",{text:ms.g?n+" piezas":msSummary()}));
  /* guardar lo elegido como machote: botón chico en la fila del título, para no gastar otra fila */
  if(n){
    var hb2=h("span",{class:"hb"});
    if(ms.g)hb2.appendChild(mkBtn("Nombre","mini",function(){openGroupName(ms.g)},"Ponerle o cambiarle el nombre al grupo"));
    var cids=ms.items.filter(function(it){return it.kind==="sym"}).map(function(it){return it.id}).filter(function(id){var q=circSym(id);return q&&q.on!==0&&circKind(q.t)});
    if(cids.length&&recResult().ok)hb2.appendChild(mkBtn("Circuito","mini",function(){openCirc({ids:cids})},"Pasar lo elegido a otro circuito"));
    hb2.appendChild(mkBtn("Cota","mini",function(){cotaOpen(ms.items)},"Poner una cota de punta a punta de lo elegido"));
    hb2.appendChild(mkBtn("Machote","mini",function(){openMachotes({save:true})},"Guardar lo elegido como machote para usarlo en otros planos"));
    ti.appendChild(hb2);
  }
  box.appendChild(ti);
  if(!n){
    box.appendChild(h("div",{class:"ti",style:"font-weight:400;font-size:12.5px;color:#667089;flex-basis:100%;white-space:normal;line-height:1.35"},["Toca piezas para sumarlas o quitarlas, o arrastra un recuadro. Con 2 o más, «Agrupar» las junta para moverlas juntas. Para mover la vista, usa dos dedos."]));
    box.appendChild(mkBtn("Todas","",msAll,"Elegir todo lo que no esté bloqueado"));
    box.appendChild(mkBtn("Grupos","",openGrupos,"Ver la lista de grupos y elegir uno"));
    box.appendChild(mkBtn("Listo","on",msDone));
    return;
  }
  var gb=mkBtn(ms.g?"Desagrupar":"Agrupar",ms.g?"on":"",ms.g?msUngroup:msGroup,ms.g?"Soltar las piezas del grupo":"Unir las piezas elegidas en un grupo");
  gb.disabled=!ms.g&&n<2;
  box.appendChild(gb);
  box.appendChild(mkBtn("↻ Girar","",function(){msRotate(90)},"Girar todo 90 grados a la derecha"));
  hshBtn(box);
  box.appendChild(mkBtn("Duplicar","",msDuplicate,"Hacer una copia de todo lo elegido"));
  /* la altura de todos los símbolos elegidos a la vez (vacío si no están todos a la misma) */
  function msSyms(){return ms.items.filter(function(it){return it.kind==="sym"}).map(function(it){return symById(it.id)}).filter(Boolean)}
  var sy=msSyms();
  if(sy.length){
    var h0=symAltura(sy[0]),igual=h0!=null&&sy.every(function(s){var a=symAltura(s);return a!=null&&Math.abs(a-h0)<.005});
    var fa=mkNum(igual?lenNumM(h0):"",function(v){if(v>6)toast("La altura va de 0 a "+lenTextM(6));msSyms().forEach(function(s){symSetAltura(s,v)});commit()},"Altura de los símbolos elegidos en "+unName(),"len");
    box.appendChild(h("label",{class:"f"},["Altura ("+unAb()+")",fa]));
  }
  if(sy.length)box.appendChild(symSizeToggle());
  box.appendChild(adjToggle());
  if(TOOL==="multi")box.appendChild(mkBtn("Todas","",msAll,"Elegir todo lo que no esté bloqueado"));
  box.appendChild(lkIcono("Bloquear",LYI.cerrado,lkBloquear,"Bloquear: no se mueven ni se eligen sin querer"));      // chicos, en la última fila: la barra no crece
  box.appendChild(lkIcono("Capa",ICO_CAPAS,gcDlg,"Pasar lo elegido a una capa"));
  box.appendChild(mkBtn("Borrar","red",msDelete,"Borrar todo lo elegido"));
  box.appendChild(mkBtn("Listo","on",msDone));
  if(sy.length&&tszOpen)symSizeMulti(box,msSyms);
  if(adjOpen)box.appendChild(multiAdjBlock());
}

/* ================= COTA DE PUNTA A PUNTA =================
   Con varias piezas elegidas (o una pared o ventana sola) se toca «Cota», se elige el lado
   (arriba, abajo, izquierda o derecha) y se pone una medida del primero al último, con su número.
   Arriba y abajo miden el ancho; izquierda y derecha, el alto. Las paredes cuentan por su eje. */
var cotaMode=null;   // {items:[{kind,id}]} mientras se pregunta el lado
function cotaOpen(items){
  if(!items||!items.length)return;
  cancelAlign();
  cotaMode={items:items.map(function(it){return{kind:it.kind,id:it.id}})};
  renderOverlay();renderInsp();
}
function cotaClose(){cotaMode=null;renderOverlay();renderInsp()}
function cotaList(){
  var r=[];if(!cotaMode)return r;
  cotaMode.items.forEach(function(it){var o=objOf(it.kind,it.id);if(o)r.push({kind:it.kind,id:it.id,o:o})});
  return r;
}
/* de dónde a dónde mide lo elegido: {x0,y0,x1,y1,w,h,thick,fx0,fx1,fy0,fy1} (thick: hay paredes o ventanas, que tienen grueso;
   fx0… dicen si en ese borde hay una pared (1, o más si va inclinada): ahí se puede medir por fuera o por dentro del grueso) */
function cotaGeom(list){
  var pts=[],thick=false,wn=[];
  list.forEach(function(x){
    var o=x.o;
    if(x.kind==="sym"||x.kind==="txt")pts.push({x:o.x,y:o.y});
    else if(x.kind==="dim"){pts.push({x:o.x1,y:o.y1});pts.push({x:o.x2,y:o.y2})}
    else if(x.kind==="obj")obCorners(o,0).forEach(function(p){pts.push({x:p[0],y:p[1]})});
    else if(x.kind==="wall"){var g=wallGeom(o);if(g){pts.push({x:g.A.x,y:g.A.y});pts.push({x:g.B.x,y:g.B.y});thick=true;var f=Math.abs(g.ux)+Math.abs(g.uy);wn.push({x:g.A.x,y:g.A.y,f:f},{x:g.B.x,y:g.B.y,f:f})}}
    else if(x.kind==="win"){var sp=winSpan(o);if(sp){pts.push({x:sp.x1,y:sp.y1});pts.push({x:sp.x2,y:sp.y2});thick=true}}
  });
  var b=bboxOf(pts);if(!b)return null;
  b.w=b.x1-b.x0;b.h=b.y1-b.y0;b.thick=thick;
  b.fx0=b.fx1=b.fy0=b.fy1=0;
  wn.forEach(function(q){
    if(Math.abs(q.x-b.x0)<=1.5)b.fx0=Math.max(b.fx0,q.f);
    if(Math.abs(q.x-b.x1)<=1.5)b.fx1=Math.max(b.fx1,q.f);
    if(Math.abs(q.y-b.y0)<=1.5)b.fy0=Math.max(b.fy0,q.f);
    if(Math.abs(q.y-b.y1)<=1.5)b.fy1=Math.max(b.fy1,q.f);
  });
  return b;
}
/* qué mide la cota: «e» de eje a eje (el centro de las paredes), «f» por fuera (de cara exterior a cara exterior)
   o «d» por dentro (el espacio libre entre las caras de adentro). Se recuerda el último que usaste. */
var COTAKEY=KEY+"-cotamodo",cotaMd=null;
function cotaModo(){
  if(cotaMd==null){try{cotaMd=localStorage.getItem(COTAKEY)}catch(_){}if(cotaMd!=="f"&&cotaMd!=="d")cotaMd="e"}
  return cotaMd;
}
function cotaSetModo(m){cotaMd=m;try{localStorage.setItem(COTAKEY,m)}catch(_){}}
/* la mitad del grueso de la pared, en unidades de hoja: el que escribas en la cota (en cm) o, si no, el dibujado */
function cotaHalf(){return S&&S.par&&S.par.gw>0?S.par.gw*S.ppm/200:WH}
function wallT(){return 2*cotaHalf()}          // grueso de la pared como se dibuja (px)
function cotaGrueso(){return cotaHalf()*2/S.ppm*100}   // en centímetros
var COTA_MIN=3;   // menos que esto (unidades de hoja) no se puede medir
/* hasta dónde llegan las patitas: de la punta de la cota hacia lo medido, sin llegar del todo (gap) */
function cotaLeg(target,v,gap){var q=target-v;return r1(q>0?Math.max(0,q-gap):Math.min(0,q+gap))}
/* la cota de ese lado, según lo que mide (m): {x1,y1,x2,y2,len,s,lb,st}; null si ese lado no tiene largo */
function cotaFor(b,side,more,m){
  m=m||cotaModo();
  var horiz=side==="u"||side==="d",lo=horiz?b.x0:b.y0,hi=horiz?b.x1:b.y1,fl=horiz?b.fx0:b.fy0,fh=horiz?b.fx1:b.fy1,hw=cotaHalf();
  var p0=lo,p1=hi;
  if(m==="f"){p0=lo-hw*fl;p1=hi+hw*fh}else if(m==="d"){p0=lo+hw*fl;p1=hi-hw*fh}
  var len=p1-p0;
  if(!(len>=COTA_MIN))return null;
  var gap=30+(b.thick?WH:0)+(more||0),d={len:len,s:lenText(len)+(m==="d"?" libre":(m==="f"?" ext.":""))},v,ext,pe,sg,tgt,lg=5;
  if(horiz){
    ext=side==="u"?b.y0:b.y1;pe=side==="u"?b.fy0:b.fy1;sg=side==="u"?1:-1;   // sg: hacia adentro del dibujo
    v=clamp(r1(side==="u"?b.y0-gap:b.y1+gap),14,PH-14);
    d.x1=r1(p0);d.x2=r1(p1);d.y1=v;d.y2=v;
    if(m==="d"&&pe>0){tgt=ext+sg*hw*pe;lg=0}else if(m==="f"&&pe>0){tgt=ext-sg*hw*pe;lg=2}else tgt=ext;
    d.st=[0,cotaLeg(tgt,v,lg)];
    if(side==="d")d.lb="d";
  }else{
    ext=side==="l"?b.x0:b.x1;pe=side==="l"?b.fx0:b.fx1;sg=side==="l"?1:-1;
    v=clamp(r1(side==="l"?b.x0-gap:b.x1+gap),14,PW-14);
    d.y1=r1(p0);d.y2=r1(p1);d.x1=v;d.x2=v;
    if(m==="d"&&pe>0){tgt=ext+sg*hw*pe;lg=0}else if(m==="f"&&pe>0){tgt=ext-sg*hw*pe;lg=2}else tgt=ext;
    d.st=[cotaLeg(tgt,v,lg),0];
    if(side==="r")d.lb="r";
  }
  return d;
}
/* que lo nuevo no quede escondido debajo de la tarjeta de abajo ni de la barra de arriba */
function revealPt(x,y){
  var r=stageRect(),bx=$("insp"),ih=bx.hidden?0:bx.offsetHeight+16,sy=(y-view.cy)*view.k+r.height/2,lim=r.height-ih-30,ch=false;
  if(sy>lim){view.cy+=(sy-lim)/view.k;ch=true}
  else if(sy<64){view.cy-=(64-sy)/view.k;ch=true}
  var sx=(x-view.cx)*view.k+r.width/2;
  if(sx<24){view.cx-=(24-sx)/view.k;ch=true}else if(sx>r.width-24){view.cx+=(sx-(r.width-24))/view.k;ch=true}
  if(ch){clampView();applyView();renderOverlay()}
}
/* ¿ya hay otra medida paralela casi encima (mismo tramo y a menos de 12 de distancia)? */
function cotaClash(c){
  var horiz=Math.abs(c.x2-c.x1)>=Math.abs(c.y2-c.y1);
  return S.dims.some(function(o){
    if(o.ar)return false;
    var oh=Math.abs(o.x2-o.x1)>=Math.abs(o.y2-o.y1);if(oh!==horiz)return false;
    var p0=horiz?o.y1:o.x1,p1=horiz?o.y2:o.x2,q=horiz?c.y1:c.x1;
    if(Math.abs(p0-q)>12||Math.abs(p1-q)>12)return false;
    var a0=Math.min(horiz?o.x1:o.y1,horiz?o.x2:o.y2),a1=Math.max(horiz?o.x1:o.y1,horiz?o.x2:o.y2);
    var b0=Math.min(horiz?c.x1:c.y1,horiz?c.x2:c.y2),b1=Math.max(horiz?c.x1:c.y1,horiz?c.x2:c.y2);
    return Math.min(a1,b1)-Math.max(a0,b0)>Math.min(a1-a0,b1-b0)*.4;
  });
}
function cotaSame(c){
  function near(a,b2){return Math.abs(a-b2)<1.5}
  return S.dims.some(function(o){
    if(o.ar)return false;
    return(near(o.x1,c.x1)&&near(o.y1,c.y1)&&near(o.x2,c.x2)&&near(o.y2,c.y2))||(near(o.x1,c.x2)&&near(o.y1,c.y2)&&near(o.x2,c.x1)&&near(o.y2,c.y1));
  });
}
function cotaPut(side){
  var list=cotaList(),b=list.length&&cotaGeom(list);
  if(!b){cotaClose();return}
  var c=cotaFor(b,side);
  if(!c){toast("De ese lado no hay largo que medir");return}
  /* si ya hay otra medida casi en el mismo lugar, esta se pone más afuera, sin encimarse; si es idéntica, no se repite */
  for(var k=0;;k++){
    if(cotaSame(c)){toast("Ya hay una cota ahí");return}
    if(k>=4||!cotaClash(c))break;
    c=cotaFor(b,side,(k+1)*24)||c;
  }
  var dm={id:newId("d"),x1:c.x1,y1:c.y1,x2:c.x2,y2:c.y2,s:c.s,sz:16,st:c.st};
  if(c.lb)dm.lb=c.lb;
  S.dims.push(dm);
  cotaMode=null;
  commit();
  revealPt((dm.x1+dm.x2)/2,(dm.y1+dm.y2)/2+(side==="d"?16:(side==="u"?-16:0)));
  toast("Cota puesta: "+c.s,"Deshacer",undo);
}
/* líneas guía de los cuatro lados mientras se elige */
function drawCotaGuides(){
  var list=cotaList(),b=list.length&&cotaGeom(list);if(!b)return;
  var k=view.k;
  list.forEach(function(x){selMark(x.kind,x.o,true)});
  [["u","↑"],["d","↓"],["l","←"],["r","→"]].forEach(function(s){
    var c=cotaFor(b,s[0]);if(!c)return;
    el(gOv,"line",{x1:c.x1,y1:c.y1,x2:c.x2,y2:c.y2,stroke:SELC,"stroke-width":2/k,"stroke-dasharray":(7/k)+" "+(5/k),"stroke-opacity":.85});
    [[c.x1,c.y1],[c.x2,c.y2]].forEach(function(p){aroPunta(gOv,p[0],p[1],6/k,1/k)});
    pill(gOv,(c.x1+c.x2)/2,(c.y1+c.y2)/2,s[1]);
  });
}
/* el campo «grueso de pared»: es uno solo para todo el plano */
function gruesoInput(){
  var gu=unSmall(),gi=h("input",{type:"text",inputmode:unTecladoTexto()?"text":"decimal",class:"num sm","aria-label":"Grueso de la pared, en "+unSmallName()});
  gi.value=fmtDec(cotaGrueso()*unSmallPerCm(),1,false);
  gi.addEventListener("change",function(){
    var m=parseLen(gi.value,gu),cm=m==null?null:m*100;
    if(cm!=null&&cm>=4&&cm<=80){S.par.gw=Math.round(cm*10)/10;commit();renderOverlay();renderInsp()}
    else{toast("Escribe el grueso de la pared, de 4 a 80 cm");renderInsp()}
  });
  gi.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();gi.blur()}});
  return gi;
}
/* el lado de las columnas de esquina (junto a los huecos que dejan la esquina al aire): uno para todo el plano */
function columnaInput(){
  var gu=unSmall(),i=h("input",{type:"text",inputmode:unTecladoTexto()?"text":"decimal",class:"num sm","aria-label":"Lado de las columnas, en "+unSmallName()});
  i.value=fmtDec(colCm()*unSmallPerCm(),1,false);
  i.addEventListener("change",function(){
    var m=parseLen(i.value,gu),cm=m==null?null:Math.round(m*100);
    if(cm!=null&&(cm===0||cm>=8&&cm<=60)){S.par.col=cm;commit();render();renderInsp()}
    else{toast("La columna va de 8 a 60 cm, o 0 para no ponerlas");renderInsp()}
  });
  i.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();i.blur()}});
  return i;
}
function renderCotaInsp(box){
  var list=cotaList(),b=list.length&&cotaGeom(list);
  if(!b)return false;
  box.hidden=false;
  var md=cotaModo(),ti=h("div",{class:"ti"});
  ti.appendChild(h("span",{text:"Cota"}));
  ti.appendChild(h("i",{text:"¿qué mide y de qué lado la pongo?"}));
  box.appendChild(ti);
  /* qué mide: de eje a eje, por fuera o por dentro (el espacio libre). La línea siempre queda afuera. */
  var mr=h("div",{class:"cmodo"});
  mr.appendChild(h("span",{class:"lb",text:"Mide"}));
  [["e","De eje a eje","Medir de centro a centro de las paredes"],["f","Por fuera","Medir de la cara exterior a la cara exterior de las paredes"],["d","Por dentro","Medir el espacio libre entre las caras de adentro de las paredes"]].forEach(function(q){
    var bt=mkBtn(q[1],"mini"+(md===q[0]?" on":""),function(){cotaSetModo(q[0]);renderOverlay();renderInsp()},q[2]);
    bt.setAttribute("data-modo",q[0]);mr.appendChild(bt);
  });
  box.appendChild(mr);
  if(b.thick&&md!=="e"){
    var gr=h("div",{class:"cmodo"}),gu=unSmall(),gi=gruesoInput();
    gr.appendChild(h("span",{class:"lb",text:"Grueso de pared"}));gr.appendChild(gi);gr.appendChild(h("span",{class:"un",text:gu}));
    box.appendChild(gr);
  }
  var grid=h("div",{class:"cotas"});
  [["u","↑ Arriba"],["d","↓ Abajo"],["l","← Izquierda"],["r","→ Derecha"]].forEach(function(s){
    var c=cotaFor(b,s[0],0,md),ok=!!c,txt=ok?lenText(c.len):"sin largo";
    var btn=h("button",{type:"button",class:"bt side","data-side":s[0],"aria-label":"Cota "+s[1].slice(2).toLowerCase()+(ok?", mide "+txt:", sin largo")});
    btn.appendChild(h("b",{text:s[1]}));
    btn.appendChild(h("small",{text:txt}));
    btn.disabled=!ok;
    btn.addEventListener("click",function(){cotaPut(s[0])});
    grid.appendChild(btn);
  });
  box.appendChild(grid);
  box.appendChild(mkBtn("Cancelar","",cotaClose));
  return true;
}
