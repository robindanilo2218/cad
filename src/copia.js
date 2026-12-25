/* ================= AVISO DE COPIA =================
   El plano se guarda solo en este aparato: si se borran los datos del navegador, se pierde. Cuando hay cambios que no están en
   ninguna copia fuera del aparato, sale una barrita arriba del plano con «Bajar copia» y «Luego», y un puntito en el botón de
   guardar. Con la nube funcionando (la versión dentro de Claude) no hace falta y no sale. Se apaga en ⋯ › Ajustes. */
var BK={t:0,OFF:"plano-elec-aviso",LAP:20*3600e3,POCO:10*60e3,DIA:24*3600e3};
function bkOn(){try{return localStorage.getItem(BK.OFF)!=="0"}catch(_){return true}}
function bkSet(v){try{localStorage.setItem(BK.OFF,v?"1":"0")}catch(_){}bkSync()}
function bkLeer(){try{var o=JSON.parse(localStorage.getItem(PKEY+"-copia"));return o&&typeof o==="object"?o:{}}catch(_){return{}}}
function bkPoner(o){try{localStorage.setItem(PKEY+"-copia",JSON.stringify(o))}catch(_){}}
function bkSig(){return hashStr(JSON.stringify(S))}
/* salió una copia (archivo, texto o compartida), o se abrió una de un archivo: lo de ahora ya está afuera */
function bkHecha(){var o=bkLeer();o.at=Date.now();o.sig=bkSig();o.n=0;o.desde=0;o.luego=0;bkPoner(o);bkSync()}
/* un cambio del plano hecho por la persona */
function bkCambio(){var o=bkLeer();o.n=(o.n|0)+1;if(!o.desde)o.desde=Date.now();bkPoner(o);clearTimeout(BK.t);BK.t=setTimeout(bkSync,1200)}
/* ¿toca avisar? muchos cambios (25 y más de 10 min) o pocos pero viejos (5 y casi un día), y el plano distinto del de la última copia */
function bkToca(){
  if(!bkOn()||SLOT_LOST||(DB&&dbState!=="local"))return false;
  var o=bkLeer(),now=Date.now(),edad=now-(o.desde||now);
  if(!(o.n>0)||(o.luego&&now<o.luego))return false;
  if(!((o.n>=25&&edad>BK.POCO)||(o.n>=5&&edad>BK.LAP)))return false;
  return o.sig!==bkSig();
}
function bkCuando(at){
  var d=new Date(at),hoy=new Date(),p=function(n){return(n<10?"0":"")+n},hm=d.getHours()+":"+p(d.getMinutes());
  var dia=function(x){return new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime()},n=Math.round((dia(hoy)-dia(d))/864e5);
  if(n<=0)return"hoy a las "+hm;
  if(n===1)return"ayer a las "+hm;
  return"el "+d.getDate()+" "+["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"][d.getMonth()];
}
/* la línea de la ventana «Guardar y abrir» */
function bkEstado(){
  var o=bkLeer();
  if(!o.at)return"Todavía no has sacado una copia de este plano fuera del aparato.";
  return"Última copia fuera del aparato: "+bkCuando(o.at)+((o.n>0&&o.sig!==bkSig())?". Desde entonces hubo cambios.":". Está al día.");
}
function bkSync(){
  var show=bkToca(),bar=$("bkBar");
  ["dtA","bMenu"].forEach(function(id){var b=$(id);if(b)b.classList.toggle("pend",show)});
  if(!show){if(bar)bar.hidden=true;return}
  if(!bar){
    bar=h("div",{id:"bkBar",role:"status"},[h("span",{}),mkBtn("Bajar copia","on mini",bkBajar),mkBtn("Luego","mini",bkLuego,"Recordármelo mañana")]);
    $("viewPlan").appendChild(bar);
  }
  var o=bkLeer();
  bar.firstChild.textContent=o.at?"Hay cambios sin copia desde "+bkCuando(o.at):"Este plano no tiene copia fuera del aparato";
  bar.hidden=false;
}
function bkBajar(){
  if(!DL){openArchivo("g");return}
  saveFile(copiaNombre("json"),planEnvelope(),function(t){toast(t)},"Copia guardada en tu aparato.").then(function(ok){if(ok)bkHecha()});
}
function bkLuego(){var o=bkLeer();o.luego=Date.now()+BK.DIA;bkPoner(o);bkSync()}
function bkInit(){
  document.addEventListener("visibilitychange",function(){if(document.visibilityState==="visible")bkSync()});
  setTimeout(bkSync,3000);
}
