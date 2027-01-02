/* ================= MEDIDAS PARA DIBUJAR: tablas, mini plano, CSV, DXF y ZIP =================
   Sirven para pasar el croquis a AutoCAD, SketchUp u otro programa de dibujo.
   Origen (0,0): esquina de abajo a la izquierda de las paredes. X crece hacia la derecha y Y hacia arriba (como en AutoCAD). */
var MU={m:{f:1,d:2,ab:"m",nm:"metros"},cm:{f:100,d:1,ab:"cm",nm:"centímetros"},mm:{f:1000,d:0,ab:"mm",nm:"milímetros"},
  ft:{f:3.280839895,d:3,ab:"ft",nm:"pies"},"in":{f:39.37007874,d:2,ab:"in",nm:"pulgadas"}};
var MUKEY=KEY+"-unidades",NUMKEY=KEY+"-numeros",measUnit="m",measPref=false,showNums=false,listMode="mat";
function loadMeasPrefs(){
  try{var u=localStorage.getItem(MUKEY);if(MU[u]){measUnit=u;measPref=true}showNums=localStorage.getItem(NUMKEY)==="1"}catch(_){}
}
function saveMeasPrefs(){measPref=true;try{localStorage.setItem(MUKEY,measUnit);localStorage.setItem(NUMKEY,showNums?"1":"0")}catch(_){}}

/* P1, P2… para paredes y V1, V2… para ventanas: siguen el orden en que están en el plano */
function wallLabs(){var m={};S.walls.forEach(function(w,i){m[w.id]="P"+(i+1)});return m}
function winLabs(){var m={},nv=0,nd=0,nb=0;S.wins.forEach(function(v){m[v.id]=winKind(v)==="b"?"B"+(++nb):winIsDoor(v)?"D"+(++nd):"V"+(++nv)});return m}

/* "1.8 m", "40 cm", "2.93" → metros (sin unidad: menos de 30 son metros, 30 o más son cm); null si no es un número */
function parseMeasText(s){
  s=String(s||"").replace(/\s+(libre|ext\.?)\s*$/i,"");   // las cotas por dentro y por fuera llevan «libre» o «ext.»
  var m=String(s||"").trim().toLowerCase().replace(",",".").match(/^~?(\d+(?:\.\d+)?|\.\d+)\s*(mm|cm|m)?$/);
  if(!m)return/(ft|in|pies?|pulg|'|")/i.test(String(s||""))?parseLen(String(s).replace(/^\s*~/,""),"m"):null;
  var n=parseFloat(m[1]),u=m[2];
  if(u==="m")return n;if(u==="cm")return n/100;if(u==="mm")return n/1000;
  return n<30?n:n/100;
}

/* todo lo medible del plano, en metros y con el origen y la dirección de AutoCAD */
function measData(){
  var ppm=S.ppm,wl=wallLabs(),vl=winLabs(),refs=computeRefs(),pts=[];
  S.walls.forEach(function(w){var g=wallGeom(w);if(g)pts.push([g.A.x,g.A.y],[g.B.x,g.B.y])});
  var hasWalls=pts.length>0;
  if(!hasWalls){S.syms.forEach(function(s){pts.push([s.x,s.y])});S.dims.forEach(function(d){pts.push([d.x1,d.y1],[d.x2,d.y2])});(S.pipes||[]).forEach(function(q){pts.push([q.x1,q.y1],[q.x2,q.y2])});terrList().forEach(function(t){if(terrOk(t))t.pts.forEach(function(q){pts.push([q[0],q[1]])})})}
  var minX=0,maxX=0,minY=0,maxY=0;
  if(pts.length){
    minX=1e9;maxX=-1e9;minY=1e9;maxY=-1e9;
    pts.forEach(function(p){minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0]);minY=Math.min(minY,p[1]);maxY=Math.max(maxY,p[1])});
  }
  function X(x){return(x-minX)/ppm}
  function Y(y){return(maxY-y)/ppm}
  var D={ppm:ppm,ox:minX,oy:maxY,hasWalls:hasWalls,W:(maxX-minX)/ppm,H:(maxY-minY)/ppm,X:X,Y:Y,walls:[],wins:[],syms:[],dims:[],arrows:[],objs:[],pipes:[],sumL:0};
  S.walls.forEach(function(w){
    var g=wallGeom(w);if(!g)return;
    var ax=X(g.A.x),ay=Y(g.A.y),bx=X(g.B.x),by=Y(g.B.y);
    /* «De» es la punta de la izquierda (pared horizontal) o la de abajo (pared vertical) */
    var flip=g.horiz?(bx<ax):(by<ay),p1=flip?[bx,by]:[ax,ay],p2=flip?[ax,ay]:[bx,by];
    D.walls.push({id:w.id,lab:wl[w.id],x1:p1[0],y1:p1[1],x2:p2[0],y2:p2[1],L:g.L/ppm,flip:flip,horiz:g.horiz});
    D.sumL+=g.L/ppm;
  });
  S.wins.forEach(function(v){
    var s=winSpan(v),wd=null;if(!s)return;
    D.walls.forEach(function(q){if(q.id===v.w)wd=q});if(!wd)return;
    var desde=wd.flip?s.L-(s.off+s.len):s.off;
    var x1=X(s.x1),y1=Y(s.y1),x2=X(s.x2),y2=Y(s.y2);
    var wq={id:v.id,lab:vl[v.id],wall:wd.lab,desde:desde/ppm,ancho:s.len/ppm,resto:(s.L-desde-s.len)/ppm,x1:x1,y1:y1,x2:x2,y2:y2,cx:(x1+x2)/2,cy:(y1+y2)/2,
      k:winKind(v),al:winAl(v),an:winAn(v),ar:winArco(v)};
    if(wq.k==="d"){var dl=doorLeaf(v,s);wq.hx=X(dl.Hx);wq.hy=Y(dl.Hy);wq.ox=X(dl.Ox);wq.oy=Y(dl.Oy);wq.ex=X(dl.Ex);wq.ey=Y(dl.Ey)}
    D.wins.push(wq);
  });
  S.syms.forEach(function(s){
    var best=null;
    S.walls.forEach(function(w){
      var g=wallGeom(w);if(!g)return;
      var q=distSeg(s.x,s.y,g.A.x,g.A.y,g.B.x,g.B.y);
      if(!best||q.d<best.d)best={d:q.d,w:w.id};
    });
    D.syms.push({id:s.id,lab:refs[s.id],t:s.t,on:s.on!==0,rot:+s.rot||0,x:X(s.x),y:Y(s.y),wall:best?wl[best.w]:"",dist:best?best.d/ppm:null,alt:symAltura(s),tw:s.tw,th:s.th,td:s.td});
  });
  var ol=obLabs();
  objsList().forEach(function(o){
    D.objs.push({id:o.id,lab:ol[o.id],t:o.t,name:obName(o),x:X(o.x),y:Y(o.y),w:o.w/ppm,h:o.h/ppm,rot:+o.rot||0,ns:o.t==="gra"?obSteps(o):0,fl:!!o.fl,dyn:(UD[o.t]&&UD[o.t].despiece)?simDynSym(o,UD[o.t]):null});
  });
  D.terr=terrMeas(D);
  var rcz=recCoords(D);D.rec=rcz.rows;D.recLines=rcz.lines;
  (S.pipes||[]).forEach(function(q){
    D.pipes.push({k:q.k,d:q.d,pd:pipePd(q),x1:X(q.x1),y1:Y(q.y1),x2:X(q.x2),y2:Y(q.y2)});
  });
  var dn=0;
  S.dims.forEach(function(d){
    if(d.ar){D.arrows.push(arExport(d,X,Y));return}      // una flecha no es una medida: no entra en las tablas, solo en el DXF
    var Ld=dist(d.x1,d.y1,d.x2,d.y2)/ppm,wr=parseMeasText(d.s);dn++;
    D.dims.push({id:d.id,lab:"C"+dn,s:d.s||"",written:wr,drawn:Ld,diff:wr==null?null:Ld-wr,x1:X(d.x1),y1:Y(d.y1),x2:X(d.x2),y2:Y(d.y2)});
  });
  return D;
}

