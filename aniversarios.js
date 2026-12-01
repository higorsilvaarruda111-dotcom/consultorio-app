/* Aniversariantes: guarda só dia e mês (nunca o ano). Sem dados pessoais neste arquivo.
   Regra do dia 29/02: em anos não bissextos o aniversário é comemorado em 28/02. */
(function(g){
'use strict';
const TZ='America/Sao_Paulo';
const DIAS_MES=[31,29,31,30,31,30,31,31,30,31,30,31];
const p2=n=>String(n).padStart(2,'0');
const bissexto=a=>(a%4===0&&a%100!==0)||a%400===0;

/* Data de hoje no fuso de São Paulo (independe do fuso do aparelho) */
function hoje(now){
  const d=now||new Date();
  let a,m,dia;
  try{
    const o={};
    new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).forEach(x=>{o[x.type]=x.value});
    a=+o.year;m=+o.month;dia=+o.day;
  }catch(e){a=d.getFullYear();m=d.getMonth()+1;dia=d.getDate()}
  return{a,m,d:dia,k:a+'-'+p2(m)+'-'+p2(dia)};
}

/* Valida o texto DD/MM. Vazio é permitido (campo opcional). Nunca aceita ano. */
function validar(txt){
  const s=String(txt==null?'':txt).trim();
  if(!s)return{ok:true,vazio:true,dia:null,mes:null};
  let m=s.match(/^(\d{1,2})\s*[\/.\-]\s*(\d{1,2})$/);
  if(!m)m=s.match(/^(\d{2})(\d{2})$/);
  if(!m)return{ok:false,erro:'Informe o aniversário no formato DD/MM (somente dia e mês, sem o ano).'};
  const dia=+m[1],mes=+m[2];
  if(mes<1||mes>12)return{ok:false,erro:'Mês inválido. Use um mês de 01 a 12.'};
  if(dia<1||dia>DIAS_MES[mes-1])return{ok:false,erro:'Data inválida: o mês '+p2(mes)+' não tem o dia '+p2(dia)+'.'};
  return{ok:true,vazio:false,dia,mes};
}

/* Máscara de digitação: só números, barra automática, no máximo 4 dígitos (o ano nunca entra) */
function mascara(el){
  const d=String(el.value||'').replace(/\D/g,'').slice(0,4);
  const v=d.length>2?d.slice(0,2)+'/'+d.slice(2):d;
  if(el.value!==v)el.value=v;
}

const fmt=(dia,mes)=>(dia&&mes)?p2(dia)+'/'+p2(mes):'—';
const fmtEdit=(dia,mes)=>(dia&&mes)?p2(dia)+'/'+p2(mes):'';

/* É aniversário na data h? 29/02 cai em 28/02 nos anos não bissextos. */
function ehHoje(dia,mes,h){
  if(!dia||!mes)return false;
  h=h||hoje();
  if(dia===29&&mes===2&&!bissexto(h.a))return h.m===2&&h.d===28;
  return dia===h.d&&mes===h.m;
}

/* Aniversariantes do dia primeiro, mantendo a ordem original dentro de cada grupo */
function priorizar(lista,h){
  h=h||hoje();
  const a=[],b=[];
  lista.forEach(p=>(ehHoje(p.aniversario_dia,p.aniversario_mes,h)?a:b).push(p));
  return a.concat(b);
}

/* Pacientes ativos que fazem aniversário hoje (falha de rede ou de coluna devolve lista vazia) */
async function carregarHoje(sb){
  try{
    const h=hoje(),dias=[h.d];
    if(h.m===2&&h.d===28&&!bissexto(h.a))dias.push(29);
    const{data,error}=await sb.from('pacientes').select('id,nome,aniversario_dia,aniversario_mes').eq('arquivado',false).eq('aniversario_mes',h.m).in('aniversario_dia',dias).order('nome');
    if(error||!Array.isArray(data))return[];
    return data.filter(p=>ehHoje(p.aniversario_dia,p.aniversario_mes,h));
  }catch(e){return[]}
}

/* Dia virou (meia-noite em São Paulo)? Usado para atualizar os indicadores sozinho */
let ultimo=hoje().k;
function virouDia(){const k=hoje().k;if(k===ultimo)return false;ultimo=k;return true}

/* ---- HTML ---- */
function aviso(lista,esc){
  if(!lista||!lista.length)return'';
  const nomes=lista.slice(0,5).map(p=>esc(p.nome)),resto=lista.length-nomes.length;
  return'<div class="aniv-aviso" role="status"><span aria-hidden="true">🎂</span><span><b>Aniversariante'+(lista.length>1?'s':'')+' de hoje:</b> '+nomes.join(', ')+(resto>0?' e mais '+resto:'')+' · <a class="l" onclick="tab(\'pac\')">ver pacientes</a></span></div>';
}
const tag=()=>'<span class="aniv-tag">🎂 Aniversário hoje!</span>';
const celula=(dia,mes)=>'<span class="avl">Aniv.</span>'+fmt(dia,mes);
const cab=()=>'<div class="prw hd" role="presentation"><span class="ck" aria-hidden="true" style="visibility:hidden"><input type="checkbox" tabindex="-1"></span><span class="pnm">Nome</span><span class="pph">Telefone</span><span class="pav">Aniversário</span><span aria-hidden="true" style="visibility:hidden;padding:4px 8px;font-size:15px">✕</span></div>';

const ANIV={hoje,validar,mascara,fmt,fmtEdit,ehHoje,priorizar,carregarHoje,virouDia,aviso,tag,celula,cab,bissexto};
g.ANIV=ANIV;
if(typeof module!=='undefined'&&module.exports)module.exports=ANIV;
})(typeof window!=='undefined'?window:globalThis);
