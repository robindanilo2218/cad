/* ================= FOTO DE FONDO: la foto del boceto (o un PDF escaneado) detrás del plano, para calcar encima =================
   Dónde está, qué tan grande, cuánto está girada y su opacidad van dentro del plano (S.fd, una por hoja), así «Atrás» las deshace.
   La foto en sí (un JPEG reducido) se guarda aparte, solo en este aparato: no viaja en la copia del plano y no sale en el PDF
   salvo que se active. En pantalla vive en su propio grupo (gBg), debajo del plano, para no recargarla en cada dibujo. */
var FDKEY=KEY+"-fotos",FDI={},FDMAXCH=400000,FDTOTAL=1300000,FDMAXN=4;
var fdEdit=false,fdMode="foto",fdCal=null,fdBar=null,fdFileIn=null,fdImgEl=null,fdBgSig="",fdN=0,gBg=null;

function fdIdOk(s){return typeof s==="string"&&/^[A-Za-z0-9_-]{1,24}$/.test(s)}
function fdRot(r){r=Number(r);if(!isFinite(r))return 0;r=((r%360)+360)%360;if(r>180)r-=360;return Math.round(r*10)/10}
function fdLoad(){
  FDI={};
  try{
    var r=JSON.parse(localStorage.getItem(FDKEY)||"null");
    if(r&&typeof r==="object"&&!Array.isArray(r))Object.keys(r).forEach(function(k){
      var v=r[k];
      if(fdIdOk(k)&&v&&typeof v.s==="string"&&v.s.indexOf("data:image/jpeg;base64,")===0&&v.s.length<=FDMAXCH+2000&&v.w>0&&v.h>0)
        FDI[k]={s:v.s,w:Math.round(v.w),h:Math.round(v.h),at:Number(v.at)||0};
    });
  }catch(_){FDI={}}
}
function fdSave(){try{localStorage.setItem(FDKEY,JSON.stringify(FDI));return true}catch(_){return false}}
function fdTotal(){var n=0;Object.keys(FDI).forEach(function(k){n+=FDI[k].s.length});return n}
/* se sueltan las fotos que el plano de ahora no usa, las más viejas primero, hasta que quepan */
function fdGc(){
  var ref={};if(S.fd)Object.keys(S.fd).forEach(function(k){ref[S.fd[k].i]=1});
  var ks=Object.keys(FDI).sort(function(a,b){return FDI[a].at-FDI[b].at});
  for(var i=0;i<ks.length&&(Object.keys(FDI).length>FDMAXN||fdTotal()>FDTOTAL);i++)if(!ref[ks[i]])delete FDI[ks[i]];
}

/* ---------- lo que va dentro del plano (S.fd = {hoja: {i, x, y, k, r, op, on, pdf}}) ---------- */
function fkey(st){return curHojaId(st||S)||"1"}
function cleanFondoIn(st){
  if(st.fd===undefined)return;
  var o=st.fd,out={},any=false,ok={};
  if(st.hojas)st.hojas.forEach(function(hj){ok[hj.id]=1});else ok["1"]=1;
  if(o&&typeof o==="object"&&!Array.isArray(o))Object.keys(o).forEach(function(k){
    var g=o[k];if(!ok[k]||!g||typeof g!=="object"||!fdIdOk(g.i))return;
    var x=Number(g.x),y=Number(g.y),kk=Number(g.k),op=Number(g.op);
    if(!isFinite(x)||!isFinite(y)||!(kk>0))return;
    out[k]={i:g.i,x:Math.round(clamp(x,-9000,12000)*10)/10,y:Math.round(clamp(y,-9000,12000)*10)/10,
      k:Math.round(clamp(kk,.005,30)*10000)/10000,r:fdRot(g.r),op:isFinite(op)?Math.round(clamp(op,.1,1)*100)/100:.5,on:g.on===0?0:1,pdf:g.pdf?1:0};
    any=true;
  });
  if(any)st.fd=out;else delete st.fd;
}
/* de una sola hoja a varias: la foto de la hoja única pasa a la primera hoja */
function fondoMigra(newId){if(S.fd&&S.fd["1"]){S.fd[newId]=S.fd["1"];delete S.fd["1"]}}
function fondoAct(st){
  st=st||S;if(!st.fd)return null;
  var g=st.fd[fkey(st)];if(!g)return null;
  return{g:g,im:FDI[g.i]||null};
}
function fondoVisible(){var f=fondoAct();return!!(f&&f.im&&f.g.on)}
function fdTf(g){return"translate("+r1(g.x)+" "+r1(g.y)+") rotate("+(g.r||0)+") scale("+g.k+")"}

