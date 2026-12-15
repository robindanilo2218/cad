/* ================= RECORRIDO: qué interruptor prende cada luz, circuitos desde el tablero y metros reales de tubo y cable =================
   Todo se calcula (no se guarda): sale de dónde pusiste el tablero, los interruptores, las luces y las tomas.
   Solo se guardan los enlaces que cambies a mano (S.links: interruptor → luces) y los ajustes (S.par).
   El tubo va por el techo (losa) en líneas rectas con vueltas en L y baja a cada caja de pared. Cada circuito sale del
   tablero, recorre sus cajas por el camino más corto (árbol de mínima longitud) y el interruptor cuelga de una luz suya. */
var REC_COL=["#0b8f8c","#d9730d","#7b2cbf","#c2185b","#2e7d32","#1565c0","#8a5a2b","#b8860b"];
/* altura (m) a la que queda la caja de equipos de pared; las luces de techo no bajan */
var REC_H={apl:2,ref:2.4,emerg:2.2,ext:2.3,ac:2.2,ducha:2.1,cal:1.6,est:.5,bomba:.6};
var REC_BRK={"15":"15 A","20":"20 A",d20:"20 A","2p30":"2 polos 30 A","2p40":"2 polos 40 A"};

function recKind(t){
  if(t==="tab")return"tab";
  if(t==="sw"||t==="sw2"||t==="sw3")return"int";
  if(t==="t120"||t==="gfci")return"toma";
  if(t==="t240"||t==="ac"||t==="ducha"||t==="cal"||t==="est"||t==="bomba")return"ded";
  if(t==="luz"||t==="apl"||t==="ref"||t==="emerg"||t==="lin"||t==="vent"||t==="ext")return"luz";
  return"";
}
function recPar(){
  var p=S.par||{};
  function n(v,d,lo,hi){v=Number(v);return(v>=lo&&v<=hi)?v:d}
  return{H:n(p.ht,2.6,2,6),hs:n(p.hs,1.2,.5,2.5),hc:n(p.hc,.4,0,2),hp:n(p.hp,1.5,.5,2.5),piso:p.pt==="p",
    nl:Math.round(n(p.nl,10,1,40)),nt:Math.round(n(p.nt,4,1,20)),use:p.rc!==0,show:!!p.rv};
}
/* altura de la caja (m); null si va pegada al techo */
function recHeight(t,P){
  var k=recKind(t);
  if(k==="int")return P.hs;
  if(k==="tab")return P.hp;
  if(t==="t120"||t==="gfci"||t==="t240")return P.hc;
  return REC_H[t]!=null?REC_H[t]:null;
}
/* metros de tubo que bajan (o suben, si va por el piso) desde el tubo principal hasta la caja */
function recDrop(t,P,porPiso){
  var hh=recHeight(t,P);if(hh==null)return 0;
  return porPiso?hh:Math.max(0,P.H-hh);
}
function recMan(a,b){return Math.abs(a.x-b.x)+Math.abs(a.y-b.y)}
function recLoad(s,v,refs){return{id:s.id,t:s.t,ref:refs[s.id]||"",h:v.i,px:s.x,py:s.y,x:s.x/v.ppm,y:s.y/v.ppm}}
function recRefKey(r){return String(r).replace(/\d+/,function(d){return("0000"+d).slice(-4)})}
function recRefs(list){
  var a=list.map(function(q){return q.ref}).sort(function(x,y){return recRefKey(x)<recRefKey(y)?-1:1});
  return a.length>4?a.slice(0,3).join(", ")+" y "+(a.length-3)+" más":a.join(", ");
}
function recM(x){return Math.round(x*10)/10}

