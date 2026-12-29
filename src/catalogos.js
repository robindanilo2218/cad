/* ================= CATÁLOGOS DE PRECIOS POR TIENDA =================
   Cada tienda (Maderas San Miguel, CELASA, Novex, EPA, Cemaco…) tiene su lista de productos y precios en un mismo formato:
     JSON   {"catalogo":1,"tienda":"Novex","moneda":"Q","fecha":"2026-12-20","items":[{"nombre":"…","precio":45,"unidad":"caja","cantidad":100,"categoria":"tornillos"}]}
     CSV o Excel (.xlsx): una fila por producto y una columna por dato (nombre, precio, unidad, cantidad, categoria, marca, codigo, nota).
   «precio» es lo que cuesta lo que se vende (una caja, una bolsa, una pieza) y «cantidad» cuántas piezas trae (1 si se vende suelta):
   el precio de cada pieza sale de dividir. Si no hay columna de cantidad, se toma del nombre («caja de 100», «bolsa con 50 pzas»).
   Hay tres orígenes (si una tienda repite, gana el de arriba): los que subes en este aparato, los de la carpeta «catalogos» del sitio
   (la página los lee sola si existen; catalogos/index.json dice cuáles) y el de Maderas San Miguel, que ya trae la biblioteca.
   Se busca un producto en todos y se le pone su precio y su tienda a un herraje del despiece. Lo que viene en un archivo es solo
   información: los nombres se muestran siempre como texto. Todo es ES5 y sin bibliotecas (el Excel se abre con lo que trae el navegador). */
var CAT_KEY=KEY+"-cat",CAT_MAXN=6000,CAT_MAXB=1500000,CAT_ZMAX=30e6,CAT_MAXC=12;
var CAT_OWN=null,CAT_FOLDER=[],CAT_FST="",CAT_FBAD=0,CAT_BI=null,CAT_ON=null;
/* los nombres que puede tener cada columna (sin tildes, sin espacios ni signos) */
var CAT_COLS={
  n:["nombre","producto","descripcion","articulo","detalle","name","description"],
  p:["precio","preciounitario","precioventa","precioq","price","costo","valor","importe","pvp","preciounit"],
  u:["unidad","und","um","unit","unidaddemedida"],
  q:["cantidad","cant","piezas","pzas","contenido","porpaquete","porcaja","unidadesporpaquete"],
  c:["categoria","rubro","departamento","familia","linea","tipo","category","grupo"],
  m:["marca","brand","fabricante"],
  k:["codigo","sku","clave","referencia","ref","cod","codigodeproducto"],
  d:["nota","notas","observaciones","comentario","comentarios","obs"],
  x:["para"]   // a qué fila de la Lista de materiales sirve (t120, sw, tubo, c12, fl20, cc12…)
};
var CAT_STOP={de:1,del:1,la:1,el:1,los:1,las:1,para:1,con:1,y:1,o:1,en:1,un:1,una:1,por:1,cu:1,pza:1,pzas:1,pieza:1,piezas:1,unidad:1,unidades:1};

/* ---------- leer un número como lo escribe la gente: Q1,250.50 · 1.250,50 · 12,5 · $45 ---------- */
function catNum(v){
  var s,m,lc,ld;
  if(typeof v==="number")return isFinite(v)?v:NaN;
  m=String(v==null?"":v).match(/\d[\d.,]*/);
  if(!m)return NaN;
  s=m[0].replace(/[.,]+$/,"");
  lc=s.lastIndexOf(",");ld=s.lastIndexOf(".");
  if(lc>=0&&ld>=0)s=lc>ld?s.replace(/\./g,"").replace(",","."):s.replace(/,/g,"");
  else if(lc>=0)s=/^\d{1,3}(,\d{3})+$/.test(s)?s.replace(/,/g,""):s.replace(",",".");
  else if(/^\d{1,3}(\.\d{3}){2,}$/.test(s))s=s.replace(/\./g,"");
  s=parseFloat(s);
  return isFinite(s)?s:NaN;
}
function catHKey(s){return matNorm(s).replace(/[^a-z0-9]/g,"")}
function catSlug(s){return matNorm(s).replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,30)||"sin-nombre"}
function catNp(n){return n+(n===1?" producto":" productos")}
function catHoy(){var d=new Date(),z=function(n){return(n<10?"0":"")+n};return d.getFullYear()+"-"+z(d.getMonth()+1)+"-"+z(d.getDate())}

/* ---------- CSV (coma, punto y coma o tabulador; comillas; con o sin BOM) ---------- */
function catDelim(t){
  var L=t.split(/\r?\n/).slice(0,12).join("\n").replace(/"[^"]*"/g,""),ds=[",",";","\t"],best=",",bn=0,j,n;
  for(j=0;j<ds.length;j++){n=L.split(ds[j]).length-1;if(n>bn){bn=n;best=ds[j]}}
  return best;
}
function catCsv(t){
  var rows=[],row=[],f="",q=false,i,c,d;
  t=String(t==null?"":t).replace(/^\uFEFF/,"");d=catDelim(t);
  for(i=0;i<t.length;i++){
    c=t.charAt(i);
    if(q){
      if(c==='"'){if(t.charAt(i+1)==='"'){f+='"';i++}else q=false}
      else f+=c;
    }else if(c==='"'&&f==="")q=true;
    else if(c===d){row.push(f);f=""}
    else if(c==="\n"||c==="\r"){
      if(c==="\r"&&t.charAt(i+1)==="\n")i++;
      row.push(f);f="";
      if(row.length>1||row[0]!=="")rows.push(row);
      row=[];
      if(rows.length>CAT_MAXN+60)break;
    }else f+=c;
  }
  if(f!==""||row.length){row.push(f);if(row.length>1||row[0]!=="")rows.push(row)}
  return rows;
}

