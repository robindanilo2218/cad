/* ================= PRECIOS DE REFERENCIA =================
   Cada material de la Lista puede tener precios cotizados: precio + lugar + fecha (uno por lugar).
   Se guardan en este aparato (localStorage), sirven para todos los planos y viajan dentro de la «Copia del plano».
   No hay servidor: todo se calcula aquí. Son precios de referencia: se confirman en la tienda. */
var PRKEY=KEY+"-precios",PRMAXL=12,PRMAXK=800,prFoco="";
var PR={mon:"Q",lug:"",pdf:0,it:{}};   // it: { clave: [ {l:lugar, p:precio, f:"AAAA-MM-DD"} ] }

function prHoy(){var d=new Date();function p(n){return(n<10?"0":"")+n}return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())}
function prFecha(f){var m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(f||"");return m?m[3]+"/"+m[2]+"/"+m[1]:""}
function prLimpiar(o){
  /* valida un catálogo (de localStorage o de una copia) y devuelve uno limpio */
  var out={mon:"Q",lug:"",pdf:0,it:{}},n=0;
  if(!o||typeof o!=="object")return out;
  if(typeof o.mon==="string"&&o.mon.trim())out.mon=o.mon.trim().slice(0,4);
  if(typeof o.lug==="string")out.lug=o.lug.trim().slice(0,40);
  out.pdf=o.pdf?1:0;
  if(o.it&&typeof o.it==="object")Object.keys(o.it).forEach(function(k){
    if(!k||k.length>90||!Array.isArray(o.it[k])||n>=PRMAXK)return;
    var seen={},L=[];
    o.it[k].forEach(function(q){
      if(!q||typeof q!=="object"||L.length>=PRMAXL)return;
      var p=Number(q.p),l=typeof q.l==="string"?q.l.trim().slice(0,40):"";
      if(q.p===null||q.p===""||!isFinite(p)||p<0||p>1e9||seen[l.toLowerCase()])return;
      seen[l.toLowerCase()]=1;
      L.push({l:l,p:Math.round(p*100)/100,f:/^\d{4}-\d\d-\d\d$/.test(q.f||"")?q.f:""});
    });
    if(L.length){out.it[k]=L;n++}
  });
  return out;
}
function prLoad(){try{PR=prLimpiar(JSON.parse(localStorage.getItem(PRKEY)||"null"))}catch(_){PR=prLimpiar(null)}}
function prSave(){try{localStorage.setItem(PRKEY,JSON.stringify(PR))}catch(_){}}
function prCuenta(){return Object.keys(PR.it).length}
function prExport(){return prCuenta()?{mon:PR.mon,it:PR.it}:null}
function prMerge(src){
  /* junta los precios de una copia con los de aquí: por material y lugar gana la fecha más nueva */
  var o=prLimpiar(src),nuevos=0,vacio=!prCuenta();
  Object.keys(o.it).forEach(function(k){
    var mine=PR.it[k]||(PR.it[k]=[]);
    o.it[k].forEach(function(q){
      var i=-1;mine.forEach(function(m,j){if(m.l.toLowerCase()===q.l.toLowerCase())i=j});
      if(i<0){if(mine.length<PRMAXL){mine.push(q);nuevos++}}
      else if(q.f>mine[i].f){mine[i]=q;nuevos++}
    });
    if(!mine.length)delete PR.it[k];
  });
  if(nuevos){if(vacio)PR.mon=o.mon;prSave()}
  return nuevos;
}
function prMoneda(n){
  var s=(Math.round(n*100)/100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,",");
  return PR.mon+" "+s;
}