/* ---------- qué interruptor prende cada luz ---------- */
function recGroups(v,refs){
  var luces=[],sws=[];
  v.syms.forEach(function(s){
    if(s.on===0)return;
    var k=recKind(s.t);
    if(k==="luz")luces.push(recLoad(s,v,refs));else if(k==="int")sws.push(recLoad(s,v,refs));
  });
  var groups=[],gOf={},used={};
  /* los de 3 vías van de a dos: se emparejan los más cercanos y prenden las mismas luces */
  var s3=sws.filter(function(q){return q.t==="sw3"}),prs=[];
  for(var i=0;i<s3.length;i++)for(var j=i+1;j<s3.length;j++)prs.push([recMan(s3[i],s3[j]),i,j]);
  prs.sort(function(a,b){return a[0]-b[0]});
  prs.forEach(function(p){
    var a=s3[p[1]],b=s3[p[2]];if(used[a.id]||used[b.id])return;
    used[a.id]=used[b.id]=1;
    var g={sws:[a,b],luces:[],h:v.i};groups.push(g);gOf[a.id]=gOf[b.id]=g;
  });
  sws.forEach(function(q){if(!used[q.id]){var g={sws:[q],luces:[],h:v.i};groups.push(g);gOf[q.id]=g}});
  /* a mano (S.links) manda; lo demás se enlaza solo con el interruptor más cercano. «-» = luz sin interruptor */
  var man={};
  if(S.links)Object.keys(S.links).forEach(function(k){(S.links[k]||[]).forEach(function(id){man[id]=k})});
  var sueltas=[];
  luces.forEach(function(l){
    var sid=man[l.id],g=null;
    if(sid==="-"){sueltas.push(l);return}
    if(sid)g=gOf[sid]||null;
    if(!g&&sws.length){var best=1e18;sws.forEach(function(q){var d=recMan(l,q);if(d<best){best=d;g=gOf[q.id]}})}
    if(g)g.luces.push(l);else sueltas.push(l);
  });
  sueltas.forEach(function(l){groups.push({sws:[],luces:[l],h:v.i})});
  return groups;
}
function recCen(g){
  var a=g.luces.length?g.luces:g.sws,x=0,y=0;
  a.forEach(function(q){x+=q.x;y+=q.y});
  return{x:x/a.length,y:y/a.length};
}

/* ---------- repartir en circuitos: se recorre el árbol desde el tablero y se corta en pedazos parejos ---------- */
function recSplit(items,root,cap){
  var n=items.length;if(!n)return[];
  var W=0;items.forEach(function(it){W+=it.w});
  var k=Math.max(1,Math.ceil(W/cap)),tgt=Math.max(1,Math.ceil(W/k));
  var d=[],par=[],done=[],kids=[],i,j;
  for(i=0;i<=n;i++)kids.push([]);
  for(i=0;i<n;i++){d[i]=recMan(items[i],root);par[i]=n;done[i]=false}
  for(var c=0;c<n;c++){
    var b=-1;for(j=0;j<n;j++)if(!done[j]&&(b<0||d[j]<d[b]))b=j;
    done[b]=true;kids[par[b]].push(b);
    for(j=0;j<n;j++)if(!done[j]){var dd=recMan(items[j],items[b]);if(dd<d[j]){d[j]=dd;par[j]=b}}
  }
  var order=[];
  (function dfs(u){kids[u].forEach(function(q){order.push(q);dfs(q)})})(n);
  var out=[],cur=[],cw=0;
  order.forEach(function(q){
    var w=items[q].w;
    if(cur.length&&(cw+w>cap||cw>=tgt)){out.push(cur);cur=[];cw=0}
    cur.push(items[q]);cw+=w;
  });
  if(cur.length)out.push(cur);
  return out;
}

