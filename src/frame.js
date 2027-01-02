/* ================= FRAME Y TABLA YESO =================
   Para cada pared de tabla yeso: la estructura metálica (canal abajo y arriba, postes, refuerzos de puertas y ventanas,
   dinteles y antepechos) y el acomodo de las láminas de 1.22 × 2.44, con los cortes y cuántas comprar.
   S.par.frm = {s: 40 (postes cada 40 cm; sin él, 61), o: "h" (láminas acostadas), c: 1 (una sola cara)} */
var FR_B=1.22,FR_H=2.44,FR_BAR=3.05,FR_SEL=null;

function frOpc(){var f=(S.par&&S.par.frm)||{};return{s40:f.s===40,s:f.s===40?FR_B/3:FR_B/2,o:f.o==="h"?"h":"v",c:f.c===1?1:2}}
function frPon(k,v){
  S.par.frm=S.par.frm||{};
  if(v==null)delete S.par.frm[k];else S.par.frm[k]=v;
  if(!Object.keys(S.par.frm).length)delete S.par.frm;
  commit();
}
function frParedes(){return S.walls.filter(function(w){return obraMat(w)==="yeso"&&wallGeom(w)})}
/* entre qué ambientes está la pared, para reconocerla */
function frNombre(w){
  var g=wallGeom(w),d=cotaHalf()+.3*S.ppm,mx=(g.A.x+g.B.x)/2,my=(g.A.y+g.B.y)/2,infos=rmInfos(),n=[];
  [1,-1].forEach(function(s){
    var r=null;infos.forEach(function(i){if(i.ok&&!i.dup&&rmIn(i.poly,mx+g.nx*d*s,my+g.ny*d*s))r=i.r.n||"Cuarto"});
    if(r&&n.indexOf(r)<0)n.push(r);
  });
  return n.join(" y ")||"pared suelta";
}
/* tramos de list que quedan al quitarles los cortes */
function frQuita(list,cortes){
  cortes.forEach(function(c){
    var o=[];
    list.forEach(function(q){
      if(c[1]<=q[0]||c[0]>=q[1]){o.push(q);return}
      if(c[0]>q[0])o.push([q[0],c[0]]);
      if(c[1]<q[1])o.push([c[1],q[1]]);
    });
    list=o;
  });
  return list.filter(function(q){return q[1]-q[0]>.01});
}
/* la pared de cara a cara, en metros desde el punto A: largo, alto a cada distancia (sigue el techo) y aberturas */
function frDatos(wid){
  var w=wallOf(wid),sc=w&&alzScene(wid,1);if(!sc)return null;
  var hf=sc.hw,a=winCruza(w,w.a)?hf/sc.ppm:0,b=sc.L-(winCruza(w,w.b)?hf/sc.ppm:0),L=b-a;
  if(!(L>.05))return null;
  var D={wid:wid,L:L,H:function(x){return alzHAt(sc,clamp(x,0,L)+a)},ops:[],Hmax:0,Hmin:1e9,n:frNombre(w),largo:sc.L},i;
  for(i=0;i<=40;i++){var h=D.H(L*i/40);D.Hmax=Math.max(D.Hmax,h);D.Hmin=Math.min(D.Hmin,h)}
  sc.ops.forEach(function(o){
    var x0=clamp(o.x0-a,0,L),x1=clamp(o.x1-a,0,L);
    if(x1-x0>.02)D.ops.push({x0:x0,x1:x1,z0:o.an,z1:Math.min(o.an+o.al,D.H((x0+x1)/2)),kd:o.kd,door:o.door,lab:o.lab,v:o.v});
  });
  D.ops.sort(function(p,q){return p.x0-q.x0});
  return D;
}
/* estructura: canales {x0,x1,z,t} y postes {x,z0,z1,t,n} (t: "p" de siempre, "e" de la punta, "j" de la orilla de una abertura, "r" recorte arriba o abajo) */
function frArma(D,s){
  var P={postes:[],canal:[]},L=D.L,xs=[],x;
  frQuita([[0,L]],D.ops.filter(function(o){return o.z0<.02}).map(function(o){return[o.x0,o.x1]})).forEach(function(q){P.canal.push({x0:q[0],x1:q[1],z:0,t:"abajo"})});
  var largo=0,px=0,ph=D.H(0),i;
  for(i=1;i<=40;i++){var nx=L*i/40,nh=D.H(nx);largo+=Math.hypot(nx-px,nh-ph);px=nx;ph=nh}
  P.canal.push({x0:0,x1:L,z:null,t:"arriba",largo:largo});
  D.ops.forEach(function(o){
    var hm=D.H((o.x0+o.x1)/2);
    [o.x0,o.x1].forEach(function(jx){
      if(jx<=.04||jx>=L-.04)return;
      P.postes.push({x:jx,z0:0,z1:D.H(jx),t:"j",n:o.door&&o.kd!=="h"?2:1});
    });
    if(hm-o.z1>.04)P.canal.push({x0:o.x0,x1:o.x1,z:o.z1,t:"dintel"});
    if(o.z0>.04)P.canal.push({x0:o.x0,x1:o.x1,z:o.z0,t:"antepecho"});
  });
  for(x=0;x<L-.04;x+=s)xs.push(x);
  xs.push(L);
  xs.forEach(function(x){
    var dentro=D.ops.filter(function(o){return x>o.x0+.03&&x<o.x1-.03})[0];
    if(dentro){
      var H=D.H(x);
      if(H-dentro.z1>.04)P.postes.push({x:x,z0:dentro.z1,z1:H,t:"r",n:1});
      if(dentro.z0>.04)P.postes.push({x:x,z0:0,z1:dentro.z0,t:"r",n:1});
    }else if(!P.postes.some(function(p){return p.t==="j"&&Math.abs(p.x-x)<.06}))
      P.postes.push({x:x,z0:0,z1:D.H(x),t:x<.001||x>L-.001?"e":"p",n:1});
  });
  P.postes.sort(function(a,b){return a.x-b.x||a.z0-b.z0});
  return P;
}
/* barras de 3.05 que hacen falta para esos largos, aprovechando los recortes */
function frBarras(largos){
  var arr=[],libres=[],i;
  largos.forEach(function(l){while(l>FR_BAR+.001){arr.push(FR_BAR);l-=FR_BAR}if(l>.02)arr.push(l)});
  arr.sort(function(a,b){return b-a}).forEach(function(l){
    for(i=0;i<libres.length;i++)if(libres[i]>=l-.001){libres[i]-=l+.005;return}
    libres.push(FR_BAR-l-.005);
  });
  return libres.length;
}
/* las láminas de una cara: paradas (de 1.22 de ancho) o acostadas (hiladas de 1.22 de alto, trabadas a medias) */
function frLaminas(D,o){
  var P=[],L=D.L,x,r;
  if(o==="v"){
    for(x=0;x<L-.01;x+=FR_B){
      var x1=Math.min(L,x+FR_B),hm=Math.max(D.H(x),D.H(x1),D.H((x+x1)/2));
      var tapa=D.ops.filter(function(q){return q.x0<=x+.01&&q.x1>=x1-.01}).map(function(q){return[q.z0,q.z1]});
      frQuita([[0,hm]],tapa).forEach(function(z){for(var z0=z[0];z0<z[1]-.01;z0+=FR_H)P.push({x0:x,x1:x1,z0:z0,z1:Math.min(z[1],z0+FR_H)})});
    }
  }else{
    for(r=0;r*FR_B<D.Hmax-.01;r++){
      var z0=r*FR_B,z1=Math.min(D.Hmax,z0+FR_B);
      for(x=r%2?-FR_H/2:0;x<L-.01;x+=FR_H){
        var a=Math.max(0,x),b=Math.min(L,x+FR_H);if(b-a<.01)continue;
        var tp=D.ops.filter(function(q){return q.z0<=z0+.01&&q.z1>=z1-.01}).map(function(q){return[q.x0,q.x1]});
        frQuita([[a,b]],tp).forEach(function(s){
          var h=Math.min(z1,Math.max(D.H(s[0]),D.H(s[1])));
          if(h-z0>.01)P.push({x0:s[0],x1:s[1],z0:z0,z1:h});
        });
      }
    }
  }
  P.forEach(function(p){
    p.q=[];
    D.ops.forEach(function(o){
      var a=Math.max(p.x0,o.x0),b=Math.min(p.x1,o.x1),c=Math.max(p.z0,o.z0),d=Math.min(p.z1,o.z1);
      if(b-a>.02&&d-c>.02)p.q.push({x0:a,x1:b,z0:c,z1:d});
    });
  });
  return P;
}
/* el pedazo entero más grande de una pieza con escotaduras: ahí va su rótulo */
function frLibre(p){
  var L=[{x0:p.x0,x1:p.x1,z0:p.z0,z1:p.z1}];
  (p.q||[]).forEach(function(n){
    var o=[];
    L.forEach(function(r){
      if(n.x1<=r.x0||n.x0>=r.x1||n.z1<=r.z0||n.z0>=r.z1){o.push(r);return}
      var c=Math.max(r.z0,n.z0),d=Math.min(r.z1,n.z1);
      o.push({x0:r.x0,x1:r.x1,z0:n.z1,z1:r.z1},{x0:r.x0,x1:r.x1,z0:r.z0,z1:n.z0},{x0:r.x0,x1:n.x0,z0:c,z1:d},{x0:n.x1,x1:r.x1,z0:c,z1:d});
    });
    L=o.filter(function(r){return r.x1-r.x0>.01&&r.z1-r.z0>.01});
  });
  return L.sort(function(a,b){return Math.min(b.x1-b.x0,.6)*(b.z1-b.z0)-Math.min(a.x1-a.x0,.6)*(a.z1-a.z0)})[0]||null;
}
/* cuántas planchas salen de todas las piezas (cortes a guillotina, usando los sobrantes); de[i] = de qué plancha sale la pieza i */
function frPlanchas(piezas,o){
  var bw=o==="v"?FR_B:FR_H,bh=o==="v"?FR_H:FR_B,libres=[],n=0,de=[];
  piezas.map(function(p,i){return{i:i,w:Math.min(bw,p.x1-p.x0),h:Math.min(bh,p.z1-p.z0),q:p.q||[]}})
    .sort(function(a,b){return b.w*b.h-a.w*a.h||a.i-b.i})
    .forEach(function(q){
      var best=-1,ba=1e9;
      libres.forEach(function(f,k){if(f.w>=q.w-.003&&f.h>=q.h-.003&&f.w*f.h<ba){best=k;ba=f.w*f.h}});
      if(best<0){libres.push({w:bw,h:bh,p:++n});best=libres.length-1}
      var f=libres.splice(best,1)[0],rw=f.w-q.w,rh=f.h-q.h;
      de[q.i]=f.p;
      if(rw>rh){if(rw>.06)libres.push({w:rw,h:f.h,p:f.p});if(rh>.06)libres.push({w:q.w,h:rh,p:f.p})}
      else{if(rh>.06)libres.push({w:f.w,h:rh,p:f.p});if(rw>.06)libres.push({w:rw,h:q.h,p:f.p})}
      q.q.forEach(function(e){var ew=e.x1-e.x0,eh=e.z1-e.z0;if(ew>=.3&&eh>=.3)libres.push({w:ew,h:eh,p:f.p})});   // lo que se recorta para la puerta o ventana también sirve
    });
  return{n:n,de:de};
}
/* todo lo de una pared: estructura, piezas y materiales */
function frCalc(D,o){
  var A=frArma(D,o.s),cara=frLaminas(D,o.o),todas=[],c;
  for(c=0;c<o.c;c++)todas=todas.concat(cara);
  var pl=frPlanchas(todas,o.o),lp=[],lc=[],m2=0,juntas=0,ext=0;
  A.postes.forEach(function(p){for(var i=0;i<p.n;i++)lp.push(p.z1-p.z0)});
  A.canal.forEach(function(q){lc.push(q.t==="arriba"?q.largo:q.x1-q.x0+(q.t==="abajo"?0:.2));if(q.t==="abajo"||q.t==="arriba")ext+=q.t==="arriba"?q.largo:q.x1-q.x0});
  cara.forEach(function(p){
    m2+=(p.x1-p.x0)*(p.z1-p.z0);if(p.x1<D.L-.02)juntas+=p.z1-p.z0;if(p.z1<D.H((p.x0+p.x1)/2)-.02)juntas+=p.x1-p.x0;
    p.q.forEach(function(e){
      m2-=(e.x1-e.x0)*(e.z1-e.z0);
      if(p.x1<D.L-.02&&e.x1>=p.x1-.01)juntas-=e.z1-e.z0;
      if(p.z1<D.H((p.x0+p.x1)/2)-.02&&e.z1>=p.z1-.01)juntas-=e.x1-e.x0;
    });
  });
  var M={postes:frBarras(lp),canal:frBarras(lc),planchas:pl.n,
    torn:32*pl.n,tornE:A.postes.reduce(function(s,p){return s+4*p.n},0)+4*A.canal.filter(function(q){return q.t==="dintel"||q.t==="antepecho"}).length,
    fij:Math.ceil(ext/.6)+4,cinta:Math.ceil(juntas*o.c*1.05),masilla:Math.ceil(m2*o.c*.9)};
  return{A:A,cara:cara,de:pl.de,M:M};
}
function frFilas(M){
  return[[M.planchas,"Planchas de tabla yeso 1.22 × 2.44 × ½\""],[M.postes,"Postes metálicos de 3.05 m"],[M.canal,"Canales metálicos de 3.05 m"],
    [M.torn,"Tornillos para tabla yeso 1¼\""],[M.tornE,"Tornillos para estructura (punta broca 7/16\")"],[M.fij,"Tarugos con tornillo (canales al piso y al techo)"],
    [M.cinta+" m","Cinta para juntas"],[M.masilla+" kg","Masilla para juntas y acabado"]];
}

