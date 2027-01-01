/* ================= EL TECHO A UN AGUA Y LOS AMBIENTES DE AL LADO =================
   Un techo a una agua es un plano inclinado. Aquí se calcula a qué altura llega en cada pared (para saber hasta dónde subirla)
   y se puede seguir sobre el ambiente de al lado: el mismo plano y la misma lámina corrida. No se guarda nada aparte: dos ambientes
   siguen la misma agua cuando caen hacia el mismo lado, con la misma pendiente, y coinciden en la pared que comparten. */
var TS_MIN=2.4,TS_BAJO=2.1,TS_MAX=4.5;                  // alto cómodo del borde bajo, el mínimo, y desde cuánto arriba ya es mucho (m)
var TS_U=[[0,1],[-1,0],[0,-1],[1,0]];                   // hacia dónde sube según el borde bajo: arriba, derecha, abajo, izquierda
var TS_NO={};                                           // ambientes donde se dijo que no al aviso de seguir el agua (solo mientras está abierta)

function tsR(n){return Math.round(n*1000)/1000}
function tsM(x){return rmL(x)+" "+unAb()}
function tsRango2(a,b){var x=Math.min(a,b),y=Math.max(a,b);return y-x<.02?tsM(x):rmL(x)+" a "+tsM(y)}
function tsNom(q){return"«"+(q.r.n||"Cuarto")+"»"}
/* hasta dónde llega un cuarto en la dirección u (px de la hoja) */
function tsExt(bb,u){return[Math.min(u[0]*bb.x0,u[0]*bb.x1)+Math.min(u[1]*bb.y0,u[1]*bb.y1),Math.max(u[0]*bb.x0,u[0]*bb.x1)+Math.max(u[1]*bb.y0,u[1]*bb.y1)]}
/* el plano del techo de un cuarto a una agua: altura (m) = h0 + s*(x*ux + y*uy) */
function tsPlano(inf){
  if(!inf||!inf.ok||!rmRoofOn(inf.r)||inf.r.tk!==1)return null;
  var td=inf.r.td|0,u=TS_U[td],bb=rmBB(inf.cor),e=tsExt(bb,u),lo=rmHt(inf.r),run=e[1]-e[0],s=run>0?(rmHb(inf.r)-lo)/run:0;
  return{td:td,u:u,s:s,h0:lo-s*e[0]};
}
function tsAt(P,p){return P.h0+P.s*(p[0]*P.u[0]+p[1]*P.u[1])}
/* los altos (bajo y alto) que tendría el cuarto si el plano P siguiera sobre él */
function tsAltos(P,inf){var e=tsExt(rmBB(inf.cor),P.u);return[P.h0+P.s*e[0],P.h0+P.s*e[1]]}
function tsPon(r,P,h){
  r.tk=1;if(P.td)r.td=P.td;else delete r.td;
  r.ht=tsR(h[0]);r.hb=tsR(h[1]);
}