/* ---------- el recorrido de un circuito ---------- */
function recRoute(root,boxes,leaves){
  var nodes=[root].concat(boxes),n=nodes.length,edges=[],inT=[true],d=[],par=[],i,j;
  for(i=1;i<n;i++){d[i]=recMan(nodes[i],root);par[i]=0;inT[i]=false}
  for(var c=1;c<n;c++){
    var b=-1;for(j=1;j<n;j++)if(!inT[j]&&(b<0||d[j]<d[b]))b=j;
    inT[b]=true;edges.push({a:nodes[par[b]],b:nodes[b],leaf:false});
    for(j=1;j<n;j++)if(!inT[j]){var dd=recMan(nodes[j],nodes[b]);if(dd<d[j]){d[j]=dd;par[j]=b}}
  }
  leaves.forEach(function(lf){
    var cand=lf.near&&lf.near.length?lf.near:boxes,best=null,bd=1e18;
    cand.forEach(function(q){var dd=recMan(q,lf.sw);if(dd<bd){bd=dd;best=q}});
    edges.push({a:best||root,b:lf.sw,leaf:true});
  });
  return edges;
}
/* puntos (en px) de la ruta en L entre dos cajas: primero por el eje donde hay más distancia */
function recPath(a,b){
  var dx=b.px-a.px,dy=b.py-a.py;
  if(Math.abs(dx)<1.5||Math.abs(dy)<1.5)return[[a.px,a.py],[b.px,b.py]];
  return Math.abs(dx)>=Math.abs(dy)?[[a.px,a.py],[b.px,a.py],[b.px,b.py]]:[[a.px,a.py],[a.px,b.py],[b.px,b.py]];
}
function recMake(R,P,kind,pn,h,root,boxes,leaves,n){
  var edges=recRoute(root,boxes,leaves),m=0,segs=[];
  edges.forEach(function(e){m+=recMan(e.a,e.b);segs.push({pts:recPath(e.a,e.b),leaf:e.leaf})});
  var porPiso=P.piso&&kind!=="luz",drops=0,nd=0;
  var todos=boxes.concat(leaves.map(function(l){return l.sw}));
  todos.forEach(function(q){var dr=recDrop(q.t,P,porPiso&&recKind(q.t)!=="int");if(dr>0){drops+=dr;nd++}});
  var pd=porPiso?P.hp:Math.max(0,P.H-P.hp);
  var rz=root.remote?Math.abs(pn.h-h)*(P.H+.25):0;
  var tubo=m+drops+pd+rz,cab,brk,label;
  if(kind==="luz"){cab="14";brk="15";label="Luces"}
  else if(kind==="toma"){cab="12";brk="20";label="Tomas"}
  else{
    var t=boxes[0].t,sp=SYMX[t]||{};
    cab=t==="t240"?"10":(sp.cab||"12");brk=t==="t240"?"2p30":(sp.brk||"20");label=SYMNAME[t]||t;
  }
  var c={name:"C"+n,n:n,kind:kind,h:h,panel:pn.ref,pid:pn.id,label:label,cab:cab,brk:brk,col:REC_COL[(n-1)%REC_COL.length],
    refs:recRefs(todos),sal:todos.length,m:m,drops:drops,nd:nd,pd:pd,rz:rz,tubo:tubo,segs:segs,
    root:{px:root.px,py:root.py,remote:!!root.remote,ref:pn.ref,ph:pn.h}};
  R.tubo+=tubo;R.cab[cab]=(R.cab[cab]||0)+tubo*3;R.sal+=c.sal;
  return c;
}

