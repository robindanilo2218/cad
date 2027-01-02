/* ================= VARIAS HOJAS A LA VEZ (el carrete) =================
   Con los botones «Ver 1 · 2 · 3 · 4 · Todas» de la tira de hojas se ven varias hojas juntas en una sola vista, acomodadas
   como mejor quepan (en fila, en columna o en cuadro). La hoja de trabajo es la de ahora: se dibuja y se edita como siempre.
   Las demás se ven completas a su lado; al tocar una, esa pasa a ser la de trabajo y la vista no se mueve.
   El zoom y el desplazamiento valen para todas. Cuántas se ven es una preferencia de este aparato.
   Las medidas de la hoja de trabajo no cambian nunca: las otras hojas se dibujan corridas a su lado.
   Además se pueden fijar hojas de OTROS planos guardados en este aparato (una pestaña cada uno, ver pestanas.js): se ven junto a las de este
   plano, solo para mirar. Se leen de lo que esa pestaña guardó y se vuelven a dibujar solas cuando guarda. Cada una es una «ficha» con nombre
   «x<casilla>.<hoja>» (las hojas de este plano son números). */
var MOSKEY=KEY+"-hojasver",MOS_GAP=110,MOS_MAX=10,mos={a:-1,cols:0,sig:"",sk:-1,sg:null,gk:-1,gv:"",hov:false},mosCache={},
    MOSQ=false,                 // «dibujando otra hoja»: sin las ayudas que son solo de la hoja de trabajo
    mosGen=0;                   // cuenta cada cambio del plano (deshacer, rehacer, cargar…): las otras hojas revisan si les toca volver a dibujarse

/* lo que se pidió: 1, 2, 3, 4 o 0 (todas) */
function mosPref(){
  var s=null,v;
  try{s=localStorage.getItem(MOSKEY)}catch(_){}
  v=s===null?1:Math.round(Number(s));
  return v>=0&&v<=4?v:1;
}
/* cuántas hojas se ven de verdad (no pueden ser más que las que hay) */
function mosEff(){
  var c=hojaCount(),p=mosPref();
  return Math.max(1,Math.min(p===0?c:p,c,MOS_MAX));
}
function mosOn(){return !!S&&((!!S.hojas&&S.hojas.length>1&&mosEff()>1)||mosxTiles().length>0)}
function mosDirty(id){mosVer[id]=(mosVer[id]||0)+1}