/* ---------- de filas (o de objetos) a productos ---------- */
function catHead(cells){
  var map={},j,key,f;
  for(j=0;j<cells.length;j++){
    key=catHKey(cells[j]);if(!key)continue;
    for(f in CAT_COLS)if(map[f]==null&&CAT_COLS[f].indexOf(key)>=0){map[f]=j;break}
  }
  return map.n!=null&&map.p!=null?map:null;
}
/* sin títulos: la primera columna de texto es el nombre y la primera de números el precio */
function catGuess(rows){
  var w=Math.min(rows.length,40),cols=0,tx=[],nu=[],map={},i,j,c;
  for(i=0;i<w;i++)cols=Math.max(cols,rows[i].length);
  for(j=0;j<cols;j++){
    tx[j]=0;nu[j]=0;
    for(i=0;i<w;i++){
      c=String(rows[i][j]==null?"":rows[i][j]).trim();if(!c)continue;
      if(/^[^a-zA-Z]*\d[\d.,]*[^a-zA-Z]*$/.test(c)&&catNum(c)>0)nu[j]++;else if(c.length>2)tx[j]++;
    }
  }
  for(j=0;j<cols;j++)if(map.n==null&&tx[j]>=Math.max(1,w*.5))map.n=j;
  for(j=0;j<cols;j++)if(j!==map.n&&map.p==null&&nu[j]>=Math.max(1,w*.5))map.p=j;
  return map.n!=null&&map.p!=null?map:null;
}
/* «caja de 100», «bolsa con 50 pzas», «100 piezas» → 100 */
function catPackName(n){
  var m=/\b(?:caja|paquete|paq|bolsa|bote|blister|bulto|set|juego|rollo)\s*(?:de|con|x|c\/)?\s*(\d{1,5})\b(?![x×.,]\d)/i.exec(n)||/\b(\d{1,5})\s*(?:pzas?|piezas?|unidades|unds?|pcs)\b/i.exec(n),q=m?parseInt(m[1],10):0;
  return q>1&&q<=100000?q:0;
}
function catItem(r){
  var n=simStr(r.n,120).replace(/\s+/g," "),p=catNum(r.p),q,a=0,u;
  if(!n)return{skip:"vacia"};
  if(/^ejemplo\b/i.test(n))return{skip:"ejemplo"};
  if(!(p>0)||p>1e7)return{skip:"sinprecio"};
  q=catNum(r.q);q=q>=2&&q<=100000?Math.round(q):0;
  if(!q){q=catPackName(n);if(q)a=1}
  u=simStr(r.u,12).toLowerCase().replace(/\s+/g," ");
  return{it:{n:n,p:Math.round(p*10000)/10000,u:u||"pza",q:q||1,c:simStr(r.c,24),m:simStr(r.m,24),k:simStr(r.k,24),d:simStr(r.d,80),a:a,x:simStr(r.x,60)}};
}
function catObjRaw(o){
  var raw={},k,f,key;
  if(!o||typeof o!=="object")return raw;
  for(k in o){
    if(!Object.prototype.hasOwnProperty.call(o,k))continue;
    key=catHKey(k);
    for(f in CAT_COLS)if(raw[f]==null&&(key===f||CAT_COLS[f].indexOf(key)>=0)){raw[f]=o[k];break}
  }
  return raw;
}
function catAdd(res,x){
  if(x.it){if(res.items.length<CAT_MAXN){res.items.push(x.it);if(x.it.a)res.auto++}else res.cut=1}
  else if(x.skip==="ejemplo")res.ej++;
  else if(x.skip==="sinprecio")res.omit++;
}
function catRows(rows){
  var res={items:[],omit:0,ej:0,auto:0,cut:0,err:"",fmt:"csv"},hi=-1,map=null,i,j,r,raw,f;
  for(i=0;i<rows.length&&i<15&&!map;i++){map=catHead(rows[i]);if(map)hi=i}
  if(!map){map=catGuess(rows);hi=-1}
  if(!map){res.err="No encontré las columnas del nombre y del precio. La primera fila tiene que decir qué es cada columna: nombre, precio…";return res}
  for(i=hi+1;i<rows.length;i++){
    r=rows[i];raw={};
    for(f in map)raw[f]=r[map[f]];
    catAdd(res,catItem(raw));
  }
  return res;
}
function catGuessStore(fname){
  var s=String(fname||"").replace(/\.[A-Za-z0-9]{1,5}$/,"").replace(/[-_]+/g," ").trim(),n=" "+matNorm(s)+" ",i;
  for(i=0;i<MAT_TIENDAS.length;i++)if(n.indexOf(" "+matNorm(MAT_TIENDAS[i])+" ")>=0)return MAT_TIENDAS[i];
  if(/ san ?miguel /.test(n))return MAT_TIENDAS[0];
  return simStr(s,30);
}
function catBuild(m,items){
  var t=matTiendaCanon(m.tienda,MAT_TIENDAS)||"Sin nombre",f=simStr(m.fecha,10);
  return{id:catSlug(t),tienda:t,moneda:simStr(m.moneda,4)||matMon(),fecha:/^\d{4}-\d{2}-\d{2}$/.test(f)?f:"",web:simStr(m.web,60),nota:simStr(m.nota,120),items:items,origen:""};
}
function catFin(res,meta,fname){
  if(res.err)return{err:res.err};
  if(!res.items.length)return{err:"No quedó ningún producto con nombre y precio mayor que cero."};
  meta=meta||{};
  if(!meta.tienda)meta.tienda=catGuessStore(fname);
  return{cat:catBuild(meta,res.items),omit:res.omit,ej:res.ej,auto:res.auto,cut:!!res.cut,fmt:res.fmt};
}
/* un texto (JSON o CSV) o las filas de un Excel → {cat,omit,ej,auto,cut} o {err} */
function catParse(text,fname){
  var t=String(text==null?"":text).replace(/^\uFEFF/,""),j,items,res,meta={};
  if(/^\s*[\[{]/.test(t)){
    try{j=JSON.parse(t)}catch(_){return{err:"El JSON no se lee bien: revisa que empiece con { y termine con }, y las comas entre producto y producto."}}
    items=Array.isArray(j)?j:(j&&typeof j==="object"?(j.items||j.productos||j.articulos||j.inventario):null);
    if(!Array.isArray(items))return{err:"No encontré la lista de productos: en el JSON tiene que ir en «items»."};
    if(!Array.isArray(j))meta={tienda:j.tienda||j.store,moneda:j.moneda||j.currency,fecha:j.fecha||j.date,web:j.web,nota:j.nota};
    res={items:[],omit:0,ej:0,auto:0,cut:items.length>CAT_MAXN+200?1:0,err:"",fmt:"json"};
    items.slice(0,CAT_MAXN+200).forEach(function(o){catAdd(res,catItem(catObjRaw(o)))});
    return catFin(res,meta,fname);
  }
  return catFin(catRows(catCsv(t)),meta,fname);
}
function catParseRows(rows,fname){var r=catRows(rows);r.fmt="xlsx";return catFin(r,{},fname)}

/* ---------- Excel (.xlsx): un zip con XML. Se abre con lo que trae el navegador (DecompressionStream), sin bibliotecas ---------- */
function catZip(buf){
  var u=new Uint8Array(buf),dv=new DataView(buf),i,n,p,k,j,nl,el,cl,name,out={};
  for(i=u.length-22;i>=0&&i>u.length-65600;i--)if(dv.getUint32(i,true)===0x06054b50)break;
  if(i<0||dv.getUint32(i,true)!==0x06054b50)return null;
  n=dv.getUint16(i+10,true);p=dv.getUint32(i+16,true);
  for(k=0;k<n&&k<400;k++){
    if(p+46>u.length||dv.getUint32(p,true)!==0x02014b50)return null;
    nl=dv.getUint16(p+28,true);el=dv.getUint16(p+30,true);cl=dv.getUint16(p+32,true);
    name="";for(j=0;j<nl;j++)name+=String.fromCharCode(u[p+46+j]);
    out[name]={m:dv.getUint16(p+10,true),cs:dv.getUint32(p+20,true),us:dv.getUint32(p+24,true),o:dv.getUint32(p+42,true)};
    p+=46+nl+el+cl;
  }
  return out;
}
function catZipGet(buf,e,cb){
  var u=new Uint8Array(buf),dv=new DataView(buf),o=e.o,s,d,ds,w;
  if(o+30>u.length||dv.getUint32(o,true)!==0x04034b50)return cb("zip");
  if(e.us>CAT_ZMAX)return cb("grande");
  s=o+30+dv.getUint16(o+26,true)+dv.getUint16(o+28,true);
  d=u.subarray(s,s+e.cs);
  if(e.m===0)return cb(null,d);
  if(e.m!==8)return cb("zip");
  if(typeof DecompressionStream!=="function"||typeof Response!=="function")return cb("sinsoporte");
  try{
    ds=new DecompressionStream("deflate-raw");w=ds.writable.getWriter();
    w.write(d).catch(function(){});w.close().catch(function(){});
    new Response(ds.readable).arrayBuffer().then(function(ab){cb(ab.byteLength>CAT_ZMAX?"grande":null,new Uint8Array(ab))},function(){cb("zip")});
  }catch(_){cb("sinsoporte")}
}
function catDec(u8){
  var s="",i;
  try{return new TextDecoder("utf-8").decode(u8)}catch(_){}
  for(i=0;i<u8.length;i++)s+=String.fromCharCode(u8[i]);
  try{return decodeURIComponent(escape(s))}catch(_){return s}
}
/* un texto de archivo: UTF-8, y si no es (Excel en Windows guarda el CSV en ANSI), windows-1252 */
function catText(buf){
  var u=new Uint8Array(buf),s="",i;
  try{return new TextDecoder("utf-8",{fatal:true}).decode(u)}catch(_){}
  try{return new TextDecoder("windows-1252").decode(u)}catch(_){}
  for(i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);
  return s;
}
function catXml(s){
  try{var d=new DOMParser().parseFromString(s,"application/xml");return d.getElementsByTagName("parsererror").length?null:d}catch(_){return null}
}
function catSST(xml){
  var d=catXml(xml),out=[],si,t,i,j,s;
  if(!d)return out;
  si=d.getElementsByTagName("si");
  for(i=0;i<si.length;i++){
    t=si[i].getElementsByTagName("t");s="";
    for(j=0;j<t.length;j++)if(t[j].parentNode.nodeName!=="rPh")s+=t[j].textContent;
    out.push(s);
  }
  return out;
}
/* la primera hoja que no esté oculta (por el orden del libro) */
function catFirstSheet(wb,rel,z){
  var d=catXml(wb),r=catXml(rel),m={},rs,sh,i,id,tg,k;
  if(d&&r){
    rs=r.getElementsByTagName("Relationship");
    for(i=0;i<rs.length;i++)m[rs[i].getAttribute("Id")]=rs[i].getAttribute("Target")||"";
    sh=d.getElementsByTagName("sheet");
    for(i=0;i<sh.length;i++){
      if(/hidden/i.test(sh[i].getAttribute("state")||""))continue;
      id=sh[i].getAttribute("r:id")||sh[i].getAttribute("id");tg=m[id];
      if(!tg)continue;
      tg=tg.charAt(0)==="/"?tg.slice(1):"xl/"+tg;
      if(z[tg])return tg;
    }
  }
  for(k=1;k<=20;k++)if(z["xl/worksheets/sheet"+k+".xml"])return"xl/worksheets/sheet"+k+".xml";
  return"";
}
function catColIx(r){
  var m=/^([A-Z]+)/.exec(r||""),n=0,i;
  if(!m)return-1;
  for(i=0;i<m[1].length;i++)n=n*26+(m[1].charCodeAt(i)-64);
  return n-1;
}
function catSheetRows(xml,sst){
  var d=catXml(xml),rows=[],rs,cs,i,j,k,c,t,v,ix,row,x;
  if(!d)return rows;
  rs=d.getElementsByTagName("row");
  for(i=0;i<rs.length&&rows.length<CAT_MAXN+60;i++){
    row=[];cs=rs[i].getElementsByTagName("c");
    for(j=0;j<cs.length;j++){
      c=cs[j];ix=catColIx(c.getAttribute("r"));if(ix<0)ix=row.length;if(ix>60)continue;
      t=c.getAttribute("t")||"";v="";
      if(t==="inlineStr"){x=c.getElementsByTagName("t");for(k=0;k<x.length;k++)v+=x[k].textContent}
      else{x=c.getElementsByTagName("v");v=x.length?x[0].textContent:"";if(t==="s")v=sst[parseInt(v,10)]||"";else if(t==="e")v=""}
      while(row.length<ix)row.push("");
      row[ix]=v;
    }
    if(row.length)rows.push(row);
  }
  return rows;
}
/* cb(error en palabras o null, filas) */
function catXlsx(buf,cb){
  var z=catZip(buf),names=["xl/workbook.xml","xl/_rels/workbook.xml.rels","xl/sharedStrings.xml"],got={},k=0;
  function fail(err){
    cb(err==="sinsoporte"?"Este navegador no abre Excel directo. Guarda el archivo como CSV (en Excel: Guardar como › CSV UTF-8) y súbelo.":
       (err==="grande"?"Ese Excel es muy grande. Sube solo las columnas y filas que necesitas.":"No pude leer ese archivo de Excel. Prueba guardándolo como CSV."));
  }
  function next(){
    var nm,sh;
    if(k<names.length){
      nm=names[k++];
      if(!z[nm]){got[nm]="";return next()}
      return catZipGet(buf,z[nm],function(err,u8){if(err)return fail(err);got[nm]=catDec(u8);next()});
    }
    sh=catFirstSheet(got[names[0]],got[names[1]],z);
    if(!sh)return cb("No encontré hojas en ese archivo de Excel.");
    catZipGet(buf,z[sh],function(err,u8){
      if(err)return fail(err);
      cb(null,catSheetRows(catDec(u8),catSST(got[names[2]])));
    });
  }
  if(!z||!z["xl/workbook.xml"]){cb("No parece un archivo de Excel (.xlsx). Si es un .xls antiguo, guárdalo como .xlsx o como CSV.");return}
  next();
}

/* ---------- los que subes: se guardan en este aparato ---------- */
function catPackSave(c){
  return{t:c.tienda,mo:c.moneda,f:c.fecha,w:c.web,no:c.nota,i:c.items.map(function(x){
    var a=[x.n,x.p];
    if(x.u!=="pza"||x.q>1||x.c||x.m||x.k||x.d||x.x)a.push(x.u,x.q,x.c,x.m,x.k,x.d);
    if(x.x)a.push(x.x);
    return a;
  })};
}
function catUnpack(r){
  var items=[];
  if(!r||typeof r!=="object"||!Array.isArray(r.i))return null;
  r.i.slice(0,CAT_MAXN).forEach(function(a){
    if(!Array.isArray(a)||typeof a[0]!=="string"||!(a[1]>0))return;
    items.push({n:simStr(a[0],120),p:+a[1],u:simStr(a[2],12)||"pza",q:a[3]>1?Math.round(a[3]):1,c:simStr(a[4],24),m:simStr(a[5],24),k:simStr(a[6],24),d:simStr(a[7],80),a:0,x:simStr(a[8],60)});
  });
  if(!items.length)return null;
  var c=catBuild({tienda:r.t,moneda:r.mo,fecha:r.f,web:r.w,nota:r.no},items);
  c.origen="propio";
  return c;
}
function catOwn(){
  var r=null;
  if(CAT_OWN)return CAT_OWN;
  CAT_OWN=[];
  try{r=JSON.parse(localStorage.getItem(CAT_KEY)||"null")}catch(_){r=null}
  if(r&&r.v===1&&Array.isArray(r.c))r.c.slice(0,CAT_MAXC).forEach(function(x){var c=catUnpack(x);if(c)CAT_OWN.push(c)});
  return CAT_OWN;
}
function catSaveOwn(){
  PROV_M=null;
  var s=JSON.stringify({v:1,c:catOwn().map(catPackSave)});
  if(s.length>CAT_MAXB)return"Eso no cabe en este aparato (pasa de 1.5 MB). Sube solo los productos que usas: tornillos, herrajes y accesorios.";
  try{localStorage.setItem(CAT_KEY,s)}catch(_){return"No pude guardarlo en este aparato (no hay espacio). Quita un catálogo y prueba otra vez."}
  return"";
}
/* guarda (o reemplaza el de la misma tienda): "" si salió bien, o lo que pasó */
function catPut(c){
  var L=catOwn(),old=null,i,e;
  for(i=0;i<L.length;i++)if(L[i].id===c.id){old=L[i];L.splice(i,1);break}
  if(L.length>=CAT_MAXC){if(old)L.push(old);return"Ya hay "+CAT_MAXC+" catálogos tuyos. Quita uno antes."}
  c.origen="propio";L.push(c);
  e=catSaveOwn();
  if(e){L.pop();if(old)L.push(old);return e}
  return"";
}
function catRemove(id){
  var L=catOwn(),i;
  for(i=0;i<L.length;i++)if(L[i].id===id){L.splice(i,1);catSaveOwn();return true}
  return false;
}

/* ---------- los de la carpeta «catalogos» del sitio (si existen) ---------- */
function catFolderLoad(done){
  CAT_FST="";
  if(typeof fetch!=="function"||!/^https?:$/.test(location.protocol)){CAT_FST="no";if(done)done();return}
  fetch("catalogos/index.json",{cache:"no-cache"}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(ix){
    var L=ix&&Array.isArray(ix.catalogos)?ix.catalogos:(Array.isArray(ix)?ix:[]);
    L=L.slice(0,24).map(function(e){return typeof e==="string"?e:(e&&e.archivo)}).filter(function(f){return typeof f==="string"&&/^[\w .()\-\u00c0-\u024f]{1,60}\.(json|csv|xlsx)$/i.test(f)});
    return Promise.all(L.map(function(f){
      return fetch("catalogos/"+encodeURIComponent(f),{cache:"no-cache"}).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()}).then(function(buf){
        if(/\.xlsx$/i.test(f))return new Promise(function(res){catXlsx(buf,function(err,rows){res(err?null:catParseRows(rows,f))})});
        return catParse(catText(buf),f);
      }).then(function(r){
        if(r&&r.cat){r.cat.origen="carpeta";return r.cat}
        return null;
      },function(){return null});
    }));
  }).then(function(L){
    CAT_FOLDER=(L||[]).filter(Boolean);CAT_FST="ok";CAT_FBAD=(L||[]).length-CAT_FOLDER.length;
  },function(){CAT_FST="no"}).then(function(){if(CAT_ON)CAT_ON();if(done)done()});
}