/* ---------- todo el cálculo (con memoria: solo se rehace si algo cambió) ---------- */
function recCompute(){
  var P=recPar(),views=hojaViews(),refs=computeRefs();
  var R={ok:false,P:P,circuits:[],tubo:0,cab:{},sal:0,swOf:{},luzOf:{},noPanel:false,nPan:0,sinSw:[],swVacio:[]};
  var panels=[];
  views.forEach(function(v){v.syms.forEach(function(s){if(s.on!==0&&s.t==="tab")panels.push(recLoad(s,v,refs))})});
  R.nPan=panels.length;
  if(!panels.length){R.noPanel=true;return R}
  function cerca(q){
    var c=panels.filter(function(p){return p.h===q.h});if(!c.length)c=panels;
    var b=c[0],bd=1e18;c.forEach(function(p){var d=recMan(p,q);if(d<bd){bd=d;b=p}});return b;
  }
  var per={};panels.forEach(function(p){per[p.id]={luz:[],toma:[],ded:[]}});
  views.forEach(function(v){
    recGroups(v,refs).forEach(function(g){
      var c=recCen(g),pn=cerca({h:v.i,x:c.x,y:c.y});
      per[pn.id].luz.push({g:g,x:c.x,y:c.y,w:g.luces.length});
      g.luces.forEach(function(l){R.swOf[l.id]=g.sws.map(function(q){return q.id})});
      g.sws.forEach(function(q){R.luzOf[q.id]=g.luces.map(function(l){return l.id})});
      if(!g.sws.length)g.luces.forEach(function(l){R.sinSw.push(l.ref)});
      else if(!g.luces.length)g.sws.forEach(function(q){R.swVacio.push(q.ref)});
    });
    v.syms.forEach(function(s){
      if(s.on===0)return;
      var k=recKind(s.t);if(k!=="toma"&&k!=="ded")return;
      var l=recLoad(s,v,refs);per[cerca(l).id][k].push(l);
    });
  });
  function raiz(pn,h){
    if(pn.h===h)return{x:pn.x,y:pn.y,px:pn.px,py:pn.py,remote:false};
    var pp=views[h].ppm;return{x:pn.x,y:pn.y,px:pn.x*pp,py:pn.y*pp,remote:true};
  }
  function porHoja(arr,hOf){
    var by={};arr.forEach(function(q){var h=hOf(q);(by[h]=by[h]||[]).push(q)});
    return Object.keys(by).map(Number).sort(function(a,b){return a-b}).map(function(h){return{h:h,list:by[h]}});
  }
  var n=0;
  panels.forEach(function(pn){
    var d=per[pn.id];
    porHoja(d.luz,function(it){return it.g.h}).forEach(function(hh){
      var root=raiz(pn,hh.h);
      recSplit(hh.list,root,P.nl).forEach(function(ch){
        var boxes=[],leaves=[];
        ch.forEach(function(it){
          it.g.luces.forEach(function(l){boxes.push(l)});
          it.g.sws.forEach(function(q){leaves.push({sw:q,near:it.g.luces})});
        });
        if(!boxes.length&&!leaves.length)return;
        R.circuits.push(recMake(R,P,"luz",pn,hh.h,root,boxes,leaves,++n));
      });
    });
    porHoja(d.toma,function(l){return l.h}).forEach(function(hh){
      var root=raiz(pn,hh.h);
      recSplit(hh.list.map(function(l){return{l:l,x:l.x,y:l.y,w:1}}),root,P.nt).forEach(function(ch){
        R.circuits.push(recMake(R,P,"toma",pn,hh.h,root,ch.map(function(it){return it.l}),[],++n));
      });
    });
    d.ded.sort(function(a,b){return recRefKey(a.ref)<recRefKey(b.ref)?-1:1}).forEach(function(l){
      R.circuits.push(recMake(R,P,"ded",pn,l.h,raiz(pn,l.h),[l],[],++n));
    });
  });
  R.ok=R.circuits.length>0;
  return R;
}
var _rec={sig:"",res:null};
function recSig(){
  var a=[JSON.stringify(S.par||0),JSON.stringify(S.links||0)];
  hojaViews().forEach(function(v){
    a.push(v.id+"|"+v.ppm);
    v.syms.forEach(function(s){a.push(s.id+","+s.t+","+s.x+","+s.y+","+(s.on===0?0:1))});
  });
  return a.join(";");
}
function recResult(){
  var k=recSig();
  if(_rec.sig!==k||!_rec.res){_rec.res=recCompute();_rec.sig=k}
  return _rec.res;
}