/* ---------- los dos dibujos ---------- */
function frCm(m){return String(Math.round(m*100))}
/* dibuja en g, desde (x0,y0), ancho w y alto máximo hmax; que = "e" estructura o "l" láminas. Devuelve el alto usado */
function frDib(g,D,R,que,x0,y0,w,hmax,fs){
  var ML=fs*3.4,MB=fs*4.2,k=Math.min((w-ML-fs)/D.L,(hmax-MB-fs)/D.Hmax);
  var X=function(x){return x0+ML+x*k},Y=function(z){return y0+fs+(D.Hmax-z)*k};
  function rc(x,y,an,al,f,st,sw,extra){var a={x:f1(x),y:f1(y),width:f1(Math.max(0,an)),height:f1(Math.max(0,al)),fill:f||"none",stroke:st||"none","stroke-width":sw||1},q;for(q in extra||{})a[q]=extra[q];el(g,"rect",a)}
  function li(x1,y1,x2,y2,col,sw,dash){var a={x1:f1(x1),y1:f1(y1),x2:f1(x2),y2:f1(y2),stroke:col,"stroke-width":sw||1};if(dash)a["stroke-dasharray"]=dash;el(g,"line",a)}
  function tt(x,y,s,o){o=o||{};el(g,"text",{x:f1(x),y:f1(y),"font-size":o.fs||fs,"text-anchor":o.an||"middle",fill:o.col||"#1f2a44","font-weight":o.fw||500,"font-family":"Helvetica, Arial, sans-serif"},s)}
  /* contorno de la pared */
  var top=[],i;for(i=0;i<=24;i++){var x=D.L*i/24;top.push(f1(X(x))+","+f1(Y(D.H(x))))}
  el(g,"polygon",{points:f1(X(0))+","+f1(Y(0))+" "+top.join(" ")+" "+f1(X(D.L))+","+f1(Y(0)),fill:que==="e"?"#fffefb":"#fbf7ee",stroke:"#9aa2b5","stroke-width":1});
  if(que==="l"){
    R.cara.forEach(function(p,j){
      var n=R.de[j],a=X(p.x0),b=X(p.x1),ya=Y(p.z0),yb=Y(Math.min(p.z1,D.H((p.x0+p.x1)/2)));
      rc(a+.5,yb+.5,b-a-1,ya-yb-1,["#f3ead7","#e4ecf8","#e6f3e4","#f8e6e3"][n%4],"#6b7287",1.2);
    });
  }
  /* aberturas */
  var rotulos=que!=="l"?[]:R.cara.map(function(p,j){return{p:p,n:R.de[j],r:frLibre(p)}});
  D.ops.forEach(function(o){
    var a=X(o.x0),b=X(o.x1),yb=Y(o.z1),ya=Y(o.z0);
    rc(a,yb,b-a,ya-yb,"#ffffff","#7a8399",1,{"stroke-dasharray":"5 4"});
    if(b-a>fs*2){tt((a+b)/2,(ya+yb)/2,o.kd==="h"?"Hueco":(o.lab||""),{fw:700,col:"#5b6380"});if(ya-yb>fs*3)tt((a+b)/2,(ya+yb)/2+fs*1.15,frCm(o.x1-o.x0)+" × "+frCm(o.z1-o.z0),{fs:fs*.85,col:"#5b6380"})}
  });
  rotulos.forEach(function(q){
    var r=q.r;if(!r)return;
    var a=X(r.x0),b=X(r.x1),ya=Y(r.z0),yb=Y(Math.min(r.z1,D.H((r.x0+r.x1)/2))),w=b-a,al=ya-yb,cx=(a+b)/2,cy=(ya+yb)/2;
    var med=frCm(q.p.x1-q.p.x0)+" × "+frCm(q.p.z1-q.p.z0),uno="Plancha "+q.n+" · "+med,corto=q.n+" · "+med,ancho=function(s,t){return s.length*t*.55};
    function gira(s,t){el(g,"text",{x:f1(cx),y:f1(cy),"font-size":t,"text-anchor":"middle",fill:"#1f2a44",transform:"rotate(-90 "+f1(cx)+" "+f1(cy)+")","font-family":"Helvetica, Arial, sans-serif"},s)}
    if(al>=fs*2.6&&w>=ancho(med,fs*.85)+4){tt(cx,cy-fs*.1,"Plancha "+q.n,{fw:700,fs:fs*.95});tt(cx,cy+fs*1.05,med,{fs:fs*.85,col:"#4a5270"})}
    else if(al>=fs*1.05&&w>=ancho(uno,fs*.85)+4)tt(cx,cy+fs*.3,uno,{fs:fs*.85});
    else if(al>=fs*.95&&w>=ancho(corto,fs*.8)+2)tt(cx,cy+fs*.28,corto,{fs:fs*.8});
    else if(w>=fs*1.05&&al>=ancho(corto,fs*.8)+4)gira(corto,fs*.8);
    else if(w>=fs*.8&&al>=fs*.8)tt(cx,cy+fs*.28,String(q.n),{fs:fs*.75});
  });
  if(que==="e"){
    var gr=Math.max(2.5,.035*k);
    R.A.canal.forEach(function(q){
      if(q.t==="arriba"){var pts=[],j;for(j=0;j<=24;j++){var x=D.L*j/24;pts.push(f1(X(x))+","+f1(Y(D.H(x))+gr/2))}el(g,"polyline",{points:pts.join(" "),fill:"none",stroke:"#3d5a8a","stroke-width":f1(gr)});return}
      var y=q.t==="abajo"?Y(0)-gr/2:Y(q.z);
      li(X(q.x0),y,X(q.x1),y,q.t==="abajo"?"#3d5a8a":"#b4531a",gr);
    });
    R.A.postes.forEach(function(p){
      var an=gr*(p.n===2?1.9:1),cx=clamp(X(p.x),X(0)+an/2,X(D.L)-an/2);
      rc(cx-an/2,Y(p.z1),an,Y(p.z0)-Y(p.z1),p.t==="j"?"#b4531a":p.t==="r"?"#b8c0d0":"#7d8aa3","#48536b",.6);
    });
    /* alturas de dinteles y antepechos */
    R.A.canal.forEach(function(q){if(q.t==="dintel"||q.t==="antepecho")tt((X(q.x0)+X(q.x1))/2,Y(q.z)+(q.t==="dintel"?-fs*.45:fs*1.15),(q.t==="dintel"?"dintel a ":"antepecho a ")+frCm(q.z),{fs:fs*.85,col:"#b4531a"})});
  }
  /* medidas de abajo: dónde va cada poste (o cada junta), desde la izquierda */
  var marcas=que==="e"?R.A.postes.filter(function(p){return p.t!=="r"}).map(function(p){return p.x}):(function(){var m={"0.000":1},a=[];R.cara.forEach(function(p){m[p.x1.toFixed(3)]=1;m[p.x0.toFixed(3)]=1});for(var q in m)a.push(parseFloat(q));return a})();
  marcas.sort(function(a,b){return a-b});
  var fin=[-1e9,-1e9],yb=Y(0);
  li(X(0),yb+fs*1.1,X(D.L),yb+fs*1.1,"#8a4fbf",1);
  marcas.forEach(function(m){
    var x=X(m),s=frCm(m),an=s.length*fs*.56+4,f=x-an/2>fin[0]?0:x-an/2>fin[1]?1:-1;
    li(x,yb+fs*.6,x,yb+fs*1.6,"#8a4fbf",1);
    if(f<0)return;
    fin[f]=x+an/2;tt(x,yb+fs*(2.5+f*1.15),s,{fs:fs*.9,col:"#6a3a99"});
  });
  li(X(0)-fs*.9,Y(0),X(0)-fs*.9,Y(D.H(0)),"#8a4fbf",1);
  var hx=X(0)-fs*1.35,hy=(Y(0)+Y(D.H(0)))/2;
  el(g,"text",{x:f1(hx),y:f1(hy),"font-size":fs,"text-anchor":"middle",fill:"#6a3a99",transform:"rotate(-90 "+f1(hx)+" "+f1(hy)+")","font-family":"Helvetica, Arial, sans-serif"},frCm(D.H(0))+" cm de alto");
  return fs+D.Hmax*k+MB;
}
function frFig(D,R,que){
  var W=Math.max(340,Math.min(900,D.L*230)),fs=12,sv=document.createElementNS(NS,"svg");
  var g=el(sv,"g",{}),alto=frDib(g,D,R,que,0,0,W,560,fs);
  sv.setAttribute("viewBox","0 0 "+f1(W)+" "+f1(alto));
  sv.setAttribute("class","frfig");
  sv.setAttribute("role","img");sv.setAttribute("aria-label",que==="e"?"Estructura de la pared":"Láminas de la pared");
  return sv;
}