/* ---------- el de Maderas San Miguel que trae la biblioteca ---------- */
function catBuiltIn(){
  var L=matList(),items=[];
  if(CAT_BI&&CAT_BI.src===L)return CAT_BI.cat;
  L.forEach(function(it){
    if(!(it.p>0))return;
    items.push({n:it.n+(it.e>0?" "+dzOptNum(it.e)+" mm":""),p:it.p,u:it.u||"pza",q:1,c:matTk(it.t),m:it.b||"",k:it.id,d:"",a:0});
  });
  var c=catBuild({tienda:MAT_TIENDAS[0],moneda:matMon(),fecha:"2026-12"},items);
  c.web="sanmiguelmadera.com";c.nota="Precios de referencia de sanmiguelmadera.com (diciembre 2026), con tus cambios en «Materiales y precios».";c.origen="incluido";
  CAT_BI={src:L,cat:c};
  return c;
}
/* todos los catálogos, sin repetir tienda: tuyos, de la carpeta, incluido */
function catList(){
  var seen={},out=[];
  function add(c){if(!seen[c.id]){seen[c.id]=1;out.push(c)}}
  catOwn().forEach(add);
  CAT_FOLDER.forEach(add);
  add(catBuiltIn());
  return out;
}

/* ---------- buscar ---------- */
function catSing(w){
  if(w.length>4&&/[^aeiou]es$/.test(w))return w.slice(0,-2);
  if(w.length>3&&/[^s]s$/.test(w))return w.slice(0,-1);
  return w;
}
function catTok(s,noParen){
  var out=[],a,i,w;
  s=String(s==null?"":s).replace(/×/g,"x");
  if(noParen)s=s.replace(/\([^)]*\)/g," ");
  s=matNorm(s).replace(/(\d)\s*x\s*(\d)/g,"$1x$2").replace(/(\d)\s+(mm|cm|m|kg|g|lb|w|v|hp|pulg)\b/g,"$1$2");
  a=s.split(/[^a-z0-9\/.]+/);
  for(i=0;i<a.length;i++){w=a[i].replace(/^[.\/]+|[.\/]+$/g,"");if(w&&!CAT_STOP[w])out.push(catSing(w))}
  return out;
}
/* qué tanto se parece una palabra buscada a una palabra del producto: 1 igual, un poco menos si empieza igual */
function catHit(t,w){
  var num=/^\d+(\.\d+)?$/;
  if(w===t)return 1;
  if(t.length>=3&&w.indexOf(t)===0)return .6;
  if(w.length>=4&&t.indexOf(w)===0)return .5;
  if(num.test(t)&&w.indexOf(t)===0&&/^[a-z]+$/.test(w.slice(t.length)))return .9;
  if(num.test(w)&&t.indexOf(w)===0&&/^[a-z]+$/.test(t.slice(w.length)))return .9;
  return 0;
}
function catUnitP(it){return it.q>1?it.p/it.q:it.p}
/* o: {all: todas las palabras tienen que estar (lo que escribes) · noParen: sin lo que va entre paréntesis (el nombre de un herraje) · limit} */
function catSearch(q,o){
  var qt=catTok(q,o&&o.noParen),out=[];
  o=o||{};
  if(!qt.length)return out;
  catList().forEach(function(c){
    var st=catTok(c.tienda);
    c.items.forEach(function(it){
      var tk=it._t||(it._t=catTok(it.n+" "+it.c+" "+it.m+" "+it.k)),all=tk.concat(st),i,j,b,v,s=0,z=0;
      for(i=0;i<qt.length;i++){
        b=0;
        for(j=0;j<all.length&&b<1;j++){v=catHit(qt[i],all[j]);if(v>b)b=v}
        if(!b)z++;
        s+=b;
      }
      s/=qt.length;
      if(o.all?z===0:s>=.5)out.push({it:it,c:c,s:s,u:catUnitP(it)});
    });
  });
  out.sort(function(a,b){return b.s-a.s||a.u-b.u||(a.it.n<b.it.n?-1:(a.it.n>b.it.n?1:0))});
  return out.slice(0,(o&&o.limit)||40);
}