/* ---------- se dibuja sobre el plano (debajo de los símbolos) ---------- */
function drawRecorrido(g){
  if(!S.par||!S.par.rv)return;
  var R=recResult();if(!R.ok)return;
  var cur=S.hojas?S.cur:0,aqui=R.circuits.filter(function(c){return c.h===cur});
  /* los nombres de los circuitos van en rueda alrededor del tablero, cada uno con el color de su línea */
  var rueda={};
  aqui.forEach(function(c){var k=Math.round(c.root.px)+","+Math.round(c.root.py);(rueda[k]=rueda[k]||[]).push(c)});
  Object.keys(rueda).forEach(function(k){
    var l=rueda[k],n=l.length;
    l.forEach(function(c,i){
      var a=-Math.PI/2+2*Math.PI*i/n,r=n>6?40:34;
      tx(g,c.root.px+Math.cos(a)*r,c.root.py+Math.sin(a)*r+4.5,c.name,{size:13.5,fill:c.col,anchor:"middle",cls:"hand",jit:.3});
    });
  });
  var vistos={};
  aqui.forEach(function(c){
    if(!c.root.remote)return;
    var k=Math.round(c.root.px)+","+Math.round(c.root.py);if(vistos[k])return;vistos[k]=1;
    var hv=hojaViews()[c.root.ph];
    tx(g,c.root.px,c.root.py+(rueda[k]&&rueda[k].length>6?58:52),"el tubo sube del tablero ("+(hv?hv.n:"otra hoja")+")",{size:12.5,fill:c.col,anchor:"middle",cls:"hand",jit:.3});
  });
  aqui.forEach(function(c){
    c.segs.forEach(function(sg,si){
      srand(hashStr(c.name+"|"+si));
      var pts=[];
      for(var k=0;k<sg.pts.length-1;k++){
        var a=sg.pts[k],b=sg.pts[k+1],s=lp(a[0],a[1],b[0],b[1],.45,0);
        pts=pts.concat(k?s.slice(1):s);
      }
      var p=pen(g,pts,c.col,sg.leaf?1.8:2.5,.82);
      p.setAttribute("stroke-dasharray",sg.leaf?"2 5":"11 5");
    });
    if(c.root.remote){
      /* el tablero está en otra hoja: aquí se marca de dónde sube el tubo */
      circ(g,c.root.px,c.root.py,9,c.col,1.8,.9);
    }
  });
}

/* ---------- modo «enlazar»: tocar luces para decir cuáles prende un interruptor (o el interruptor de una luz) ---------- */
function symById(id){for(var i=0;i<S.syms.length;i++)if(S.syms[i].id===id)return S.syms[i];return null}
function drawLinkMode(g){
  if(!alignMode)return;
  var R=recResult(),sid=alignMode.link,lid=alignMode.linkLuz,i;
  function halo(s,col){el(g,"circle",{cx:s.x,cy:s.y,r:21,fill:"none",stroke:col,"stroke-width":2.6,"stroke-dasharray":"4 4"})}
  function hilo(a,b){
    srand(hashStr(a.id+b.id));
    var p=pen(g,lp(a.x,a.y,b.x,b.y,.8,0),SELC,2.2,.9);p.setAttribute("stroke-dasharray","3 6");
  }
  if(sid){
    var sw=symById(sid);if(!sw)return;
    halo(sw,SELC);
    (R.luzOf[sid]||[]).forEach(function(id){var l=symById(id);if(l){hilo(sw,l);halo(l,SELC)}});
  }else if(lid){
    var l0=symById(lid);if(!l0)return;
    halo(l0,SELC);
    (R.swOf[lid]||[]).forEach(function(id){var q=symById(id);if(q){hilo(q,l0);halo(q,SELC)}});
  }
}
function startLink(mode){
  cancelAlign();alignMode=mode;renderInsp();render();
}
function endLink(){cancelAlign();render()}
/* se toca una pieza mientras se enlaza: true si ya se atendió */
function applyLink(p){
  var hit=pickObj(p,true);
  if(!hit||hit.kind!=="sym"){toast(alignMode.link?"Toca una luz del plano":"Toca un interruptor del plano");return}
  var o=symById(hit.id);if(!o)return;
  var k=recKind(o.t),R=recResult();
  if(alignMode.link){
    if(k!=="luz"){toast("Toca una luz, no "+(SYMNAME[o.t]||"eso").toLowerCase());return}
    var sw=alignMode.link,eff=R.swOf[o.id]||[];
    recMoveLink(o.id,eff.indexOf(sw)>=0?"-":sw);
    toast(eff.indexOf(sw)>=0?"Esa luz ya no la prende este interruptor":"Esa luz ahora la prende este interruptor");
  }else{
    if(k!=="int"){toast("Toca un interruptor, no "+(SYMNAME[o.t]||"eso").toLowerCase());return}
    recMoveLink(alignMode.linkLuz,o.id);
    toast("Listo: esa luz ahora la prende ese interruptor");
  }
}
/* pasa la luz a la lista de otro interruptor («-» = sin interruptor) */
function recMoveLink(lid,swId){
  var L=S.links||(S.links={});
  Object.keys(L).forEach(function(k){L[k]=L[k].filter(function(x){return x!==lid});if(!L[k].length)delete L[k]});
  (L[swId]=L[swId]||[]).push(lid);
  commit();
}
/* vuelve a dejar que el plano elija solo las luces de ese interruptor */
function recAuto(swId){
  var L=S.links;if(!L)return;
  var lights=L[swId]||[];delete L[swId];
  if(L["-"])L["-"]=L["-"].filter(function(x){return lights.indexOf(x)<0});
  if(L["-"]&&!L["-"].length)delete L["-"];
  if(!Object.keys(L).length)delete S.links;
  commit();toast("Luces elegidas otra vez por cercanía");
}
function recLinkInsp(box){
  var sw=!!alignMode.link;
  box.appendChild(h("div",{class:"alt",text:sw?"Toca las luces que prende este interruptor. Toca una otra vez para soltarla.":"Toca el interruptor que prende esta luz."}));
  if(sw)box.appendChild(mkBtn("Automático","",function(){recAuto(alignMode.link)},"Volver a elegir solas las luces más cercanas"));
  box.appendChild(mkBtn("Listo","on",endLink));
}
/* lo que dice la barra de una pieza: qué prende o quién la prende */
function recInfo(o){
  var k=recKind(o.t);if(k!=="int"&&k!=="luz")return"";
  var R=recResult(),refs=computeRefs();
  if(k==="luz"){
    var s=R.swOf[o.id];if(!s)return"";
    return s.length?"la prende "+s.map(function(id){return refs[id]}).join(" y "):"sin interruptor";
  }
  var l=R.luzOf[o.id];if(!l)return"";
  return l.length?"prende "+(l.length>3?l.length+" luces":l.map(function(id){return refs[id]}).join(", ")):"no prende ninguna luz";
}