/* ---------- dibujo ---------- */
/* en pantalla: el papel y la foto van en gBg (debajo del plano); la foto se crea una vez y solo se le cambian sus atributos */
function fondoSync(){
  if(!gBg)return;
  var f=fondoAct();
  if(fdEdit&&!(f&&f.im))fondoSalir(true);
  if(!(f&&f.im&&f.g.on)){if(gBg.firstChild){gBg.textContent="";fdImgEl=null;fdBgSig=""}return}
  var sig=f.g.i+"|"+PW+"|"+PH;
  if(sig!==fdBgSig||!fdImgEl){
    gBg.textContent="";
    el(gBg,"rect",{x:0,y:0,width:PW,height:PH,fill:PAPER});
    var id="fc"+(fdN++),cp=el(el(gBg,"defs",{}),"clipPath",{id:id});
    el(cp,"rect",{x:0,y:0,width:PW,height:PH});
    var cg=el(gBg,"g",{"clip-path":"url(#"+id+")"});
    fdImgEl=el(cg,"image",{href:f.im.s,x:-f.im.w/2,y:-f.im.h/2,width:f.im.w,height:f.im.h,preserveAspectRatio:"none"});
    fdBgSig=sig;
  }
  fdImgEl.setAttribute("transform",fdTf(f.g));
  fdImgEl.setAttribute("opacity",String(f.g.op));
}
/* la foto de una hoja que se ve al lado de la de trabajo (en la de trabajo el papel y la foto van aparte, en gBg): el papel y la foto, como en gBg */
function fondoPaint(g){
  var f=fondoAct();
  if(!(f&&f.im&&f.g.on))return;
  el(g,"rect",{x:0,y:0,width:PW,height:PH,fill:PAPER});
  var id="fc"+(fdN++),cp=el(el(g,"defs",{}),"clipPath",{id:id});
  el(cp,"rect",{x:0,y:0,width:PW,height:PH});
  var cg=el(g,"g",{"clip-path":"url(#"+id+")"});
  el(cg,"image",{href:f.im.s,x:-f.im.w/2,y:-f.im.h/2,width:f.im.w,height:f.im.h,preserveAspectRatio:"none",transform:fdTf(f.g),opacity:String(f.g.op)});
}
/* al exportar (PDF, imprimir): solo si se activó «Sale en el PDF» */
function fondoDraw(g){
  var f=fondoAct();
  if(!(f&&f.im&&f.g.pdf))return;
  var id="fc"+(fdN++),cp=el(el(g,"defs",{}),"clipPath",{id:id});
  el(cp,"rect",{x:0,y:0,width:PW,height:PH});
  var cg=el(g,"g",{"clip-path":"url(#"+id+")"});
  el(cg,"image",{href:f.im.s,x:-f.im.w/2,y:-f.im.h/2,width:f.im.w,height:f.im.h,preserveAspectRatio:"none",transform:fdTf(f.g),opacity:String(f.g.op)});
}
/* el marco de la foto mientras se ajusta, y los puntos de la calibración */
function fondoOverlay(g){
  var f=fondoAct();if(!f||!f.im)return;
  var k=view.k,G=f.g,w=f.im.w*G.k/2,hh=f.im.h*G.k/2,a=(G.r||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  var P=[[-w,-hh],[w,-hh],[w,hh],[-w,hh]].map(function(q){return[G.x+q[0]*c-q[1]*s,G.y+q[0]*s+q[1]*c]});
  el(g,"polygon",{points:P.map(function(p){return f1(p[0])+","+f1(p[1])}).join(" "),fill:"none",stroke:SELC,"stroke-width":2.2/k,"stroke-dasharray":(9/k)+" "+(6/k),"stroke-linejoin":"round"});
  P.forEach(function(p){el(g,"circle",{cx:p[0],cy:p[1],r:5/k,fill:SELC})});
  pill(g,(P[0][0]+P[1][0])/2,(P[0][1]+P[1][1])/2-16/k,"Foto · "+fmtM(f.im.w*G.k)+" × "+fmtM(f.im.h*G.k)+unSuf());
  if(fdCal)fdCal.pts.forEach(function(p,i){
    el(g,"circle",{cx:p.x,cy:p.y,r:9/k,fill:"rgba(211,32,47,.25)",stroke:RED,"stroke-width":2/k});
    el(g,"line",{x1:p.x-14/k,y1:p.y,x2:p.x+14/k,y2:p.y,stroke:RED,"stroke-width":1.5/k});
    el(g,"line",{x1:p.x,y1:p.y-14/k,x2:p.x,y2:p.y+14/k,stroke:RED,"stroke-width":1.5/k});
    pill(g,p.x+18/k,p.y-14/k,i?"B":"A");
  });
  if(fdCal&&fdCal.pts.length===2){
    var A=fdCal.pts[0],B=fdCal.pts[1];
    el(g,"line",{x1:A.x,y1:A.y,x2:B.x,y2:B.y,stroke:RED,"stroke-width":2/k,"stroke-dasharray":(6/k)+" "+(4/k)});
  }
}

/* ---------- elegir y reducir la imagen ---------- */
function fdLeer(file){
  return new Promise(function(res,rej){
    var rd=new FileReader();
    rd.onload=function(){res(new Uint8Array(rd.result))};rd.onerror=function(){rej(new Error("leer"))};
    rd.readAsArrayBuffer(file);
  });
}
/* en un PDF busca la imagen JPEG más grande: los PDF escaneados (y los que hace este mismo editor) guardan cada hoja como un JPEG */
function fdPdfJpeg(u8){
  var CH=8192,parts=[],i;
  for(i=0;i<u8.length;i+=CH)parts.push(String.fromCharCode.apply(null,u8.subarray(i,Math.min(u8.length,i+CH))));
  var s=parts.join(""),best=null,pos=0,n=0;
  while(n<80){
    var hit=s.indexOf("/DCTDecode",pos);if(hit<0)break;
    pos=hit+10;n++;
    var a=s.lastIndexOf("obj",hit),st=s.indexOf("stream",hit);
    if(a<0||st<0||st-a>4000)continue;
    var dict=s.slice(a,st);
    if(!/\/Subtype\s*\/Image/.test(dict))continue;
    if(/\/(FlateDecode|Fl|LZWDecode|LZW|ASCII85Decode|A85|ASCIIHexDecode|AHx|RunLengthDecode|RL|CCITTFaxDecode|JBIG2Decode|JPXDecode)\b/.test(dict.replace(/\/DCTDecode/g,"")))continue;
    var p=st+6;if(s.charCodeAt(p)===13)p++;if(s.charCodeAt(p)===10)p++;
    var m=/\/Length\s+(\d+)(?=\s*(?:\/|>>))/.exec(dict),len=-1;
    if(m){len=parseInt(m[1],10);if(!/^\s*endstream/.test(s.substr(p+len,14)))len=-1}
    if(len<0){
      var e=s.indexOf("endstream",p);if(e<0)continue;
      len=e-p;if(s.charCodeAt(p+len-1)===10)len--;if(s.charCodeAt(p+len-1)===13)len--;
    }
    if(len<200||u8[p]!==255||u8[p+1]!==216)continue;
    var w=/\/Width\s+(\d+)/.exec(dict),hh=/\/Height\s+(\d+)/.exec(dict),area=(w&&hh)?parseInt(w[1],10)*parseInt(hh[1],10):len;
    if(!best||area>best.area)best={p:p,len:len,area:area};
  }
  return best?new Blob([u8.subarray(best.p,best.p+best.len)],{type:"image/jpeg"}):null;
}
function fdDecode(blob){
  return new Promise(function(res,rej){
    var u=URL.createObjectURL(blob),im=new Image();
    im.onload=function(){URL.revokeObjectURL(u);res(im)};
    im.onerror=function(){URL.revokeObjectURL(u);rej(new Error("img"))};
    im.src=u;
  });
}
/* la foto se reduce (lado más largo ≤ 1500 px) y se guarda como JPEG de poco peso */
function fdReduce(im){
  var w0=im.naturalWidth,h0=im.naturalHeight;if(!(w0>0&&h0>0))throw new Error("img");
  var sc=Math.min(1,1500/Math.max(w0,h0)),q=[.72,.6,.5,.42],out=null,t,j;
  for(t=0;t<4&&!out;t++){
    var w=Math.max(1,Math.round(w0*sc)),hh=Math.max(1,Math.round(h0*sc)),c=document.createElement("canvas");
    c.width=w;c.height=hh;
    var x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,hh);x.drawImage(im,0,0,w,hh);
    for(j=0;j<q.length&&!out;j++){
      var s=c.toDataURL("image/jpeg",q[j]);
      if(s.indexOf("data:image/jpeg;base64,")!==0)throw new Error("img");
      if(s.length<=FDMAXCH)out={s:s,w:w,h:hh};
    }
    sc*=.8;
  }
  if(!out)throw new Error("img");
  return out;
}
function fondoElegir(){
  if(!fdFileIn){
    fdFileIn=h("input",{type:"file",accept:"image/*,application/pdf,.pdf","aria-label":"Foto o PDF del boceto"});
    fdFileIn.style.cssText="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0";
    document.body.appendChild(fdFileIn);
    fdFileIn.addEventListener("change",function(){var f=fdFileIn.files&&fdFileIn.files[0];if(f)fondoArchivo(f)});
  }
  fdFileIn.value="";fdFileIn.click();
}
function fondoArchivo(file){
  if(file.size>25e6){toast("Ese archivo es muy grande. Usa una foto de menos de 25 MB.");return}
  toast("Preparando la foto…");
  var esPdf=/pdf/i.test(file.type||"")||/\.pdf$/i.test(file.name||"");
  var pr=esPdf?fdLeer(file).then(function(u8){var b=fdPdfJpeg(u8);if(!b)throw{code:"pdf"};return b}):Promise.resolve(file);
  pr.then(fdDecode).then(fdReduce).then(fondoPon).catch(function(err){
    if(err&&err.code==="pdf")toast("Ese PDF no trae una foto adentro (es un dibujo en vectores). Hazle una captura de pantalla y súbela como foto.");
    else toast("No se pudo leer esa imagen. Prueba con una foto JPG o PNG.");
  });
}
/* la foto recién reducida se pone en la hoja de ahora, centrada y a medio ver, y se pasa a ajustarla */
function fondoPon(r){
  var id="f"+Date.now().toString(36)+Math.floor(Math.random()*46656).toString(36);
  FDI[id]={s:r.s,w:r.w,h:r.h,at:Date.now()};
  var old=S.fd&&S.fd[fkey()],fit=Math.min(PW*.92/r.w,PH*.7/r.h);
  if(!S.fd)S.fd={};
  S.fd[fkey()]={i:id,x:Math.round(PW/2),y:Math.round(PH*.4),k:Math.round(fit*10000)/10000,r:0,op:old?old.op:.5,on:1,pdf:old?old.pdf:0};
  fdGc();
  var guardada=fdSave();
  if(!guardada){
    /* no cabe en la memoria de este aparato: se sueltan las fotos que no se usan y se intenta otra vez */
    Object.keys(FDI).forEach(function(k){if(k!==id)delete FDI[k]});
    guardada=fdSave();
  }
  commit();
  fondoEditar(false);
  toast(guardada?"Foto puesta. Muévela con un dedo y agrándala con dos.":"Foto puesta, pero no cupo en la memoria de este aparato: se ve mientras no cierres la página.");
}
function fondoQuitar(){
  if(S.fd){delete S.fd[fkey()];if(!Object.keys(S.fd).length)delete S.fd}
  fondoSalir(true);commit();
}