/* ---------- textos y archivos estándar ---------- */
function catQ(v,mo){return mo+matQ(v).slice(matMon().length)}
function catPriceTxt(it,c){
  var mo=c.moneda,u=it.u||"pza";
  if(it.q>1)return catQ(it.p,mo)+" por "+(u==="pza"?"paquete":u)+" de "+it.q+" → "+catQ(it.p/it.q,mo)+" c/u";
  return catQ(it.p,mo)+(u==="pza"?" c/u":" por "+u);
}
/* el archivo de una tienda con TUS precios: en el de Maderas San Miguel (el de la carpeta o el que subiste) salen con el precio que tú
   escribiste a mano en «Materiales y precios»; lo demás queda como lo trae el catálogo, y si algo cambió la fecha es la de hoy */
function catMine(c){
  var st,n=0;
  if(c.tienda!==MAT_TIENDAS[0]||c.origen==="incluido")return c;
  st=matStore();matList();
  c=JSON.parse(JSON.stringify(c));
  c.items.forEach(function(x){
    var m=x.k?matGet(x.k):null,f=m&&!m.own?st.ed[m.id]:null;
    if(f&&f.p!==undefined&&!f.pc&&f.p>0&&(x.q||1)===1&&Math.abs(f.p-x.p)>=0.004){x.p=f.p;n++}
  });
  if(n)c.fecha=catHoy();
  return c;
}
function catJson(c){
  c=catMine(c);
  return JSON.stringify({catalogo:1,tienda:c.tienda,moneda:c.moneda,fecha:c.fecha||"",web:c.web||"",nota:c.nota||"",items:c.items.map(function(x){
    var o={nombre:x.n,precio:x.p,unidad:x.u||"pza",cantidad:x.q||1};
    if(x.c)o.categoria=x.c;
    if(x.m)o.marca=x.m;
    if(x.k)o.codigo=x.k;
    if(x.d)o.nota=x.d;
    if(x.x)o.para=x.x;
    return o;
  })},null,1);
}
function catTplCsv(){
  return"\uFEFFnombre,precio,unidad,cantidad,categoria,marca,codigo,nota\r\n"+
    "EJEMPLO Tornillo confirmat 7 × 50 (caja de 100),45,caja,100,tornillos,,,Borra estas filas y escribe las tuyas\r\n"+
    "EJEMPLO Bisagra cazoleta 35 mm cierre suave,12.5,pza,1,bisagras,,,\r\n"+
    "EJEMPLO Jaladera barra 128 mm,18,pza,1,jaladeras,,,\r\n";
}
function catTplJson(){
  return JSON.stringify({catalogo:1,tienda:"Nombre de la tienda",moneda:"Q",fecha:catHoy(),items:[
    {nombre:"EJEMPLO Tornillo confirmat 7 × 50 (caja de 100)",precio:45,unidad:"caja",cantidad:100,categoria:"tornillos"},
    {nombre:"EJEMPLO Bisagra cazoleta 35 mm cierre suave",precio:12.5,unidad:"pza",cantidad:1,categoria:"bisagras"}
  ]},null,1);
}
function catAiTexto(){
  return"Convierte la lista de precios de la tienda NOMBRE_DE_LA_TIENDA (la que te paso abajo o en la foto) a un JSON con este formato exacto. Responde solo con el JSON, sin comentarios ni texto antes o después.\n\n"+
    "{\"catalogo\":1,\"tienda\":\"NOMBRE_DE_LA_TIENDA\",\"moneda\":\"Q\",\"fecha\":\"AAAA-MM-DD\",\"items\":[\n"+
    " {\"nombre\":\"Tornillo confirmat 7 × 50\",\"precio\":45,\"unidad\":\"caja\",\"cantidad\":100,\"categoria\":\"tornillos\",\"marca\":\"\",\"codigo\":\"\"}\n]}\n\n"+
    "Reglas:\n"+
    "- precio: lo que cuesta lo que la tienda vende (una caja, una bolsa, una pieza, un metro). Solo el número, sin Q ni comas de miles.\n"+
    "- cantidad: cuántas piezas trae lo que se vende (100 si es una caja de 100; 1 si se vende suelto).\n"+
    "- unidad: pza, caja, bolsa, par, juego, m, rollo, lámina o lata.\n"+
    "- categoria: tornillos, bisagras, jaladeras, correderas, patas, soportes, tapacanto, tableros, eléctrico u otros.\n"+
    "- nombre: como lo escribe la tienda, con su medida (7 × 50, 3/4″, 35 mm).\n"+
    "- No inventes productos ni precios: si un precio no se ve bien, deja ese producto fuera. fecha: la de hoy.\n";
}

