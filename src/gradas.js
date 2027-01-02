/* ================= GRADAS Y VANO =================
   Cuántos escalones, cuánto mide cada uno y cuánto del piso de arriba hay que dejar abierto (vano) para no pegarse en la cabeza.
   Lo que no hace falta abrir se le puede sumar al clóset de arriba: a ras del piso (poco) o como tarima alta (bastante más).
   La losa de arriba queda al alto del techo (S.par.ht); el escalón se mide de piso a piso (techo + losa). */
var GR={i:0,id:null,L:null,dest:null};

function grPar(){
  var g=(S.par&&S.par.gr)||{};
  return{losa:g.losa>0?g.losa:.25,hmin:g.hmin>0?g.hmin:medAct().hmin,z:g.z>=0?g.z:.6};
}
function grSet(k,v){if(!S.par)S.par={};if(!S.par.gr)S.par.gr={};S.par.gr[k]=v;commit()}

/* H: de piso a piso; L: largo en planta; losa: grueso de la losa de arriba; hmin: alto libre para la cabeza; z: alto de la tarima.
   Lo que se puede cubrir se mide desde la primera contrahuella, con la línea que une las narices de los escalones. */
function grCalc(H,L,losa,hmin,z){
  var M=medAct(),n=Math.max(2,Math.ceil(H/M.cmax-1e-9)),c=H/n,h=L/(n-1),desc=0;
  if(h>M.hcom){h=M.hcom;desc=L-h*(n-1)}
  var run=h*(n-1),ht=H-losa;
  function cubre(bajo){return clamp((bajo-hmin-c)*h/c,0,run)}
  return{n:n,c:c,h:h,huellas:n-1,run:run,desc:desc,H:H,ht:ht,losa:losa,hmin:hmin,z:z,paso:2*c+h,
    cubre:cubre(ht),tarima:z>0?cubre(H+z-.05):0,vano:run-cubre(ht),largoMin:M.hch*(n-1)};
}
/* cuánto descanso dejar al pie en un cuarto de L metros: solo lo que sobre con las huellas cómodas del estándar */
function grDescanso(L){var M=medAct();return clamp(L-(Math.ceil(pisoAlto()/M.cmax-1e-9)-1)*M.desc,0,.9)}
function grJuicio(R){
  if(R.h<medAct().hch-.002)return{mal:true,t:"huella corta: faltan "+grCm(R.largoMin-R.run)+" de largo (o haz un descanso y dos tramos)"};
  if(R.c>medAct().cmax+.01)return{mal:true,t:"empinadas"};
  if(R.paso<.595)return{t:"algo juntas"};
  if(R.paso>.66)return{t:"muy tendidas"};
  return{t:"cómodas"};
}
/* ---------- ¿se topa la cabeza? ----------
   Con lo que está dibujado, qué hay arriba de cada tramo: la losa (menos sus vanos), las gradas del piso de arriba que
   queden encima y el techo. Se mide en vertical desde la línea de las narices de los escalones. */