/* ---------- ajustar en el plano ---------- */
function fondoEditar(cal){
  var f=fondoAct();if(!f||!f.im){toast("Primero elige la foto");return}
  $("dlg").hidden=true;
  if(listOn)showTab("plan");
  if(!f.g.on){f.g.on=1}
  fdEdit=true;fdMode="foto";fdCal=cal?{pts:[]}:null;
  sel=null;ms=null;
  $("tools").hidden=true;$("insp").hidden=true;
  fondoBarra();
  dockSync();
  fitBox({x0:0,y0:0,x1:PW,y1:PH},10);
  schedule();
}
function fondoSalir(quiet){
  if(!fdEdit)return;
  fdEdit=false;fdCal=null;
  if(fdBar)fdBar.hidden=true;
  $("tools").hidden=listOn;
  dockSync();
  if(!quiet){renderOverlay();schedule()}
}
/* botones que repiten mientras se mantienen apretados */
function fdRep(b,fn){
  var t=0,iv=0;
  function stop(){var was=t||iv;clearTimeout(t);clearInterval(iv);t=0;iv=0;if(was)commit()}
  b.addEventListener("pointerdown",function(e){e.preventDefault();fn();t=setTimeout(function(){t=0;iv=setInterval(fn,70)},380)});
  ["pointerup","pointercancel","pointerleave"].forEach(function(ev){b.addEventListener(ev,stop)});
  b.addEventListener("click",function(e){if(e.detail===0){fn();commit()}});
}
function fondoEsc(fac){
  var F=fondoAct();if(!F)return;
  var g=F.g,k2=clamp(g.k*fac,.005,30),ff=k2/g.k;
  g.x=view.cx+(g.x-view.cx)*ff;g.y=view.cy+(g.y-view.cy)*ff;g.k=k2;
  schedule();renderOverlay();
}
function fondoGiro(d){var F=fondoAct();if(!F)return;F.g.r=fdRot(F.g.r+d);schedule();renderOverlay()}
function fondoBarra(){
  if(!fdBar){fdBar=h("div",{id:"fdbar","aria-label":"Ajustar la foto de fondo"});$("viewPlan").appendChild(fdBar)}
  fdBar.textContent="";fdBar.hidden=!fdEdit;
  var f=fondoAct();if(!f||!fdEdit)return;
  var txt=fdCal?(fdCal.pts.length===0?"Calibrar: toca un primer punto de la foto (por ejemplo, la esquina de una pared).":(fdCal.pts.length===1?"Calibrar: toca un segundo punto de la foto.":"Calibrar: escribe cuánto miden en la realidad esos dos puntos.")):
    (fdMode==="foto"?"Un dedo mueve la foto; dos dedos la agrandan.":"Moviendo la vista (acercar y desplazar): la foto no se toca.");
  fdBar.appendChild(h("div",{class:"ft",text:txt}));
  if(fdCal){
    fdBar.appendChild(h("div",{class:"fr"},[mkBtn("Cancelar","",function(){fdCal=null;fondoBarra();renderOverlay()})]));
    return;
  }
  var op=h("input",{type:"range",min:"10",max:"100",step:"5","aria-label":"Opacidad de la foto"});
  op.value=String(Math.round(f.g.op*100));
  var lab=h("span",{text:"Opacidad "+op.value+" %"});
  op.addEventListener("input",function(){var F=fondoAct();if(!F)return;F.g.op=Math.round(Number(op.value))/100;lab.textContent="Opacidad "+op.value+" %";schedule()});
  op.addEventListener("change",function(){commit()});
  fdBar.appendChild(h("label",{class:"fo"},[lab,op]));
  var bm=mkBtn("−","sq ar",function(){},"Achicar la foto"),bp=mkBtn("+","sq ar",function(){},"Agrandar la foto"),
      bl=mkBtn("↺","sq ar",function(){},"Girar la foto un poco a la izquierda"),br=mkBtn("↻","sq ar",function(){},"Girar la foto un poco a la derecha");
  fdRep(bm,function(){fondoEsc(1/1.012)});fdRep(bp,function(){fondoEsc(1.012)});
  fdRep(bl,function(){fondoGiro(-.5)});fdRep(br,function(){fondoGiro(.5)});
  fdBar.appendChild(h("div",{class:"fr"},[h("span",{class:"fl",text:"Tamaño"}),bm,bp,h("span",{class:"fl",text:"Giro"}),bl,br]));
  fdBar.appendChild(h("div",{class:"fr"},[
    mkBtn(fdMode==="foto"?"Mover la vista":"Mover la foto","",function(){fdMode=fdMode==="foto"?"vista":"foto";fondoBarra()},"Cambiar entre mover la foto y mover la vista"),
    mkBtn("Calibrar","",function(){fdCal={pts:[]};fdMode="foto";fondoBarra();renderOverlay()},"Calibrar el tamaño de la foto con una medida real"),
    mkBtn("Listo","on",function(){fondoSalir()})
  ]));
}
/* ---------- toques y dedos mientras se ajusta (los llama el manejo de punteros de la pantalla) ---------- */
function fondoDown(p){
  if(fdMode==="vista")return panDrag(false);
  if(fdCal){var d=panDrag(false);d.fd="cal";return d}
  var F=fondoAct();if(!F)return panDrag(false);
  return{kind:"fdmove",p0:p,x0:F.g.x,y0:F.g.y};
}
function fondoMove(p){
  var F=fondoAct();if(!F)return;
  F.g.x=drag.x0+(p.x-drag.p0.x);F.g.y=drag.y0+(p.y-drag.p0.y);
  schedule();renderOverlay();
}
function fondoGestOn(){return fdEdit&&fdMode==="foto"&&!fdCal}
function fdGestStart(a,b){
  var F=fondoAct();if(!F)return null;
  var m=toWorld((a.x+b.x)/2,(a.y+b.y)/2);
  return{fd:1,d0:Math.max(10,dist(a.x,a.y,b.x,b.y)),k0:F.g.k,ux:F.g.x-m.x,uy:F.g.y-m.y};
}
function fdGestMove(a,b){
  var F=fondoAct();if(!F)return;
  var G=gest,m=toWorld((a.x+b.x)/2,(a.y+b.y)/2),k2=clamp(G.k0*dist(a.x,a.y,b.x,b.y)/G.d0,.005,30),ff=k2/G.k0;
  F.g.k=k2;F.g.x=m.x+G.ux*ff;F.g.y=m.y+G.uy*ff;
  schedule();renderOverlay();
}
/* calibración: dos puntos de la foto y lo que miden en la realidad */
function fondoPunto(p){
  if(!fdCal)return;
  if(fdCal.pts.length>=2)fdCal.pts=[];
  fdCal.pts.push({x:p.x,y:p.y});
  fondoBarra();renderOverlay();
  if(fdCal.pts.length<2)return;
  var A=fdCal.pts[0],B=fdCal.pts[1],L=dist(A.x,A.y,B.x,B.y);
  if(L<14/Math.max(.2,view.k)){toast("Los puntos están muy juntos. Toca dos puntos más separados.");fdCal.pts=[];fondoBarra();renderOverlay();return}
  fondoPregunta(A,B,L);
}
function fdMetros(t){
  return parseLen(t);
}
function fondoPregunta(A,B,L){
  var d=$("dlg");d.textContent="";
  var inp=h("input",{type:"text",inputmode:"decimal",autocomplete:"off","aria-label":"Distancia real entre los dos puntos",placeholder:unEjemplo()+" "+unAb()+" o con su unidad"}),
      msg=h("div",{class:"msg bad mm",hidden:"hidden"});
  function cancelar(){d.hidden=true;if(fdCal)fdCal.pts=[];fondoBarra();renderOverlay()}
  function aplicar(){
    var v=fdMetros(inp.value);
    if(!(v>.02&&v<500)){msg.textContent="Escribe la distancia real, por ejemplo 3.5 (metros) o 80 cm.";msg.hidden=false;return}
    var F=fondoAct();if(!F){cancelar();return}
    var fac=v*S.ppm/L,k2=F.g.k*fac;
    if(k2<.005||k2>30){msg.textContent="Con esa medida la foto queda demasiado grande o chica. Revisa los dos puntos.";msg.hidden=false;return}
    F.g.x=A.x+(F.g.x-A.x)*fac;F.g.y=A.y+(F.g.y-A.y)*fac;F.g.k=Math.round(k2*10000)/10000;
    d.hidden=true;fdCal=null;commit();fondoBarra();renderOverlay();
    toast("Listo, la foto está a escala. Muévela hasta que coincida con tu plano.");
  }
  inp.addEventListener("keydown",function(e){if(e.key==="Enter")aplicar()});
  d.appendChild(h("div",{class:"box","data-fdq":"1"},[
    h("h3",{text:"Medida real"}),
    h("p",{text:"Los dos puntos que tocaste están a unos "+lenText(L)+" en la escala de ahora. ¿Cuánto miden en la realidad?"}),
    h("label",{class:"rf cjl"},["Distancia entre A y B",inp]),
    msg,
    h("div",{class:"acts"},[mkBtn("Cancelar","",cancelar),mkBtn("Aplicar","on",aplicar)])
  ]));
  d.hidden=false;
  setTimeout(function(){try{inp.focus()}catch(_){}},60);
}