/* ---------- qué filas de la lista llevan precio ---------- */
function prUnidad(r){
  if(/^tubo/.test(r.k)||/^acotubo-/.test(r.k))return"pieza";
  if(/^aco[ct]-/.test(r.k))return"m";
  if(/^(c6|c8|c10|c12|c14|rg6|utp|tim)$/.test(r.k))return"m";
  return"c/u";
}
function prCant(r){var n=parseFloat(String(r.q).replace("~",""));return isFinite(n)?n:0}
function prFilaDe(r,ex,s){
  /* null si esa fila de la lista no lleva precio (los circuitos del tablero) */
  if(!ex&&/^cir\d/.test(r.k))return null;
  var key=ex?"x:"+String(r.d).trim().toLowerCase().replace(/\s+/g," "):r.k;
  if(key==="x:")return null;
  return{r:r,key:key,s:s||(ex?"D":"A"),un:ex?"c/u":prUnidad(r),qty:prCant(r)};
}
function prFilas(B){
  var out=[];
  function add(f){if(f)out.push(f)}
  B.sections.forEach(function(sec){sec.rows.forEach(function(r){add(prFilaDe(r,false,sec.k))})});
  B.extras.forEach(function(r){add(prFilaDe(r,true,"D"))});
  return out;
}
function prDe(key){return PR.it[key]||[]}
function prMejor(key){var b=null;prDe(key).forEach(function(q){if(!b||q.p<b.p)b=q});return b}
function prPonerPrecio(key,lugar,p){
  /* p vacío o inválido: quita el precio de ese lugar */
  var L=PR.it[key]||(PR.it[key]=[]),i=-1,lk=(lugar||"").toLowerCase();
  L.forEach(function(q,j){if(q.l.toLowerCase()===lk)i=j});
  if(p==null||!isFinite(p)||p<0){if(i>=0)L.splice(i,1)}
  else{
    p=Math.min(p,1e9);
    var q={l:i>=0?L[i].l:(lugar||""),p:Math.round(p*100)/100,f:prHoy()};
    if(i>=0)L[i]=q;
    else{
      if(L.length>=PRMAXL){L.sort(function(a,b){return a.f<b.f?1:a.f>b.f?-1:0});L.pop()}
      L.push(q);
    }
  }
  if(!L.length)delete PR.it[key];
  prSave();
}
function prLugares(){
  var seen={},out=[];
  Object.keys(PR.it).forEach(function(k){PR.it[k].forEach(function(q){var lk=q.l.toLowerCase();if(q.l&&!seen[lk]){seen[lk]=1;out.push(q.l)}})});
  return out.sort(function(a,b){return a.localeCompare(b)});
}
function prCanon(t){
  /* si ya hay un lugar con ese nombre (sin importar mayúsculas), usa cómo se escribió la primera vez */
  t=String(t||"").trim().slice(0,40);var lk=t.toLowerCase(),r=t;
  prLugares().forEach(function(x){if(x.toLowerCase()===lk)r=x});
  return r;
}
function prTotales(B){
  /* mejor: sumando lo más barato de cada material · lugares: lo que costaría todo en cada lugar */
  var F=prFilas(B),mejor=0,faltan=0,pl={},orden=[];
  F.forEach(function(f){
    var L=prDe(f.key);
    if(!L.length){faltan++;return}
    mejor+=prMejor(f.key).p*f.qty;
    L.forEach(function(q){
      var k=q.l.toLowerCase(),e=pl[k];
      if(!e){e=pl[k]={l:q.l,sum:0,n:0};orden.push(k)}
      e.sum+=q.p*f.qty;e.n++;
    });
  });
  var n=F.length-faltan;
  var lugares=orden.map(function(k){return{l:pl[k].l,sum:pl[k].sum,n:pl[k].n,faltan:F.length-pl[k].n}});
  lugares.sort(function(a,b){return a.faltan-b.faltan||a.sum-b.sum});
  return{filas:F.length,n:n,faltan:faltan,mejor:mejor,lugares:lugares};
}
function prLineaFila(f){
  /* «Q 18.00 c/u = Q 54.00 · Ferretería X» (el más barato) */
  var b=prMejor(f.key);if(!b)return"";
  var s=prMoneda(b.p)+" "+f.un;
  if(f.qty>0&&f.qty!==1)s+=" = "+prMoneda(b.p*f.qty);
  if(b.l)s+=" · "+b.l;
  var otros=prDe(f.key).length-1;if(otros>0)s+=" (+"+otros+(otros===1?" lugar":" lugares")+")";
  return s;
}
function prResumen(T){
  /* líneas para la Lista y el PDF: {t:"tot"|"note", s:texto} */
  var out=[];
  if(!T.n)return out;
  out.push({t:"tot",s:"Total de referencia: "+prMoneda(T.mejor)});
  out.push({t:"note",s:"Suma lo más barato de cada material"+(T.faltan?" · faltan "+T.faltan+" sin precio":"")+"."});
  var lugs=T.lugares.filter(function(x){return x.l});
  if(lugs.length>1)lugs.forEach(function(x){out.push({t:"note",s:"Todo en "+x.l+": "+prMoneda(x.sum)+(x.faltan?" · faltan "+x.faltan:"")})});
  out.push({t:"note",s:"Son precios de referencia: confirma en la tienda."});
  return out;
}

