/* Renovação por paciente: o prazo é escolhido ao CONCLUIR cada precificação (em meses ou em data específica)
   e pode ser editado depois, na própria precificação concluída. O prazo fixo por procedimento deixou de ser usado.
   - Caixa "Concluir precificação": data de conclusão + prazo de renovação (opcional).
   - Cartão "Renovação do procedimento" na precificação concluída (editar / remover o aviso).
   A regra de quando o alerta liga e desliga fica no banco (view vw_renovacoes + tabela renovacao_prazos).
   Carregado por config.js; só mexe nas telas depois que o app termina de carregar. Sem dados pessoais neste arquivo. */
(function () {
  'use strict';

  var run = function (f) { var busy = false; return async function () { if (busy) return; busy = true; try { await f.apply(null, arguments); } catch (e) { console.error(e); } finally { busy = false; } }; };
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var iso = function (y, m, d) { return y + '-' + pad(m) + '-' + pad(d); };
  var br = function (s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; };
  /* Mesma regra do banco: conclusão + N meses, com o dia limitado ao fim do mês (31/10 + 4 meses = 28/02) */
  function somaMeses(s, n) {
    var y = +s.slice(0, 4), m = +s.slice(5, 7) - 1, d = +s.slice(8, 10), t = y * 12 + m + n;
    var ny = Math.floor(t / 12), nm = t % 12, ult = new Date(ny, nm + 1, 0).getDate();
    return iso(ny, nm + 1, Math.min(d, ult));
  }
  function diaMais(s, n) {
    var d = new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10) + n);
    return iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }

  /* ---------- Campos de prazo (usados na caixa de conclusão e na edição) ---------- */
  function campos() {
    return '<div style="margin-top:6px"><div style="font-weight:600">Renovação do procedimento <span class="m" style="font-weight:400">(opcional)</span></div>' +
      '<div class="m">Em quanto tempo o paciente deve renovar?</div>' +
      '<div class="seg" role="group" aria-label="Forma do prazo"><button type="button" id="cx_rbm">Em meses</button><button type="button" id="cx_rbd">Data específica</button></div>' +
      '<div id="cx_rpm"><input id="cx_rm" inputmode="numeric" maxlength="3" placeholder="Ex.: 4" autocomplete="off" aria-label="Renovar em quantos meses"></div>' +
      '<div id="cx_rpd" hidden><input id="cx_rd" type="date" aria-label="Data de renovação"></div>' +
      '<div class="m" id="cx_rh" style="min-height:20px"></div></div>';
  }

  /* Liga os campos dentro da caixa o. getConc() devolve a data de conclusão (AAAA-MM-DD) ou null.
     Devolve {ler, atualizar}: ler() valida e devolve {meses, data} (ambos null = sem aviso) ou {erro}. */
  function ligar(o, getConc, ini) {
    var modo = ini.modo || 'm';
    var bm = o.querySelector('#cx_rbm'), bd = o.querySelector('#cx_rbd'), pm = o.querySelector('#cx_rpm'), pd = o.querySelector('#cx_rpd');
    var im = o.querySelector('#cx_rm'), idt = o.querySelector('#cx_rd'), h = o.querySelector('#cx_rh');
    im.value = ini.meses || '';
    idt.value = ini.data || '';
    var VAZIO = 'Deixe vazio para não receber aviso.';
    function atualizar() {
      var c = getConc();
      idt.min = c ? diaMais(c, 1) : '';
      if (modo === 'm') {
        var v = im.value.trim();
        h.textContent = (/^\d{1,3}$/.test(v) && +v >= 1 && +v <= 120 && c) ? 'O aviso aparece em ' + br(somaMeses(c, +v)) + '.' : VAZIO;
      } else {
        var d = idt.value;
        h.textContent = (d && c && d > c) ? 'O aviso aparece em ' + br(d) + '.' : VAZIO;
      }
    }
    function set(m) {
      modo = m;
      bm.classList.toggle('on', m === 'm'); bd.classList.toggle('on', m === 'd');
      pm.hidden = m !== 'm'; pd.hidden = m !== 'd';
      atualizar();
    }
    bm.onclick = function () { set('m'); };
    bd.onclick = function () { set('d'); };
    im.addEventListener('input', atualizar);
    idt.addEventListener('input', atualizar); idt.addEventListener('change', atualizar);
    set(modo);
    function ler() {
      var c = getConc();
      if (modo === 'm') {
        var v = im.value.trim();
        if (!v) return { meses: null, data: null };
        if (!/^\d{1,3}$/.test(v) || +v < 1 || +v > 120) return { erro: 'Informe os meses com um número inteiro de 1 a 120.' };
        return { meses: +v, data: null };
      }
      var d = idt.value;
      if (!d) return { meses: null, data: null };
      if (c && d <= c) return { erro: 'A data de renovação precisa ser posterior à data de conclusão.' };
      return { meses: null, data: d };
    }
    return { ler: ler, atualizar: atualizar };
  }

  /* ---------- Concluir: data de conclusão + prazo de renovação ---------- */
  function instalarFin() {
    window.fin = run(async function (id) {
      var h = hoje();
      var r = await new Promise(function (res) {
        var o = document.createElement('div'); o.className = 'ov';
        o.innerHTML = '<div class="md" role="dialog" aria-modal="true"><h3>Concluir precificação</h3>' +
          '<div class="mb">A precificação fica bloqueada e entra no Início. Só reabre com motivo.</div>' +
          '<label for="cx_d">Data de conclusão</label><input id="cx_d" type="date" value="' + h + '" max="' + h + '"><div class="m" id="cx_h" style="min-height:20px"></div>' +
          campos() +
          '<div class="ma"><button class="b g" id="cx_c">Cancelar</button><button class="b" id="cx_o">Concluir</button></div></div>';
        document.body.appendChild(o);
        var d = o.querySelector('#cx_d'), hint = o.querySelector('#cx_h');
        var getConc = function () { var x = d.value; return (x && x >= '2020-01-01' && x <= h) ? x : null; };
        var f = ligar(o, getConc, { modo: 'm' });
        var upd = function () {
          var x = getConc();
          hint.textContent = x ? 'Conta em ' + MES[+x.slice(5, 7) - 1] + ' de ' + x.slice(0, 4) + ' no Início e nos gráficos.' : '';
          f.atualizar();
        };
        var fim = function (x) { o.remove(); document.removeEventListener('keydown', onKey); res(x); };
        var ok = function () {
          var x = d.value;
          if (!x) return alert('Escolha a data de conclusão.');
          if (x > h) return alert('A data de conclusão não pode ser no futuro.');
          if (x < '2020-01-01') return alert('Data de conclusão inválida.');
          var p = f.ler(); if (p.erro) return alert(p.erro);
          fim({ data: x, meses: p.meses, renov: p.data });
        };
        var onKey = function (e) { if (e.key === 'Escape') fim(null); };
        document.addEventListener('keydown', onKey);
        d.addEventListener('input', upd); d.addEventListener('change', upd); upd();
        o.querySelector('#cx_c').onclick = function () { fim(null); };
        o.querySelector('#cx_o').onclick = ok;
        o.addEventListener('click', function (e) { if (e.target === o) fim(null); });
        d.focus();
      });
      if (!r) return;
      await q(sb.rpc('concluir_precificacao', { p_id: id, p_data: r.data }));
      /* O prazo é gravado logo em seguida. Sem prazo informado, qualquer prazo antigo desta precificação é removido. */
      var falhou = '';
      try {
        var x = await sb.rpc('definir_renovacao', { p_id: id, p_meses: r.meses, p_data: r.renov });
        if (x.error) falhou = x.error.message || 'erro';
      } catch (e) { falhou = String((e && e.message) || e); }
      go('edit', id);
      if (falhou) alert('Precificação concluída, mas não foi possível salvar o prazo de renovação (' + falhou + '). Defina-o no cartão "Renovação do procedimento" da própria precificação.');
    });
  }

  /* ---------- Cartão "Renovação do procedimento" na precificação concluída ---------- */
  function instalarEdit() {
    var orig = window.vEdit;
    if (typeof orig !== 'function') return;
    window.vEdit = async function (id) {
      var h = await orig(id);
      if (!/bloqueada \(snapshot/.test(h)) return h;
      try {
        var res = await Promise.all([
          sb.from('precificacoes').select('concluida_em').eq('id', id).single(),
          sb.from('renovacao_prazos').select('renovar_em,meses').eq('precificacao_id', id).maybeSingle()]);
        var a = res[0], b = res[1];
        if (a.error || b.error || !a.data || !a.data.concluida_em) return h;
        var conc = new Date(a.data.concluida_em).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
        var p = b.data, texto, dm = '', dd = '';
        if (p) {
          var atingido = p.renovar_em <= hoje();
          texto = 'Renovar em <b>' + br(p.renovar_em) + '</b> ' + (p.meses ? '(' + p.meses + ' ' + (p.meses === 1 ? 'mês' : 'meses') + ' após a conclusão)' : '(data escolhida)') + (atingido ? ' · prazo atingido' : '');
          if (p.meses) dm = String(p.meses); else dd = p.renovar_em;
        } else {
          texto = 'Sem aviso de renovação definido.';
        }
        var card = '<div class="card" id="rn_card" data-c="' + E(conc) + '" data-m="' + E(dm) + '" data-d="' + E(dd) + '"><h3>Renovação do procedimento</h3>' +
          '<div id="rn_txt">' + texto + '</div>' +
          '<div class="m" style="margin:6px 0 8px">Quando o prazo chega, o aviso aparece no Início e no perfil do paciente. Só a precificação concluída mais recente de cada procedimento do paciente gera o aviso.</div>' +
          '<button class="b g sm" onclick="rnEditar(\'' + E(id) + '\')">' + (p ? 'Editar prazo' : 'Definir prazo') + '</button></div>';
        var marca = '<div class="card"><h3>Resultado</h3>';
        return h.indexOf(marca) < 0 ? h : h.replace(marca, card + marca);
      } catch (e) { return h; }
    };
  }

  window.rnEditar = run(async function (id) {
    var card = document.getElementById('rn_card'); if (!card) return;
    var c = card.dataset.c, m = card.dataset.m || '', d = card.dataset.d || '', tem = !!(m || d);
    var r = await new Promise(function (res) {
      var o = document.createElement('div'); o.className = 'ov';
      o.innerHTML = '<div class="md" role="dialog" aria-modal="true"><h3>Renovação do procedimento</h3>' +
        '<div class="mb">Conclusão em <b>' + br(c) + '</b>. Escolha o prazo em meses ou uma data específica.</div>' + campos() +
        '<div class="ma">' + (tem ? '<button class="b g" id="cx_rx">Remover aviso</button>' : '') + '<button class="b g" id="cx_c">Cancelar</button><button class="b" id="cx_o">Salvar</button></div></div>';
      document.body.appendChild(o);
      var f = ligar(o, function () { return c; }, { modo: m ? 'm' : (d ? 'd' : 'm'), meses: m, data: d });
      var fim = function (x) { o.remove(); document.removeEventListener('keydown', onKey); res(x); };
      var onKey = function (e) { if (e.key === 'Escape') fim(null); };
      document.addEventListener('keydown', onKey);
      o.querySelector('#cx_c').onclick = function () { fim(null); };
      var rx = o.querySelector('#cx_rx'); if (rx) rx.onclick = function () { fim({ meses: null, data: null }); };
      o.querySelector('#cx_o').onclick = function () {
        var p = f.ler(); if (p.erro) return alert(p.erro);
        fim(p);
      };
      o.addEventListener('click', function (e) { if (e.target === o) fim(null); });
      (o.querySelector('#cx_rm') || o.querySelector('#cx_o')).focus();
    });
    if (!r) return;
    var x = await sb.rpc('definir_renovacao', { p_id: id, p_meses: r.meses, p_data: r.data });
    if (x.error) return alert(x.error.message || 'Não foi possível salvar o prazo de renovação.');
    go('edit', id);
  });

  /* Depois que o app e os outros arquivos terminam de carregar (eles também trocam fin e vEdit no "load") */
  window.addEventListener('load', function () {
    setTimeout(function () {
      try { instalarFin(); instalarEdit(); } catch (e) { console.error('renovacao-prazo.js:', e); }
    }, 0);
  });
})();