var GR_GRUESO=.3;                              // cuánto baja la cara de abajo de unas gradas desde la línea de sus narices
function grTramo(n,s){
  var dx=s.p1[0]-s.p0[0],dy=s.p1[1]-s.p0[1],L=Math.hypot(dx,dy)||1;
  return{ux:dx/L,uy:dy/L,g:grCalc(n.ht+n.losa,L,n.losa,n.hmin,0)};
}
/* ¿ese punto tiene losa en el nivel n? dentro de un cuarto, bajo una pared o rodeado de paredes por los cuatro lados */
function grHayLosa(n,x,y){
  if(n.rooms.some(function(r){return rmIn(r.pts,x,y)}))return true;
  var lados=[0,0,0,0];
  return n.walls.some(function(w){
    if(distSeg(x,y,w.a[0],w.a[1],w.b[0],w.b[1])<n.gw*.75)return true;
    var a=w.a,b=w.b,t;
    if((a[1]-y)*(b[1]-y)<=0&&a[1]!==b[1]){t=a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);lados[t>x?0:1]=1}
    if((a[0]-x)*(b[0]-x)<=0&&a[0]!==b[0]){t=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);lados[t>y?2:3]=1}
    return false;
  })||lados[0]+lados[1]+lados[2]+lados[3]===4;
}
/* un resultado por tramo que sube: lo libre en el punto más justo y por qué; perfil = [metros desde la primera contrahuella, libre] */
function grLibre(D){
  D=D||casaData();
  var out=[];
  if(!D)return out;
  D.niv.forEach(function(n,k){
    var up=D.niv[k+1];if(!up)return;
    n.stairs.forEach(function(s){
      if(s.llega)return;
      var T=grTramo(n,s),g=T.g,H=n.ht+n.losa,nx=-T.uy,ny=T.ux,W=s.an,min=null,perfil=[],s0=null,pide=false,encima=null,i,j,m;
      function pt(d,t){return[s.p0[0]+T.ux*(g.desc+d)+nx*t,s.p0[1]+T.uy*(g.desc+d)+ny*t]}
      var caja=rmBB([pt(0,-W/2),pt(0,W/2),pt(g.run,W/2),pt(g.run,-W/2)]),
        dib=up.vanos.some(function(v){var c=rmBB(v);return c.x0<caja.x1-.1&&c.x1>caja.x0+.1&&c.y0<caja.y1-.1&&c.y1>caja.y0+.1});
      function abierto(p,d){return dib?up.vanos.some(function(v){return rmIn(v,p[0],p[1])}):d>=g.cubre-.005}
      m=Math.max(1,Math.ceil((g.run-.02)/.05));
      for(i=0;i<=m;i++){
        var d=(g.run-.02)*i/m,z=g.c+d*g.c/g.h,peor=null;
        [-.46,-.23,0,.23,.46].forEach(function(f){
          var p=pt(d,f*W),o=Infinity,por="",losa=grHayLosa(up,p[0],p[1]),arr=null;
          if(losa&&!abierto(p,d)){o=n.ht;por="losa"}
          if(losa&&!dib&&d>=g.cubre)pide=true;
          up.stairs.forEach(function(q){
            if(q.llega)return;
            var U=grTramo(up,q),rx=p[0]-q.p0[0],ry=p[1]-q.p0[1],a=rx*U.ux+ry*U.uy-U.g.desc,b=Math.abs(ry*U.ux-rx*U.uy),h;
            if(b>q.an/2-.01||a<0||a>U.g.run)return;
            h=H+U.g.c+a*U.g.c/U.g.h-GR_GRUESO;
            if(h<o){o=h;por="gradas";arr=q}
          });
          up.rooms.forEach(function(r){
            if(r.ex||!rmIn(r.pts,p[0],p[1]))return;
            var h=H+(r.tk?rmRoofH(r,r.bb,p[0],p[1]):r.ht);
            if(h<o){o=h;por="techo"}
          });
          if(o-z<(peor?peor.libre:Infinity))peor={libre:o-z,por:por,x:p[0],y:p[1],d:d,arr:arr};
        });
        var c=pt(d,0);
        if(!grHayLosa(up,c[0],c[1])||abierto(c,d)){if(s0==null)s0=d}else s0=null;      // desde dónde queda abierto hasta arriba
        if(!peor)peor={libre:99,por:"",x:c[0],y:c[1],d:d};
        perfil.push([d,peor.libre]);
        if(!min||peor.libre<min.libre-1e-6)min=peor;
        if(peor.por==="gradas"&&peor.libre<n.hmin-.02)encima=peor.arr;
      }
      var r={i:n.i,id:s.id,k:k,piso:n.n,arriba:up.i,an:up.n,hmin:n.hmin,libre:min.libre,por:min.por,x:min.x,y:min.y,d:min.d,
        ok:min.libre>=n.hmin-.02,sinVano:!dib&&pide,dibujado:dib,perfil:perfil,vano:g.vano,cubre:g.cubre,run:g.run};
      if(dib&&r.por==="losa"){r.abre=s0==null?g.vano:Math.max(0,s0-g.cubre)}
      if(encima){                                 // las de arriba encima: cuánto se enciman de ancho y hacia dónde correrlas
        var U=grTramo(up,encima),mx=(encima.p0[0]+encima.p1[0]-s.p0[0]-s.p1[0])/2,my=(encima.p0[1]+encima.p1[1]-s.p0[1]-s.p1[1])/2,off=mx*nx+my*ny,sg=off<0?-1:1;
        if(Math.abs(T.ux*U.uy-T.uy*U.ux)<.15){
          r.corre=Math.max(0,(s.an+encima.an)/2-Math.abs(off));
          r.hacia=Math.abs(nx)>Math.abs(ny)?(nx*sg>0?"la derecha":"la izquierda"):(ny*sg>0?"abajo":"arriba");
        }
      }
      out.push(r);
    });
  });
  return out;
}
/* la explicación de un tramo que no pasa */
function grPorque(q){
  if(q.por==="gradas")return"Las gradas de «"+q.an+"» quedan encima"+(q.corre?": se enciman "+lenTextM(q.corre)+" de ancho. Córrelas "+lenTextM(q.corre)+" hacia "+q.hacia+".":".");
  if(q.por==="techo")return"El techo de arriba baja demasiado en ese punto.";
  return"La losa de «"+q.an+"» todavía cubre ahí"+(q.abre>.02?": abre el vano "+lenTextM(q.abre)+" más hacia el pie de las gradas.":": el vano es más angosto que las gradas.");
}
/* escalones: en centímetros o en pulgadas, según la unidad del plano */
function grCm(m){var u=unKey();return u==="ft"||u==="in"||u==="fi"?(m/.0254).toFixed(1)+'"':(m*100).toFixed(1)+" cm"}

