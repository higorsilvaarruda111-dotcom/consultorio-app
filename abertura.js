/* Tela de abertura animada (estilo How We Feel). Só visual: não lê nem grava dados e não mexe no login/sessão.
   Aparece ao abrir o app e some sozinha quando a primeira tela (login ou início) já está pronta. */
(function(){
'use strict';
var T0=Date.now(),MIN=1500,MAX=9000,fim=false,app=document.getElementById('app'),host=document.body||document.documentElement;
if(!app||document.getElementById('abertura'))return;
var el=document.createElement('div');el.id='abertura';el.setAttribute('role','status');el.setAttribute('aria-label','Carregando');
el.innerHTML='<svg class="ab-arcs" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="ab-lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1d68f" stop-opacity="0"/><stop offset=".5" stop-color="#f1d68f"/><stop offset="1" stop-color="#b98d3e" stop-opacity="0"/></linearGradient></defs><path class="ab-arc" d="M230 -10C300 120 360 170 420 190"/><path class="ab-arc b" d="M-20 700C120 700 260 640 420 600"/></svg>'
+'<div class="ab-stage"><div class="ab-blob two"></div><div class="ab-blob"></div><div class="ab-icon"><svg viewBox="0 0 24 24" fill="none" stroke="#1a130a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8 16v-4M12 16V8M16 16v-6"/></svg></div></div>'
+'<div class="ab-title">Gestão do Consultório</div><div class="ab-dots"><i></i><i></i><i></i></div><div class="ab-txt">Carregando...</div>';
host.appendChild(el);
var mo=null;
function sair(){
  if(fim)return;fim=true;if(mo)mo.disconnect();
  setTimeout(function(){el.classList.add('out');setTimeout(function(){if(el.parentNode)el.parentNode.removeChild(el)},900)},Math.max(0,MIN-(Date.now()-T0)));
}
function pronto(){return !app.querySelector('.skp')&&app.children.length>0}
if(window.MutationObserver){mo=new MutationObserver(function(){if(pronto())sair()});mo.observe(app,{childList:true});}
if(pronto())sair();
setTimeout(sair,MAX);/* segurança: nunca fica preso na abertura */
})();