/* ---------- formato de números según la unidad elegida ---------- */
function mf(v,unit){
  var u=MU[unit||measUnit],s=(v*u.f).toFixed(u.d);
  return/^-0(\.0+)?$/.test(s)?s.slice(1):s;
}
function mpt(x,y){return mf(x)+", "+mf(y)}

/* ---------- tablas: la misma información sirve para la pantalla, el CSV y el texto para copiar ----------
   flat=true separa X e Y en columnas propias (para Excel). */
function measSections(D,flat){
  var sec=[];
  sec.push({k:"walls",title:"Paredes ("+D.walls.length+")",
    head:flat?["Pared","De X","De Y","A X","A Y","Largo"]:["Pared","De (x, y)","A (x, y)","Largo"],al:flat?"lrrrrr":"lrrr",
    rows:D.walls.map(function(w){return flat?[w.lab,mf(w.x1),mf(w.y1),mf(w.x2),mf(w.y2),mf(w.L)]:[w.lab,mpt(w.x1,w.y1),mpt(w.x2,w.y2),mf(w.L)]})});
  sec.push({k:"wins",title:"Ventanas y puertas ("+D.wins.length+")",
    head:["Pieza","Tipo","Pared","Desde","Ancho","Alto","Antep.","Resto"],al:"lllrrrrr",
    rows:D.wins.map(function(v){return[v.lab,winKindName({k:v.k})+(v.ar?", "+arcoNombre(v.ar):""),v.wall,mf(v.desde),mf(v.ancho),mf(v.al),winHasSill(v.k)?mf(v.an):"—",mf(v.resto)]})});
  var rsec=rmSection(flat);if(rsec)sec.push(rsec);
  terrSecs(D,flat).forEach(function(q){sec.push(q)});
  var osec=obSection(D);if(osec)sec.push(osec);
  sec.push({k:"syms",title:"Símbolos ("+D.syms.length+")",
    head:["Ref.","X","Y","Pared","Dist.","Altura"],al:"lrrlrr",
    rows:D.syms.map(function(s){return[s.lab,mf(s.x),mf(s.y),s.wall||"—",s.dist==null?"—":mf(s.dist),s.alt==null?"—":mf(s.alt)]})});
  var tbs=D.syms.filter(function(s){return s.tw||s.th||s.td});
  if(tbs.length)sec.push({k:"tabs",title:"Tableros ("+tbs.length+")",
    head:["Ref.","Ancho","Alto","Fondo","Altura"],al:"lrrrr",
    rows:tbs.map(function(s){return[s.lab,s.tw?mf(s.tw):"—",s.th?mf(s.th):"—",s.td?mf(s.td):"—",s.alt==null?"—":mf(s.alt)]})});
  var rcs=rcSection(D);if(rcs)sec.push(rcs);
  sec.push({k:"dims",title:"Cotas del croquis ("+D.dims.length+")",
    head:["Cota","Escrita","Dibujada","Dif."],al:"lrrr",
    rows:D.dims.map(function(d){
      var dif="—";
      if(d.written!=null)dif=Math.abs(d.diff)<.05?(flat?"ok":"✓"):((d.diff>0?"+":"−")+mf(Math.abs(d.diff)));
      return[d.lab,d.s||"—",mf(d.drawn),dif];
    })});
  return sec;
}
function csvCell(v){v=String(v==null?"":v);return/[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
function measHeadLines(){
  return[["Medidas para dibujar"],["Unidades",MU[measUnit].nm],
    ["Origen (0,0)","esquina de abajo a la izquierda de las paredes; X hacia la derecha, Y hacia arriba"],
    ["De","punta izquierda (pared horizontal) o de abajo (pared vertical)"],[]];
}
function measCSV(D){
  var rows=measHeadLines();
  measSections(D,true).forEach(function(sc){
    rows.push([sc.title]);rows.push(sc.head);
    sc.rows.forEach(function(r){rows.push(r)});rows.push([]);
  });
  return rows.map(function(r){return r.map(csvCell).join(",")}).join("\r\n")+"\r\n";
}
function measTSV(D){
  var rows=measHeadLines();
  measSections(D,true).forEach(function(sc){
    rows.push([sc.title]);rows.push(sc.head);
    sc.rows.forEach(function(r){rows.push(r)});rows.push([]);
  });
  return rows.map(function(r){return r.map(function(c){return String(c).replace(/[\t\r\n]+/g," ")}).join("\t")}).join("\n")+"\n";
}

/* ---------- mini plano limpio (vista previa; con números cuando se usa en Medidas) ---------- */
function miniPlan(st,o){
  o=o||{};
  var svg=document.createElementNS(NS,"svg"),N=st.nodes,pts=[];
  svg.setAttribute("class","mini");svg.setAttribute("role","img");svg.setAttribute("aria-label",o.label||"Vista previa del plano");
  st.walls.forEach(function(w){var a=N[w.a],b=N[w.b];if(a&&b)pts.push([a.x,a.y],[b.x,b.y])});
  st.syms.forEach(function(s){pts.push([s.x,s.y])});
  if(!pts.length){
    svg.setAttribute("viewBox","0 0 200 90");
    el(svg,"text",{x:100,y:50,"text-anchor":"middle",style:"font:13px system-ui,sans-serif;fill:#667089"},"Todavía no hay nada");
    return svg;
  }
  var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  pts.forEach(function(p){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])});
  var span=Math.max(x1-x0,y1-y0,80),fs=span/30,sw=span/160,pad=fs*(o.labels?2.4:1.3);
  var vx=x0-pad,vy=y0-pad,vw=(x1-x0)+2*pad,vh=(y1-y0)+2*pad;
  svg.setAttribute("viewBox",[vx,vy,vw,vh].map(r1).join(" "));
  el(svg,"rect",{x:vx,y:vy,width:vw,height:vh,fill:"#fffefb"});
  var halo="paint-order:stroke;stroke:#fffefb;stroke-width:"+r1(sw*3)+"px;stroke-linejoin:round;";
  function lab(x,y,s,col,k){el(svg,"text",{x:r1(x),y:r1(y+fs*.3),"text-anchor":"middle",style:"font:700 "+r1(fs*(k||.75))+"px system-ui,sans-serif;fill:"+col+";"+halo},s)}
  var gw=el(svg,"g",{stroke:INK,"stroke-width":r1(sw*2.6),"stroke-linecap":"round",fill:"none"});
  st.walls.forEach(function(w){var a=N[w.a],b=N[w.b];if(a&&b)el(gw,"line",{x1:a.x,y1:a.y,x2:b.x,y2:b.y})});
  var gv=el(svg,"g",{stroke:GRN,"stroke-width":r1(sw*5.5),"stroke-linecap":"butt"});
  st.wins.forEach(function(v){
    var w=byId(st.walls,v.w),a=w&&N[w.a],b=w&&N[w.b];if(!a||!b)return;
    var dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,off=clamp(v.off,0,Math.max(0,L-6)),len=clamp(v.len,6,Math.max(6,L-off));
    el(gv,"line",{x1:a.x+ux*off,y1:a.y+uy*off,x2:a.x+ux*(off+len),y2:a.y+uy*(off+len),stroke:winIsDoor(v)?DOORC:GRN});
  });
  if(o.rl&&o.rl.length){                                                   // el recorrido: cada circuito con su color
    var gr=el(svg,"g",{fill:"none","stroke-width":r1(sw*2.2),"stroke-linecap":"round","stroke-linejoin":"round",opacity:.85});
    o.rl.forEach(function(q){el(gr,"polyline",{points:q.pts.map(function(p){return r1(p[0])+","+r1(p[1])}).join(" "),stroke:q.col})});
  }
  var r=fs*.46,refs=o.refs||{};
  st.syms.forEach(function(s){
    var gs=el(svg,"g",{stroke:RED,"stroke-width":r1(sw*1.7),fill:"#fffefb",opacity:s.on===0?.45:1,"stroke-linecap":"round"});
    var xs_=SYMX[s.t];
    if(s.t==="tab")el(gs,"rect",{x:r1(s.x-r*1.35),y:r1(s.y-r*.95),width:r1(r*2.7),height:r1(r*1.9)});
    else if(xs_&&(xs_.dx==="r"||xs_.dx==="q"))el(gs,"rect",{x:r1(s.x-r*1.35),y:r1(s.y-r*(xs_.dx==="q"?1.1:.8)),width:r1(r*2.7),height:r1(r*(xs_.dx==="q"?2.2:1.6))});
    else if(xs_&&xs_.dx==="t")el(gs,"polygon",{points:[[s.x,s.y-r*1.2],[s.x+r*1.3,s.y+r*.9],[s.x-r*1.3,s.y+r*.9]].map(function(q){return r1(q[0])+","+r1(q[1])}).join(" ")});
    else{
      var rr_=s.t==="luz"?r*1.2:r;
      el(gs,"circle",{cx:s.x,cy:s.y,r:r1(rr_)});
      if(s.t==="luz"){el(gs,"line",{x1:r1(s.x-rr_),y1:s.y,x2:r1(s.x+rr_),y2:s.y});el(gs,"line",{x1:s.x,y1:r1(s.y-rr_),x2:s.x,y2:r1(s.y+rr_)})}
      else if(s.t==="sw")el(gs,"line",{x1:r1(s.x+r*.6),y1:r1(s.y-r*.6),x2:r1(s.x+r*1.9),y2:r1(s.y-r*1.9)});
      else{el(gs,"line",{x1:r1(s.x-r*.4),y1:r1(s.y-r*1.5),x2:r1(s.x-r*.4),y2:r1(s.y+r*1.5)});el(gs,"line",{x1:r1(s.x+r*.4),y1:r1(s.y-r*1.5),x2:r1(s.x+r*.4),y2:r1(s.y+r*1.5)})}
    }
    if(o.labels&&refs[s.id])lab(s.x+r*2.3,s.y-r*1.6,refs[s.id],RED,.68);
  });
  if(o.rp)o.rp.forEach(function(q){                                         // las vueltas (V) y los registros (R) de la tabla de coordenadas
    el(svg,"circle",{cx:r1(q.px),cy:r1(q.py),r:r1(fs*.3),fill:q.col,stroke:"#fffefb","stroke-width":r1(sw*1.2)});
    lab(q.px+fs*.95,q.py-fs*.8,q.p,q.col,.62);
  });
  if(o.labels&&o.wl)st.walls.forEach(function(w){
    var a=N[w.a],b=N[w.b];if(!a||!b||!o.wl[w.id])return;
    var dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1;
    lab((a.x+b.x)/2-dy/L*fs*.95,(a.y+b.y)/2+dx/L*fs*.95,o.wl[w.id],INK,.74);
  });
  if(o.labels&&o.vl)st.wins.forEach(function(v){
    var w=byId(st.walls,v.w),a=w&&N[w.a],b=w&&N[w.b];if(!a||!b||!o.vl[v.id])return;
    var dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,m=(v.off+v.len/2);
    lab(a.x+dx/L*m+dy/L*fs*.95,a.y+dy/L*m-dx/L*fs*.95,o.vl[v.id],winIsDoor(v)?DOORC:DGRN,.74);
  });
  if(o.origin){
    var gx=el(svg,"g",{stroke:"#222","stroke-width":r1(sw*1.2)});
    el(gx,"line",{x1:o.origin.x,y1:o.origin.y,x2:r1(o.origin.x+fs*1.8),y2:o.origin.y});
    el(gx,"line",{x1:o.origin.x,y1:o.origin.y,x2:o.origin.x,y2:r1(o.origin.y-fs*1.8)});
    lab(o.origin.x-fs*.1,o.origin.y+fs*1.15,"0,0","#222",.7);
  }
  return svg;
}