/* ---------- pantalla «Recorrido de tubería» ---------- */
function recUI(){
  var b=$("recBtn");if(!b)return;
  b.classList.toggle("on",!!(S.par&&S.par.rv)&&!LAY.hide.rec);
}
function recSet(k,v,keep){
  S.par[k]=v;commit();
  if(!keep)return;
  openRec();
}
function recToggleShow(){
  S.par.rv=S.par.rv?0:1;
  if(S.par.rv&&LAY.hide.rec){LAY.hide.rec=0;saveLayers();layersUI()}   // si lo pides, se ve aunque la capa estuviera oculta
  commit();
  if(S.par.rv){
    $("dlg").hidden=true;
    var R=recResult();
    if(R.ok){
      /* si la hoja abierta no tiene recorrido, no se ve nada: se avisa */
      var cur=S.hojas?S.cur:0,aqui=R.circuits.some(function(c){return c.h===cur});
      toast(aqui?"Recorrido en el plano":"Esta hoja no tiene recorrido. Mira las otras hojas");
    }
  }else openRec();
}
function numField(label,key,def,lo,hi,unit,isInt){
  if(unit)label+=" ("+unit+")";
  var inp=h("input",{type:"text",inputmode:"decimal","aria-label":label});
  var cur=S.par[key];inp.value=String((cur>=lo&&cur<=hi)?cur:def);
  inp.addEventListener("change",function(){
    var v=parseNum(inp.value);
    if(v==null||v<lo||v>hi){inp.value=String((S.par[key]>=lo&&S.par[key]<=hi)?S.par[key]:def);return}
    recSet(key,isInt?Math.round(v):Math.round(v*100)/100,true);
  });
  return h("label",{class:"rf"},[label,inp]);
}
function openRec(){
  var d=$("dlg"),prev=d.hidden?null:d.querySelector(".box[data-rec]"),sc=prev?prev.scrollTop:0;   // al cambiar un número, la pantalla se queda donde estaba
  d.textContent="";
  var R=recResult(),P=recPar();
  function close(){d.hidden=true}
  var kids=[h("h3",{text:"Recorrido de tubería"}),
    h("p",{text:"Se calcula solo con donde pusiste el tablero, los interruptores, las luces y las tomas. El tubo va por el techo con vueltas en L y baja a cada caja de pared."})];
  if(R.noPanel){
    kids.push(h("p",{class:"msg bad",text:"Todavía no hay tablero. Pon el símbolo «Tablero» en el plano y aquí aparecen los circuitos y los metros reales de tubo y cable."}));
  }else{
    kids.push(h("div",{class:"acts l"},[
      mkBtn(P.show?"Ocultar en el plano":"Ver en el plano",P.show?"on":"",recToggleShow),
      mkBtn(P.use?"Lista: usa estos metros":"Lista: usa metros por salida",P.use?"on":"",function(){recSet("rc",P.use?0:1,true)},"Elegir qué metros usa la lista de materiales")
    ]));
    if(P.show&&LAY.hide.rec)kids.push(h("p",{class:"fine"},["Ahora está oculto en Capas, solo en pantalla: en el PDF sí sale. ",
      mkBtn("Mostrarlo","mini",function(){LAY.hide.rec=0;saveLayers();layersUI();render();recUI();openRec()})]));
    kids.push(h("div",{class:"sec",text:"Circuitos (directorio del tablero)"}));
    R.circuits.forEach(function(c){
      var hv=hojaViews()[c.h];
      kids.push(h("div",{class:"rc"},[
        h("i",{class:"dot",style:"background:"+c.col}),
        h("div",{class:"rt"},[
          h("b",{text:c.name+" · "+c.label+(R.nPan>1?" · "+c.panel:"")}),
          h("small",{text:c.refs+(hojaCount()>1?" · "+hv.n:"")})
        ]),
        h("div",{class:"rn"},[REC_BRK[c.brk]+" · #"+c.cab,h("small",{text:c.sal+(c.sal===1?" salida · ":" salidas · ")+recM(c.tubo)+" m"})])
      ]));
    });
    var cabs=Object.keys(R.cab).sort(function(a,b){return b-a}).map(function(g){return"#"+g+" "+Math.round(R.cab[g])+" m"});
    kids.push(h("p",{class:"fine",text:"Total: "+R.circuits.length+(R.circuits.length===1?" circuito":" circuitos")+" · tubo "+Math.round(R.tubo)+" m (con bajadas) · cable "+(cabs.join(" · ")||"—")+" (fase, neutro y tierra)."}));
    var av=[];
    if(R.sinSw.length)av.push("Sin interruptor: "+R.sinSw.join(", ")+".");
    if(R.swVacio.length)av.push("No prenden ninguna luz: "+R.swVacio.join(", ")+".");
    if(av.length)kids.push(h("p",{class:"msg bad",text:av.join(" ")}));
  }
  kids.push(h("div",{class:"sec",text:"Alturas (m) y circuitos"}));
  kids.push(h("div",{class:"rgrid"},[
    numField("Techo","ht",2.6,2,6,"m"),numField("Interruptor","hs",1.2,.5,2.5,"m"),
    numField("Toma","hc",.4,0,2,"m"),numField("Tablero","hp",1.5,.5,2.5,"m"),
    numField("Luces por circuito","nl",10,1,40,"",true),numField("Tomas por circuito","nt",4,1,20,"",true)
  ]));
  kids.push(h("div",{class:"vrow rpiso"},[h("span",{text:"Las tomas llegan por"}),
    mkBtn("Techo",P.piso?"":"on",function(){recSet("pt","t",true)}),mkBtn("Piso",P.piso?"on":"",function(){recSet("pt","p",true)})]));
  kids.push(h("p",{class:"fine",text:"Cada luz se enlaza sola con el interruptor más cercano. Para cambiarlo, toca un interruptor en el plano y elige «Luces que prende» (o toca una luz y «Su interruptor»). Los metros salen del dibujo: si mueves piezas, se recalculan."}));
  kids.push(h("div",{class:"acts"},[mkBtn("Listo","on",close)]));
  var box=h("div",{class:"box","data-rec":"1"},kids);
  d.appendChild(box);
  d.hidden=false;
  box.scrollTop=sc;
}