/* ---------- pestaña «Precios» ---------- */
function renderPrecios(){
  var host=$("prPage"),B=computeBOM(),F=prFilas(B);
  host.textContent="";
  host.appendChild(h("h1",{text:"Precios"}));
  host.appendChild(h("div",{class:"sub0",text:"de referencia · anota lo que cotizas y dónde"}));
  if(!F.length){
    host.appendChild(h("div",{class:"note",text:"Todavía no hay materiales. Pon tomas, luces o interruptores en el plano y aquí aparecen para ponerles precio."}));
    return;
  }
  var mon=h("input",{type:"text","aria-label":"Moneda",class:"pm",maxlength:"4"});mon.value=PR.mon;
  var lug=h("input",{type:"text","aria-label":"Lugar donde cotizas",placeholder:"Ferretería, tienda…",list:"prLugares",maxlength:"40"});lug.value=PR.lug;
  var dl=h("datalist",{id:"prLugares"});prLugares().forEach(function(x){dl.appendChild(h("option",{value:x}))});
  host.appendChild(h("div",{class:"prtop"},[h("label",{class:"prl"},["Moneda",mon]),h("label",{class:"prl w"},["Estoy cotizando en",lug]),dl]));
  var inputs=[];
  function lugarAhora(){return PR.lug.trim()}
  function pintaFila(f,st){
    var mine=null,lk=lugarAhora().toLowerCase();
    prDe(f.key).forEach(function(q){if(q.l.toLowerCase()===lk)mine=q});
    if(document.activeElement!==st.inp)st.inp.value=mine?String(mine.p):"";
    var b=prMejor(f.key);
    st.inp.placeholder=b&&!mine?String(b.p):"0.00";
    var t=[];
    if(mine&&f.qty>0)t.push("= "+prMoneda(mine.p*f.qty));
    prDe(f.key).forEach(function(q){if(q!==mine)t.push((q.l||"sin lugar")+" "+prMoneda(q.p)+(q.f?" ("+prFecha(q.f).slice(0,5)+")":""))});
    st.po.textContent=t.join(" · ");
  }
  function pintaTodo(){
    inputs.forEach(function(st){pintaFila(st.f,st)});
    pintaTotales();
  }
  var tot=h("div",{class:"prtot"});
  function pintaTotales(){
    tot.textContent="";
    var T=prTotales(computeBOM()),L=prResumen(T);
    if(!L.length){tot.appendChild(h("div",{class:"note",text:"Escribe el precio de lo que ya cotizaste; los que no sepas, déjalos vacíos."}));return}
    L.forEach(function(l){tot.appendChild(h("div",{class:l.t,text:l.s}))});
    var sinLugar=lugarAhora()?"":"Escribe arriba dónde cotizas para poder comparar tiendas.";
    if(sinLugar)tot.appendChild(h("div",{class:"note",text:sinLugar}));
  }
  function seccion(titulo,filas){
    if(!filas.length)return;
    host.appendChild(h("div",{class:"hd",text:titulo}));
    filas.forEach(function(f){
      var inp=h("input",{type:"text",inputmode:"decimal","aria-label":"Precio de "+f.r.d,"data-k":f.key});
      var po=h("span",{class:"po"});
      var st={f:f,inp:inp,po:po};inputs.push(st);
      inp.addEventListener("change",function(){
        var v=inp.value.trim()===""?null:parseNum(inp.value);
        if(v!==null&&v<0)v=null;
        prPonerPrecio(f.key,lugarAhora(),v);
        pintaFila(f,st);pintaTotales();
      });
      inp.addEventListener("keydown",function(ev){
        if(ev.key==="Enter"){ev.preventDefault();var i=inputs.indexOf(st);inp.blur();if(inputs[i+1])inputs[i+1].inp.focus()}
      });
      var d=h("div",{class:"d"},[f.r.d]);
      if(f.r.r&&f.key!=="cc")d.appendChild(h("span",{class:"r",text:f.r.r}));
      d.appendChild(h("div",{class:"pc"},["Precio",inp,h("span",{class:"pu",text:f.un})]));
      d.appendChild(po);
      host.appendChild(h("div",{class:"row prrow","data-k":f.key},[h("span",{class:"q",text:f.r.q}),d]));
    });
    host.appendChild(h("div",{class:"gap"}));
  }
  var G={A:[],B:[],C:[],M:[],T:[],D:[]};
  F.forEach(function(f){(G[f.s]||G.D).push(f)});
  seccion("A · Salidas",G.A);seccion("B · Tubo y cable (precio por pieza o por metro)",G.B);seccion("C · Tablero",G.C);seccion("Acometida (cable por metro, tubo por pieza)",G.M);seccion("Tubería de agua y drenaje (precio por pieza)",G.T);seccion("D · Otros materiales",G.D);
  host.appendChild(h("div",{class:"hd",text:"Total"}));
  host.appendChild(tot);
  var ck=h("input",{type:"checkbox"});ck.checked=!!PR.pdf;
  ck.addEventListener("change",function(){PR.pdf=ck.checked?1:0;prSave()});
  host.appendChild(h("label",{class:"prpdf"},[ck,h("span",{text:"Poner los precios en el PDF de la lista"})]));
  host.appendChild(h("div",{class:"note",text:"Los precios se guardan en este aparato y sirven para todos tus planos. Van dentro de «Copia del plano» para pasarlos a otro aparato."}));
  mon.addEventListener("change",function(){PR.mon=(mon.value.trim()||"Q").slice(0,4);mon.value=PR.mon;prSave();pintaTodo()});
  lug.addEventListener("input",function(){PR.lug=lug.value.slice(0,40);prSave()});
  lug.addEventListener("change",function(){PR.lug=prCanon(lug.value);lug.value=PR.lug;prSave();pintaTodo()});
  pintaTodo();
  if(prFoco){
    var st=null;inputs.forEach(function(s){if(s.f.key===prFoco)st=s});prFoco="";
    if(st)setTimeout(function(){try{st.inp.scrollIntoView({block:"center"});st.inp.focus()}catch(_){}},60);
  }
}