/* ---------- de qué gradas, en qué nivel ---------- */
/* los niveles de abajo hacia arriba: el sótano va debajo, aunque su hoja esté al final */
function grPisos(){
  var L=nivViews(),re=/s[oó]tano|subsuelo|basement/i;
  return L.filter(function(v){return re.test(v.n||"")}).concat(L.filter(function(v){return!re.test(v.n||"")}));
}
function grNivel(i){var L=grPisos(),k;for(k=0;k<L.length;k++)if(L[k].i===i)return k;return 0}
function grNombre(i){var v=hojaViews()[i];return v?v.n:"este nivel"}
/* las gradas id de la hoja i: centro, largo, ancho (m), el pie (p0) y hacia dónde suben (u) */
function grDatos(i,id){
  return detEn(i,function(){
    var o=byId(S.objs||[],id);if(!o||o.t!=="gra")return null;
    var M=obMap(o),s=o.fl?1:-1,p0=M(s*o.w/2,0),p1=M(-s*o.w/2,0),ppm=S.ppm;
    return{i:i,id:id,L:o.w/ppm,A:o.h/ppm,x:o.x/ppm,y:o.y/ppm,rot:o.rot||0,p0:[p0[0]/ppm,p0[1]/ppm],u:[(p1[0]-p0[0])/o.w,(p1[1]-p0[1])/o.w]};
  });
}
function grHayEn(i,d){
  return detEn(i,function(){return(S.objs||[]).some(function(o){return o.t==="gra"&&Math.hypot(o.x/S.ppm-d.x,o.y/S.ppm-d.y)<1.5})});
}
/* las gradas del nivel de abajo que caen en el rectángulo rc de la hoja de ahora: su centro, en unidades de esta hoja */
function grAbajo(rc){
  var L=grPisos(),p=grNivel(S.hojas?S.cur:0),ppm=S.ppm;
  if(p<1)return null;
  return detEn(L[p-1].i,function(){
    var k=ppm/S.ppm,o=(S.objs||[]).filter(function(q){return q.t==="gra"&&q.x*k>rc.x0&&q.x*k<rc.x1&&q.y*k>rc.y0&&q.y*k<rc.y1})[0];
    return o?{x:o.x*k,y:o.y*k,fl:!!o.fl,v:Math.abs((o.rot||0)%180)===90}:null;
  });
}
/* dónde queda el vano: en el último nivel, si abajo también hay gradas, estas son las que llegan; si no, el de arriba */
function grDestDef(d){
  var L=grPisos(),p=grNivel(d.i);
  if(p>0&&p===L.length-1&&grHayEn(L[p-1].i,d))return d.i;
  return p<L.length-1?L[p+1].i:d.i;
}
/* el ambiente de la hoja i donde caen las gradas (el que más puntos de ellas tiene adentro) */
function grCuarto(i,d){
  return detEn(i,function(){
    var ppm=S.ppm,best=null,bv=0,pts=[],k,j;
    for(k=0;k<9;k++)for(j=-1;j<=1;j++)pts.push([(d.p0[0]+d.u[0]*d.L*(k+.5)/9-d.u[1]*j*d.A*.35)*ppm,(d.p0[1]+d.u[1]*d.L*(k+.5)/9+d.u[0]*j*d.A*.35)*ppm]);
    ambList().forEach(function(q){
      var c=0;pts.forEach(function(p){if(rmIn(q.poly,p[0],p[1]))c++});
      if(c>bv){bv=c;best=q}
    });
    return best&&bv>=6?{id:best.r.id,n:best.r.n||"Cuarto",todo:bv>=22}:null;
  });
}
/* las gradas que tocan un ambiente: las suyas o, si no tiene, las del nivel de abajo que caen en él */
function grDeCuarto(inf){
  var i=S.hojas?S.cur:0,o=(S.objs||[]).filter(function(q){return q.t==="gra"&&rmIn(inf.poly,q.x,q.y)})[0];
  if(o)return{i:i,id:o.id,dest:null};
  var L=grPisos(),p=grNivel(i),ppm=S.ppm;
  if(p<1)return null;
  var id=detEn(L[p-1].i,function(){
    var q=(S.objs||[]).filter(function(a){return a.t==="gra"&&rmIn(inf.poly,a.x/S.ppm*ppm,a.y/S.ppm*ppm)})[0];return q?q.id:null;
  });
  return id?{i:L[p-1].i,id:id,dest:i}:null;
}
function grOpen(id,i,dest){
  if(detAct()&&!detIr())return;
  GR.i=i!=null?i:S.hojas?S.cur:0;GR.id=id;GR.L=null;GR.dest=dest!=null?dest:null;
  closeMenu();var d=$("dlg");if(d){d._room=null;d.hidden=true}
  if(!sdOpen)SDG.stack=[];
  sdGo(grView);
}

