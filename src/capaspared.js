/* ================= CAPAS DE LA PARED Y FRAME EN PLANTA =================
   Capas: la pared de madera «pelada» de afuera hacia adentro, cada capa se puede quitar.
   Frame en planta: los parales de las paredes de madera y de tabla yeso vistos desde arriba, sobre el plano (y en el DXF). */

/* ---------- los parales vistos desde arriba: rectángulos en px del plano ---------- */
function framePlanta(){
  var out=[],visto={},niv=madNivelAct(),o=madOpc(),ppm=S.ppm,hf=cotaHalf();
  function poner(partes,lista,ancho,fondo,mat){
    lista.forEach(function(p){
      var i,q=partes[0];for(i=0;i<partes.length;i++){q=partes[i];if(p.x<=q.x0+q.L)break}
      var w=wallOf(q.wid),g=w&&wallGeom(w);if(!g)return;
      var u=clamp(p.x-q.x0,ancho/2,Math.max(ancho/2,q.L-ancho/2));if(q.inv)u=q.L-u;
      var s=(winCruza(w,w.a)?hf:0)+u*ppm,a=ancho/2*ppm,b=fondo/2*ppm,cx=g.A.x+g.ux*s,cy=g.A.y+g.uy*s;
      function P(k,m){return[cx+g.ux*a*k+g.nx*b*m,cy+g.uy*a*k+g.ny*b*m]}
      out.push({mat:mat,t:p.t,pts:[P(-1,-1),P(1,-1),P(1,1),P(-1,1)]});
    });
  }
  S.walls.forEach(function(w){
    var mt=obraMat(w);
    try{
      if(mt==="madera"){
        var rep=madTramos(w)[0];if(visto[rep.id])return;visto[rep.id]=1;
        var E=madEstructura(rep.id,niv,o);if(!E)return;
        poner(E.D.partes||[{wid:rep.id,x0:0,L:E.D.L}],E.A.par.filter(function(p){return p.t!=="r"}),MAD_T,MAD_H[o.d],"m");
      }else if(mt==="yeso"){
        var D=frDatos(w.id);if(!D)return;
        poner([{wid:w.id,x0:0,L:D.L}],frArma(D,frOpc().s).postes.filter(function(p){return p.z0<.02}),.032,.063,"y");
      }
    }catch(e){try{console.error(e)}catch(_){}}
  });
  return out;
}
function frameHayPared(){return S.walls.some(function(w){var m=obraMat(w);return m==="madera"||m==="yeso"})}
function framePlantaVer(v){LAY.fr=v?1:0;saveLayers();render()}
function framePlantaDraw(g){
  [].forEach.call(g.querySelectorAll(".wmad,.wyeso"),function(n){n.remove()});   // con los parales a la vista sobra la raya
  var gg=el(g,"g",{class:"frplan"});
  framePlanta().forEach(function(r){
    el(gg,"polygon",{points:r.pts.map(function(p){return f1(p[0])+","+f1(p[1])}).join(" "),fill:r.mat==="m"?(r.t==="p"||r.t==="e"?"#c8913f":"#8b4a12"):"#8f98a8",stroke:r.mat==="m"?"#6b3f10":"#4b5563","stroke-width":.35});
  });
}

/* ---------- las capas de una pared de madera ---------- */
var MAD_CAPAS=[["acab","Acabado de afuera","#cdbfa6"],["wrap","Barrera de humedad","#cfe2f6"],["osb","Forro OSB","#d9b880"],["ais","Aislante","#f4c1cc"],
  ["frame","Estructura","#ecd09a"],["elec","Electricidad","#c81e1e"],["yeso","Tabla yeso","#e7e4dc"]];