/* las hojas que se ven: seguidas, y siempre con la de ahora adentro */
function mosWin(){
  var c=hojaCount(),n=mosEff(),cur=S.hojas?S.cur:0,a=mos.a,w=[],i;
  if(n<=1)return[cur];
  if(!(a>=0)||a+n>c||cur<a||cur>=a+n)a=Math.max(0,Math.min(cur,c-n));
  mos.a=a;
  for(i=a;i<a+n;i++)w.push(i);
  return w;
}
/* al pasar de hoja en hoja (flechas, RePág, AvPág) con varias a la vista, las que se ven se corren de una en una, no por grupos */
function mosCorre(j){
  if(!mosOn()||!(mos.a>=0))return;
  var n=mosEff();
  if(j>=mos.a+n)mos.a=j-n+1;else if(j<mos.a)mos.a=j;
}
/* acomoda las hojas w en una cuadrícula de «cols» columnas: la esquina de arriba a la izquierda de cada una y el tamaño de todo */
function mosGrid(w,hv,cols){
  var pos={},rows=Math.ceil(w.length/cols),cw=[],rh=[],cx=[],ry=[],k,c,r,x=0,y=0;
  for(k=0;k<cols;k++)cw[k]=0;
  for(k=0;k<rows;k++)rh[k]=0;
  w.forEach(function(j,n){c=n%cols;r=Math.floor(n/cols);cw[c]=Math.max(cw[c],hv[j].pw);rh[r]=Math.max(rh[r],hv[j].ph)});
  for(k=0;k<cols;k++){cx[k]=x;x+=cw[k]+MOS_GAP}
  for(k=0;k<rows;k++){ry[k]=y;y+=rh[k]+MOS_GAP}
  w.forEach(function(j,n){c=n%cols;r=Math.floor(n/cols);pos[j]={x:cx[c],y:ry[r],w:hv[j].pw,h:hv[j].ph}});
  return{pos:pos,W:x-MOS_GAP,H:y-MOS_GAP};
}
/* dónde queda cada hoja, medido desde la hoja de ahora (que siempre está en 0,0) */
function mosLay(){
  var w=mosTiles(),hv=mosHV(),cur=S.hojas?S.cur:0,cols=Math.max(1,Math.min(mos.cols||w.length,w.length)),
      g=mosGrid(w,hv,cols),ox=g.pos[cur].x,oy=g.pos[cur].y,k,p;
  for(k=0;k<w.length;k++){p=g.pos[w[k]];p.x-=ox;p.y-=oy}
  return{w:w,pos:g.pos,cur:cur};
}
/* el rectángulo que ocupan todas las hojas que se ven (con una sola hoja, es el papel) */
function mosBox(){
  if(!mosOn())return{x0:0,y0:0,x1:PW,y1:PH,w:PW,h:PH};
  var L=mosLay(),x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  L.w.forEach(function(i){var p=L.pos[i];x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x+p.w);y1=Math.max(y1,p.y+p.h)});
  return{x0:x0,y0:y0,x1:x1,y1:y1,w:x1-x0,h:y1-y0};
}
/* cuántas columnas hacen que las hojas se vean más grandes en esta pantalla */
function mosDirPick(){
  var w=mosTiles(),hv=mosHV(),r=stageRect(),n=w.length,best=n,bs=-1,c,g,s;
  if(!r.width||!r.height){mos.cols=window.innerWidth>=window.innerHeight?n:1;return}
  for(c=n;c>=1;c--){
    g=mosGrid(w,hv,c);
    s=Math.min(r.width/(g.W+40),r.height/(g.H+40));
    if(s>bs*1.0001){bs=s;best=c}
  }
  mos.cols=best;
}
/* ¿cambió qué hojas se ven? (otra hoja de trabajo fuera del grupo, se agregó o se borró una…): hay que ajustar la vista */
function mosFix(){
  if(!mosOn()){mos.sig="";return false}
  mosWin();
  var sg=mos.a+"/"+mosEff()+"/"+hojaCount()+"/"+hojaViews().map(function(v){return v.pw+"x"+v.ph}).join(",")+"/"+mosxSig();   // cuáles se ven y de qué tamaño
  if(sg===mos.sig)return false;
  mos.sig=sg;mosDirPick();return true;
}
/* ajusta la vista a todas las hojas que se ven, con sitio arriba para sus nombres (que miden lo mismo en pantalla con cualquier zoom) */
function mosFit(pad){
  var b=mosBox(),r=stageRect(),k0,t;
  if(!r.width||!r.height)return;
  pad=pad==null?14:pad;
  k0=Math.min(r.width/(b.w+2*pad),r.height/(b.h+2*pad));
  t=34/k0;
  fitBox({x0:b.x0,y0:b.y0-t,x1:b.x1,y1:b.y1},pad);
}
/* los botones «Ver»: n = 1, 2, 3, 4 o 0 (todas) */
function mosSet(n){
  try{localStorage.setItem(MOSKEY,String(n))}catch(_){}
  mos.a=-1;mos.sig="";mosCache={};
  if(mosOn()){mosFix();mosFit()}else fitBox(planBox());
  onChange(false);
  /* la primera vez que se eligen varias, se explica en una línea cómo se trabaja */
  if(mosOn()){
    var vio=null;
    try{vio=localStorage.getItem(MOSKEY+"-aviso")}catch(_){}
    if(!vio){
      try{localStorage.setItem(MOSKEY+"-aviso","1")}catch(_){}
      toast("Toca otra hoja para trabajar en ella. Arrastrar sobre ella solo mueve la vista.");
    }
  }
}

