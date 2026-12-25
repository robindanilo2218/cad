/* ================= EL BOTÓN ATRÁS DEL TELÉFONO (y del navegador) =================
   Atrás cierra lo que esté abierto, una cosa por toque, hasta llegar al plano: el diseñador de símbolos (o la hoja que tenga encima),
   las ventanas, el menú, las capas, el abanico, la lista (vuelve al plano), la foto de fondo, el modo de enlazar o de cotas, las barras
   de la barra mínima, lo elegido, la herramienta en uso y «Solo plano». Ya en el plano y sin nada abierto, atrás avisa «Toca atrás otra
   vez para salir»; con el segundo toque (en unos 2,5 segundos) el teléfono saca de la app.
   Cómo: la página deja una entrada de más en el historial (la «guarda») para que atrás no se salga de golpe. Al volver a la base se cierra
   algo y se pone la guarda otra vez. Si no había nada que cerrar, la guarda se queda sin poner hasta que pase el aviso: el segundo atrás
   ya cae en lo de antes (en la app instalada de Android, cierra la app; en el navegador, regresa a la página de antes). En iPhone con la
   app instalada no hay atrás para salir: ahí atrás solo cierra lo abierto y no avisa nada.
   La guarda se pone con el primer toque (no al abrir) porque el navegador ignora las entradas que una página pone sin que nadie la toque.
   En el ordenador, Esc hace lo mismo con lo que se mete encima del plano (la ventana, el menú, las capas, el abanico, la lista y los modos), de a una cosa por toque;
   sin nada de eso abierto, Esc suelta lo elegido y la herramienta y esconde las barras, como siempre (el diseñador de símbolos tiene su propio Esc). */
var AT={on:false,has:false,t:0,ios:false};
function atPush(){try{history.pushState({cad:"guard"},"");AT.has=true}catch(_){}}
function atTouch(){
  if(AT.on&&!AT.has){clearTimeout(AT.t);atPush()}   // tocar la pantalla cancela el «toca otra vez para salir»
}
/* cierra lo de más arriba; true si cerró algo */
function atClose(){
  var f=[atSd,atDlg,atMenu,atLay,atFan,atTab,atMods,atDock,atSel,atTool,atSolo],i;
  for(i=0;i<f.length;i++){try{if(f[i]())return true}catch(_){}}
  return false;
}
/* el diseñador de símbolos (z-index más alto que las ventanas): primero la hoja que sube encima, si no, su botón «←» (que pregunta lo que tenga que preguntar) */
function atSd(){
  if(!sdOpen||!SDG.el||SDG.el.hidden)return false;
  var sh=SDG.el.querySelector(".sdsh");
  if(sh){if(sh.parentNode)sh.parentNode.removeChild(sh);return true}
  var bk=SDG.el.querySelector(".sdh .sdx");
  if(bk)bk.click();else sdBack();
  return true;
}
function atDlg(){var d=$("dlg");if(d&&!d.hidden){d.hidden=true;return true}return false}
function atMenu(){var m=$("menu");if(m&&!m.hidden){m.hidden=true;return true}return false}
function atLay(){var p=$("layers");if(p&&!p.hidden){p.hidden=true;return true}return false}
function atFan(){if(FAN.open){fanClose();return true}return false}
/* la lista de materiales y demás: atrás vuelve al plano */
function atTab(){if(listOn){showTab("plan");return true}return false}
/* los modos que se meten encima del plano: foto de fondo, enlazar luces, cotas, calibrar */
function atMods(){
  if(fdEdit){fondoSalir();return true}
  if(alignMode||cotaMode){cancelAlign();render();return true}
  if(calib){calib=false;renderInsp();render();return true}
  return false;
}
/* las barras de la barra mínima: la tira de abajo y las hojas de arriba */
function atDock(){
  if(!dockOn()||!DKEL)return false;
  if(DK.lv===2){dockLevel(0);return true}
  if(DK.top){dkTop(0);return true}
  return false;
}
function atSel(){if(sel||ms){selectObj(null);return true}return false}
/* Esc en el ordenador: cierra lo de más arriba (ventana, menú, capas, abanico, lista, modos), una cosa por toque, y ahí se queda: no suelta lo elegido ni baja las barras en el mismo toque.
   En un campo donde ya escribiste algo, Esc solo sale del campo (el siguiente Esc cierra); en uno sin tocar, cierra de una vez */
var ATF={el:null,v:""};
function atEsc(e){
  if(e.key==="Escape"&&tourOn()&&$("dlg").hidden){tourEnd();e.preventDefault();e.stopPropagation();return}
  var t=e.target,tg=t&&t.tagName,txt=tg==="INPUT"||tg==="TEXTAREA",f=[atDlg,atMenu,atLay,atFan,atTab,atMods],i,ok;
  if(e.key!=="Escape"||e.defaultPrevented||sdOpen||tg==="SELECT")return;
  if(LG.on&&!txt&&$("dlg").hidden){lgCancel(1);e.preventDefault();e.stopPropagation();return}      // el largo que se estaba escribiendo: Esc solo borra eso
  if(txt&&ATF.el===t&&t.value!==ATF.v){try{t.blur()}catch(_){}e.preventDefault();e.stopPropagation();return}
  for(i=0;i<f.length;i++){
    ok=false;try{ok=f[i]()}catch(_){}
    if(ok){if(txt){try{t.blur()}catch(_){}}e.preventDefault();e.stopPropagation();return}
  }
}
function atEscInit(){
  document.addEventListener("focusin",function(e){var t=e.target,tg=t&&t.tagName;if(tg==="INPUT"||tg==="TEXTAREA"){ATF.el=t;ATF.v=t.value}},true);
  document.addEventListener("keydown",atEsc,true);
}
function atTool(){if(TOOL!=="select"){setTool("select");return true}return false}
function atSolo(){if(PAN.solo){soloSet(false);return true}return false}
function atPop(e){
  var st=e.state;
  if(st&&st.cad==="guard"){AT.has=true;return}        // adelante (en la computadora) hasta la guarda: no hay nada que hacer
  AT.has=false;clearTimeout(AT.t);                      // estamos en la base: la guarda ya se gastó
  if(atClose()){atPush();return}                        // se cerró algo: se vuelve a poner la guarda
  if(AT.ios){atPush();return}                           // iPhone con la app instalada: no hay cómo salir con atrás
  toast("Toca atrás otra vez para salir");
  AT.t=setTimeout(atPush,2600);                         // si no vuelves a tocar atrás, la guarda se pone de nuevo
}
function atInit(){
  if(AT.on)return;
  try{
    if(!window.history||!history.pushState||!history.replaceState)return;
    AT.ios=navigator.standalone===true;
    var st=history.state;
    if(st&&st.cad==="guard")AT.has=true;                // se recargó parado en la guarda: ya hay una
    else history.replaceState({cad:"base"},"");
    window.addEventListener("popstate",atPop);
    document.addEventListener("pointerup",atTouch,true);
    document.addEventListener("keydown",atTouch,true);
    AT.on=true;
  }catch(_){}
}