/* ---------- los vecinos: comparten un tramo de pared ---------- */
function tsVecinos(inf){
  var out=[],A=inf.cor,min=.25*S.ppm;
  ambList().forEach(function(q){
    if(q.r.id===inf.r.id)return;
    var seg=null,len=0,B=q.cor,i,j;
    for(i=0;i<A.length;i++){
      var a=A[i],b=A[(i+1)%A.length],dx=b[0]-a[0],dy=b[1]-a[1],la=Math.hypot(dx,dy);
      if(la<1)continue;
      var ux=dx/la,uy=dy/la;
      for(j=0;j<B.length;j++){
        var c=B[j],d=B[(j+1)%B.length];
        if(Math.abs((c[0]-a[0])*uy-(c[1]-a[1])*ux)>6||Math.abs((d[0]-a[0])*uy-(d[1]-a[1])*ux)>6)continue;
        var t1=(c[0]-a[0])*ux+(c[1]-a[1])*uy,t2=(d[0]-a[0])*ux+(d[1]-a[1])*uy,s0=Math.max(0,Math.min(t1,t2)),s1=Math.min(la,Math.max(t1,t2));
        if(s1-s0>len){len=s1-s0;seg=[[a[0]+ux*s0,a[1]+uy*s0],[a[0]+ux*s1,a[1]+uy*s1]]}
      }
    }
    if(len>min)out.push({inf:q,seg:seg,len:len,lado:tsLado(q,seg)});
  });
  return out;
}
function tsLado(q,seg){
  var bb=rmBB(q.cor),mx=(seg[0][0]+seg[1][0])/2,my=(seg[0][1]+seg[1][1])/2;
  if(Math.abs(seg[0][1]-seg[1][1])<Math.abs(seg[0][0]-seg[1][0]))return(bb.y0+bb.y1)/2<my?"arriba":"abajo";
  return(bb.x0+bb.x1)/2<mx?"a la izquierda":"a la derecha";
}
/* ¿B sigue el agua de A? */
function tsSigue(A,B,seg){
  var a=tsPlano(A),b=tsPlano(B);
  if(!a||!b||a.td!==b.td||Math.abs(a.s-b.s)*S.ppm>.006)return false;
  return seg.every(function(p){return Math.abs(tsAt(a,p)-tsAt(b,p))<.035});
}
/* todos los ambientes que comparten la misma agua que este (él primero) */
function tsGrupo(id){
  var m={},out=[id],vis={},i;
  ambList().forEach(function(q){m[q.r.id]=q});
  if(!m[id]||!tsPlano(m[id]))return out;
  vis[id]=1;
  for(i=0;i<out.length;i++)tsVecinos(m[out[i]]).forEach(function(v){
    var x=v.inf.r.id;
    if(!vis[x]&&tsSigue(m[out[i]],v.inf,v.seg)){vis[x]=1;out.push(x)}
  });
  return out;
}
function tsSubir(ids,d){
  ids.forEach(function(id){var r=ambRoom(id);if(!r)return;var lo=rmHt(r),hi=rmHb(r);r.ht=tsR(lo+d);if(r.tk===1||r.tk===2||r.tk===3)r.hb=tsR(hi+d)});
}
/* se cambió el techo de un cuarto que compartía agua con otros: los otros se acomodan al plano nuevo */
function tsAcomoda(id,grupo){
  if(!grupo||grupo.length<2)return 0;
  var A=rmInfoOf(id),P=tsPlano(A),n=0;
  if(!P)return 0;
  grupo.forEach(function(x){
    var B=x!==id&&rmInfoOf(x),h;
    if(!B||!B.ok)return;
    h=tsAltos(P,B);
    if(h[0]<1||h[1]>12)return;
    tsPon(B.r,P,h);n++;
  });
  return n;
}
/* «a» sigue el agua de «de»; con sube, antes se suben las paredes hasta que su borde bajo quede cómodo */
function tsSeguir(de,a,sube){
  var A=rmInfoOf(de),B=rmInfoOf(a),P=tsPlano(A),h,d=0,g;
  if(!P||!B||!B.ok)return false;
  h=tsAltos(P,B);
  if(sube&&h[0]<TS_MIN){
    d=TS_MIN-h[0];g=tsGrupo(de);
    if(g.some(function(x){var r=ambRoom(x);return rmHb(r)+d>12})||h[1]+d>12){toast("No se puede subir tanto: el techo va hasta "+lenTextM(12));return false}
    tsSubir(g,d);A=rmInfoOf(de);P=tsPlano(A);B=rmInfoOf(a);h=tsAltos(P,B);
  }
  if(h[0]<1||h[1]>12){toast("Así no cabe: el techo quedaría de "+tsRango2(h[0],h[1])+". Baja la pendiente o sube las paredes");return false}
  tsPon(B.r,P,h);
  commit();render();
  toast(tsNom(B)+" sigue el agua de "+tsNom(A)+": de "+rmL(h[0])+" a "+tsM(h[1])+(d>0?" · subí las paredes "+lenTextM(d):""),"Deshacer",undo);
  return true;
}
/* cambiar la pendiente de toda el agua dejando el punto más bajo donde está */
function tsPendiente(id,pct){
  var g=tsGrupo(id),A=rmInfoOf(id),P=tsPlano(A),e0=1e12,lo=12;
  if(!P)return;
  g.forEach(function(x){var q=rmInfoOf(x),e=tsExt(rmBB(q.cor),P.u);e0=Math.min(e0,e[0]);lo=Math.min(lo,rmHt(q.r))});
  var s=pct/100/S.ppm,N={td:P.td,u:P.u,s:s,h0:lo-s*e0};
  g.forEach(function(x){var q=rmInfoOf(x),h=tsAltos(N,q);if(h[0]>=1&&h[1]<=12)tsPon(q.r,N,h)});
  commit();render();
  toast("Pendiente "+pct+" %","Deshacer",undo);
}
/* cuánto corre el agua de punta a punta (m) */
function tsCorre(ids){
  var A=rmInfoOf(ids[0]),P=tsPlano(A),a=1e12,b=-1e12;
  if(!P)return 0;
  ids.forEach(function(x){var e=tsExt(rmBB(rmInfoOf(x).cor),P.u);a=Math.min(a,e[0]);b=Math.max(b,e[1])});
  return(b-a)/S.ppm;
}
/* la pendiente mínima de la lámina elegida (%) */
function tsLamMin(id){var c=techoCfg(id),T=TECHO_LAM[c.lam]||TECHO_LAM.ond;return{n:T.n.toLowerCase(),p:T.min}}