/* ---------- dibujo de las otras hojas ---------- */
/* lo que cambia cómo se ven las otras hojas aunque no se toquen: los números de sus símbolos (siguen contando de una hoja a otra) */
function mosSig(){
  if(mos.sk===mosGen&&mos.sg)return mos.sg;
  var refs=computeRefs(),o={};
  hojaViews().forEach(function(v){o[v.id]=v.syms.map(function(s){return refs[s.id]||""}).join(",")});
  mos.sk=mosGen;mos.sg=o;
  return o;
}
function mosHash(s){var h=5381,i;for(i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return h}
/* lo que no es de una hoja en particular pero cambia cómo se ve cualquiera (papel, cuadrícula, cajetín, símbolos propios, grupos, fotos…): se arma una vez por cambio */
function mosGlob(){
  if(mos.gk===mosGen)return mos.gv;
  var s=JSON.stringify(S,function(k,v){
    if(this===S&&(k==="hojas"||k==="cur"||k==="seq"||k==="ticks"||k==="extras"||k==="listNotes"||k==="pw"||k==="ph"||k==="ppm"||HKEYS.indexOf(k)>=0))return undefined;
    return v;
  });
  mos.gk=mosGen;mos.gv=mosHash(s)+":"+s.length;
  return mos.gv;
}
/* la hoja j se dibuja como se vería si fuera la de trabajo (capas ocultas, cuadrícula, papel, foto), pero sin lo que solo sirve para editar */
function mosBuild(j){
  var g=document.createElementNS(NS,"g");
  g.setAttribute("class","mosg");g.setAttribute("pointer-events","none");
  MOSQ=true;
  try{
    withPage(j,hojaCount(),function(){
      var gg=el(g,"g",{});
      try{fondoPaint(gg);drawPlan(gg,true)}catch(err){}
    });
  }finally{MOSQ=false}
  return g;
}
/* huella barata del contenido de una hoja (cuántas piezas de cada clase tiene): atrapa cambios hechos a una hoja que no es la de trabajo */
function mosFp(v){return HKEYS.map(function(k){var a=v[k];return a?(Array.isArray(a)?a.length:Object.keys(a).length):0}).join(".")}
function mosEntry(j,hv){
  var v=hv[j],id=v.id,fa=S.fd&&S.fd[id||"1"],
      key=[mosVer[id]||0,mosSig()[id]||"",lenText(1234.5),v.n,j,hv.length,v.pw,v.ph,v.ppm,mosFp(v),mosGlob(),hshSig(),JSON.stringify(LAY),
           fa&&FDI[fa.i]?1:0,S.par&&S.par.rv?mosGen:0].join("|"),c=mosCache[id];
  if(c&&c.S===S&&c.key===key)return c;
  c={S:S,key:key,g:mosBuild(j)};
  mosCache[id]=c;
  return c;
}
/* las otras hojas, ya armadas, corridas a su lugar (va dentro de gDyn, antes de la hoja de ahora) */
function mosDraw(g){
  if(!mosOn()){mosCache={};return}
  var L=mosLay(),hv=hojaViews(),live={};
  L.w.forEach(function(j){
    if(j===L.cur)return;
    var x=typeof j==="string",c=x?mosxEntry(j):mosEntry(j,hv),p=L.pos[j];
    if(!c)return;
    live[x?j:hv[j].id]=1;
    c.g.setAttribute("transform","translate("+f1(p.x)+","+f1(p.y)+")");
    g.appendChild(c.g);
  });
  Object.keys(mosCache).forEach(function(id){if(!live[id])delete mosCache[id]});
}
/* la hoja de trabajo lleva un marco de color y cada hoja su nombre (con el tamaño de la pantalla, no del papel) */
function mosMark(k){
  if(!mosOn())return;
  var L=mosLay(),hv=mosHV();
  el(gOv,"rect",{x:0,y:0,width:PW,height:PH,fill:"none",stroke:"#2b44d6","stroke-width":3/k,"stroke-opacity":.9});
  L.w.forEach(function(j){
    var p=L.pos[j],on=j===L.cur,ex=typeof j==="string",room=Math.floor((p.w*k-16)/6.7),nm=hv[j].n,
        t=nm+(ex?" · solo para ver":(on?" · aquí trabajas":" · toca para trabajar aquí"));
    if(t.length>room)t=nm+(ex?"":(on?" · aquí":""));               // si no cabe completo, algo más corto
    if(t.length>room)t=room>1?nm.slice(0,room-1)+"…":"";
    if(!t)return;
    var fs=12.5/k,w=(t.length*6.7+16)/k,hh=22/k,x=p.x,y=p.y-hh-5/k;
    if(ex)el(gOv,"rect",{x:p.x,y:p.y,width:p.w,height:p.h,fill:"none",stroke:"#0f766e","stroke-width":2/k,"stroke-dasharray":(8/k)+" "+(6/k),"stroke-opacity":.8});
    el(gOv,"rect",{x:x,y:y,width:w,height:hh,rx:hh/2,fill:on?"#2b44d6":(ex?"#0f766e":"#5a6478"),"fill-opacity":.92});
    var tx=el(gOv,"text",{x:x+8/k,y:y+hh/2+fs*.36,"font-size":fs},t);
    tx.style.fontFamily="system-ui,sans-serif";tx.style.fill="#fff";
  });
}

/* ---------- tocar otra hoja ---------- */
/* la hoja que hay bajo el punto p (medido desde la hoja de ahora), si no es la de ahora; si no, -1 */
function mosHit(p){
  if(!mosOn())return-1;
  if(p.x>=0&&p.x<=PW&&p.y>=0&&p.y<=PH)return-1;
  var L=mosLay(),k,j,q;
  for(k=0;k<L.w.length;k++){
    j=L.w[k];if(j===L.cur)continue;
    q=L.pos[j];
    if(p.x>=q.x&&p.x<=q.x+q.w&&p.y>=q.y&&p.y<=q.y+q.h)return j;
  }
  return-1;
}
/* con el ratón, sobre otra hoja el cursor es una manita: tocarla la vuelve la hoja de trabajo */
function mosHover(e){
  if(e.pointerType!=="mouse"||!mosOn()&&!mos.hov)return;
  var on=mosHit(toWorld(e.clientX,e.clientY))!==-1;
  if(on!==mos.hov){mos.hov=on;stage.style.cursor=on?"pointer":""}
}
/* al pasar a la hoja j sus medidas pasan a ser las de trabajo: la vista se corre lo mismo para que en la pantalla nada se mueva */
function mosShift(j){
  if(!mosOn())return;
  var p=mosLay().pos[j];
  if(p){view.cx-=p.x;view.cy-=p.y}
}

/* deshacer y rehacer: la vista sigue en la hoja de trabajo de antes mientras se vuelve el estado; después se pasa (con su corrimiento) a la hoja del cambio */
function mosLive(){return mosOn()?curHojaId(S):""}
function mosBack(live){
  var i=-1,k;
  if(!live||!S.hojas)return;
  for(k=0;k<S.hojas.length;k++)if(S.hojas[k].id===live)i=k;
  if(i<0||i===S.cur)return;
  mosNoShift=true;swapTo(S,i);mosNoShift=false;
}

/* ---------- hojas de otros planos, al lado (solo para ver) ----------
   Lo fijado se guarda en este aparato por plano (la casilla de esta pestaña): [{n: casilla del otro plano, id: su hoja}].
   Cada una se lee de lo que esa pestaña guardó (con el mismo acomodo que al abrir un plano) y se dibuja como las otras hojas.
   Cuando esa pestaña guarda, el aviso «storage» (ver slotSyncBind) la marca para volver a leerla y dibujarla. */
var MOSX_SFX="-ladoa",MOSX_MAX=6,mosx={list:null,plans:{},tiles:null,tm:0};
function mosxKey(){return PKEY+MOSX_SFX}
function mosxList(){
  if(mosx.list)return mosx.list;
  var a=[],s=null,seen={};
  try{s=JSON.parse(localStorage.getItem(mosxKey())||"[]")}catch(_){s=null}
  if(Array.isArray(s))s.forEach(function(q){
    if(!q||typeof q!=="object")return;
    var n=Math.round(Number(q.n)),id=typeof q.id==="string"?q.id.slice(0,40):null,k=n+"."+id;
    if(n>=1&&n<=SLOT_MAX&&n!==SLOT&&id!==null&&!seen[k]&&a.length<MOSX_MAX){seen[k]=1;a.push({n:n,id:id})}
  });
  mosx.list=a;
  return a;
}
function mosxSave(a){
  mosx.list=a;mosx.tiles=null;
  try{if(a.length)localStorage.setItem(mosxKey(),JSON.stringify(a));else localStorage.removeItem(mosxKey())}catch(_){}
}
function mosxHas(n,id){return mosxList().some(function(q){return q.n===n&&q.id===id})}
/* el plano de la casilla n tal como lo dejó su pestaña: {st, ver, ob} o null si no hay (o no se puede abrir). Se vuelve a leer solo si cambió */
function mosxPlan(n){
  var c=mosx.plans[n],raw=null,st=null;
  if(c&&!c.stale)return c.st?c:null;
  try{raw=localStorage.getItem(slotKeyOf(n))}catch(_){}
  if(c&&raw===c.raw){c.stale=false;return c.st?c:null}
  if(raw){
    try{st=ensureShape(JSON.parse(raw))}catch(_){st=null}
    try{simRegPlan()}catch(_){}                 // al acomodarlo se registran los símbolos propios de ese plano: se vuelve a lo que dice este
  }
  c=mosx.plans[n]={raw:raw,st:st,ver:(c?c.ver:0)+1,stale:false,ob:(st&&st.cj&&typeof st.cj.ob==="string")?st.cj.ob:""};
  return st?c:null;
}
/* las hojas fijadas que de verdad existen ahora: [{key, n, id, j, pl, v}] (las que ya no existen se sueltan) */
function mosxTiles(){
  if(mosx.tiles)return mosx.tiles;
  var out=[],kept=[];
  mosxList().forEach(function(q){
    var pl=mosxPlan(q.n),vs,j=-1,i;
    if(pl){vs=hojaViews(pl.st);for(i=0;i<vs.length;i++)if(vs[i].id===q.id)j=i}
    if(j<0)return;
    kept.push(q);
    out.push({key:"x"+q.n+"."+q.id,n:q.n,id:q.id,j:j,pl:pl,v:vs[j]});
  });
  if(kept.length!==mosxList().length){
    mosx.list=kept;
    try{if(kept.length)localStorage.setItem(mosxKey(),JSON.stringify(kept));else localStorage.removeItem(mosxKey())}catch(_){}
  }
  mosx.tiles=out;
  return out;
}
function mosxTile(key){var t=null;mosxTiles().forEach(function(q){if(q.key===key)t=q});return t}
function mosxName(t){return"Plano "+t.n+" · "+t.v.n}
/* las hojas de este plano con las fijadas de otros agregadas (con su nombre de ficha), para acomodarlas todas juntas */
function mosHV(){
  var hv=hojaViews();
  mosxTiles().forEach(function(t){hv[t.key]={i:-1,id:t.key,n:mosxName(t),act:false,pw:t.v.pw,ph:t.v.ph,ppm:t.v.ppm,ext:true}});
  return hv;
}
function mosTiles(){return mosWin().concat(mosxTiles().map(function(t){return t.key}))}
function mosxSig(){return mosxTiles().map(function(t){return t.key+":"+t.v.pw+"x"+t.v.ph}).join(",")}
/* se dibuja como se vería si fuera la hoja de trabajo de su plano, sin lo que solo sirve para editar */
function mosxBuild(t){
  var g=document.createElementNS(NS,"g"),prev=S;
  g.setAttribute("class","mosg mosx");g.setAttribute("pointer-events","none");
  MOSQ=true;
  try{
    S=viewHoja(t.j,t.pl.st);syncSheet();
    var gg=el(g,"g",{});
    try{fondoPaint(gg);drawPlan(gg,true)}catch(err){}
  }finally{S=prev;MOSQ=false;syncSheet();try{simRegPlan()}catch(_){}}
  return g;
}
function mosxEntry(key){
  var t=mosxTile(key),c=mosCache[key],k;
  if(!t)return null;
  k=[t.pl.ver,t.j,t.v.pw,t.v.ph,t.v.ppm,JSON.stringify(LAY)].join("|");
  if(c&&c.key===k)return c;
  c={key:k,g:mosxBuild(t)};
  mosCache[key]=c;
  return c;
}
/* se fijó o se soltó una hoja: la vista se ajusta a las que se ven */
function mosxChanged(){
  mos.sig="";
  if(mosOn()){mosFix();mosFit()}else fitBox(planBox());
  onChange(false);
}
/* fija o suelta la hoja id del plano n. Devuelve true si quedó fijada, false si se soltó, null si ya hay demasiadas */
function mosxToggle(n,id){
  var a=mosxList().slice(),i,on=false;
  for(i=a.length-1;i>=0;i--)if(a[i].n===n&&a[i].id===id){a.splice(i,1);on=true}
  if(!on){if(a.length>=MOSX_MAX)return null;a.push({n:n,id:id})}
  mosxSave(a);mosxChanged();
  return!on;
}
/* otra pestaña guardó el plano n (o se borró): si de ese plano hay hojas fijadas aquí, se vuelven a leer y dibujar */
function mosxStale(n){
  var c=mosx.plans[n];
  if(c)c.stale=true;
  if(!mosxList().some(function(q){return q.n===n}))return false;
  mosx.tiles=null;
  clearTimeout(mosx.tm);
  mosx.tm=setTimeout(function(){onChange(false)},350);
  return true;
}
/* tocar una hoja de otro plano: solo se mira; para editarla hay que abrir ese plano */
function mosxTap(key){
  var t=mosxTile(key);
  if(!t)return;
  toast("«"+t.v.n+"» es del plano "+t.n+(t.pl.ob?" ("+t.pl.ob+")":"")+": aquí solo se ve. Para editarla, abre ese plano.","Planos",openPlanos);
}