/* ---------- el corte: de lado, con la losa, el vano, la tarima y una persona ---------- */
function grCorte(R,ancho){
  var xa=.65,xb=R.run+R.desc+.75,top=R.H+Math.max(1.3,R.z+.75),vw=(xa+xb)*100,vh=(top+.2)*100;
  var sv=ambSvg(-xa*100,-top*100,vw,vh,"Corte de las gradas: escalones, vano y lo que se puede techar");
  var u=vw/Math.max(280,ancho),x0=R.desc;               // el descanso (si sobra largo) va abajo; las medidas se cuentan desde la primera contrahuella
  function X(x){return f1((x+x0)*100)}
  function Y(y){return f1(-y*100)}
  function rect(a,b,c,d,at){var o={x:X(a),y:Y(d),width:f1((b-a)*100),height:f1((d-c)*100)},k;for(k in at)o[k]=at[k];return el(sv,"rect",o)}
  function line(a,b,c,d,col,w,dash){var o={x1:X(a),y1:Y(b),x2:X(c),y2:Y(d),stroke:col,"stroke-width":f1(w*u),fill:"none"};if(dash)o["stroke-dasharray"]=f1(dash*u)+" "+f1(dash*.8*u);return el(sv,"line",o)}
  function text(x,y,s,col,anchor,fs){return el(sv,"text",{x:X(x),y:Y(y),"text-anchor":anchor||"middle",style:"font:700 "+f1((fs||11)*u)+"px var(--ui);fill:"+(col||"#3b4560")+";paint-order:stroke;stroke:#fff;stroke-width:"+f1(3*u)+"px"},s)}
  var tope=R.ht,k,pts=[[0,0]];
  /* los escalones */
  for(k=1;k<R.n;k++){pts.push([(k-1)*R.h,k*R.c]);pts.push([k*R.h,k*R.c])}
  pts.push([R.run,R.H]);pts.push([R.run,R.H-.22]);pts.push([Math.min(R.run,.34),0]);
  el(sv,"polygon",{points:pts.map(function(p){return X(p[0])+","+Y(p[1])}).join(" "),fill:"#e5e7eb",stroke:"#4b5563","stroke-width":f1(1.2*u)});
  line(-xa-x0,0,xb-x0,0,"#374151",2.2);
  /* la losa de arriba: la que ya está, y la parte que sí se puede poner sobre las gradas */
  rect(R.run,xb-x0,tope,R.H,{fill:"#cbd5e1",stroke:"#64748b","stroke-width":f1(u)});
  rect(-xa-x0,R.cubre,tope,R.H,{fill:"#cbd5e1",stroke:"#64748b","stroke-width":f1(u)});
  if(R.cubre>.02)rect(0,R.cubre,R.H,R.H+.07,{fill:"#22c55e"});
  line(R.cubre,R.H,R.run,R.H,"#64748b",1.4,5);
  text((R.cubre+R.run)/2,R.H+.1,"vano "+lenTextM(R.vano),"#334155");
  if(R.cubre>.02)text(R.cubre/2,tope-.2,"se techa "+lenTextM(R.cubre),"#15803d","middle",10.5);
  /* la línea de las narices y la que no debe tocar la losa */
  line(0,R.c,R.run,R.H+0,"#dc2626",1,4);
  var xl=Math.min(R.run,(top-.15-R.hmin-R.c)*R.h/R.c);
  if(xl>0)line(0,R.c+R.hmin,xl,R.c+R.hmin+xl*R.c/R.h,"#ea580c",1.2,2.5);
  /* la tarima */
  var xc=R.cubre,techo=tope;
  if(R.z>0&&R.tarima>.05){
    rect(0,R.tarima,R.H+R.z-.05,R.H+R.z,{fill:"#22c55e",stroke:"#15803d","stroke-width":f1(u)});
    line(R.tarima,R.H+R.z,R.tarima,top-.2,"#15803d",2);
    text(R.tarima/2,R.H+R.z+.1,"tarima a "+lenTextM(R.z)+": "+lenTextM(R.tarima),"#15803d","middle",10.5);
    xc=R.tarima;techo=R.H+R.z-.05;
  }
  /* una persona en el punto más justo */
  var py=R.c+xc*R.c/R.h,px=xc;
  line(px,py,px,py+R.hmin,"#ea580c",1.6);
  line(px-.09,py+R.hmin,px+.09,py+R.hmin,"#ea580c",1.6);
  text(px+.12,py+R.hmin*.45,lenTextM(R.hmin),"#c2410c","start",10.5);
  var cx=px-.22;py=Math.max(0,R.c+cx*R.c/R.h);             // los pies, sobre el escalón donde está parada
  el(sv,"circle",{cx:X(cx),cy:Y(py+1.6),r:f1(11),fill:"#fff",stroke:"#1f2937","stroke-width":f1(1.4*u)});
  line(cx,py+1.49,cx,py+.85,"#1f2937",1.6);line(cx,py+.85,cx-.12,py,"#1f2937",1.6);line(cx,py+.85,cx+.12,py,"#1f2937",1.6);
  line(cx-.2,py+1.05,cx,py+1.35,"#1f2937",1.4);line(cx,py+1.35,cx+.2,py+1.05,"#1f2937",1.4);
  return sv;
}