/* ---------- lo que va en la ventana del ambiente ---------- */
function tsSeccion(id,kids){
  var A=rmInfoOf(id);
  if(!A||!A.ok||A.dup||A.r.ex)return;
  var PA=tsPlano(A),V=tsVecinos(A).filter(function(v){return!v.inf.r.ex}),grupo=PA?tsGrupo(id):[id];
  function otra(){roomDlg(id)}
  function boton(txt,fn,tip,on){return mkBtn(txt,"mini"+(on?" on":""),fn,tip)}
  function nota(t,cls){return h("p",{class:cls||"fine",text:t})}
  if(PA){
    /* hasta dónde sube cada pared */
    kids.push(h("div",{class:"sec",text:"Hasta dónde sube cada pared bajo este techo"}));
    var tb=h("table",{class:"rmt tsp"}),yaf={};
    A.faces.forEach(function(fc){
      var c1=A.cor[fc.i],c2=A.cor[(fc.i+1)%A.cor.length];      // en el eje de la pared: ahí están los altos que se escribieron
      var h1=rmRoofH(A.r,A.bb,c1[0],c1[1]),h2=rmRoofH(A.r,A.bb,c2[0],c2[1]),lado=rmSide(fc);
      var nom=lado==="diagonal"?"Pared en diagonal":"Pared de "+(lado==="derecha"||lado==="izquierda"?"la "+lado:lado),val=tsRango2(h1,h2)+(Math.abs(h1-h2)<.02?"":" (inclinada)");
      if(yaf[nom+val])return;yaf[nom+val]=1;
      tb.appendChild(h("tr",null,[h("td",{text:nom}),h("td",{class:"n",text:val})]));
    });
    kids.push(tb);
    var lo=12,hi=0;grupo.forEach(function(x){var r=ambRoom(x);lo=Math.min(lo,rmHt(r));hi=Math.max(hi,rmHb(r))});
    var pct=Math.round(Math.abs(PA.s)*S.ppm*100),lm=tsLamMin(id),av=[];
    if(lo<TS_MIN-.005){
      kids.push(nota("El borde bajo queda a "+tsM(lo)+(lo<TS_BAJO?": es muy bajo.":".")+" Lo cómodo es "+tsM(TS_MIN)+" o más.","sdi armwarn"));
      if(hi+TS_MIN-lo<=12)av.push(boton("Subir las paredes "+lenTextM(TS_MIN-lo),function(){tsSubir(grupo,TS_MIN-lo);commit();render();toast("Paredes arriba: el borde bajo queda a "+tsM(TS_MIN),"Deshacer",undo);otra()},"Sube el techo completo sin cambiar la pendiente",true));
    }
    if(pct<lm.p){
      kids.push(nota("Con "+pct+" % de pendiente la lámina "+lm.n+" suele filtrar: pide "+lm.p+" % o más.","sdi armwarn"));
      av.push(boton("Pendiente "+lm.p+" %",function(){tsPendiente(id,lm.p);otra()},"El borde bajo se queda; el alto sube lo necesario"));
    }
    if(hi>TS_MAX){
      kids.push(nota("El borde alto queda a "+tsM(hi)+": es mucho. Baja la pendiente o pártelo a dos aguas.","sdi armwarn"));
      if(pct>lm.p)av.push(boton("Pendiente "+lm.p+" %",function(){tsPendiente(id,lm.p);otra()},"El borde bajo se queda; el alto baja"));
    }
    if(av.length)kids.push(h("div",{class:"acts l"},av));
    if(grupo.length>1){
      kids.push(nota("El agua corre "+tsM(tsCorre(grupo))+" de punta a punta por "+grupo.map(function(x){return tsNom(rmInfoOf(x))}).join(", ")+": es un solo techo con la lámina corrida."));
      kids.push(h("div",{class:"acts l"},[boton("Láminas de todo este techo",function(){var d=$("dlg");d._room=null;d.hidden=true;techoOpen(id)},"Cuántas láminas lleva todo el techo corrido")]));
    }
  }
  /* los de al lado */
  var filas=[];
  V.forEach(function(v){
    var B=v.inf,PB=tsPlano(B),bx=h("div",{class:"tsv"}),bs=[];
    if(PA&&PB&&tsSigue(A,B,v.seg))bx.appendChild(nota("✓ "+tsNom(B)+" ("+v.lado+") sigue esta misma agua: de "+tsRango2(rmHt(B.r),rmHb(B.r))+"."));
    else if(PA){
      var a1=tsAt(PA,v.seg[0]),a2=tsAt(PA,v.seg[1]),o1,o2;
      if(rmRoofOn(B.r)){var bb=rmBB(B.cor);o1=rmRoofH(B.r,bb,v.seg[0][0],v.seg[0][1]);o2=rmRoofH(B.r,bb,v.seg[1][0],v.seg[1][1])}else o1=o2=rmHt(B.r);
      var e1=a1-o1,e2=a2-o2,e=Math.abs(e1)>Math.abs(e2)?e1:e2;
      bx.appendChild(nota(tsNom(B)+" ("+v.lado+"): en la pared que comparten este techo llega a "+tsRango2(a1,a2)+" y el de "+tsNom(B)+" está a "+tsRango2(o1,o2)+"."+
        (Math.abs(e)>.03?" Quedaría un escalón de "+(Math.abs(e1-e2)>.03?"hasta ":"")+lenTextM(Math.abs(e))+": ahí va un botaaguas.":"")));
      var hh=tsAltos(PA,B),cabe=hh[0]>=1&&hh[1]<=12;
      if(cabe)bs.push(boton("Seguir el agua sobre "+tsNom(B),function(){if(tsSeguir(id,B.r.id,false))otra()},"Quedaría de "+tsRango2(hh[0],hh[1]),hh[0]>=TS_MIN-.005));
      if(hh[0]<TS_MIN-.005&&hh[1]+TS_MIN-hh[0]<=12){
        bx.appendChild(nota((cabe?"Siguiéndola, "+tsNom(B)+" quedaría de "+tsRango2(hh[0],hh[1])+". ":"")+"Para que su borde bajo quede a "+tsM(TS_MIN)+" hay que subir las paredes "+lenTextM(TS_MIN-hh[0])+"."));
        bs.push(boton("Seguir y subir "+lenTextM(TS_MIN-hh[0]),function(){if(tsSeguir(id,B.r.id,true))otra()},"Sube las paredes de los dos y sigue el agua",true));
      }else if(cabe)bx.appendChild(nota("Siguiéndola, "+tsNom(B)+" quedaría de "+tsRango2(hh[0],hh[1])+"."));
    }else if(PB){
      var p1=tsAt(PB,v.seg[0]),p2=tsAt(PB,v.seg[1]),hp=tsAltos(PB,A);
      bx.appendChild(nota(tsNom(B)+" ("+v.lado+") tiene techo a un agua: en la pared que comparten llega a "+tsRango2(p1,p2)+"."));
      if(hp[0]>=1&&hp[1]<=12)bs.push(boton("Seguir esa agua aquí",function(){if(tsSeguir(B.r.id,id,false))otra()},"Quedaría de "+tsRango2(hp[0],hp[1]),hp[0]>=TS_MIN-.005));
      if(hp[0]<TS_MIN-.005&&hp[1]+TS_MIN-hp[0]<=12)bs.push(boton("Seguir y subir "+lenTextM(TS_MIN-hp[0]),function(){if(tsSeguir(B.r.id,id,true))otra()},"Sube las paredes y sigue el agua",true));
    }else return;
    if(bs.length)bx.appendChild(h("div",{class:"acts l"},bs));
    filas.push(bx);
  });
  if(filas.length){kids.push(h("div",{class:"sec",text:"Con los ambientes de al lado"}));filas.forEach(function(f){kids.push(f)})}
}