var MAD_VIS={},MAD_CLIP=0;
function madCapasDe(tipo){return MAD_CAPAS.filter(function(c){return tipo==="ext"||c[0]==="frame"||c[0]==="elec"||c[0]==="yeso"})}
/* lo eléctrico que va dentro de la pared (de las dos caras), con su distancia desde la izquierda y su altura */
function madElec(R){
  var out=[],ids={},partes=R.D.partes||[{wid:R.D.wid,x0:0,L:R.D.L,inv:false}];
  partes.forEach(function(q){
    var w=wallOf(q.wid);if(!w)return;
    [1,-1].forEach(function(sg){
      var sc=alzScene(q.wid,sg);if(!sc)return;
      var trim=winCruza(w,w.a)?sc.hw/sc.ppm:0;
      sc.sy.forEach(function(s){
        if(s.tec||s.off||!s.ref||ids[s.id])return;
        var u=(sg>0?s.x:sc.L-s.x)-trim;if(u<-.06||u>q.L+.06)return;
        u=clamp(u,0,q.L);if(q.inv)u=q.L-u;
        ids[s.id]=1;out.push({x:q.x0+u,z:s.z,ref:s.ref,name:s.name});
      });
    });
  });
  return out.sort(function(a,b){return a.x-b.x});
}
/* la pared pelada: cada capa de afuera llega menos lejos que la que tapa, para que se vean todas a la vez.
   Devuelve el alto usado. vis = {capa:0} para quitar una */
