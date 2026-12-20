/* ================= MUEBLES CON DESPIECE: ver las piezas antes de poner el mueble, clonarlo y editarlo =================
   «Con despiece» (categoría Muebles de la barra mínima, y también en Mis símbolos) enseña los muebles de fábrica (plantillas) y los tuyos
   con su lista de cortes corta: material, cantidad, pieza y largo × ancho. Desde ahí se pone en el plano, se clona para editarlo sin tocar
   el original o se edita. En un mueble ya puesto, «Clonar y editar» hace lo mismo: este mueble pasa a usar la copia y se abre para cambiarla. */
var MPK={sel:"",col:"all",tpl:{},made:{}};   // lo elegido ("lib:id" o "tpl:id"), el filtro, las plantillas ya vistas (para que guarden siempre el mismo id) y las ya copiadas a la biblioteca

/* el despiece de un símbolo con sus medidas de fábrica, en tabla corta */
function mpRes(d){return dzRun(d.despiece,Math.round(d.ancho*10000)/10,Math.round(d.fondo*10000)/10,Math.round((d.alto||0)*10000)/10,null)}
function mpCount(d){
  if(!d||!d.despiece)return 0;
  var n=0;mpRes(d).rows.forEach(function(r){n+=r.q});return n;
}
function mpMini(d){
  var box=h("div",{class:"dzm"});
  if(!d||!d.despiece){box.appendChild(h("p",{class:"fine",text:"Este símbolo no tiene despiece."}));return box}
  var res=mpRes(d),by={},ord=[],tot=0;
  res.rows.forEach(function(r){
    var k=r.m+"|"+r.e;
    if(!by[k]){by[k]={t:(r.mt&&r.mt.n?r.mt.n:"Sin material")+(r.e?" · "+dzFmt(r.e)+" "+dzUnit():""),rows:[]};ord.push(k)}
    by[k].rows.push(r);tot+=r.q;
  });
  box.appendChild(h("p",{class:"dzs",text:tot+(tot===1?" pieza":" piezas")+(ord.length>1?" · "+ord.length+" materiales":"")+" · largo × ancho en "+dzUnit()}));
  res.errs.slice(0,2).forEach(function(e){box.appendChild(h("p",{class:"sdinfo bad",text:e}))});
  ord.forEach(function(k){
    var g=by[k],sec=h("div",{class:"dzm1"});
    sec.appendChild(h("b",{text:g.t}));
    g.rows.forEach(function(r){
      sec.appendChild(h("div",{class:"dzr"},[h("span",{class:"q",text:r.q+" ×"}),h("span",{class:"n",text:r.n}),h("span",{class:"s",text:dzFmt(r.l)+" × "+dzFmt(r.a)})]));
    });
    box.appendChild(sec);
  });
  if(res.hw.length){
    var hs=h("div",{class:"dzm1"});
    hs.appendChild(h("b",{text:"Herrajes"}));
    res.hw.forEach(function(x){hs.appendChild(h("div",{class:"dzr"},[h("span",{class:"q",text:x.q+" "+x.u}),h("span",{class:"n",text:x.n}),h("span",{class:"s",text:""})]))});
    box.appendChild(hs);
  }
  return box;
}

