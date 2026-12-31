/* ================= PDF: hojas del plano + lista (cada hoja con el tamaño de su papel) ================= */
var EXP_MAX=3400,DL=null,exporting=false;   // EXP_MAX: lado más largo del dibujo, en píxeles (2 × la carta; las hojas grandes se achican)

/* ¿cuántas páginas de plano, de diagrama y de lista salen? Primero las hojas del plano, luego el diagrama unifilar y al final la lista. */
function pdfPages(){var lp=listPages(),up=ufPages(),pages=up.length?up.concat(lp):lp;   // después del plano: el diagrama unifilar (si hay tablero) y luego la lista
  return{pages:pages,nH:hojaCount(),total:hojaCount()+pages.length}}
/* dibuja la página i con la hoja que le toca: a una hoja del plano se le pone su papel; la lista siempre es carta */
function withPage(i,nH,fn){
  var prev=S;
  try{
    if(i<nH){S=viewHoja(i);syncSheet()}else{PW=850;PH=1100}
    return fn();
  }finally{S=prev;syncSheet()}
}

/* una hoja que no es del plano (el despiece, por ejemplo): src = {total, size(i) → [ancho, alto], draw(i, g)} */
function withSize(sz,fn){
  var pw=PW,ph=PH;
  try{PW=sz[0];PH=sz[1];return fn()}
  finally{PW=pw;PH=ph}
}
/* La forma se dibuja como imagen SVG; las letras se pintan aparte con la tipografía ya cargada,
   así el resultado no depende de que el teléfono acepte fuentes dentro de un SVG. */
function sheetFor(i,pages,nH,src){
  if(nH==null)nH=hojaCount();
  function go(){
    var w=PW,hh=PH,k=Math.min(src&&src.k||2,EXP_MAX/Math.max(w,hh));
    var svg=document.createElementNS(NS,"svg"),texts;
    svg.setAttribute("xmlns",NS);svg.setAttribute("viewBox","0 0 "+w+" "+hh);
    svg.setAttribute("width",Math.round(w*k));svg.setAttribute("height",Math.round(hh*k));
    var g=el(svg,"g",{});
    TXSINK=[];
    try{if(src)src.draw(i,g);else if(i<nH)drawPlan(g);else drawListSheet(g,i-nH,pages)}
    finally{texts=TXSINK;TXSINK=null}
    return{svg:new XMLSerializer().serializeToString(svg),texts:texts,w:w,h:hh,k:k,imgs:src&&src.imgs?src.imgs(i):null,q:src&&src.q};
  }
  return src?withSize(src.size(i),go):withPage(i,nH,go);
}
function rasterSheet(sh){
  var EW=Math.round(sh.w*sh.k),EH=Math.round(sh.h*sh.k);
  return new Promise(function(res,rej){
    var img=new Image();
    img.onload=function(){
      try{
        var c=document.createElement("canvas");c.width=EW;c.height=EH;
        var ctx=c.getContext("2d");
        ctx.fillStyle=PAPER;ctx.fillRect(0,0,EW,EH);
        ctx.drawImage(img,0,0,EW,EH);
        ctx.setTransform(EW/sh.w,0,0,EH/sh.h,0,0);
        (sh.imgs||[]).forEach(function(m){ctx.drawImage(m.img,m.x,m.y,m.w,m.h)});
        sh.texts.forEach(function(t){
          ctx.save();ctx.translate(t.x,t.y);if(t.rot)ctx.rotate(t.rot*Math.PI/180);
          ctx.font=t.sans?(t.bold?"700 ":"400 ")+t.size+"px Helvetica, Arial, sans-serif":(t.hand?"700 ":"400 ")+t.size+"px "+(t.hand?"Caveat":"'Patrick Hand'")+",cursive";
          ctx.textAlign=t.anchor==="middle"?"center":(t.anchor==="end"?"right":"left");
          ctx.textBaseline="alphabetic";ctx.fillStyle=t.fill;ctx.globalAlpha=t.op;
          if(t.halo){ctx.lineJoin="round";ctx.lineWidth=t.halo*2;ctx.strokeStyle=PAPER;ctx.strokeText(t.s,0,0)}
          ctx.fillText(t.s,0,0);ctx.restore();
        });
        c.toBlob(function(b){
          if(!b){rej(new Error("jpeg"));return}
          c.width=c.height=0;      // suelta la memoria del lienzo: en el teléfono, cientos de hojas la agotan
          b.arrayBuffer().then(function(ab){res({jpeg:new Uint8Array(ab),pxw:EW,pxh:EH,w:sh.w,h:sh.h,texts:sh.texts})},rej);
        },"image/jpeg",sh.q||.92);
      }catch(err){rej(err)}
    };
    img.onerror=function(){rej(new Error("svg"))};
    img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(sh.svg);
  });
}
function latin1(s){var a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i)&255;return a}
/* ---------- texto real en el PDF: cada letra va como imagen, y encima va el mismo texto invisible (modo 3) para poder buscar y copiar ---------- */
/* anchos de Helvetica (milésimas de em) de ' ' a '~'; el texto invisible se estira para ocupar lo mismo que la letra dibujada */
var HELV_W=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,
  556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,
  667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,
  278,278,278,469,556,333,
  556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,
  334,260,334,584];