function madCapasDib(g,R,x0,y0,w,hmax,fs,vis){
  var D=R.D,A=R.A,T=MAD_T,ext=R.tipo==="ext",ML=fs*1.5,MT=fs*3.4,k=Math.min((w-2*ML)/D.L,(hmax-MT-fs)/D.Hmax);
  var X=function(x){return x0+ML+x*k},Y=function(z){return y0+MT+(D.Hmax-z)*k},on=function(c){return!vis||vis[c]!==0};
  var id="mcp"+(++MAD_CLIP),i;
  /* la cara de la pared con sus huecos */
  var d="M"+f1(X(0))+" "+f1(Y(0));
  for(i=0;i<=24;i++){var x=D.L*i/24;d+="L"+f1(X(x))+" "+f1(Y(D.H(x)))}
  d+="L"+f1(X(D.L))+" "+f1(Y(0))+"Z";
  D.ops.forEach(function(o){
    var ar=o.v&&winArco(o.v),pts=ar?arcoPts(ar,o.x1-o.x0,o.z0,o.z1,winFlecha(o.v),o.z1,16).map(function(p){return[o.x0+p[0]*(o.x1-o.x0),p[1]]}):[[o.x0,o.z0],[o.x0,o.z1],[o.x1,o.z1],[o.x1,o.z0]];
    d+=pts.map(function(p,j){return(j?"L":"M")+f1(X(p[0]))+" "+f1(Y(p[1]))}).join("")+"Z";
  });
  var defs=el(g,"defs",{}),cp=el(defs,"clipPath",{id:id});el(cp,"path",{d:d,"clip-rule":"evenodd"});
  var face=el(g,"g",{"clip-path":"url(#"+id+")"});
  function rc(p,ax,az,bx,bz,f,st,sw){el(p,"rect",{x:f1(X(ax)),y:f1(Y(bz)),width:f1(Math.max(0,(bx-ax)*k)),height:f1(Math.max(0,(bz-az)*k)),fill:f||"none",stroke:st||"none","stroke-width":sw||.8})}
  function li(p,ax,az,bx,bz,col,sw,dash){var a={x1:f1(X(ax)),y1:f1(Y(az)),x2:f1(X(bx)),y2:f1(Y(bz)),stroke:col,"stroke-width":sw||1};if(dash)a["stroke-dasharray"]=dash;el(p,"line",a)}
  function tt(x,y,s,o){o=o||{};el(g,"text",{x:f1(x),y:f1(y),"font-size":o.fs||fs,"text-anchor":o.an||"middle",fill:o.col||"#1f2a44","font-weight":o.fw||600,"font-family":"Helvetica, Arial, sans-serif"},s)}
  /* hasta dónde llega cada capa de afuera (fracción del largo) */
  var corte=ext?{acab:.27,wrap:.44,osb:.62,ais:.8}:{yesoF:.4};
  /* orilla rota de una capa cortada */
  function orilla(xm){var s="M"+f1(X(xm))+" "+f1(Y(0)),n=14,j;for(j=1;j<=n;j++)s+="L"+f1(X(xm)+(j%2?4:-4))+" "+f1(Y(D.Hmax*j/n));el(face,"path",{d:s,fill:"none",stroke:"#5b4630","stroke-width":1.4})}
  function banda(xm,color){var s="M"+f1(X(0))+" "+f1(Y(0))+"L"+f1(X(0))+" "+f1(Y(D.Hmax));var n=14,j;for(j=n;j>=0;j--)s+="L"+f1(X(xm)+(j%2?4:-4))+" "+f1(Y(D.Hmax*j/n));el(face,"path",{d:s+"Z",fill:color})}
  function juntas(xm,col){(R.cara||[]).forEach(function(p){if(p.x0>=xm)return;rc(face,p.x0,p.z0,Math.min(p.x1,xm),p.z1,"none",col,1.1)})}
  /* 1. el fondo: la tabla yeso de atrás */
  if(on("yeso")){rc(face,0,0,D.L,D.Hmax,"#e7e4dc");juntas(D.L,"#a8a294")}
  /* 2. aislante entre parales */
  if(ext&&on("ais"))banda(D.L*corte.ais,"#f4c1cc");
  /* 3. la estructura */
  if(on("frame")){
    var tk=Math.max(1.6,T*k),mad=function(x,y,an,al,f){el(face,"rect",{x:f1(x),y:f1(y),width:f1(Math.max(0,an)),height:f1(Math.max(0,al)),fill:f,stroke:"#8a5a2b","stroke-width":.7})};
    A.par.forEach(function(p){mad(X(p.x)-tk/2,Y(p.z1),tk,Y(p.z0)-Y(p.z1),p.t==="j"?"#c98a3d":p.t==="k"?"#dca865":p.t==="r"?"#f3e0b8":"#ecd09a")});
    A.hor.forEach(function(q){mad(X(q.x0),Y(q.z+T),(q.x1-q.x0)*k,Math.max(1.6,T*k),q.t==="abajo"?"#a8c07a":"#e3bd7d")});
    [1,2].forEach(function(n){var s="",j;for(j=0;j<=24;j++){var x=D.L*j/24;s+=(j?"L":"M")+f1(X(x))+" "+f1(Y(D.H(x)-(n-.5)*T))}el(face,"path",{d:s,fill:"none",stroke:n===1?"#b07f45":"#d6a86a","stroke-width":f1(tk*.92)})});
    A.cab.forEach(function(q){mad(X(q.x0),Y(q.z1),(q.x1-q.x0)*k,(q.z1-q.z0)*k,"#b7791f")});
  }
  /* 4. de afuera: OSB, barrera y acabado (o la tabla yeso de adelante si la pared es interior) */
  if(ext){
    if(on("osb")){var a=D.L*corte.osb;banda(a,"#d9b880");juntas(a,"#8a6d3b");orilla(a)}
    if(on("wrap")){var b=D.L*corte.wrap;banda(b,"#cfe2f6");for(var z=.9;z<D.Hmax;z+=.9)li(face,0,z,b,z,"#6d94c0",1,"6 4");orilla(b)}
    if(on("acab")){var c=D.L*corte.acab;banda(c,"#cdbfa6");for(var z2=.2;z2<D.Hmax;z2+=.2)li(face,0,z2,c,z2,"#8f7f62",.9);orilla(c)}
  }else if(on("yeso")){var e=D.L*corte.yesoF;banda(e,"#efece5");juntas(e,"#a8a294");orilla(e)}
  /* 5. cajas y cables: siempre encima, porque van por dentro */
  var puestos=[];   // rótulos ya puestos: dos que chocan, el segundo va encima de su caja
  if(on("elec"))madElec(R).forEach(function(s){
    li(g,s.x,s.z,s.x,D.H(s.x)-T,"#c81e1e",1.3,"5 3");
    var bw=Math.max(5,.07*k),bh=Math.max(7,.11*k);
    el(g,"rect",{x:f1(X(s.x)-bw/2),y:f1(Y(s.z)-bh/2),width:f1(bw),height:f1(bh),fill:"#fff",stroke:"#c81e1e","stroke-width":1.4});
    var txt=s.ref+" · "+madMed(s.z),an=txt.length*fs*.5,cx=X(s.x),ty=Y(s.z)+bh/2+fs*.95;
    if(puestos.some(function(q){return Math.abs(q[2]-ty)<fs&&cx-an/2<q[1]&&cx+an/2>q[0]}))ty=Y(s.z)-bh/2-fs*.35;
    tt(cx,ty,txt,{fs:fs*.85,col:"#a11212",fw:700});
    puestos.push([cx-an/2-3,cx+an/2+3,ty]);
  });
  /* contorno de huecos y de la pared */
  el(g,"path",{d:d,fill:"none",stroke:"#5b6380","stroke-width":1});
  D.ops.forEach(function(o){if((o.x1-o.x0)*k>fs*2)tt(X((o.x0+o.x1)/2),Y((o.z0+o.z1)/2),o.kd==="h"?"Hueco":(o.lab||""),{col:"#5b6380"})});
  /* nombres de las capas arriba, cada uno sobre su franja */
  var tags=ext?[["acab","Acabado",.135],["wrap","Barrera",.355],["osb","OSB",.53],["ais","Aislante",.71],["frame",on("yeso")?"Parales · yeso atrás":"Parales",.9]]
              :[["yeso","Tabla yeso",.2],["frame",on("yeso")?"Parales · yeso atrás":"Parales",.7]];
  var fila=[-1e9,-1e9];
  tags.forEach(function(q){
    if(!on(q[0]))return;
    var cx=X(D.L*q[2]),an=q[1].length*fs*.55,f=cx-an/2>fila[0]?0:1,ty=y0+fs*(f?2.4:1.1);
    fila[f]=cx+an/2+4;
    el(g,"line",{x1:f1(cx),y1:f1(ty+3),x2:f1(cx),y2:f1(Y(D.H(D.L*q[2]))+6),stroke:"#1f2a44","stroke-width":.8});
    tt(cx,ty,q[1]);
  });
  return MT+D.Hmax*k+fs;
}
function madCapasFig(R){
  var D=R.D,W=Math.max(360,Math.min(900,D.L*230)),sv=document.createElementNS(NS,"svg"),g=el(sv,"g",{});
  var alto=madCapasDib(g,R,0,0,W,560,12,MAD_VIS);
  sv.setAttribute("viewBox","0 0 "+f1(W)+" "+f1(alto));sv.setAttribute("class","frfig mcapas");
  sv.style.minWidth=Math.max(320,Math.round(W*.72))+"px";
  sv.setAttribute("role","img");sv.setAttribute("aria-label","Capas de la pared, de afuera hacia adentro");
  return sv;
}
/* la sección «Capas de la pared» de la ventana del frame */
function madCapasSec(b,R,repinta){
  b.appendChild(h("h3",{class:"frt",text:"Capas de la pared"}));
  b.appendChild(h("div",{class:"sdrow frop mcaptog"},madCapasDe(R.tipo).map(function(c){
    return mkTog(c[1],MAD_VIS[c[0]]!==0,function(){MAD_VIS[c[0]]=MAD_VIS[c[0]]===0?1:0;repinta()},"Ver u ocultar: "+c[1].toLowerCase());
  })));
  b.appendChild(h("div",{class:"frw"},[madCapasFig(R)]));
  b.appendChild(h("p",{class:"sdi",text:(R.tipo==="ext"?"De afuera hacia adentro: acabado (siding o repello), barrera de humedad, OSB, parales con aislante y tabla yeso.":"Tabla yeso, parales y tabla yeso.")+" Las cajas rojas son las piezas eléctricas de esta pared, con su altura; el cable sube por dentro."}));
}