/* ---------- la pantalla ---------- */
function grView(root){
  function paint(){
    var old=root.querySelector(".sdb"),y=old?old.scrollTop:0,d=grDatos(GR.i,GR.id);
    if(!d){sdClose();return}
    var P=grPar(),H=pisoAlto(),L=GR.L||d.L,R=grCalc(H,L,P.losa,P.hmin,P.z),J=grJuicio(R);
    if(GR.dest==null)GR.dest=grDestDef(d);
    var arriba=grCuarto(GR.dest,d),niv=grPisos(),p=grNivel(d.i);
    root.textContent="";
    root.appendChild(sdHead("Gradas y vano"));
    var b=h("div",{class:"sdb grb"});
    b.appendChild(grCorte(R,(root.clientWidth||360)-24));
    b.appendChild(h("p",{class:"sdi grres"+(J.mal?" armwarn":""),text:R.n+" contrahuellas de "+grCm(R.c)+" y "+R.huellas+" huellas de "+grCm(R.h)+" · inclinación "+medAng(R.c,R.h)+"° · "+J.t+"."}));
    var t1="Vano: deja abiertos "+lenTextM(R.vano)+" de la losa. Sobre el pie de las gradas "+(R.cubre<.05?"no se puede techar nada a ras del piso.":"solo se puede techar "+lenTextM(R.cubre)+" a ras del piso.");
    b.appendChild(h("p",{class:"sdi grvano",text:t1}));
    var Q=grLibre().filter(function(q){return q.i===d.i&&q.id===d.id})[0];
    if(Q){                                       // lo que de verdad libra con lo que está dibujado
      var mal=!Q.ok||Q.sinVano;
      b.appendChild(h("p",{class:"sdi grlibre"+(mal?" armwarn":""),text:!Q.ok?"✗ Con lo dibujado te topas la cabeza: "+(Q.libre>.3?"libran "+lenTextM(Q.libre):"no queda paso")+". "+grPorque(Q):
        Q.sinVano?"Falta marcar el vano en «"+Q.an+"»: márcalo con el botón de abajo.":"✓ Con lo dibujado libran "+lenTextM(Q.libre)+" sobre la cabeza en el punto más justo."}));
    }
    if(R.z>0)b.appendChild(h("p",{class:"sdi grtar",text:"Con una tarima a "+lenTextM(R.z)+" en el clóset aprovechas "+lenTextM(R.tarima)+" × "+lenTextM(d.A)+" (su pared del fondo arranca desde la tarima, no desde el piso)."}));
    function num(lab,val,fn){return armNum(lab,val,function(v){var n=parseLen(v);if(n>0)fn(n);paint()})}
    b.appendChild(h("div",{class:"armrow"},[
      num("De piso a piso ("+unAb()+")",H,function(n){grSet("losa",Math.round(clamp(n-(H-P.losa),.08,.6)*1000)/1000)}),
      num("Losa ("+unAb()+")",P.losa,function(n){grSet("losa",Math.round(clamp(n,.08,.6)*1000)/1000)}),
      num("Largo de las gradas ("+unAb()+")",L,function(n){GR.L=clamp(n,.5,12)})
    ]));
    b.appendChild(mkSeg("Para la cabeza",MED_K.map(function(k){return[MED[k].hmin,lenTextM(MED[k].hmin)]}),P.hmin,function(v){grSet("hmin",v);paint()}));
    b.appendChild(mkSeg("Tarima",[[0,"Sin"],[.4,lenTextM(.4)],[.6,lenTextM(.6)],[.8,lenTextM(.8)]],P.z,function(v){grSet("z",v);paint()}));
    var opts=[];
    if(p<niv.length-1)opts.push([niv[p+1].i,"Arriba: "+niv[p+1].n.slice(0,14)]);
    opts.push([d.i,p===niv.length-1?"Aquí: llegan a este nivel":"En este nivel"]);
    if(opts.length>1)b.appendChild(mkSeg("El vano va",opts,GR.dest,function(v){GR.dest=v;paint()},"grdest"));
    b.appendChild(h("p",{class:"fine",text:arriba?"Arriba de las gradas, en «"+grNombre(GR.dest)+"», está «"+arriba.n+"»."+(arriba.todo?"":" Ojo: no quedan justo debajo; muévelas para que coincidan en los dos niveles."):"En «"+grNombre(GR.dest)+"» todavía no hay un ambiente cerrado sobre las gradas: ármalo ahí (tipo Gradas) para sumarle el clóset."}));
    b.appendChild(h("div",{class:"sdrow"},[
      arriba?mkBtn("Sumar al clóset","mini on grclo",function(){grCloset(d,R,GR.dest)},"Cerrar la parte que no necesita vano y sumársela al clóset de al lado"):null,
      mkBtn("Marcar el vano","mini grmar",function(){grVano(d,R,GR.dest)},"Dibujar el hueco de la losa en el plano"),
      mkBtn("Poner estos escalones","mini gresc",function(){grEscalones(d,R)},"Dibujar las gradas con "+R.huellas+" huellas"),
      nivViews().length>1?mkBtn("Ver en torre","mini on grtorre",function(){TORRE.q="gradas";torreAbrir()},"Las gradas de todos los pisos, una encima de otra, en isométrica"):null
    ]));
    var M=medAct();
    b.appendChild(h("p",{class:"fine",text:"Medidas "+M.n+": contrahuella de hasta "+grCm(M.cmax)+", huella desde "+grCm(M.hch)+", dos contrahuellas más una huella entre 60 y 66 cm, y "+lenTextM(M.hmin)+" libres sobre la cabeza. Es una guía: confirma en obra antes de fundir la losa."}));
    b.appendChild(h("div",{class:"sdrow"},[mkBtn("Guía de medidas","mini grguia",medAbrir,"Qué mide una escalera y cada ambiente, con sus normas")]));
    root.appendChild(b);b.scrollTop=y;
  }
  paint();
  return ambEsc();
}

