/* Renovações de procedimentos: lê a view vw_renovacoes (prazo escolhido em cada precificação concluída, tabela renovacao_prazos) e monta os avisos.
   A regra de quando o alerta liga e desliga fica no banco; aqui só há apresentação. Sem dados pessoais neste arquivo. */
(function(g){
'use strict';
const mes=n=>n===1?'mês':'meses';
const meses=r=>Number(r.meses_decorridos)||0;
const dias=r=>Number(r.dias_decorridos)||0;
/* "4 meses"; quando o prazo é uma data específica com menos de 1 mês desde a conclusão, "12 dias" */
const tempo=r=>{const m=meses(r);if(m>=1||!dias(r))return m+' '+mes(m);const d=dias(r);return d+' '+(d===1?'dia':'dias')};
const COLS='paciente_id,paciente_nome,procedimento_id,procedimento,renovacao_meses,precificacao_id,concluida_em,vence_em,meses_decorridos,dias_decorridos';

/* Mais antigos primeiro (vencidos há mais tempo), depois nome do paciente e procedimento */
const ordenar=l=>l.slice().sort((a,b)=>String(a.vence_em).localeCompare(String(b.vence_em))||String(a.paciente_nome).localeCompare(String(b.paciente_nome),'pt-BR')||String(a.procedimento).localeCompare(String(b.procedimento),'pt-BR'));

/* Falha de rede ou ausência da view devolve lista vazia (o app segue funcionando sem avisos) */
async function carregar(sb,pid){
  try{
    let s=sb.from('vw_renovacoes').select(COLS);
    if(pid)s=s.eq('paciente_id',pid);
    const{data,error}=await s;
    if(error||!Array.isArray(data))return[];
    return ordenar(data);
  }catch(e){return[]}
}

const doPac=(l,id)=>(l||[]).filter(r=>r.paciente_id===id);
const texto=r=>r.procedimento+' realizado há '+tempo(r)+'. Já pode renovar.';
const msgHtml=(r,esc)=>'<b>'+esc(r.procedimento)+'</b> realizado há '+tempo(r)+'. Já pode renovar.';

/* Banner da tela inicial */
function banner(l,esc){
  if(!l||!l.length)return'';
  const item=r=>'<li><a class="l" onclick="go(\'pac\',\''+esc(r.paciente_id)+'\')">'+esc(r.paciente_nome)+'</a> · '+msgHtml(r,esc)+'</li>';
  const MAX=5,v=l.slice(0,MAX),r=l.slice(MAX);
  return'<div class="ren-aviso" role="status"><div class="ren-h"><span aria-hidden="true">🔄</span><b>Renovações disponíveis ('+l.length+')</b></div><ul class="ren-ul">'+v.map(item).join('')+'</ul>'
    +(r.length?'<details class="ren-mais"><summary>Ver mais '+r.length+'</summary><ul class="ren-ul">'+r.map(item).join('')+'</ul></details>':'')+'</div>';
}

/* Sinalizador compacto de aniversário (só quando há alerta de renovação no mesmo paciente) */
const TAGC='<span class="aniv-tag aniv-mini" title="Aniversário hoje!" aria-label="Aniversário hoje!">🎂🎈</span>';
const tagAniv=(bday,l)=>!bday?'':(l&&l.length?TAGC:g.ANIV.tag());
/* Mesmo sinalizador na lista de pacientes: a classe aniv-pre (ver renovacoes.css) o coloca à frente do nome */
const TAGP='<span class="aniv-tag aniv-mini aniv-pre" title="Aniversário hoje!" aria-label="Aniversário hoje!">🎂🎈</span>';

/* Um sinalizador por procedimento (alertas independentes) */
const chip=(r,esc)=>'<span class="ren-tag" title="'+esc(texto(r))+'" aria-label="'+esc(texto(r))+'">🔄 Renovar '+esc(r.procedimento)+'</span>';

/* Lista de pacientes (HTML que vai logo depois do nome):
   - sem renovação: igual ao de antes (só o selo de aniversário, abaixo do nome);
   - com renovação: renovações abaixo do nome e, se for aniversário também, 🎂🎈 compacto à frente do nome. */
function flags(bday,l,esc){
  if(!l||!l.length)return bday?g.ANIV.tag():'';
  return(bday?TAGP:'')+'<span class="ren-flags">'+l.map(r=>chip(r,esc)).join('')+'</span>';
}

/* Perfil do paciente: aviso na área de precificações + etiqueta na precificação que originou o alerta */
const perfil=(l,esc)=>(l||[]).map(r=>'<div class="ren-flag" role="status"><span aria-hidden="true">🔄</span><span>'+msgHtml(r,esc)+'</span></div>').join('');
const linha=(l,id)=>(l||[]).some(r=>r.precificacao_id===id)?'<br><span class="ren-tag">🔄 Renovar</span>':'';

const REN={carregar,doPac,banner,tagAniv,flags,perfil,linha,texto,ordenar};
g.REN=REN;
if(typeof module!=='undefined'&&module.exports)module.exports=REN;
})(typeof window!=='undefined'?window:globalThis);
