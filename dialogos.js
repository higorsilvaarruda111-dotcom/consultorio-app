/* Diálogos próprios do app: nenhuma janela nativa do navegador (confirm, prompt, alert).
   Motivo: automações (Playwright etc.) descartam as janelas nativas sozinhas, então "Remover sessão", "alterar taxa"
   e outras ações desistiam em silêncio. Aqui tudo vira modal em HTML, com botões reais (#cx_o confirma, #cx_c cancela).

   Como funciona (para quem for mexer depois):
   - Carregado por config.js, ANTES do script principal. Nada acontece até a página terminar de montar (DOMContentLoaded).
   - alert() global passa a abrir um modal só com OK (vale para index.html, extras.js e push.js).
   - caixa() é ampliada: continua igual para o excluir() (mesmo visual e mesmos ids), mas aceita também
     backup:false, perigo:false, campo:{...} (campo de texto), semCancelar:true e mostra erros dentro do próprio modal.
   - As funções que usavam confirm()/prompt() são reescritas aqui com o mesmo comportamento:
     delSes, svCustos, fin (reserva), reab, arqProd, excProd, novaTaxa, irInicio, swipe, procArq, procDel.
   - Para voltar ao comportamento antigo: apague a linha do dialogos.js em config.js.
   Nada de banco, regras de negócio, run() ou botões foi alterado. */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- Modal ---------- */
  function caixa(o) {
    o = o || {};
    var titulo = o.titulo || '', html = o.html || '', ok = o.ok || 'Excluir', cancelar = o.cancelar || 'Cancelar';
    var motivo = !!o.motivo, backup = o.backup !== false, perigo = o.perigo !== false;
    var campo = o.campo || null, semCancelar = !!o.semCancelar;
    return new Promise(function (res) {
      var ov = document.createElement('div');
      ov.className = 'ov';
      ov.innerHTML =
        '<div class="md" role="dialog" aria-modal="true"><h3>' + titulo + '</h3><div class="mb">' + html + '</div>' +
        (campo ? '<label for="cx_v">' + campo.rotulo + '</label><input id="cx_v" autocomplete="off" ' + (campo.attrs || '') + '>' : '') +
        (motivo ? '<label>Motivo da exclusão (fica registrado)</label><input id="cx_m" autocomplete="off">' : '') +
        (backup ? '<label class="bk"><input type="checkbox" id="cx_b"> Baixar um backup antes de excluir</label>' : '') +
        '<div class="bad m" id="cx_e" role="alert"></div>' +
        '<div class="ma">' + (semCancelar ? '' : '<button class="b g" id="cx_c">' + cancelar + '</button>') +
        '<button class="b' + (perigo ? ' bd' : '') + '" id="cx_o">' + ok + '</button></div></div>';
      document.body.appendChild(ov);

      var feito = false;
      function topo() { var l = document.querySelectorAll('.ov'); return l[l.length - 1] === ov; }
      function fim(v) {
        if (feito) return;
        feito = true;
        ov.remove();
        document.removeEventListener('keydown', onEsc, true);
        res(v);
      }
      /* Escape fecha só o modal de cima (captura: não deixa o modal de baixo fechar junto) */
      function onEsc(e) {
        if (e.key !== 'Escape' || !topo()) return;
        e.stopPropagation();
        fim(null);
      }
      function erro(t, el) {
        var e = ov.querySelector('#cx_e');
        if (e) e.textContent = t || '';
        if (el) el.focus();
      }
      function confirmar() {
        var im = ov.querySelector('#cx_m'), m = im ? String(im.value || '').trim() : '';
        if (motivo && !m) return erro('Informe o motivo da exclusão.', im);
        var v = '';
        if (campo) {
          var iv = ov.querySelector('#cx_v');
          v = iv.value;
          var msg = campo.validar ? campo.validar(v) : '';
          if (msg) return erro(msg, iv);
        }
        var b = ov.querySelector('#cx_b');
        fim({ motivo: m, backup: !!(b && b.checked), valor: v });
      }

      document.addEventListener('keydown', onEsc, true);
      var bc = ov.querySelector('#cx_c');
      if (bc) bc.onclick = function () { fim(null); };
      ov.querySelector('#cx_o').onclick = confirmar;
      ov.addEventListener('click', function (e) { if (e.target === ov) fim(null); });
      var iv2 = ov.querySelector('#cx_v');
      if (iv2) iv2.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); confirmar(); }
      });
      (iv2 || bc || ov.querySelector('#cx_o')).focus();
    });
  }

  /* Aviso com um botão OK (substitui o alert nativo). Não trava o código que vem depois. */
  function avisar(msg, titulo) {
    return caixa({
      titulo: titulo || 'Aviso',
      html: esc(msg).replace(/\n/g, '<br>'),
      ok: 'OK', backup: false, perigo: false, semCancelar: true
    });
  }

  /* Vale desde já para qualquer alert() do app (index.html, extras.js, push.js) */
  window.alert = function (m) { avisar(m); };
  window.avisar = avisar;

  /* ---------- Funções que usavam confirm()/prompt() ---------- */
  var instalado = false;
  function instalar() {
    if (instalado) return;
    instalado = true;
    try {
      window.caixa = caixa;

      /* Remover sessão (X vermelho) */
      window.delSes = run(async function (s, id) {
        var r = await caixa({ titulo: 'Remover sessão', html: 'Remover esta sessão?', ok: 'Remover', backup: false });
        if (!r) return;
        await q(sb.from('sessoes').delete().eq('id', s));
        go('edit', id);
      });

      /* Alterar os custos do dia */
      window.svCustos = run(async function (id) {
        var it = parseItens(G('s_it')), dia = DIA;
        if (!dia || !it.length) return avisar('Informe ao menos um item de custo (ex.: Aluguel 130).');
        var r = await caixa({
          titulo: 'Alterar custos do dia',
          html: 'Alterar os custos deste dia? O novo valor passa a valer só para precificações em aberto; as concluídas continuam como estão.',
          ok: 'Alterar custos', backup: false, perigo: false
        });
        if (!r) return;
        await q(sb.rpc('definir_custos_dia', { p_dia: dia, p_itens: it }));
        go('edit', id);
      });

      /* Concluir (reserva: o extras.js troca esta função por outra, com data de conclusão, logo depois do carregamento) */
      window.fin = run(async function (id) {
        var r = await caixa({
          titulo: 'Concluir precificação',
          html: 'Concluir? A precificação fica bloqueada e entra no Início. Só reabre com motivo.',
          ok: 'Concluir', backup: false, perigo: false
        });
        if (!r) return;
        await q(sb.rpc('concluir_precificacao', { p_id: id }));
        go('edit', id);
      });

      /* Reabrir precificação (pedia o motivo com prompt) */
      window.reab = run(async function (id) {
        var r = await caixa({
          titulo: 'Reabrir precificação',
          html: 'Reabrir esta precificação para edição? Informe o motivo.',
          ok: 'Reabrir', backup: false, perigo: false,
          campo: { rotulo: 'Motivo da reabertura', validar: function (v) { return String(v).trim() ? '' : 'Informe o motivo da reabertura.'; } }
        });
        if (!r) return;
        await q(sb.rpc('reabrir_precificacao', { p_id: id, p_motivo: r.valor.trim() }));
        go('edit', id);
      });

      /* Produtos: arquivar e excluir */
      window.arqProd = run(async function (id) {
        var r = await caixa({
          titulo: 'Arquivar produto',
          html: 'Arquivar? Ele some da lista, e as precificações antigas continuam intactas.',
          ok: 'Arquivar', backup: false, perigo: false
        });
        if (!r) return;
        await q(sb.from('produtos').update({ ativo: false }).eq('id', id));
        PC = null;
        go('cad');
      });
      window.excProd = run(async function (id) {
        var c = await caixa({
          titulo: 'Excluir produto',
          html: 'Excluir este produto? Se ele já foi usado em alguma precificação, será apenas arquivado para preservar o histórico.',
          ok: 'Excluir', backup: false
        });
        if (!c) return;
        var r = await q(sb.rpc('excluir_produto', { p_id: id }));
        PC = null;
        avisar(r === 'arquivado'
          ? 'Este produto já foi usado em precificações, então foi arquivado (sai das listas e o histórico fica preservado).'
          : 'Produto excluído.');
        go('cad');
      });

      /* Alterar taxa da maquininha (pedia o valor com prompt): agora o valor é digitado num campo do modal */
      window.novaTaxa = run(async function (f, pa) {
        var nome = f === 'debito' ? 'débito' : (pa + 'x crédito');
        var r = await caixa({
          titulo: 'Alterar taxa',
          html: 'Informe a nova taxa da maquininha para <b>' + esc(nome) + '</b>. Precificações concluídas não mudam.',
          ok: 'Salvar', backup: false, perigo: false,
          campo: {
            rotulo: 'Nova taxa (%)',
            attrs: 'inputmode="decimal" placeholder="Ex.: 3,5"',
            validar: function (v) {
              var s = String(v).replace('%', '').trim();
              return (/^\d{1,3}([.,]\d{1,4})?$/.test(s) && N(s) <= 100) ? '' : 'Informe a taxa em número, de 0 a 100 (ex.: 3,5).';
            }
          }
        });
        if (!r) return;
        await q(sb.from('taxas_cartao').insert({ forma: f, parcelas: pa || null, percentual: N(r.valor) }));
        go('cad');
      });

      /* Alterações não salvas: ícone do cabeçalho e gesto de arrastar */
      var SAIR = { titulo: 'Alterações não salvas', html: 'Há alterações não salvas. Sair mesmo assim?', ok: 'Sair mesmo assim', backup: false };
      window.irInicio = async function () {
        if (DIRTY && !(await caixa(SAIR))) return;
        window.scrollTo(0, 0);
        tab('home');
      };
      window.swipe = async function (dir) {
        var alvo = null;
        var pai = nav === 'edit' ? 'hist' : nav === 'prod' ? 'cad' : (nav === 'pac' && arg) ? 'pac' : null;
        if (pai) { if (dir === 'r') alvo = pai; }
        else { var i = TABS.indexOf(nav), j = dir === 'r' ? i - 1 : i + 1; if (i >= 0 && j >= 0 && j < TABS.length) alvo = TABS[j]; }
        if (!alvo) return;
        if (DIRTY && !(await caixa(SAIR))) return;
        ANIM = dir;
        if (pai) go(alvo); else tab(alvo);
      };

      /* Procedimentos (Cadastros): arquivar e excluir */
      window.procArq = run(async function (id) {
        var r = await caixa({
          titulo: 'Arquivar procedimento',
          html: 'Arquivar? Ele sai da lista da aba Nova; precificações antigas e gráficos continuam intactos.',
          ok: 'Arquivar', backup: false, perigo: false
        });
        if (!r) return;
        await q(sb.from('procedimentos').update({ ativo: false }).eq('id', id));
        go('cad');
      });
      window.procDel = run(async function (id) {
        var c = await caixa({
          titulo: 'Excluir procedimento',
          html: 'Excluir este procedimento? Se já foi usado em alguma precificação, será apenas arquivado para preservar o histórico.',
          ok: 'Excluir', backup: false
        });
        if (!c) return;
        var r = await q(sb.rpc('excluir_procedimento', { p_id: id }));
        avisar(r === 'arquivado'
          ? 'Este procedimento já foi usado em precificações, então foi arquivado (histórico e gráficos preservados).'
          : 'Procedimento excluído.');
        go('cad');
      });
    } catch (e) {
      /* Se algo faltar, o app segue com o comportamento antigo */
      console.error('dialogos.js:', e);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', instalar, { once: true });
  else instalar();
})();
