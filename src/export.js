/* ================= PDF: plano + lista (hojas carta) ================= */
var EXP_W=1700,EXP_H=2200,DL=null,exporting=false;

/* La forma se dibuja como imagen SVG; las letras se pintan aparte con la tipografía ya cargada,
   así el resultado no depende de que el teléfono acepte fuentes dentro de un SVG. */
function sheetFor(i,pages){
  var svg=document.createElementNS(NS,"svg");
  svg.setAttribute("xmlns",NS);svg.setAttribute("viewBox","0 0 "+PW+" "+PH);
  svg.setAttribute("width",EXP_W);svg.setAttribute("height",EXP_H);
  var g=el(svg,"g",{}),texts;
  TXSINK=[];
  try{if(i===0)drawPlan(g);else drawListSheet(g,i-1,pages)}
  finally{texts=TXSINK;TXSINK=null}
  return{svg:new XMLSerializer().serializeToString(svg),texts:texts};
}
function rasterSheet(sh){
  return new Promise(function(res,rej){
    var img=new Image();
    img.onload=function(){
      try{
        var c=document.createElement("canvas");c.width=EXP_W;c.height=EXP_H;
        var ctx=c.getContext("2d");
        ctx.fillStyle=PAPER;ctx.fillRect(0,0,EXP_W,EXP_H);
        ctx.drawImage(img,0,0,EXP_W,EXP_H);
        ctx.setTransform(EXP_W/PW,0,0,EXP_H/PH,0,0);
        sh.texts.forEach(function(t){
          ctx.save();ctx.translate(t.x,t.y);if(t.rot)ctx.rotate(t.rot*Math.PI/180);
          ctx.font=(t.hand?"700 ":"400 ")+t.size+"px "+(t.hand?"Caveat":"'Patrick Hand'")+",cursive";
          ctx.textAlign=t.anchor==="middle"?"center":(t.anchor==="end"?"right":"left");
          ctx.textBaseline="alphabetic";ctx.fillStyle=t.fill;ctx.globalAlpha=t.op;
          ctx.fillText(t.s,0,0);ctx.restore();
        });
        c.toBlob(function(b){
          if(!b){rej(new Error("jpeg"));return}
          b.arrayBuffer().then(function(ab){res(new Uint8Array(ab))},rej);
        },"image/jpeg",.92);
      }catch(err){rej(err)}
    };
    img.onerror=function(){rej(new Error("svg"))};
    img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(sh.svg);
  });
}
function latin1(s){var a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i)&255;return a}
function buildPDF(jpegs){
  var chunks=[],pos=0,offs=[],i,n=jpegs.length,total=2+3*n;
  function put(x){var b=typeof x==="string"?latin1(x):x;chunks.push(b);pos+=b.length}
  put("%PDF-1.4\n%âãÏÓ\n");
  offs[1]=pos;put("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  var kids=[];for(i=0;i<n;i++)kids.push((3+3*i)+" 0 R");
  offs[2]=pos;put("2 0 obj\n<< /Type /Pages /Kids ["+kids.join(" ")+"] /Count "+n+" >>\nendobj\n");
  for(i=0;i<n;i++){
    var po=3+3*i,co=4+3*i,io=5+3*i,cs="q\n612 0 0 792 0 0 cm\n/Im"+i+" Do\nQ\n";
    offs[po]=pos;put(po+" 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Im"+i+" "+io+" 0 R >> >> /Contents "+co+" 0 R >>\nendobj\n");
    offs[co]=pos;put(co+" 0 obj\n<< /Length "+cs.length+" >>\nstream\n"+cs+"endstream\nendobj\n");
    offs[io]=pos;put(io+" 0 obj\n<< /Type /XObject /Subtype /Image /Width "+EXP_W+" /Height "+EXP_H+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+jpegs[i].length+" >>\nstream\n");
    put(jpegs[i]);put("\nendstream\nendobj\n");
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
  var pages=listPages(),total=1+pages.length;
  var fonts=(document.fonts&&document.fonts.load)?Promise.all([document.fonts.load("400 17px 'Patrick Hand'"),document.fonts.load("700 30px Caveat")]):Promise.resolve();
  return fonts.then(function(){
    var jp=[],p=Promise.resolve();
    for(var i=0;i<total;i++)(function(i){p=p.then(function(){return rasterSheet(sheetFor(i,pages))}).then(function(b){jp.push(b)})})(i);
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
  var pages=listPages(),tot=1+pages.length;
  for(var i=0;i<tot;i++){
    var sh=h("div",{class:"sheet"}),sv=el(null,"svg",{viewBox:"0 0 "+PW+" "+PH});
    sh.appendChild(sv);var g=el(sv,"g",{});TXSINK=null;
    if(i===0)drawPlan(g);else drawListSheet(g,i-1,pages);
    root.appendChild(sh);
  }
}