/* ---------- números P y V sobre el plano (solo en pantalla; se prenden en Capas) ---------- */
function numTag(g,x,y,s,col){
  var w=Math.max(20,s.length*8.5+8);
  el(g,"rect",{x:r1(x-w/2),y:r1(y-9),width:r1(w),height:18,rx:5,fill:"#fff","fill-opacity":.92,stroke:col,"stroke-width":1.1});
  var t=el(g,"text",{x:r1(x),y:r1(y+4.4),"text-anchor":"middle","font-size":12.5},s);
  t.style.fill=col;t.style.fontFamily="system-ui,-apple-system,Segoe UI,Roboto,sans-serif";t.style.fontWeight="700";
}
function drawNums(g){
  var wl=wallLabs(),vl=winLabs();
  S.walls.forEach(function(w){
    var gm=wallGeom(w);if(!gm||!grpOn(w,true))return;
    numTag(g,(gm.A.x+gm.B.x)/2+gm.nx*17,(gm.A.y+gm.B.y)/2+gm.ny*17,wl[w.id],INK);
  });
  S.wins.forEach(function(v){
    var s=winSpan(v);if(!s||!grpOn(v,true))return;
    numTag(g,(s.x1+s.x2)/2-s.nx*17,(s.y1+s.y2)/2-s.ny*17,vl[v.id],winIsDoor(v)?DOORC:DGRN);
  });
  recDrawNums(g);
}