/* ---------- pantallas ---------- */
function catRow(r,pick){
  var it=r.it,c=r.c,b=h(pick?"button":"div",pick?{type:"button",class:"mtr"}:{class:"mtr"}),m=h("span",{class:"mtm"});
  m.appendChild(h("b",{text:it.n}));
  m.appendChild(h("small",{text:c.tienda+" · "+catPriceTxt(it,c)+(it.c?" · "+it.c:"")+(c.moneda!==matMon()?" · moneda "+c.moneda:"")}));
  b.appendChild(m);
  if(pick)b.addEventListener("click",function(){pick(it,c)});
  return b;
}
function catSay(m,b){sdSay(m,b)}
/* el botón que abre el selector de archivos (JSON, CSV o Excel) */
function catFileBtn(label,cls,after){
  var fi=h("input",{type:"file",accept:".json,.csv,.tsv,.txt,.xlsx,application/json,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","aria-label":"Archivo del catálogo: JSON, CSV o Excel"});
  fi.addEventListener("change",function(){var f=fi.files&&fi.files[0];fi.value="";if(f)catReadFile(f,after)});
  return h("label",{class:"bt filebtn"+(cls?" "+cls:"")},[label,fi]);
}
function catReadFile(f,after){
  var rd=new FileReader(),nm=f.name||"";
  if(f.size>CAT_ZMAX){catSay("Ese archivo es muy grande (más de 30 MB). Sube solo lo que necesitas.",true);return}
  if(/\.xls$/i.test(nm)){catSay("Ese es un Excel antiguo (.xls): guárdalo como .xlsx o como CSV y súbelo otra vez.",true);return}
  rd.onerror=function(){catSay("No se pudo leer el archivo.",true)};
  rd.onload=function(){
    var buf=rd.result,u=new Uint8Array(buf,0,Math.min(4,buf.byteLength));
    if(/\.xlsx$/i.test(nm)||(u[0]===0x50&&u[1]===0x4b&&u[2]===3&&u[3]===4)){      // un .xlsx es un zip: empieza con PK\3\4
      catXlsx(buf,function(err,rows){if(err){catSay(err,true);return}catPreview(catParseRows(rows,nm),nm,after)});
    }else catPreview(catParse(catText(buf),nm),nm,after);
  };
  rd.readAsArrayBuffer(f);
}
/* lo que se leyó, para confirmar la tienda, la moneda y la fecha antes de guardar */
function catPreview(res,fname,after){
  if(res.err){catSay(res.err,true);return}
  var c=res.cat,box=h("div"),dl=h("datalist",{id:"cattiendas"}),ti=h("input",{type:"text",class:"num",maxlength:"30",list:"cattiendas","aria-label":"Tienda",autocomplete:"off",spellcheck:"false"}),
      mo=h("input",{type:"text",class:"num",maxlength:"4","aria-label":"Moneda",autocomplete:"off"}),fe=h("input",{type:"text",class:"num",maxlength:"10","aria-label":"Fecha de los precios (año-mes-día)",placeholder:"AAAA-MM-DD",autocomplete:"off"}),
      msg=h("p",{class:"msg"}),sh,t=[];
  matTiendas().forEach(function(n){dl.appendChild(h("option",{value:n}))});
  ti.value=c.tienda;mo.value=c.moneda;fe.value=c.fecha||catHoy();
  t.push((c.items.length===1?"Se leyó 1 producto":"Se leyeron "+c.items.length+" productos")+(res.fmt==="xlsx"?" de la primera hoja":"")+".");
  if(res.omit)t.push(res.omit===1?"1 fila sin precio se dejó fuera.":res.omit+" filas sin precio se dejaron fuera.");
  if(res.ej)t.push(res.ej===1?"1 fila de ejemplo se ignoró.":res.ej+" filas de ejemplo se ignoraron.");
  if(res.auto)t.push("En "+catNp(res.auto)+" la cantidad por paquete se tomó del nombre.");
  if(res.cut)t.push("Solo se guardan los primeros "+CAT_MAXN+".");
  box.appendChild(h("p",{text:t.join(" ")}));
  c.items.slice(0,4).forEach(function(it){box.appendChild(h("small",{class:"fine",text:"· "+it.n+" — "+catPriceTxt(it,c)}))});
  box.appendChild(dl);
  box.appendChild(h("div",{class:"catf"},[h("span",{class:"catl",text:"Tienda"}),ti,h("span",{class:"catl",text:"Moneda"}),mo,h("span",{class:"catl",text:"Fecha"}),fe]));
  box.appendChild(h("small",{class:"fine",text:"Si ya subiste el catálogo de esa tienda, este lo reemplaza. Cada producto con su precio de la presentación y, si trae cantidad, el precio de cada pieza."}));
  box.appendChild(msg);
  sh=sdSheet("Catálogo leído",[box,h("div",{class:"sdrow"},[mkBtn("Guardar catálogo","on",function(){
    var tn=matTiendaCanon(ti.value,matTiendas()),f=simStr(fe.value,10),e;
    if(!tn){msg.textContent="Escribe el nombre de la tienda.";msg.className="msg bad";return}
    c.tienda=tn;c.id=catSlug(tn);c.moneda=simStr(mo.value,4)||matMon();c.fecha=/^\d{4}-\d{2}-\d{2}$/.test(f)?f:"";
    e=catPut(c);
    if(e){msg.textContent=e;msg.className="msg bad";return}
    sh.close();catSay("Guardé el catálogo de "+tn+" ("+catNp(c.items.length)+").");
    if(after)after();
    catOffer(after);
  },"Guardar este catálogo en este aparato")])]);
}
function catAiSheet(){
  var ta=h("textarea",{class:"sdta",rows:"9","aria-label":"Instrucciones para la IA",spellcheck:"false",readonly:"readonly"}),msg=h("p",{class:"msg"});
  ta.value=catAiTexto();
  function say(m,b){msg.textContent=m;msg.className="msg"+(b?" bad":"")}
  return sdSheet("Instrucciones para la IA",[h("p",{text:"Pásalas a la IA junto con la lista de precios de una tienda (texto, foto o PDF). Lo que te devuelva lo subes aquí con «Pegar texto» o lo guardas como .json y lo subes."}),ta,
    h("div",{class:"sdrow"},[mkBtn("Copiar","on",function(){copyText(ta.value,ta,say,"Copiado. Pégalo en el chat de la IA con la lista de precios.")})]),msg]);
}
function catPasteSheet(after){
  var ta=h("textarea",{class:"sdta",rows:"7","aria-label":"Catálogo pegado: JSON, o filas de Excel o CSV",spellcheck:"false",placeholder:"Pega aquí un JSON, o las filas copiadas de Excel con su primera fila de títulos (nombre, precio…)"}),msg=h("p",{class:"msg"}),sh;
  function say(m,b){msg.textContent=m;msg.className="msg"+(b?" bad":"")}
  sh=sdSheet("Pegar un catálogo",[ta,msg,h("div",{class:"sdrow"},[
    mkBtn("Leer lo pegado","on",function(){
      var r=catParse(ta.value,"");
      if(r.err){say(r.err,true);return}
      sh.close();catPreview(r,"",after);
    },"Leer el texto pegado y ver qué productos trae"),
    mkBtn("Instrucciones para la IA","",function(){catAiSheet()},"Texto para pedirle a una IA que convierta una lista de precios a este formato")])]);
}
/* el selector de un herraje: busca en todos los catálogos y al tocar uno pone su precio (por pieza) y su tienda */
function catPickSheet(o){
  var q=h("input",{type:"search",class:"num mtq",placeholder:"Buscar: tornillo, bisagra, jaladera…","aria-label":"Buscar en los catálogos",autocomplete:"off"}),
      list=h("div",{class:"mtl"}),info=h("small",{class:"fine"}),cats=h("small",{class:"fine"}),typed=false,sh;
  q.value=o.q||"";
  function draw(){
    var t=q.value.trim(),res=t?catSearch(t,{all:typed,noParen:!typed,limit:40}):[];
    list.textContent="";
    res.forEach(function(r){list.appendChild(catRow(r,function(it,c){sh.close();o.onPick(it,c)}))});
    info.textContent=res.length?"Toca el producto para usar su precio por pieza y su tienda.":(t?"No encontré eso. Prueba con una sola palabra (tornillo, bisagra…) o sube el catálogo de la tienda.":"Escribe lo que buscas.");
    cats.textContent="Catálogos: "+catList().map(function(c){return c.tienda+" ("+c.items.length+")"}).join(" · ");
  }
  q.addEventListener("input",function(){typed=true;draw()});
  q.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();q.blur()}});
  sh=sdSheet(o.title||"Buscar precio",[q,list,info,cats,h("div",{class:"sdrow"},[
    catFileBtn("Subir catálogo","mini",function(){draw()}),
    mkBtn("Ver catálogos","mini",function(){sh.close();sdGo(catMgrView)},"Abrir los catálogos de las tiendas")])]);
  draw();
  return sh;
}
function catCard(c,setQ,redraw){
  var d=h("div",{class:"catc"}),m=h("span",{class:"mtm"}),a=h("span",{class:"cata"}),armed=false,rt=0,rb;
  m.appendChild(h("b",{text:c.tienda}));
  m.appendChild(h("small",{text:catNp(c.items.length)+" · "+(c.fecha||"sin fecha")+" · "+c.moneda+(c.nota?" · "+c.nota:"")}));
  d.appendChild(m);
  d.appendChild(h("span",{class:"catg",text:c.origen==="propio"?"tuyo":(c.origen==="carpeta"?"de la carpeta":"incluido")}));
  a.appendChild(mkBtn("Ver productos","mini",function(){setQ(c.tienda)},"Ver los productos de "+c.tienda));
  a.appendChild(mkBtn("Bajar JSON","mini",function(){saveFile(simFileName("Catalogo "+c.tienda,".json"),catJson(c),catSay,"Archivo guardado.")},"Guardar el catálogo de "+c.tienda+" como archivo JSON"));
  if(c.origen==="propio"){
    rb=mkBtn("Quitar","mini red",function(){
      if(!armed){armed=true;rb.textContent="¿Seguro? Toca otra vez";clearTimeout(rt);rt=setTimeout(function(){armed=false;rb.textContent="Quitar"},3400);return}
      catRemove(c.id);catSay("Quité el catálogo de "+c.tienda+" de este aparato.");redraw();
    },"Quitar el catálogo de "+c.tienda+" de este aparato");
    a.appendChild(rb);
  }
  d.appendChild(a);
  return d;
}
/* ---------- actualizar mis precios con los catálogos ----------
   Los herrajes a los que pusiste el precio con «Buscar precio» se acuerdan de su producto (matHwSetRef), y las maderas de la biblioteca se
   ponen al día con el catálogo de Maderas San Miguel que tengas (el tuyo o el de la carpeta) por su código. Antes de cambiar nada se ve la lista,
   y lo que escribiste o cambiaste a mano no se toca. */
