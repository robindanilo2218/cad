/* ================= PDF: hojas del plano + lista (cada hoja con el tamaño de su papel) ================= */
var EXP_MAX=3400,DL=null,exporting=false;   // EXP_MAX: lado más largo del dibujo, en píxeles (2 × la carta; las hojas grandes se achican)

/* ¿cuántas páginas de plano y de lista salen? Primero van las hojas del plano y después la lista. */
function pdfPages(){var pages=listPages();return{pages:pages,nH:hojaCount(),total:hojaCount()+pages.length}}
/* dibuja la página i con la hoja que le toca: a una hoja del plano se le pone su papel; la lista siempre es carta */
function withPage(i,nH,fn){
  var prev=S;
  try{
    if(i<nH){S=viewHoja(i);syncSheet()}else{PW=850;PH=1100}
    return fn();
  }finally{S=prev;syncSheet()}
}

/* La forma se dibuja como imagen SVG; las letras se pintan aparte con la tipografía ya cargada,
   así el resultado no depende de que el teléfono acepte fuentes dentro de un SVG. */
function sheetFor(i,pages,nH){
  if(nH==null)nH=hojaCount();
  return withPage(i,nH,function(){
    var w=PW,hh=PH,k=Math.min(2,EXP_MAX/Math.max(w,hh));
    var svg=document.createElementNS(NS,"svg"),texts;
    svg.setAttribute("xmlns",NS);svg.setAttribute("viewBox","0 0 "+w+" "+hh);
    svg.setAttribute("width",Math.round(w*k));svg.setAttribute("height",Math.round(hh*k));
    var g=el(svg,"g",{});
    TXSINK=[];
    try{if(i<nH)drawPlan(g);else drawListSheet(g,i-nH,pages)}
    finally{texts=TXSINK;TXSINK=null}
    return{svg:new XMLSerializer().serializeToString(svg),texts:texts,w:w,h:hh,k:k};
  });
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
        sh.texts.forEach(function(t){
          ctx.save();ctx.translate(t.x,t.y);if(t.rot)ctx.rotate(t.rot*Math.PI/180);
          ctx.font=(t.hand?"700 ":"400 ")+t.size+"px "+(t.hand?"Caveat":"'Patrick Hand'")+",cursive";
          ctx.textAlign=t.anchor==="middle"?"center":(t.anchor==="end"?"right":"left");
          ctx.textBaseline="alphabetic";ctx.fillStyle=t.fill;ctx.globalAlpha=t.op;
          ctx.fillText(t.s,0,0);ctx.restore();
        });
        c.toBlob(function(b){
          if(!b){rej(new Error("jpeg"));return}
          b.arrayBuffer().then(function(ab){res({jpeg:new Uint8Array(ab),pxw:EW,pxh:EH,w:sh.w,h:sh.h})},rej);
        },"image/jpeg",.92);
      }catch(err){rej(err)}
    };
    img.onerror=function(){rej(new Error("svg"))};
    img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(sh.svg);
  });
}
function latin1(s){var a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i)&255;return a}
/* pages: [{jpeg, pxw, pxh, w, h}]  (w × h es el papel en píxeles del plano: 100 px = 1 pulgada = 72 puntos) */
function buildPDF(pages){
  var chunks=[],pos=0,offs=[],i,n=pages.length,total=2+3*n;
  function put(x){var b=typeof x==="string"?latin1(x):x;chunks.push(b);pos+=b.length}
  function pt(v){return String(Math.round(v*.72*100)/100)}
  put("%PDF-1.4\n%âãÏÓ\n");
  offs[1]=pos;put("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  var kids=[];for(i=0;i<n;i++)kids.push((3+3*i)+" 0 R");
  offs[2]=pos;put("2 0 obj\n<< /Type /Pages /Kids ["+kids.join(" ")+"] /Count "+n+" >>\nendobj\n");
  for(i=0;i<n;i++){
    var pg=pages[i],po=3+3*i,co=4+3*i,io=5+3*i,W=pt(pg.w),H=pt(pg.h),cs="q\n"+W+" 0 0 "+H+" 0 0 cm\n/Im"+i+" Do\nQ\n";
    offs[po]=pos;put(po+" 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /XObject << /Im"+i+" "+io+" 0 R >> >> /Contents "+co+" 0 R >>\nendobj\n");
    offs[co]=pos;put(co+" 0 obj\n<< /Length "+cs.length+" >>\nstream\n"+cs+"endstream\nendobj\n");
    offs[io]=pos;put(io+" 0 obj\n<< /Type /XObject /Subtype /Image /Width "+pg.pxw+" /Height "+pg.pxh+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+pg.jpeg.length+" >>\nstream\n");
    put(pg.jpeg);put("\nendstream\nendobj\n");
  }
  var xr=pos,x="xref\n0 "+(total+1)+"\n0000000000 65535 f \n";
  for(i=1;i<=total;i++)x+=("0000000000"+offs[i]).slice(-10)+" 00000 n \n";
  put(x);put("trailer\n<< /Size "+(total+1)+" /Root 1 0 R >>\nstartxref\n"+xr+"\n%%EOF\n");
  return new Blob(chunks,{type:"application/pdf"});
}
function exportPDF(){
  if(exporting)return Promise.resolve();
  if(!DL){toast("Aquí no se puede guardar el archivo. Pídele el PDF a Claude y te lo manda.");return Promise.resolve()}
  exporting=true;toast("Preparando el PDF…");
  var pp=pdfPages(),pages=pp.pages,total=pp.total,nH=pp.nH;
  var fonts=(document.fonts&&document.fonts.load)?Promise.all([document.fonts.load("400 17px 'Patrick Hand'"),document.fonts.load("700 30px Caveat")]):Promise.resolve();
  return fonts.then(function(){
    var jp=[],p=Promise.resolve();
    for(var i=0;i<total;i++)(function(i){p=p.then(function(){return rasterSheet(sheetFor(i,pages,nH))}).then(function(b){jp.push(b)})})(i);
    return p.then(function(){return jp});
  }).then(function(jp){
    return DL.save({filename:"Plano electrico y lista.pdf",data:buildPDF(jp)});
  }).then(function(){toast("PDF guardado")},function(err){
    var c=err&&err.code;
    if(c==="declined"){$("toast").hidden=true;return}
    if(c==="host_unavailable"||c==="unavailable"||c==="not_granted")toast("En esta app no se puede guardar el archivo. Pídele el PDF a Claude y te lo manda.");
    else toast("No se pudo hacer el PDF. Pídeselo a Claude.");
  }).then(function(){exporting=false});
}
/* hojas en vector para imprimir desde un navegador de escritorio (también lo uso yo para sacar el PDF limpio) */
function buildPrint(){
  var root=$("printRoot");root.textContent="";
  var pp=pdfPages(),pages=pp.pages,nH=pp.nH,sizes={};
  for(var i=0;i<pp.total;i++)(function(i){
    withPage(i,nH,function(){
      var w=PW,hh=PH,cls="p"+w+"x"+hh;sizes[cls]=[w,hh];
      var sh=h("div",{class:"sheet "+cls,style:"width:"+(w/100)+"in;height:"+(hh/100)+"in"}),sv=el(null,"svg",{viewBox:"0 0 "+w+" "+hh});
      sh.appendChild(sv);var g=el(sv,"g",{});TXSINK=null;
      if(i<nH)drawPlan(g);else drawListSheet(g,i-nH,pages);
      root.appendChild(sh);
    });
  })(i);
  /* cada tamaño de papel lleva su propia página al imprimir */
  var st=$("printPages");if(!st){st=h("style",{id:"printPages"});document.head.appendChild(st)}
  var css="";
  Object.keys(sizes).forEach(function(c){css+="@page "+c+"{size:"+(sizes[c][0]/100)+"in "+(sizes[c][1]/100)+"in;margin:0}.sheet."+c+"{page:"+c+"}"});
  st.textContent=css;
}