/* ---------- el aviso en la vista del ambiente: el de al lado tiene agua y este no ---------- */
function tsAviso(inf,paint){
  if(!inf||!inf.ok||inf.r.ex||rmRoofOn(inf.r)||TS_NO[inf.r.id])return null;
  var v=tsVecinos(inf).filter(function(v){return!!tsPlano(v.inf)})[0];
  if(!v)return null;
  var P=tsPlano(v.inf),hh=tsAltos(P,inf),id=inf.r.id,de=v.inf.r.id,sube=hh[0]<TS_MIN-.005;
  if(hh[1]+(sube?TS_MIN-hh[0]:0)>6||(sube&&TS_MIN-hh[0]>1.5))return null;   // seguirla daría un disparate: no se ofrece
  return h("div",{class:"sdi tsof"},[
    h("span",{text:tsNom(v.inf)+" tiene techo a un agua y aquí llega a "+tsRango2(tsAt(P,v.seg[0]),tsAt(P,v.seg[1]))+". "+(sube?"Siguiéndola quedaría baja: ":"Siguiéndola, esto queda de "+tsRango2(hh[0],hh[1])+".")}),
    h("div",{class:"sdrow"},[
      mkBtn(sube?"Seguir y subir "+lenTextM(TS_MIN-hh[0]):"Seguir el agua","mini on",function(){if(tsSeguir(de,id,sube))paint()},"El mismo techo, corrido sobre este ambiente"),
      mkBtn("No","mini",function(){TS_NO[id]=1;paint()},"Dejar este ambiente con su techo")
    ])
  ]);
}