/* ---------- llevarlo al plano ---------- */
function grIr(i){if(S.hojas&&i!==S.cur)goHoja(i)}
function grListo(msg,pt){
  commit();render();sdClose();
  if(pt)try{setTool("select");render();verCaja(pt[0]-2.6*S.ppm,pt[1]-2.6*S.ppm,pt[0]+2.6*S.ppm,pt[1]+2.6*S.ppm)}catch(_){}
  toast(msg,"Deshacer",undo);
}
function grEscalones(d,R){
  grIr(d.i);
  var o=byId(S.objs||[],d.id);if(!o)return;
  var ppm=S.ppm,largo=GR.L||d.L;
  if(Math.abs(largo-d.L)>.005){o.x=r1(o.x+d.u[0]*(largo-d.L)/2*ppm);o.y=r1(o.y+d.u[1]*(largo-d.L)/2*ppm);o.w=r1(largo*ppm)}
  o.ns=clamp(R.huellas,2,60);
  grListo("Gradas con "+o.ns+" huellas de "+grCm(o.w/ppm/o.ns),[o.x,o.y]);
}
/* un punto de las gradas a s metros de la primera contrahuella, en unidades de la hoja de ahora */
function grPt(d,R,s){var ppm=S.ppm;return[(d.p0[0]+d.u[0]*(R.desc+s))*ppm,(d.p0[1]+d.u[1]*(R.desc+s))*ppm]}
function grPonVano(d,R){
  var ppm=S.ppm,a=R.cubre,b=R.run,q=grPt(d,R,(a+b)/2),c=grPt(d,R,R.run/2);
  if(!S.objs)S.objs=[];
  S.objs=(S.objs||[]).filter(function(o){return!(o.t==="vano"&&Math.hypot(o.x-c[0],o.y-c[1])<2.2*ppm)});
  var o={id:newId("o"),t:"vano",x:r1(q[0]),y:r1(q[1]),w:r1((b-a)*ppm),h:r1(d.A*ppm),n:"Vano"};
  if(d.rot)o.rot=d.rot;
  S.objs.push(o);return o;
}
/* en el piso de más arriba las gradas no suben: llegan */
function grLlegan(d,dest){
  var L=grPisos(),o=byId(S.objs||[],d.id);
  if(dest===d.i&&grNivel(dest)===L.length-1&&o&&o.t==="gra"&&o.n==="Sube")o.n="Baja";
}
function grVano(d,R,dest){
  grIr(dest);grLlegan(d,dest);
  var o=grPonVano(d,R);
  grListo("Vano de "+lenTextM(R.vano)+" marcado en «"+grNombre(dest)+"»",[o.x,o.y]);
}
/* quita el tramo de pared entre dos puntos de una misma línea (parte las paredes donde haga falta) */
function grQuitaTramo(ax,ay,bx,by){
  nodeAt(ax,ay);nodeAt(bx,by);
  var vert=Math.abs(ax-bx)<Math.abs(ay-by),c=vert?ax:ay,lo=vert?Math.min(ay,by):Math.min(ax,bx),hi=vert?Math.max(ay,by):Math.max(ax,bx),quitar=[];
  S.walls.forEach(function(w){
    var A=S.nodes[w.a],B=S.nodes[w.b];if(!A||!B)return;
    if(Math.abs((vert?A.x:A.y)-c)>4||Math.abs((vert?B.x:B.y)-c)>4)return;
    var m=vert?(A.y+B.y)/2:(A.x+B.x)/2;if(m>lo+1&&m<hi-1)quitar.push(w.id);
  });
  quitar.forEach(deleteWall);
  return quitar.length;
}
/* la parte de las gradas que no necesita vano pasa a ser del clóset de al lado (o un clóset nuevo) */
function grCloset(d,R,dest){
  var z=R.z,largo=z>0?R.tarima:R.cubre;
  if(largo<.4){toast("A ras del piso solo se ganan "+lenTextM(R.cubre)+": escoge una tarima (40 a 80 cm) y ganas bastante más");return}
  var ref=grCuarto(dest,d);if(!ref){toast("Primero arma el ambiente de gradas en ese nivel");return}
  grIr(dest);
  var E=ambList().filter(function(q){return q.r.id===ref.id})[0];if(!E)return;
  var ppm=S.ppm,e=cotaHalf(),bb=rmBB(E.cor),hz=Math.abs(d.u[0])>=Math.abs(d.u[1]),sg=hz?(d.u[0]>0?1:-1):(d.u[1]>0?1:-1);
  var corte=grPt(d,R,largo),c=hz?corte[0]:corte[1],ini=sg>0?(hz?bb.x0:bb.y0):(hz?bb.x1:bb.y1),fin=sg>0?(hz?bb.x1:bb.y1):(hz?bb.x0:bb.y0);
  if((fin-c)*sg<.6*ppm){toast("No queda espacio para el vano: esas gradas no calzan en «"+ref.n+"»");return}
  if((c-ini)*sg<.4*ppm){toast("Lo que se gana no llega a "+lenTextM(.4));return}
  var lo=Math.min(ini,c),hi=Math.max(ini,c);
  /* el ambiente pegado por un lado largo: de preferencia el clóset, si no un dormitorio */
  var lados=hz?[bb.y0,bb.y1]:[bb.x0,bb.x1],mejor=null,bv=0;
  ambList().forEach(function(q){
    if(q.r.id===E.r.id)return;
    var nb=rmBB(q.cor);
    lados.forEach(function(s,k){
      var toca=hz?Math.abs((k?nb.y0:nb.y1)-s):Math.abs((k?nb.x0:nb.x1)-s);
      var ov=Math.min(hi,hz?nb.x1:nb.y1)-Math.max(lo,hz?nb.x0:nb.y0);
      if(toca>6||ov<(hi-lo)*.75)return;
      var n=q.r.n||"",v=/cl[oó]set|vestidor|ropero/i.test(n)?3:/dorm|habita|cuarto|rec[aá]mara/i.test(n)?2:/grada|escalera|ba[ñn]o|balc|patio|terraza/i.test(n)?0:1;
      if(v>bv){bv=v;mejor={q:q,s:s}}
    });
  });
  if(mejor){
    if(hz)grQuitaTramo(lo,mejor.s,hi,mejor.s);else grQuitaTramo(mejor.s,lo,mejor.s,hi);
  }
  if(hz)addWall(c,bb.y0,c,bb.y1);else addWall(bb.x0,c,bb.x1,c);
  cleanNodes();
  /* el nombre del hueco se queda en su parte; si no hay clóset al lado, la parte ganada es uno nuevo */
  var mid=(c+fin)/2,cen=hz?(bb.y0+bb.y1)/2:(bb.x0+bb.x1)/2;
  S.rooms.forEach(function(r){if(r.id===E.r.id){r.x=r1(hz?mid:cen);r.y=r1(hz?cen:mid)}});
  var nom=mejor?mejor.q.r.n||"Clóset":"Clóset";
  if(!mejor)S.rooms.push({id:newId("r"),n:"Clóset",x:r1(hz?(lo+hi)/2:cen),y:r1(hz?cen:(lo+hi)/2)});
  /* la tarima (o las repisas) a la vista */
  var an=(hi-lo)-2*e-4,ot=(hz?bb.y1-bb.y0:bb.x1-bb.x0)-2*e-4;
  if(!S.objs)S.objs=[];
  S.objs=(S.objs||[]).filter(function(o){return!(o.t==="mue"&&/^(Tarima|Repisas)/.test(o.n||"")&&rmIn(E.cor,o.x,o.y))});
  var o={id:newId("o"),t:"mue",n:z>0?"Tarima a "+lenTextM(z):"Repisas",x:r1(hz?(lo+hi)/2:cen),y:r1(hz?cen:(lo+hi)/2),w:r1(hz?an:ot),h:r1(hz?ot:an)};
  if(z>0){o.az=Math.round(z*100)/100;o.ht=.06}
  S.objs.push(o);
  grLlegan(d,dest);grPonVano(d,R);
  grListo((z>0?"Tarima de "+lenTextM(largo)+(mejor?" sumada a «"+nom+"»":" como clóset nuevo"):lenTextM(largo)+(mejor?" sumados a «"+nom+"»":" como clóset nuevo"))+" y vano marcado",[hz?c:cen,hz?cen:c]);
}