/* ---------- el cuadro del menú ---------- */
function openFondo(){
  var d=$("dlg");d.textContent="";
  var f=fondoAct(),tiene=!!(f&&f.im),falta=!!(f&&!f.im),quitarArmado=false;
  var kids=[h("h3",{text:"Foto de fondo"+(S.hojas&&S.hojas.length>1?" · "+S.hojas[S.cur].n:"")}),
    h("p",{text:"Pon la foto de tu boceto (o un PDF escaneado) detrás del plano para calcarlo encima. La mueves, la agrandas, le bajas la opacidad y la calibras con una medida real."})];
  function otra(){return mkBtn(tiene?"Cambiar foto":"Elegir foto o PDF",tiene?"":"on",function(){fondoElegir()})}
  if(!tiene){
    if(falta)kids.push(h("div",{class:"msg bad mm",text:"La foto de este plano no está en este aparato (el plano vino de otro lugar). Elígela otra vez."}));
    kids.push(h("div",{class:"acts l"},[otra()]));
  }else{
    var im=f.im,pct=h("span",{text:"Opacidad de la foto: "+Math.round(f.g.op*100)+" %"}),
        op=h("input",{type:"range",min:"10",max:"100",step:"5","aria-label":"Opacidad de la foto"}),
        medida=h("p",{class:"fine"});
    op.value=String(Math.round(f.g.op*100));
    var txtMedida=function(){var F=fondoAct();if(F&&F.im)medida.textContent="La foto mide ahora "+fmtM(F.im.w*F.g.k)+" × "+fmtM(F.im.h*F.g.k)+unSuf()+" en el plano."};
    txtMedida();
    op.addEventListener("input",function(){var F=fondoAct();if(!F)return;F.g.op=Math.round(Number(op.value))/100;pct.textContent="Opacidad de la foto: "+op.value+" %";schedule()});
    op.addEventListener("change",function(){commit()});
    var sw={};
    var marcas=function(){var F=fondoAct();if(!F)return;["on","pdf"].forEach(function(k){var v=!!F.g[k];sw[k][0].classList.toggle("on",v);sw[k][1].classList.toggle("on",!v)})};
    var fila=function(label,k,txt){
      var si=mkBtn("Sí","",function(){var F=fondoAct();if(!F)return;F.g[k]=1;commit();marcas()}),
          no=mkBtn("No","",function(){var F=fondoAct();if(!F)return;F.g[k]=0;commit();marcas()});
      sw[k]=[si,no];
      return[h("div",{class:"vrow rpiso","data-k":k},[h("span",{text:label}),si,no]),txt?h("p",{class:"fine",text:txt}):null];
    };
    var th=h("img",{class:"fdth",alt:"Foto de fondo"});th.src=im.s;
    kids.push(th);
    kids.push(h("label",{class:"rf cjl"},[pct,op]));
    kids.push(medida);
    kids.push(h("div",{class:"acts l"},[
      mkBtn("Ajustar en el plano","on",function(){fondoEditar(false)}),
      mkBtn("Calibrar con una medida","",function(){fondoEditar(true)})
    ]));
    fila("Ver la foto","on").forEach(function(x){if(x)kids.push(x)});
    fila("Sale en el PDF","pdf","Por defecto la foto es solo para calcar y no sale en el PDF ni en lo que compartes.").forEach(function(x){if(x)kids.push(x)});
    var q=mkBtn("Quitar la foto","",function(){
      if(!quitarArmado){quitarArmado=true;q.textContent="Toca otra vez para confirmar";q.style.color="#b3141f";return}
      fondoQuitar();d.hidden=true;toast("Foto quitada","Deshacer",undo);
    });
    kids.push(h("div",{class:"acts l"},[otra(),q]));
    setTimeout(marcas,0);
  }
  kids.push(h("p",{class:"fine",text:"La foto se guarda solo en este aparato; no viaja en la copia del plano."}));
  kids.push(h("div",{class:"acts"},[mkBtn("Listo","on",function(){d.hidden=true})]));
  d.appendChild(h("div",{class:"box","data-fd":"1"},kids));
  d.hidden=false;
}