var HELV_X={"á":556,"à":556,"â":556,"ä":556,"ã":556,"å":556,"é":556,"è":556,"ê":556,"ë":556,"í":278,"ì":278,"î":278,"ï":278,"ó":556,"ò":556,"ô":556,"ö":556,"õ":556,"ú":556,"ù":556,"û":556,"ü":556,"ñ":556,"ç":500,
  "Á":667,"À":667,"Â":667,"Ä":667,"Ã":667,"Å":667,"É":667,"È":667,"Ê":667,"Ë":667,"Í":278,"Ì":278,"Î":278,"Ï":278,"Ó":778,"Ò":778,"Ô":778,"Ö":778,"Õ":778,"Ú":722,"Ù":722,"Û":722,"Ü":722,"Ñ":722,"Ç":722,
  "¿":611,"¡":333,"°":400,"·":278,"×":584,"½":834,"¾":834,"¼":834,"«":556,"»":556,"–":556,"—":1000,"…":1000,"²":333,"³":333,"Ø":778,"ø":611};
var HELV_ANSI={"–":150,"—":151,"…":133,"‘":145,"’":146,"“":147,"”":148,"•":149,"€":128};   // lo que WinAnsi pone fuera de Latin-1
function pdfCode(ch){var c=ch.charCodeAt(0);if(c>=32&&c<=126)return c;if(c>=160&&c<=255)return c;return HELV_ANSI[ch]||63}
function helvW(ch){var c=ch.charCodeAt(0);if(c>=32&&c<=126)return HELV_W[c-32];return HELV_X[ch]||556}
function pdfNum(v,d){var k=Math.pow(10,d||2);return String(Math.round(v*k)/k)}
function pdfTextLayer(pg){
  var T=pg.texts;if(!T||!T.length)return"";
  var o=["BT","3 Tr"],H=pg.h;
  T.forEach(function(t){
    var s=String(t.s);if(!s.trim())return;
    var hex="",hw=0,i,b;
    for(i=0;i<s.length;i++){b=pdfCode(s.charAt(i));hex+=("0"+b.toString(16)).slice(-2);hw+=helvW(s.charAt(i))}
    hw=hw*t.size/1000;                                   // ancho natural en Helvetica (px del plano)
    var mw=t.w||textW(s,t.size,t.hand)||hw;                   // ancho de la letra que se dibujó
    var sh=t.anchor==="middle"?mw/2:(t.anchor==="end"?mw:0),a=(t.rot||0)*Math.PI/180,c=Math.cos(a),sn=Math.sin(a);
    var x=t.x-sh*c,y=t.y-sh*sn,z=hw>0?Math.max(20,Math.min(400,mw/hw*100)):100;
    /* matriz del texto en el PDF: y hacia arriba y .72 puntos por píxel del plano */
    o.push("/F1 "+pdfNum(Math.max(1,t.size*.72))+" Tf "+pdfNum(z)+" Tz "+pdfNum(c,4)+" "+pdfNum(-sn,4)+" "+pdfNum(sn,4)+" "+pdfNum(c,4)+" "+pdfNum(x*.72)+" "+pdfNum((H-y)*.72)+" Tm <"+hex+"> Tj");
  });
  o.push("ET");
  return o.join("\n")+"\n";
}
/* pages: [{jpeg, pxw, pxh, w, h}]  (w × h es el papel en píxeles del plano: 100 px = 1 pulgada = 72 puntos) */
function buildPDF(pages){
  var chunks=[],pos=0,offs=[],i,n=pages.length,total=2+3*n;
  function put(x){var b=typeof x==="string"?latin1(x):x;chunks.push(b);pos+=b.length}
  function pt(v){return String(Math.round(v*.72*100)/100)}
  put("%PDF-1.4\n%âãÏÓ\n");
  offs[1]=pos;put("1 0 obj\n<< /Type /Catalog /Pages 2 0 R /Lang (es) >>\nendobj\n");
  var kids=[];for(i=0;i<n;i++)kids.push((3+3*i)+" 0 R");
  offs[2]=pos;put("2 0 obj\n<< /Type /Pages /Kids ["+kids.join(" ")+"] /Count "+n+" >>\nendobj\n");
  for(i=0;i<n;i++){
    var pg=pages[i],po=3+3*i,co=4+3*i,io=5+3*i,W=pt(pg.w),H=pt(pg.h),cs="q\n"+W+" 0 0 "+H+" 0 0 cm\n/Im"+i+" Do\nQ\n"+pdfTextLayer(pg);
    offs[po]=pos;put(po+" 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /XObject << /Im"+i+" "+io+" 0 R >> /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> >> >> /Contents "+co+" 0 R >>\nendobj\n");
    offs[co]=pos;put(co+" 0 obj\n<< /Length "+cs.length+" >>\nstream\n"+cs+"endstream\nendobj\n");
    offs[io]=pos;put(io+" 0 obj\n<< /Type /XObject /Subtype /Image /Width "+pg.pxw+" /Height "+pg.pxh+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+pg.jpeg.length+" >>\nstream\n");
    put(pg.jpeg);put("\nendstream\nendobj\n");
  }
  var xr=pos,x="xref\n0 "+(total+1)+"\n0000000000 65535 f \n";
  for(i=1;i<=total;i++)x+=("0000000000"+offs[i]).slice(-10)+" 00000 n \n";
  put(x);put("trailer\n<< /Size "+(total+1)+" /Root 1 0 R >>\nstartxref\n"+xr+"\n%%EOF\n");
  return new Blob(chunks,{type:"application/pdf"});
}
/* arma el PDF entero (hojas del plano y lista) → Blob; onProg(i,total) avisa cada hoja lista; stop() → true corta */
function pdfBlob(onProg,stop,src){
  var pp=src?{pages:null,total:src.total,nH:0}:pdfPages(),pages=pp.pages,total=pp.total,nH=pp.nH;
  var fonts=(document.fonts&&document.fonts.load)?Promise.all([document.fonts.load("400 17px 'Patrick Hand'"),document.fonts.load("700 30px Caveat")]):Promise.resolve();
  return fonts.then(function(){
    var jp=[],p=Promise.resolve();
    for(var i=0;i<total;i++)(function(i){p=p.then(function(){if(stop&&stop())throw{code:"cancel"};return rasterSheet(sheetFor(i,pages,nH,src))}).then(function(b){jp.push(b);if(onProg)onProg(i+1,total)})})(i);
    return p.then(function(){return jp});
  }).then(function(jp){return buildPDF(jp)});
}
function exportPDF(){
  if(exporting)return Promise.resolve();
  if(!DL){toast("Aquí no se puede guardar el archivo. Pídele el PDF a Claude y te lo manda.");return Promise.resolve()}
  exporting=true;toast("Preparando el PDF…");
  return pdfBlob().then(function(b){
    return DL.save({filename:"Plano electrico y lista.pdf",data:b});
  }).then(function(){toast("PDF guardado")},function(err){
    var c=err&&err.code;
    if(c==="declined"){$("toast").hidden=true;return}
    if(c==="host_unavailable"||c==="unavailable"||c==="not_granted")toast("En esta app no se puede guardar el archivo. Pídele el PDF a Claude y te lo manda.");
    else toast("No se pudo hacer el PDF. Pídeselo a Claude.");
  }).then(function(){exporting=false});
}
/* hojas en vector para imprimir desde un navegador de escritorio (también lo uso yo para sacar el PDF limpio) */
function buildPrint(src){
  var root=$("printRoot");root.textContent="";
  var pp=src?{pages:null,total:src.total,nH:0}:pdfPages(),pages=pp.pages,nH=pp.nH,sizes={};
  for(var i=0;i<pp.total;i++)(function(i){
    function go(){
      var w=PW,hh=PH,cls="p"+w+"x"+hh;sizes[cls]=[w,hh];
      var sh=h("div",{class:"sheet "+cls,style:"width:"+(w/100)+"in;height:"+(hh/100)+"in"}),sv=el(null,"svg",{viewBox:"0 0 "+w+" "+hh});
      sh.appendChild(sv);var g=el(sv,"g",{});TXSINK=null;
      if(src)src.draw(i,g);else if(i<nH)drawPlan(g);else drawListSheet(g,i-nH,pages);
      root.appendChild(sh);
    }
    if(src)withSize(src.size(i),go);else withPage(i,nH,go);
  })(i);
  /* cada tamaño de papel lleva su propia página al imprimir */
  var st=$("printPages");if(!st){st=h("style",{id:"printPages"});document.head.appendChild(st)}
  var css="";
  Object.keys(sizes).forEach(function(c){css+="@page "+c+"{size:"+(sizes[c][0]/100)+"in "+(sizes[c][1]/100)+"in;margin:0}.sheet."+c+"{page:"+c+"}"});
  st.textContent=css;
}