/* ---------- ZIP sin comprimir (la app solo deja guardar ciertos tipos de archivo y .dxf no está entre ellos) ---------- */
var CRCT=null;
function crc32(u8){
  if(!CRCT){CRCT=new Uint32Array(256);for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?(0xEDB88320^(c>>>1)):(c>>>1);CRCT[n]=c>>>0}}
  var c2=0xFFFFFFFF;for(var i=0;i<u8.length;i++)c2=CRCT[(c2^u8[i])&255]^(c2>>>8);
  return(c2^0xFFFFFFFF)>>>0;
}
function utf8(s){return new TextEncoder().encode(String(s))}
function makeZip(files){
  var now=new Date(),dt=(((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate())&0xFFFF,tm=((now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1))&0xFFFF;
  var parts=[],cd=[],off=0;
  function u16(n){return[n&255,(n>>8)&255]}
  function u32(n){return[n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255]}
  files.forEach(function(f){
    var nm=utf8(f.name),uf=nm.length>f.name.length?0x800:0,crc=crc32(f.data),body=f.comp||f.data,met=f.comp?8:0,sz=body.length,real=f.data.length;   // f.comp: ya comprimido (deflate)
    var lh=[0x50,0x4b,3,4].concat(u16(20),u16(uf),u16(met),u16(tm),u16(dt),u32(crc),u32(sz),u32(real),u16(nm.length),u16(0));
    parts.push(new Uint8Array(lh),nm,body);
    cd.push(new Uint8Array([0x50,0x4b,1,2].concat(u16(20),u16(20),u16(uf),u16(met),u16(tm),u16(dt),u32(crc),u32(sz),u32(real),u16(nm.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(off))),nm);
    off+=lh.length+nm.length+sz;
  });
  var cdSize=0;cd.forEach(function(p){cdSize+=p.length});
  var end=new Uint8Array([0x50,0x4b,5,6].concat(u16(0),u16(0),u16(files.length),u16(files.length),u32(cdSize),u32(off),u16(0)));
  var all=parts.concat(cd,[end]),tot=0;all.forEach(function(p){tot+=p.length});
  var out=new Uint8Array(tot),pos=0;all.forEach(function(p){out.set(p,pos);pos+=p.length});
  return out;
}

/* ---------- DXF (R12 en texto: lo abren AutoCAD, SketchUp Pro, LibreCAD y casi cualquier programa de dibujo) ---------- */
function dxfEsc(s){
  /* la puntuación rara se pasa a ASCII; las letras con acento van como \U+00F1 (así las lee AutoCAD sin depender de la codificación) */
  s=String(s==null?"":s).replace(/[\r\n\t]+/g," ").replace(/%%/g,"%")
    .replace(/[‐-―−]/g,"-").replace(/[‘’‚]/g,"'").replace(/[“”„«»]/g,'"')
    .replace(/…/g,"...").replace(/[·•]/g,"-").replace(/×/g,"x").replace(/≈/g,"~").replace(/[   ]/g," ");
  var o="";
  for(var i=0;i<s.length;i++){
    var c=s.charCodeAt(i);
    if(c<32||c===127)continue;
    if(c>=0xD800&&c<=0xDFFF){o+="?";continue}
    if(c<127)o+=s.charAt(i);else o+="\\U+"+("0000"+c.toString(16).toUpperCase()).slice(-4);
  }
  return o;
}
var DXFLAY=[["TUB_AGUA_FRIA",5],["TUB_AGUA_CALIENTE",1],["TUB_DRENAJE",30],["TUB_PLUVIAL",3],["TUB_VENTILACION",8],["0",7],["PAREDES_EJE",7],["FRAME",32],["VENTANAS",3],["PUERTAS",40],["CUARTOS",150],["TERRENO",30],["MUEBLES",140],["TOMAS",1],["LUCES",2],["INTERRUPTORES",6],["TABLERO",4],["EQUIPOS",5],["CAJAS",30],["TACHADOS",9],["COTAS",8],["FLECHAS",3],["TEXTOS",7],["NUMEROS",8],["RECORRIDO",3],["ORIGEN",1]];
function buildDXF(D,unit){
  var f=MU[unit].f,dec={m:4,cm:3,mm:2,ft:4,"in":3}[unit],ppm=S.ppm,E=[],ex={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};
  function F(v){var n=v*f;if(Math.abs(n)<Math.pow(10,-dec-1))n=0;return n.toFixed(dec)}
  function g(arr,c,v){arr.push(("  "+c).slice(-3));arr.push(String(v))}
  function e(c,v){g(E,c,v)}
  function pt(x,y){ex.x0=Math.min(ex.x0,x);ex.y0=Math.min(ex.y0,y);ex.x1=Math.max(ex.x1,x);ex.y1=Math.max(ex.y1,y)}
  function line(ly,x1,y1,x2,y2){pt(x1,y1);pt(x2,y2);e(0,"LINE");e(8,ly);e(10,F(x1));e(20,F(y1));e(30,F(0));e(11,F(x2));e(21,F(y2));e(31,F(0))}
  function circle(ly,x,y,r){pt(x-r,y-r);pt(x+r,y+r);e(0,"CIRCLE");e(8,ly);e(10,F(x));e(20,F(y));e(30,F(0));e(40,F(r))}
  function text(ly,x,y,hh,s,rot,just){
    s=dxfEsc(s);if(!s)return;
    pt(x,y);e(0,"TEXT");e(8,ly);e(10,F(x));e(20,F(y));e(30,F(0));e(40,F(hh));e(1,s);
    if(rot)e(50,(Math.round(rot*1000)/1000).toFixed(3));
    if(just){e(72,just);e(11,F(x));e(21,F(y));e(31,F(0))}
  }
  var HT=cotaHalf()/S.ppm;   // mitad del grueso de pared, en metros
  /* el frame: cada paral visto desde arriba (paredes de madera y de tabla yeso), a su tamaño */
  framePlanta().forEach(function(r){r.pts.forEach(function(a,i){var b=r.pts[(i+1)%r.pts.length];line("FRAME",D.X(a[0]),D.Y(a[1]),D.X(b[0]),D.Y(b[1]))})});
  /* paredes (ejes) y sus números */
  D.walls.forEach(function(w){
    line("PAREDES_EJE",w.x1,w.y1,w.x2,w.y2);
    var dx=w.x2-w.x1,dy=w.y2-w.y1,l=Math.hypot(dx,dy)||1;
    text("NUMEROS",(w.x1+w.x2)/2-dy/l*.22,(w.y1+w.y2)/2+dx/l*.22,.1,w.lab,0,1);
  });
  /* ventanas: un rectángulo del grueso de la pared sobre su tramo */
  D.wins.forEach(function(v){
    var dx=v.x2-v.x1,dy=v.y2-v.y1,l=Math.hypot(dx,dy)||1,nx=-dy/l*HT,ny=dx/l*HT,ly=(v.k==="d"||v.k==="c"||v.k==="h"||v.k==="g")?"PUERTAS":"VENTANAS";
    if(ly==="VENTANAS"){
      line(ly,v.x1+nx,v.y1+ny,v.x2+nx,v.y2+ny);line(ly,v.x1-nx,v.y1-ny,v.x2-nx,v.y2-ny);
    }
    line(ly,v.x1+nx,v.y1+ny,v.x1-nx,v.y1-ny);line(ly,v.x2+nx,v.y2+ny,v.x2-nx,v.y2-ny);
    if(v.k==="f"||v.k==="g"){line(ly,v.x1,v.y1,v.x2,v.y2)}
    if(v.k==="c"){
      line(ly,v.x1+nx*.4,v.y1+ny*.4,v.x1+dx*.56+nx*.4,v.y1+dy*.56+ny*.4);
      line(ly,v.x1+dx*.44-nx*.4,v.y1+dy*.44-ny*.4,v.x2-nx*.4,v.y2-ny*.4);
    }
    if(v.k==="d"){
      /* la hoja abierta y el arco por donde gira (en tramos cortos) */
      line(ly,v.hx,v.hy,v.ex,v.ey);
      var a0=Math.atan2(v.oy-v.hy,v.ox-v.hx),a1=Math.atan2(v.ey-v.hy,v.ex-v.hx),da=a1-a0,R=Math.hypot(v.ox-v.hx,v.oy-v.hy),i,pa,pb;
      while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
      for(i=0;i<12;i++){
        pa=a0+da*i/12;pb=a0+da*(i+1)/12;
        line(ly,v.hx+Math.cos(pa)*R,v.hy+Math.sin(pa)*R,v.hx+Math.cos(pb)*R,v.hy+Math.sin(pb)*R);
      }
    }
    text("NUMEROS",v.cx+dy/l*.22,v.cy-dx/l*.22,.1,v.lab,0,1);
  });
  /* cuartos: su contorno por dentro y el nombre con el área */
  RM_UK=unit;
  try{
    rmInfos().forEach(function(inf){
      if(!inf.ok||inf.dup)return;
      var pp=inf.poly.map(function(p){return[D.X(p[0]),D.Y(p[1])]}),k;
      for(k=0;k<pp.length;k++)line("CUARTOS",pp[k][0],pp[k][1],pp[(k+1)%pp.length][0],pp[(k+1)%pp.length][1]);
      text("CUARTOS",D.X(inf.lab[0]),D.Y(inf.lab[1]),.14,(inf.r.n||"Cuarto")+" "+rmA(inf.area)+" "+rmAU(),0,1);
    });
  }finally{RM_UK=""}
  /* gradas y muebles: el contorno a tamaño real (y en las gradas, los escalones y la flecha) */
  obDxf(D,line,text);
  /* tubería de agua y drenaje: una línea por tramo en la capa de su tipo, con el diámetro junto */
  pipesDxf(D,line,text);
  /* terreno: los linderos con el largo de cada lado y el nombre con el área */
  terrDxf(D,line,text,unit);
  /* símbolos: figura simple a tamaño real + su etiqueta (T1, L1, S1…) */
  var LY={t120:"TOMAS",t240:"TOMAS",luz:"LUCES",sw:"INTERRUPTORES",tab:"TABLERO"};
  D.syms.forEach(function(s){
    var ly=s.on?(LY[s.t]||(SYMX[s.t]&&SYMX[s.t].ly)||"TOMAS"):"TACHADOS",a=-s.rot*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a);
    function P(dx,dy){return[s.x+dx*ca-dy*sa,s.y+dx*sa+dy*ca]}
    function L2(ax,ay,bx,by){var p=P(ax,ay),q=P(bx,by);line(ly,p[0],p[1],q[0],q[1])}
    if(s.t==="tab"){
      L2(-.15,-.1,.15,-.1);L2(.15,-.1,.15,.1);L2(.15,.1,-.15,.1);L2(-.15,.1,-.15,-.1);L2(-.15,-.1,.15,.1);
    }else if(s.t==="luz"){
      circle(ly,s.x,s.y,.15);L2(-.15,0,.15,0);L2(0,-.15,0,.15);
    }else if(s.t==="sw"){
      circle(ly,s.x,s.y,.07);L2(.05,.05,.24,.24);
    }else if(SYMX[s.t]){
      var sp=SYMX[s.t],dw=(sp.dw||.3)/2,dh=(sp.dh||.2)/2;
      if(sp.dx==="r"){L2(-dw,-dh,dw,-dh);L2(dw,-dh,dw,dh);L2(dw,dh,-dw,dh);L2(-dw,dh,-dw,-dh)}
      else if(sp.dx==="q"){L2(-.12,-.12,.12,-.12);L2(.12,-.12,.12,.12);L2(.12,.12,-.12,.12);L2(-.12,.12,-.12,-.12)}
      else if(sp.dx==="t"){L2(0,.14,.14,-.1);L2(.14,-.1,-.14,-.1);L2(-.14,-.1,0,.14)}
      else if(sp.dx==="o"){circle(ly,s.x,s.y,.12);L2(-.045,-.17,-.045,.17);L2(.045,-.17,.045,.17)}
      else circle(ly,s.x,s.y,.14);
    }else{
      circle(ly,s.x,s.y,.12);L2(-.045,-.17,-.045,.17);L2(.045,-.17,.045,.17);
      if(s.t==="t240")circle(ly,s.x,s.y,.075);
    }
    if(!s.on){L2(-.2,-.2,.2,.2);L2(-.2,.2,.2,-.2)}
    text(ly,s.x+.2,s.y+.14,.09,s.lab,0);
    if(s.t==="t240"&&s.on)text(ly,s.x,s.y-.3,.07,"240 V",0,1);
  });
  /* recorrido de tubería (si está a la vista): una línea por tramo, con el nombre del circuito junto al tablero */
  var RC=(S.par&&S.par.rv)?recResult():null;
  if(RC&&RC.ok){
    var hcur=S.hojas?S.cur:0;
    RC.circuits.forEach(function(c){
      if(c.h!==hcur)return;
      c.segs.forEach(function(sg){if(sg.sh)return;for(var k=0;k<sg.pts.length-1;k++)line("RECORRIDO",D.X(sg.pts[k][0]),D.Y(sg.pts[k][1]),D.X(sg.pts[k+1][0]),D.Y(sg.pts[k+1][1]))});
      text("RECORRIDO",D.X(c.root.px)+.2,D.Y(c.root.py)-.3-.12*(c.n%4),.09,c.name+" "+c.label,0);
    });
  }
  /* textos del plano (sin el título, las notas y la firma de la hoja) */
  S.txts.forEach(function(t){
    if(t.ch)return;
    text("TEXTOS",D.X(t.x),D.Y(t.y),clamp(t.sz*.65/ppm,.08,.35),t.s,-(t.rot||0),t.an==="middle"?1:(t.an==="end"?2:0));
  });
  /* medidas escritas en el croquis */
  D.dims.forEach(function(d){
    line("COTAS",d.x1,d.y1,d.x2,d.y2);
    var dx=d.x2-d.x1,dy=d.y2-d.y1,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
    line("COTAS",d.x1-nx*.05,d.y1-ny*.05,d.x1+nx*.05,d.y1+ny*.05);line("COTAS",d.x2-nx*.05,d.y2-ny*.05,d.x2+nx*.05,d.y2+ny*.05);
    if(d.s){
      var ang=Math.atan2(dy,dx)*180/Math.PI;if(ang>90)ang-=180;if(ang<=-90)ang+=180;
      var sx=(ny<0||(ny===0&&nx<0))?-1:1;   // el texto va del lado de arriba de la línea
      text("COTAS",(d.x1+d.x2)/2+nx*sx*.09,(d.y1+d.y2)/2+ny*sx*.09,.09,d.s,ang,1);
    }
  });
  /* flechas del croquis: la curva en tramos, sus puntas y su nota */
  D.arrows.forEach(function(a){
    var k;
    for(k=0;k<a.pts.length-1;k++)line("FLECHAS",a.pts[k][0],a.pts[k][1],a.pts[k+1][0],a.pts[k+1][1]);
    a.heads.forEach(function(q){line("FLECHAS",q[0],q[1],q[2],q[3])});
    if(a.s)text("FLECHAS",a.tx,a.ty,.09,a.s,0,a.just);
  });
  /* origen */
  line("ORIGEN",0,0,.5,0);line("ORIGEN",0,0,0,.5);
  text("ORIGEN",.04,-.14,.08,"0,0",0);text("ORIGEN",.55,-.03,.08,"X",0);text("ORIGEN",-.03,.55,.08,"Y",0);
  if(ex.x0>ex.x1){ex={x0:0,y0:0,x1:1,y1:1}}
  /* armado del archivo */
  var H=[],T=[],i;
  g(H,0,"SECTION");g(H,2,"HEADER");
  g(H,9,"$ACADVER");g(H,1,"AC1009");
  g(H,9,"$DWGCODEPAGE");g(H,3,"ANSI_1252");
  g(H,9,"$INSBASE");g(H,10,"0.0");g(H,20,"0.0");g(H,30,"0.0");
  g(H,9,"$EXTMIN");g(H,10,F(ex.x0));g(H,20,F(ex.y0));g(H,30,"0.0");
  g(H,9,"$EXTMAX");g(H,10,F(ex.x1));g(H,20,F(ex.y1));g(H,30,"0.0");
  g(H,9,"$LIMMIN");g(H,10,"0.0");g(H,20,"0.0");
  g(H,9,"$LIMMAX");g(H,10,F(Math.max(12,ex.x1+2)));g(H,20,F(Math.max(9,ex.y1+2)));
  g(H,9,"$INSUNITS");g(H,70,{"in":1,ft:2,mm:4,cm:5,m:6}[unit]);g(H,9,"$LUNITS");g(H,70,2);g(H,9,"$LUPREC");g(H,70,4);
  g(H,9,"$TEXTSTYLE");g(H,7,"STANDARD");g(H,9,"$CLAYER");g(H,8,"0");
  g(H,0,"ENDSEC");
  g(T,0,"SECTION");g(T,2,"TABLES");
  g(T,0,"TABLE");g(T,2,"LTYPE");g(T,70,1);
  g(T,0,"LTYPE");g(T,2,"CONTINUOUS");g(T,70,0);g(T,3,"Solid line");g(T,72,65);g(T,73,0);g(T,40,"0.0");
  g(T,0,"ENDTAB");
  g(T,0,"TABLE");g(T,2,"LAYER");g(T,70,DXFLAY.length);
  DXFLAY.forEach(function(L){g(T,0,"LAYER");g(T,2,L[0]);g(T,70,0);g(T,62,L[1]);g(T,6,"CONTINUOUS")});
  g(T,0,"ENDTAB");
  g(T,0,"TABLE");g(T,2,"STYLE");g(T,70,1);
  g(T,0,"STYLE");g(T,2,"STANDARD");g(T,70,0);g(T,40,"0.0");g(T,41,"1.0");g(T,50,"0.0");g(T,71,0);g(T,42,"0.2");g(T,3,"txt");g(T,4,"");
  g(T,0,"ENDTAB");
  g(T,0,"ENDSEC");
  var B=[];g(B,0,"SECTION");g(B,2,"BLOCKS");g(B,0,"ENDSEC");
  var EN=[];g(EN,0,"SECTION");g(EN,2,"ENTITIES");
  var tail=[];g(tail,0,"ENDSEC");g(tail,0,"EOF");
  return H.concat(T,B,EN,E,tail).join("\r\n")+"\r\n";
}
function readmeText(Ds,unit){
  var D=Ds[0].D,u=MU[unit].nm,multi=Ds.length>1;
  return["PLANO PARA DIBUJAR EN CAD","",
    "Plano.dxf   Dibujo en 2D. Se abre en AutoCAD, SketchUp Pro (Archivo > Importar), LibreCAD y casi cualquier programa de dibujo.",
    "Medidas.csv Las mismas medidas en tablas (se abre en Excel u hoja de cálculo).","",
    "Unidades: "+u+". Al importar elige \""+u.charAt(0).toUpperCase()+u.slice(1)+"\".",
    "Origen (0,0): esquina de abajo a la izquierda de las paredes. X hacia la derecha, Y hacia arriba.",
    "Las paredes vienen como líneas por su eje (el centro de la pared); el grueso lo pones tú al dibujar.",
    "","Capas: PAREDES_EJE, FRAME (los parales de las paredes de madera y tabla yeso, vistos desde arriba), VENTANAS, PUERTAS, CUARTOS, MUEBLES (gradas y muebles), TOMAS, LUCES, INTERRUPTORES, TABLERO, EQUIPOS (aire acondicionado, ventilador, ducha…), CAJAS (registros de paso, octagonales, rectangulares y de concreto), TACHADOS, COTAS, FLECHAS, TEXTOS, NUMEROS (P = pared, V = ventana), RECORRIDO y ORIGEN.",
    ].concat(multi?["","Hay un archivo por hoja (nivel): "+Ds.map(function(q){return q.n}).join(", ")+". Todos empiezan en su propio 0,0; si vas a apilarlos, súbelos en Z o muévelos tú."]:[]).concat([
    "","Capa RECORRIDO: el recorrido de tubería (una línea por tramo), solo si estaba a la vista en el plano.",
    "Capas TUB_AGUA_FRIA, TUB_AGUA_CALIENTE, TUB_DRENAJE, TUB_PLUVIAL y TUB_VENTILACION: la tubería de agua y drenaje (una línea por tramo, con el diámetro en pulgadas escrito al lado).",
    Ds.map(function(q){return(multi?q.n+": ":"")+"Paredes: "+q.D.walls.length+" · Ventanas: "+q.D.wins.length+" · Símbolos: "+q.D.syms.length}).join("\r\n"),""]).join("\r\n");
}

/* ---------- avisos, copiar y guardar ---------- */
function copyText(txt,ta,say,okMsg){
  function fb(){
    ta.value=txt;ta.hidden=false;ta.focus();ta.select();try{ta.setSelectionRange(0,txt.length)}catch(_){}
    var ok=false;try{ok=document.execCommand("copy")}catch(_){}
    say(ok?okMsg:"Mantén presionado el texto de abajo y elige Copiar.",!ok);
  }
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(function(){say(okMsg)},fb);
  else fb();
}
function saveFile(name,data,say,okMsg,noDL){
  if(!DL){say(noDL||"Aquí no se pueden guardar archivos.",true);return Promise.resolve(false)}
  return DL.save({filename:name,data:data}).then(function(){say(okMsg);return true},function(err){
    var c=err&&err.code;
    if(c==="declined")return false;
    say(c==="host_unavailable"||c==="unavailable"||c==="not_granted"?(noDL||"Tu app no deja guardar archivos."):"No se pudo guardar el archivo.",true);
    return false;
  });
}
function fileSafe(n){return String(n).replace(/[^A-Za-z0-9\u00c0-\u024f _.-]/g,"").trim().slice(0,30)||"hoja"}
function exportDXF(say){
  /* un DXF y un CSV por hoja (nivel); con una sola hoja se llaman Plano.dxf y Medidas.csv */
  var hv=hojaViews().filter(function(v){return!hojaEsDet(v.i,S)}),multi=hv.length>1,unit=measUnit,files=[],Ds=[],zip,prev=S;    // una hoja de detalle repite lo de su nivel
  try{
    hv.forEach(function(v){
      S=viewHoja(v.i,prev);
      try{
        var D=measData();
        if(!D.walls.length&&!D.syms.length)return;
        var suf=multi?" - "+fileSafe(v.n):"";
        Ds.push({D:D,n:v.n});
        files.push({name:"Plano"+suf+".dxf",data:utf8(buildDXF(D,unit))},{name:"Medidas"+suf+".csv",data:utf8("\ufeff"+measCSV(D))});
      }finally{S=prev}
    });
    if(!files.length){say("Todavía no hay nada que pasar al DXF.",true);return}
    files.push({name:"Leeme.txt",data:utf8(readmeText(Ds,unit))});
    zip=makeZip(files);
  }catch(err){S=prev;say("No se pudo armar el DXF.",true);return}
  saveFile("Plano para CAD en "+MU[unit].nm+".zip",new Blob([zip],{type:"application/zip"}),say,
    "Guardado. Descomprime el .zip y abre Plano.dxf en AutoCAD o SketchUp Pro.",
    "Aquí no se pueden guardar archivos. Mándame la copia del plano ("+(dockOn()?"Guardar y abrir":"menú ⋯ › Copia del plano")+") y te armo el DXF.");
}

/* ---------- vista «Medidas» dentro de la pestaña Lista ---------- */
function mtable(sc){
  if(!sc.rows.length)return h("p",{class:"mnone",text:"Ninguna por ahora."});
  var th=h("tr",{},sc.head.map(function(t,i){return h("th",{class:sc.al.charAt(i)==="r"?"r":"",text:t})}));
  var tb=sc.rows.map(function(r){return h("tr",{},r.map(function(c,i){return h("td",{class:sc.al.charAt(i)==="r"?"r":"",text:c})}))});
  return h("div",{class:"mt-wrap"},[h("table",{class:"mt"},[h("thead",{},[th]),h("tbody",{},tb)])]);
}
function renderMeasView(){
  var box=$("measPage"),D=measData();
  if(!measPref){var uk=unKey();measUnit=(uk==="in"||uk==="m"||uk==="cm"||uk==="mm")?uk:"ft"}/* sin elección propia, las medidas salen en la unidad del plano */
  box.textContent="";
  var msg=h("p",{class:"mmsg"}),ta=h("textarea",{class:"mcopy",readonly:"readonly","aria-label":"Texto para copiar",rows:"6"});ta.hidden=true;
  function say(t,bad){msg.textContent=t;msg.className="mmsg"+(bad?" bad":"")}
  box.appendChild(h("h1",{text:"Medidas para dibujar"}));
  box.appendChild(h("p",{class:"ms0",text:"Para pasar el croquis a AutoCAD, SketchUp u otro programa, o para dibujarlo a mano. Salen del dibujo del plano: si el croquis no estaba a escala, corrige el largo de las paredes (tócalas y escribe cuánto miden)."}));
  box.appendChild(h("div",{class:"mini-wrap"},[miniPlan(S,{labels:true,wl:wallLabs(),vl:winLabs(),refs:computeRefs(),origin:D.hasWalls?{x:D.ox,y:D.oy}:null,rl:D.recLines,rp:D.rec.filter(function(q){return q.k==="vu"||q.k==="rg"}),label:"Plano con números de paredes, ventanas y símbolos"+(D.rec.length?" y con el recorrido del tubo":"")})]));
  box.appendChild(h("p",{class:"ml",text:"P = pared · V = ventana · T, E, L, S = tomas, 240 V, luces, interruptores; AC, VT, EX y las demás letras son los símbolos de «Más». El punto 0,0 es la esquina de abajo a la izquierda."}));
  var us=h("div",{class:"useg"},[h("span",{text:"Unidades"})]);
  ["m","cm","mm","ft","in"].forEach(function(k){
    us.appendChild(mkBtn(MU[k].ab,"mini"+(k===measUnit?" on":""),function(){measUnit=k;saveMeasPrefs();renderMeasView()},"Unidades en "+MU[k].nm));
  });
  box.appendChild(us);
  box.appendChild(h("div",{class:"macts"},[
    mkBtn("Guardar DXF (AutoCAD, SketchUp)","on wide",function(){exportDXF(say)},"Guardar el plano para AutoCAD o SketchUp (archivo zip con el DXF)"),
    mkBtn("Copiar tablas","",function(){copyText(measTSV(D),ta,say,"Tablas copiadas. Pégalas en una nota, en Excel o en una hoja de cálculo.")}),
    mkBtn("Guardar CSV","",function(){saveFile("Medidas para dibujar.csv","\ufeff"+measCSV(D),say,"Guardado.","Aquí no se pueden guardar archivos. Usa «Copiar tablas».")})
  ]));
  box.appendChild(msg);box.appendChild(ta);
  var sum=[];
  if(D.hasWalls)sum.push("Ocupa "+mf(D.W)+" × "+mf(D.H)+" "+MU[measUnit].ab+" (ancho × largo).");
  sum.push(D.walls.length+" paredes"+(D.walls.length?" que suman "+mf(D.sumL)+" "+MU[measUnit].ab:"")+" · "+D.wins.length+" ventanas · "+D.syms.length+" símbolos.");
  if(hojaCount()>1)sum.push("Estas medidas son de la hoja «"+hojaViews()[S.cur].n+"». «Guardar DXF» guarda todas las hojas, cada una en su archivo.");
  box.appendChild(h("div",{class:"msum"},sum.map(function(t){return h("div",{text:t})})));
  var unitTxt=MU[measUnit].ab;
  measSections(D,false).forEach(function(sc){
    box.appendChild(h("h2",{id:"ms-"+sc.k,text:sc.title+(sc.rows.length?" · "+unitTxt:"")}));
    box.appendChild(mtable(sc));
  });
  box.appendChild(h("div",{class:"mnotes"},[
    h("div",{text:"«De» es la punta de la izquierda (pared horizontal) o la de abajo (pared vertical). «Desde» se mide desde esa punta, «Resto» es lo que queda hasta la otra."}),
    h("div",{text:"«Dist.» es lo que separa el símbolo de la pared más cercana, hasta el centro de la pared. «Altura» es a la que se monta (la de siempre, o la que le pusiste a esa pieza)."}),
    h("div",{text:"«Recorrido: coordenadas» lista por circuito el tablero, cada caja, cada vuelta del tubo (V) y cada registro (R): su X, Y, la altura del punto y por dónde va el tubo: por arriba (Techo), por abajo (Piso) o por la Pared a esa altura. La flecha dice cuánto sube (↑) o baja (↓) el tubo en vertical hasta ese punto. Las vueltas y los registros tienen su número en el dibujo de arriba y, con «Números» en Capas, también en el plano."}),
    h("div",{text:"«Dibujada» sale del dibujo. Si no coincide con la «Escrita», manda la escrita. Para ajustar la escala: toca una pared y «Calibrar»."}),
    h("div",{text:"«Guardar DXF» baja un .zip con Plano.dxf (el dibujo), Medidas.csv y un Leeme. El .dxf viene en 2D, con capas, y sus paredes son líneas por el eje."}),
    h("div",{text:"Para ver los números P y V sobre el plano: botón Capas › Números."})
  ]));
}
function setListMode(m){listMode=m;refreshList();var v=$("viewList");if(v)v.scrollTop=0}
function refreshList(){
  var m=listMode;
  $("listPage").hidden=m!=="mat";$("measPage").hidden=m!=="meas";$("prPage").hidden=m!=="prec";$("carPage").hidden=m!=="car";$("uniPage").hidden=m!=="uni";
  $("segMat").classList.toggle("on",m==="mat");$("segPre").classList.toggle("on",m==="prec");$("segCar").classList.toggle("on",m==="car");$("segMed").classList.toggle("on",m==="meas");$("segUni").classList.toggle("on",m==="uni");
  if(m==="uni")renderUnifilar();else if(m==="meas")renderMeasView();else if(m==="prec")renderPrecios();else if(m==="car")renderCargas();else renderListView();
}