function catFind(c,r){
  var i,key;
  if(r.i)for(i=0;i<c.items.length;i++)if(c.items[i].k===r.i)return c.items[i];
  key=catHKey(r.n);
  if(key)for(i=0;i<c.items.length;i++)if(catHKey(c.items[i].n)===key)return c.items[i];
  return null;
}
function catChanges(){
  var st=matStore(),by={},o={hw:[],lib:[],gone:0,mon:0,keep:0,linked:0},sm=null;
  catList().forEach(function(c){by[c.id]=c;if(!sm&&c.tienda===MAT_TIENDAS[0]&&c.origen!=="incluido")sm=c});
  Object.keys(st.hr).forEach(function(k){
    var r=st.hr[k],c=by[r.c],it=c?catFind(c,r):null,p;
    o.linked++;
    if(!it){o.gone++;return}
    if(c.moneda!==matMon()){o.mon++;return}
    p=Math.round(catUnitP(it)*100)/100;
    if(Math.abs(p-(st.hp[k]||0))>0.004)o.hw.push({k:k,n:r.h||r.n||k,old:st.hp[k]||0,p:p,t:c.tienda});
  });
  if(sm){
    if(sm.moneda!==matMon())o.mon++;
    else sm.items.forEach(function(x){
      var m=x.k?matGet(x.k):null,f;
      if(!m||m.own||!(x.p>0)||Math.abs(x.p-(m.p||0))<0.004)return;
      f=st.ed[m.id];
      if(f&&f.p!==undefined&&!f.pc){o.keep++;return}                   // el precio lo cambiaste tú: se queda
      o.lib.push({id:m.id,n:m.n+(m.e>0?" "+dzOptNum(m.e)+" mm":""),old:m.p||0,p:x.p,t:sm.tienda});
    });
  }
  return o;
}
function catApplyChanges(o){
  var st=matStore();
  o.hw.forEach(function(x){st.hp[x.k]=x.p});
  matSave();
  o.lib.forEach(function(x){matSet(x.id,{p:x.p,pc:1})});
}
function catUpdSheet(o,after){
  var n=o.hw.length+o.lib.length,all=o.lib.concat(o.hw),mo=matMon(),box=h("div"),t=[],sh,np=n===1?"1 precio":n+" precios";
  box.appendChild(h("p",{text:(n===1?"1 precio cambia":n+" precios cambian")+" con los catálogos de tus tiendas:"}));
  all.slice(0,24).forEach(function(x){box.appendChild(h("small",{class:"fine",text:"· "+x.n+": "+catQ(x.old,mo)+" → "+catQ(x.p,mo)+" ("+x.t+")"}))});
  if(all.length>24)box.appendChild(h("small",{class:"fine",text:"… y "+(all.length-24)+" más."}));
  if(o.keep)t.push(o.keep===1?"Dejo 1 madera como la pusiste tú.":"Dejo "+o.keep+" maderas como las pusiste tú.");
  if(o.mon)t.push("Un catálogo que está en otra moneda que el plano ("+mo+") no se usó.");
  if(o.gone)t.push(o.gone===1?"1 producto ya no está en su catálogo: se queda como está.":o.gone+" productos ya no están en su catálogo: se quedan como están.");
  if(t.length)box.appendChild(h("small",{class:"fine",text:t.join(" ")}));
  sh=sdSheet("Actualizar mis precios",[box,h("div",{class:"sdrow"},[
    mkBtn("Actualizar "+np,"on",function(){catApplyChanges(o);sh.close();catSay("Actualicé "+np+".");if(after)after()},"Poner estos precios nuevos")])]);
}
/* justo después de guardar un catálogo: si con él cambia algún precio tuyo, se ofrece de una vez */
function catOffer(after){var o=catChanges();if(o.hw.length+o.lib.length)catUpdSheet(o,after)}
/* vuelve a leer la carpeta del sitio y muestra lo que cambiaría */
function catSayOff(){var m=SDG.el&&SDG.el.querySelector(".sdmsg");if(m&&m.parentNode)m.parentNode.removeChild(m)}
function catUpdate(after){
  catSay("Buscando precios nuevos…");
  catFolderLoad(function(){
    var o=catChanges(),n=o.hw.length+o.lib.length,m;
    if(n){catSayOff();catUpdSheet(o,after);return}
    if(!o.linked&&!o.keep)m="No hay nada que actualizar todavía. Los herrajes a los que pongas el precio con «Buscar precio» quedan ligados a su producto; cuando cambie el catálogo de esa tienda, aquí se actualizan de un toque.";
    else m="Tus precios ya están al día con los catálogos."+(o.keep?(o.keep===1?" Dejé 1 madera como la pusiste tú.":" Dejé "+o.keep+" maderas como las pusiste tú."):"");
    catSay(m);
    if(after)after();
  });
}
function catFolderTxt(){
  var s,o=catChanges(),n=o.hw.length+o.lib.length;
  if(CAT_FST==="ok")s=CAT_FOLDER.length?"Carpeta del sitio: "+CAT_FOLDER.map(function(c){return c.tienda}).join(", ")+".":"Carpeta del sitio: sin catálogos.";
  else if(CAT_FST==="no")s="Carpeta del sitio: no se pudo leer (sin internet, o esta copia no viene del sitio).";
  else s="Carpeta del sitio: leyendo…";
  if(CAT_FST==="ok"&&CAT_FBAD)s+=" "+(CAT_FBAD===1?"1 archivo no se pudo leer.":CAT_FBAD+" archivos no se pudieron leer.");
  if(n)s+=" Hay "+(n===1?"1 precio nuevo":n+" precios nuevos")+" para tus herrajes y maderas: toca «Actualizar mis precios».";
  return s;
}
function catMgrView(root){
  root.appendChild(sdHead("Catálogos de tiendas",{back:sdBack}));
  var body=h("div",{class:"sdb"}),cards=h("div",{class:"mtl"}),res=h("div",{class:"mtl"}),info=h("small",{class:"fine"}),
      q=h("input",{type:"search",class:"num mtq",placeholder:"Buscar en todas las tiendas: tornillo, bisagra…","aria-label":"Buscar en los catálogos",autocomplete:"off"}),fold=h("small",{class:"fine"}),row,row2;
  root.appendChild(body);
  q.value=CAT_UI.q||"";
  body.appendChild(h("p",{class:"sdi",text:"La lista de productos y precios de cada tienda, en un mismo formato: JSON, CSV o Excel. Sube la de cada tienda que usas y busca aquí; desde «Buscar precio», en los herrajes del despiece, se pone el precio y la tienda con un toque."}));
  row=h("div",{class:"sdrow"});
  row.appendChild(catFileBtn("Subir catálogo","on",function(){draw()}));
  row.appendChild(mkBtn("Pegar texto","",function(){catPasteSheet(draw)},"Pegar un catálogo copiado de Excel o un JSON"));
  body.appendChild(row);
  body.appendChild(h("div",{class:"sdrow"},[mkBtn("Actualizar mis precios","",function(){catUpdate(draw)},"Volver a leer la carpeta del sitio y poner los precios nuevos de los catálogos en tus herrajes y en las maderas de la biblioteca")]));
  body.appendChild(fold);
  body.appendChild(cards);body.appendChild(q);body.appendChild(res);body.appendChild(info);
  row2=h("div",{class:"sdrow"});
  row2.appendChild(mkBtn("Plantilla CSV","mini",function(){saveFile(simFileName("Plantilla de catalogo",".csv"),catTplCsv(),catSay,"Archivo guardado. Ábrelo en Excel, escribe los productos y súbelo.")},"Guardar una plantilla para llenar en Excel"));
  row2.appendChild(mkBtn("Plantilla JSON","mini",function(){saveFile(simFileName("Plantilla de catalogo",".json"),catTplJson(),catSay,"Archivo guardado.")},"Guardar una plantilla en formato JSON"));
  row2.appendChild(mkBtn("Instrucciones para la IA","mini",function(){catAiSheet()},"Texto para pedirle a una IA que convierta una lista de precios a este formato"));
  body.appendChild(row2);
  body.appendChild(h("small",{class:"fine",text:"Los que subes se guardan en este aparato. Si el sitio tiene la carpeta «catalogos», sus archivos se leen solos (el archivo catalogos/index.json dice cuáles). El de Maderas San Miguel ya viene incluido."}));
  function setQ(t){q.value=t;CAT_UI.q=t;draw();try{q.focus()}catch(_){}}
  function draw(){
    var t=q.value.trim(),r=t?catSearch(t,{all:true,limit:40}):[];
    cards.textContent="";
    fold.textContent=catFolderTxt();
    catList().forEach(function(c){cards.appendChild(catCard(c,setQ,draw))});
    res.textContent="";
    r.forEach(function(x){res.appendChild(catRow(x,null))});
    info.textContent=t?(r.length?(r.length>=40?"Se muestran los 40 más parecidos: escribe más para afinar. ":"")+"Entre los parecidos, primero el de menor precio por pieza.":"No encontré eso en ningún catálogo."):"";
  }
  q.addEventListener("input",function(){CAT_UI.q=q.value;draw()});
  CAT_ON=draw;
  draw();
}
var CAT_UI={q:""};
/* en el despiece: el precio de un herraje de un catálogo */
function catApplyHw(x,redraw){
  catPickSheet({title:"Precio de «"+x.n+"»",q:x.n,onPick:function(it,c){
    var p=Math.round(catUnitP(it)*100)/100;
    matHwSet(x.n,p);matHwSetStore(x.n,c.tienda);matHwSetRef(x.n,c,it);
    sdSay("«"+x.n+"»: "+catQ(p,c.moneda)+" c/u en "+c.tienda+"."+(c.moneda!==matMon()?" Ojo: ese catálogo está en "+c.moneda+" y el plano usa "+matMon()+".":""),c.moneda!==matMon());
    redraw();
  }});
}
