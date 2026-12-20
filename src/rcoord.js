/* ================= COORDENADAS DEL RECORRIDO =================
   Cada punto por donde pasa el tubo de la hoja (el tablero, cada caja, cada vuelta y cada registro), con sus coordenadas como las de
   «Medidas para dibujar» (el 0,0 es la esquina de abajo a la izquierda), su altura y si el tubo llega por arriba (techo), por abajo (piso)
   o por la pared. Sirve para dibujarlo en CAD o para replantearlo en la obra. */

/* las filas y las líneas del recorrido de la hoja que se ve. D pone las coordenadas en el sistema de las medidas (sin D solo salen las del plano en px)
   fila: {c: circuito, col, k: tab|pz|vu|rg, p: nombre del punto, px, py, x, y (m), z (m), vt: t|s|p, vd: metros de tubo vertical, up: sube, vz: altura de pared, ot: viene de otro nivel} */
function recCoords(D){
  var R=recResult(),rows=[],lines=[],cur=S.hojas?S.cur:0,P=recPar(),refs,nv=0,nr=0;
  if(!R||!R.ok)return{rows:rows,lines:lines};
  refs=computeRefs();
  function cz(x,y){var q=rmCeilAt(cur,x,y);return q!=null?q:P.H}
  function add(c,k,p,px,py,z,vt,vd,up,vz,ot){
    rows.push({c:c.name,col:c.col,k:k,p:p,px:px,py:py,x:D?D.X(px):null,y:D?D.Y(py):null,z:z,vt:vt,vd:vd||0,up:!!up,vz:vz,ot:!!ot});
  }
  R.circuits.forEach(function(c){
    var porPiso,ps,first=null,pf;
    if(c.h!==cur)return;
    porPiso=P.piso&&c.kind!=="luz";
    c.segs.forEach(function(q){if(!q.sh&&q.a===""&&!first)first=q});
    /* el tablero: de ahí sale el tubo */
    ps=symById(c.pid);
    if(first&&first.ln&&first.v==="p")add(c,"tab",c.panel||"Tablero",c.root.px,c.root.py,ps?symAltura(ps):P.hp,"p",first.l1,false,first.z,c.root.remote);
    else if(first&&first.ln&&first.v==="s")add(c,"tab",c.panel||"Tablero",c.root.px,c.root.py,ps?symAltura(ps):P.hp,"s",first.l1,false,0,c.root.remote);
    else add(c,"tab",c.panel||"Tablero",c.root.px,c.root.py,ps?symAltura(ps):P.hp,porPiso?"s":"t",c.pd,!porPiso,0,c.root.remote);
    c.segs.forEach(function(sg,si){
      var i,p,b,wall,flo,dr;
      if(sg.sh)return;                                                    // el tubo compartido es de otro circuito: sus vueltas salen allá
      wall=sg.ln&&sg.v==="p";flo=sg.ln&&sg.v==="s";
      lines.push({c:c.name,col:c.col,pts:sg.pts});
      for(i=1;i<sg.pts.length-1;i++){                                     // las vueltas del tubo
        p=sg.pts[i];nv++;
        if(wall)add(c,"vu","V"+nv,p[0],p[1],sg.z,"p",0,false,sg.z);
        else if(flo||porPiso)add(c,"vu","V"+nv,p[0],p[1],0,"s");
        else add(c,"vu","V"+nv,p[0],p[1],cz(p[0],p[1]),"t");
      }
      (c.reg.list||[]).forEach(function(r){                               // los registros de los tramos largos
        var luz=!!r.luz,x=luz?r.lx:r.px,y=luz?r.ly:r.py;
        if(r.si!==si)return;
        nr++;
        add(c,"rg",luz?(r.ref||"L")+" (registro)":"R"+nr,x,y,porPiso?0:cz(x,y),porPiso?"s":"t");
      });
      b=symById(sg.b);
      if(!b)return;
      if(wall)add(c,"pz",refs[b.id]||b.t,b.x,b.y,symAltura(b),"p",sg.l2,false,sg.z);
      else if(flo)add(c,"pz",refs[b.id]||b.t,b.x,b.y,symAltura(b),"s",sg.l2,true,0);
      else{
        pf=porPiso&&recKind(b.t)!=="int";dr=c.dm[b.id]||0;
        add(c,"pz",refs[b.id]||b.t,b.x,b.y,symAltura(b),pf?"s":"t",dr,pf,0);
      }
    });
  });
  return{rows:rows,lines:lines};
}
/* por dónde llega el tubo a ese punto, con las medidas en la unidad elegida */
function rcVia(r){
  var v=r.vd>.005?" "+(r.up?"\u2191":"\u2193")+mf(r.vd):"";                  // la flecha: cuánto sube o baja el tubo en vertical hasta ese punto
  if(r.vt==="p")return"Pared "+mf(r.vz)+(r.vd>.005?" \u2195"+mf(r.vd):"");
  return(r.vt==="s"?"Piso":"Techo")+v+(r.ot?" (otro nivel)":"");
}
/* la tabla de coordenadas para «Medidas para dibujar» (y su CSV) */
function rcSection(D){
  if(!D.rec||!D.rec.length)return null;
  return{k:"rec",title:"Recorrido: coordenadas ("+D.rec.length+")",
    head:["Circ.","Punto","X","Y","Altura","Va por"],al:"llrrrl",
    rows:D.rec.map(function(r){return[r.c,r.p,mf(r.x),mf(r.y),r.z==null?"—":mf(r.z),rcVia(r)]})};
}
/* los números V1, V2… de las vueltas y R1… de los registros sobre el plano (con «Números» en Capas), para unirlos a la tabla */
function recDrawNums(g){
  var P=recPar();
  if(!P.show||(LAY.hide&&LAY.hide.rec))return;                            // solo cuando el recorrido se ve
  recCoords(null).rows.forEach(function(q){if(q.k==="vu"||q.k==="rg")numTag(g,q.px,q.py-17,q.p,q.col)});
}
/* del Recorrido a la tabla de coordenadas, en Lista › Medidas */
function openCoords(){
  showTab("list");setListMode("meas");
  setTimeout(function(){var e=$("ms-rec");if(e&&e.scrollIntoView)e.scrollIntoView({block:"start"})},80);
}