/* los muebles que se pueden elegir: los de mi biblioteca con despiece y las plantillas que todavía no copié */
function mpItems(){
  var out=[];
  SIM.items.forEach(function(d){if(d.despiece)out.push({k:"lib:"+d.id,d:d,lib:true,n:d.nombre})});
  SIM_TPL.forEach(function(t){
    var m=MPK.made[t.id];
    if(m&&simFind(m))return;                          // ya tienes tu copia: sale en tus muebles
    if(!MPK.tpl[t.id])MPK.tpl[t.id]=simTemplate(t.id);
    if(MPK.tpl[t.id])out.push({k:"tpl:"+t.id,d:MPK.tpl[t.id],lib:false,n:t.n,tpl:t.id});
  });
  return out;
}
/* guarda en mi biblioteca el mueble elegido (si era plantilla) y devuelve su símbolo */
function mpKeep(it){
  if(it.lib)return simFind(it.d.id)||it.d;
  var c=simClean(JSON.parse(JSON.stringify(it.d)));if(!c)return null;
  var d=simPut(c,true);MPK.made[it.tpl]=d.id;MPK.sel="lib:"+d.id;return d;
}
function mpPick(root){
  var body=h("div",{class:"sdb"});
  root.appendChild(sdHead("Muebles con despiece",{back:sdExit,backTxt:"✕",backLabel:"Cerrar"}));
  root.appendChild(body);
  function draw(){
    body.textContent="";
    var all=mpItems(),list=all.filter(function(x){return MPK.col==="all"||(MPK.col==="lib"?x.lib:(MPK.col==="tpl"?!x.lib:(!x.lib&&(SIM_CAT[x.tpl]||"Otros")===MPK.col)))}),sel=null;
    all.forEach(function(x){if(x.k===MPK.sel)sel=x});
    if(!sel)MPK.sel="";
    body.appendChild(h("p",{class:"sdi",text:"Toca un mueble para ver sus piezas antes de ponerlo en el plano. Las piezas se ajustan al ancho, fondo y alto que tenga."}));
    var acts=h("div",{class:"sdrow"});
    acts.appendChild(mkBtn("＋ Diseñar uno nuevo","on",function(){sdNew()},"Dibujar un mueble nuevo desde cero"));
    acts.appendChild(mkBtn("Mis símbolos","",function(){sdGo(sdLibView)},"Abrir toda tu biblioteca de símbolos"));
    acts.appendChild(mkBtn("Despiece del plano","",function(){sdGo(dzPlanView)},"Lista de cortes de los muebles que ya están en el plano"));
    body.appendChild(acts);
    var chips=h("div",{class:"sdchips"});
    [["all","Todos"],["lib","Mis muebles"],["tpl","Plantillas"]].concat(simCatList().map(function(c){return[c,c]})).forEach(function(c){
      var b=h("button",{type:"button",class:"sdchip"+(MPK.col===c[0]?" on":""),text:c[1]});
      b.addEventListener("click",function(){MPK.col=c[0];draw()});chips.appendChild(b);
    });
    body.appendChild(chips);
    if(sel){
      var d=sel.d,pan=h("div",{class:"sdsel mps"}),ac=h("div",{class:"sdrow"});
      pan.appendChild(h("b",{text:d.nombre}));
      pan.appendChild(h("small",{text:sdSizeTxt(d)+(d.alto?" × "+dzFmt(d.alto*1000):"")+" "+dzUnit()+" · "+(sel.lib?"tuyo":"plantilla")}));
      pan.appendChild(mpMini(d));
      ac.appendChild(mkBtn("Poner en el plano","on",function(){var x=mpKeep(sel);if(x)sdPlace(x.id)}));
      if(sel.lib){
        ac.appendChild(mkBtn("Clonar y editar","",function(){var c=simDup(sel.d.id);if(c){MPK.sel="lib:"+c.id;sdEditId(c.id)}},"Hacer una copia de este mueble y abrirla para cambiarla sin tocar el original"));
        ac.appendChild(mkBtn("Editar","",function(){sdEditId(sel.d.id)},"Cambiar este mueble (se actualiza en el plano)"));
      }else{
        ac.appendChild(mkBtn("Editar una copia","",function(){var c=simTemplate(sel.tpl);if(c)sdGo(function(r2){return sdEditView(r2,c,true)})},"Abrir una copia de esta plantilla para cambiarla; se guarda en Mis muebles cuando le des Guardar"));
      }
      pan.appendChild(ac);
      body.appendChild(pan);
    }
    if(!list.length){body.appendChild(h("p",{class:"sdi",text:MPK.col==="lib"?"Todavía no tienes muebles con despiece. Elige una plantilla y ponla o edita una copia, o diseña uno nuevo.":"No hay muebles aquí."}));return}
    var grid=h("div",{class:"sdgrid"});
    list.forEach(function(x){
      var b=h("button",{type:"button",class:"sdcard"+(MPK.sel===x.k?" on":""),"aria-label":x.d.nombre});
      b.appendChild(simThumbSvg(x.d));
      b.appendChild(h("span",{class:"n",text:x.d.nombre}));
      b.appendChild(h("small",{text:sdSizeTxt(x.d)}));
      b.appendChild(h("i",{class:"bd",text:mpCount(x.d)+" pzas"}));
      b.addEventListener("click",function(){MPK.sel=(MPK.sel===x.k)?"":x.k;draw();body.scrollTop=0});
      grid.appendChild(b);
    });
    body.appendChild(grid);
  }
  draw();
}
function mpOpen(){SDG.stack=[];sdGo(mpPick)}
function mpOpenNew(){SDG.stack=[];sdNew()}

/* un mueble ya puesto: se clona su símbolo, este mueble pasa a usar la copia y se abre para editarla */
function simCloneEdit(o){
  var d=simDup(o.t);if(!d)return false;
  o.t=d.id;simPlan(d.id);commit();
  SDG.stack=[];sdEditId(d.id);
  return true;
}