/* ---------- la ventana ---------- */
/* deja a la vista la pared elegida en la fila de paredes */
function frVerChip(c){var x=c.querySelector(".on");if(x)c.scrollLeft=x.offsetLeft-c.offsetLeft-12}
function frOpen(wid){
  if(wid)FR_SEL=wid;
  alzLoad();closeMenu();var d=$("dlg");if(d){d._room=null;d.hidden=true}
  SDG.stack=[];sdGo(frView);
}
function frView(root){
  function paint(){
    var old=root.querySelector(".sdb"),y=old?old.scrollTop:0,ws=frParedes(),o=frOpc();
    root.textContent="";
    root.appendChild(sdHead("Frame y tabla yeso",{back:sdClose,backTxt:"✕",backLabel:"Cerrar"}));
    var b=h("div",{class:"sdb"});root.appendChild(b);
    if(!ws.length){b.appendChild(h("p",{class:"sdi",text:"Todavía no hay paredes de tabla yeso. Toca una pared en el plano y en «Material» elige Tabla yeso."}));return}
    if(!ws.some(function(w){return w.id===FR_SEL}))FR_SEL=ws[0].id;
    var chips=h("div",{class:"sdrow frch"});
    ws.forEach(function(w,i){
      var g=wallGeom(w),c=h("button",{type:"button",class:"sdchip"+(w.id===FR_SEL?" on":""),text:(i+1)+" · "+frNombre(w)+" · "+lenTextM(g.L/S.ppm)});
      c.addEventListener("click",function(){FR_SEL=w.id;paint()});chips.appendChild(c);
    });
    b.appendChild(chips);frVerChip(chips);
    b.appendChild(h("div",{class:"sdrow frop"},[
      mkSeg("Postes cada",[["61","61 cm"],["40","40 cm"]],o.s40?"40":"61",function(v){frPon("s",v==="40"?40:null);paint()}),
      mkSeg("Láminas",[["v","Paradas"],["h","Acostadas"]],o.o,function(v){frPon("o",v==="h"?"h":null);paint()}),
      mkSeg("Caras",[["2","Dos"],["1","Una"]],String(o.c),function(v){frPon("c",v==="1"?1:null);paint()})
    ]));
    var D=frDatos(FR_SEL);if(!D){b.appendChild(h("p",{class:"sdi",text:"Esa pared es muy corta para armar estructura."}));return}
    var R=frCalc(D,o);
    b.appendChild(h("h3",{class:"frt",text:"Estructura · "+D.n}));
    b.appendChild(h("div",{class:"frw"},[frFig(D,R,"e")]));
    b.appendChild(h("p",{class:"sdi",text:"Gris: postes cada "+(o.s40?40:61)+" cm. Café: postes de la orilla de puertas y ventanas (dobles en las puertas), dinteles y antepechos. Azul: canal al piso y al techo. Las cifras de abajo son centímetros desde la izquierda."}));
    b.appendChild(h("h3",{class:"frt",text:"Láminas · una cara"}));
    b.appendChild(h("div",{class:"frw"},[frFig(D,R,"l")]));
    b.appendChild(h("p",{class:"sdi",text:"Cada pieza dice de qué plancha sale y su medida (ancho × alto, en cm). Las juntas caen sobre un poste"+(o.c===2?"; la otra cara se corta igual, en espejo.":".")}));
    acabYesoSec(b,D,paint);
    b.appendChild(h("h3",{class:"frt",text:"Materiales de esta pared"}));
    b.appendChild(frTabla(R.M));
    if(ws.length>1){
      var T=null;
      ws.forEach(function(w){var d=frDatos(w.id);if(!d)return;var M=frCalc(d,o).M,k;if(!T){T=M;return}for(k in M)T[k]+=M[k]});
      if(T){b.appendChild(h("h3",{class:"frt",text:"Las "+ws.length+" paredes de tabla yeso juntas"}));b.appendChild(frTabla(T))}
    }
    var msg=h("p",{class:"msg"}),say=function(t,bad){msg.textContent=t||"";msg.className="msg"+(bad?" bad":"")};
    var src=function(){var P=frPaginas();return{total:P.length,size:function(i){return P[i].size()},draw:function(i,g){P[i].draw(g)},k:1.6,q:.84}};
    b.appendChild(h("div",{class:"sdrow"},[mkBtn("Guardar PDF","on",function(){ptGuardar(src(),say)},"Un PDF con la estructura, las láminas y los materiales de cada pared"),mkBtn("Imprimir","",function(){ptImprimir(src(),say)})]));
    b.appendChild(msg);
    b.scrollTop=y;
  }
  paint();
}
function frTabla(M){
  var t=h("table",{class:"frm"});
  frFilas(M).forEach(function(f){t.appendChild(h("tr",null,[h("td",{class:"n",text:String(f[0])}),h("td",{text:f[1]})]))});
  return t;
}
/* una hoja carta acostada por pared */
function frPaginas(){
  var out=[];
  grPisos().forEach(function(v){
    var ids=detEn(v.i,function(){return frParedes().map(function(w){return w.id})});
    ids.forEach(function(id,n){
      out.push({size:function(){return[1100,850]},draw:function(g){detEn(v.i,function(){
        var o=frOpc(),D=frDatos(id);
        el(g,"rect",{x:0,y:0,width:1100,height:850,fill:"#fff"});
        if(!D)return;
        var R=frCalc(D,o);
        function tt(x,y,s,sz,w,col){el(g,"text",{x:x,y:y,"font-size":sz,"font-weight":w||400,fill:col||"#1f2a44","font-family":"Helvetica, Arial, sans-serif"},s)}
        tt(30,40,"Frame y tabla yeso · pared "+(n+1)+": "+D.n,22,700);
        tt(30,60,(v.n?v.n+" · ":"")+lenTextM(D.L)+" de largo de cara a cara · postes cada "+(o.s40?40:61)+" cm · "+(o.c===2?"dos caras":"una cara"),13,400,"#55607f");
        tt(30,90,"Estructura",15,700);
        var a=frDib(g,D,R,"e",20,96,800,340,11);
        tt(30,96+a+22,"Láminas (una cara)",15,700);
        frDib(g,D,R,"l",20,96+a+28,800,820-(96+a+28),11);
        tt(845,90,"Materiales",15,700);
        var yy=112;
        frFilas(R.M).forEach(function(f){
          tt(845,yy,String(f[0]),13,700);
          var pal=f[1].split(" "),lin="",ls=[];pal.forEach(function(p){if((lin+" "+p).length>30){ls.push(lin);lin=p}else lin=lin?lin+" "+p:p});ls.push(lin);
          ls.forEach(function(s,i){tt(905,yy+i*15,s,11.5)});
          yy+=Math.max(1,ls.length)*15+8;
        });
      })}});
    });
  });
  return out;
}
