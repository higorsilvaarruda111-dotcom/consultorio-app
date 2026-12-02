/* Notificações Web Push de aniversariantes (só a quantidade; nunca nomes).
   Carregado por config.js, sem alterar o index.html:
   - injeta o cartão "Notificações" na aba Conta (ativar/desativar e horário);
   - leva o toque na notificação até a aba Pacientes (depois do login, se preciso).
   Se o aparelho não suportar push, nada muda no app. */
(function () {
  'use strict';
  var K_ABRIR = 'consultorio_push_abrir';
  var REG = null, ocupado = false, curado = false, agendado = false;

  function suportado() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function standalone() { return navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches); }
  function ios() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function b64ToU8(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var r = atob(s), u = new Uint8Array(r.length);
    for (var i = 0; i < r.length; i++) u[i] = r.charCodeAt(i);
    return u;
  }

  /* ---------- Service worker ---------- */
  function registrar() {
    if (!REG) {
      REG = ('serviceWorker' in navigator)
        ? navigator.serviceWorker.register('sw.js').catch(function (e) { console.error(e); return null; })
        : Promise.resolve(null);
    }
    return REG;
  }
  async function prontoSW() {
    var r = await registrar();
    if (!r) return null;
    try {
      return await Promise.race([
        navigator.serviceWorker.ready,
        new Promise(function (res) { setTimeout(function () { res(null); }, 8000); })
      ]);
    } catch (e) { return null; }
  }

  /* ---------- Toque na notificação: abrir Pacientes (aguarda o login, se a sessão expirou) ---------- */
  function marcarAbrir() { try { sessionStorage.setItem(K_ABRIR, '1'); } catch (e) {} }
  try {
    var u = new URL(location.href);
    if (u.searchParams.get('abrir') === 'pacientes') {
      marcarAbrir();
      u.searchParams.delete('abrir');
      history.replaceState(null, '', u.pathname + (u.search || '') + u.hash);
    }
  } catch (e) {}
  function logado() { return !!document.querySelector('.shell nav button'); }
  function tentarAbrir() {
    var f = null;
    try { f = sessionStorage.getItem(K_ABRIR); } catch (e) {}
    if (!f || !logado() || typeof tab !== 'function') return;
    try { sessionStorage.removeItem(K_ABRIR); } catch (e) {}
    tab('pac');
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function (e) {
      if (e.data && e.data.tipo === 'abrir') { marcarAbrir(); tentarAbrir(); }
    });
  }

  /* ---------- Cartão "Notificações" (aba Conta) ---------- */
  var st = document.createElement('style');
  st.textContent = 'input[type=time]{-webkit-appearance:none;appearance:none;display:block;min-height:48px;text-align:left}input[type=time]::-webkit-date-and-time-value{text-align:left}';
  document.head.appendChild(st);

  function naConta() { return typeof nav !== 'undefined' && nav === 'conta'; }
  function msg(t) { return '<div class="m">' + t + '</div>'; }

  function injetar() {
    if (!naConta() || document.getElementById('pushcard')) return;
    var main = document.querySelector('.shell main');
    if (!main) return;
    var c = document.createElement('div');
    c.className = 'card';
    c.id = 'pushcard';
    c.innerHTML = '<h3>Notificações</h3><div id="pushbody">' + msg('Verificando…') + '</div>';
    var alvo = null, cards = main.querySelectorAll('.card');
    for (var i = 0; i < cards.length; i++) {
      var h = cards[i].querySelector('h3');
      if (h && h.textContent.trim() === 'Aparência') { alvo = cards[i]; break; }
    }
    if (alvo) alvo.insertAdjacentElement('afterend', c); else main.appendChild(c);
    atualizar();
  }

  function desenhar(el, ativo, hora) {
    el.innerHTML =
      '<div class="row"><span class="grow">Aniversariantes do dia<br><span class="m">Um aviso por dia, só quando houver aniversariantes, com a quantidade. Sem nomes.</span></span>' +
      '<button type="button" class="tgl" role="switch" id="pushtgl" aria-checked="' + (ativo ? 'true' : 'false') + '" aria-label="Notificações de aniversariantes"></button></div>' +
      (ativo
        ? '<label for="pushhora" style="display:block;margin-top:10px">Horário do aviso (horário de Brasília)</label><input id="pushhora" type="time" step="60" value="' + hora + '"><button type="button" class="b sm" id="pushsalvar">Salvar horário</button>'
        : '');
    document.getElementById('pushtgl').onclick = alternar;
    var s = document.getElementById('pushsalvar');
    if (s) s.onclick = salvarHora;
  }

  async function atualizar() {
    var el = document.getElementById('pushbody');
    if (!el) return;
    if (!suportado()) { el.innerHTML = msg('Este aparelho ou navegador não oferece notificações push. O restante do app funciona normalmente.'); return; }
    if (ios() && !standalone()) { el.innerHTML = msg('No iPhone, abra o app pelo ícone da tela inicial para ativar as notificações.'); return; }
    if (Notification.permission === 'denied') {
      el.innerHTML = msg('As notificações estão bloqueadas para este app. Para ativar, libere em Ajustes do aparelho › Notificações › Consultório e volte aqui.');
      return;
    }
    var ativo = false, hora = '08:00';
    try {
      var reg = await prontoSW();
      var sub = reg ? await reg.pushManager.getSubscription() : null;
      if (sub && Notification.permission === 'granted') {
        var r = await sb.rpc('push_estado', { p_endpoint: sub.endpoint });
        if (!r.error && r.data) { ativo = !!r.data.registrado; hora = r.data.hora_envio || hora; }
      }
    } catch (e) { console.error(e); }
    var el2 = document.getElementById('pushbody');
    if (el2) desenhar(el2, ativo, hora);
  }

  async function ativar() {
    /* requestPermission precisa ser chamado direto do toque do usuário (exigência do iOS) */
    var perm = await Notification.requestPermission();
    if (perm !== 'granted') throw { userMsg: perm === 'denied' ? 'Permissão negada. Para ativar depois, libere as notificações do app nos Ajustes do aparelho.' : 'Permissão não concedida.' };
    var reg = await prontoSW();
    if (!reg) throw { userMsg: 'Não foi possível preparar as notificações neste aparelho.' };
    var k = await sb.rpc('push_chave_publica');
    if (k.error || !k.data) throw { userMsg: 'As notificações ainda não estão configuradas no servidor.' };
    var sub = await reg.pushManager.getSubscription();
    if (sub) { try { await sub.unsubscribe(); } catch (e) {} } /* inscrição nova a cada ativação */
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(k.data) });
    var j = sub.toJSON();
    if (!j.endpoint || !j.keys) { try { await sub.unsubscribe(); } catch (e) {} throw { userMsg: 'Não foi possível criar a inscrição neste aparelho.' }; }
    var r = await sb.rpc('push_registrar', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
    if (r.error) { try { await sub.unsubscribe(); } catch (e) {} throw { userMsg: 'Não foi possível salvar a inscrição. Verifique a conexão e tente de novo.' }; }
  }

  async function desativar() {
    var reg = await prontoSW();
    var sub = reg ? await reg.pushManager.getSubscription() : null;
    if (!sub) return;
    var r = await sb.rpc('push_remover', { p_endpoint: sub.endpoint });
    if (r.error) throw { userMsg: 'Sem conexão com o servidor. Tente desativar novamente.' };
    try { await sub.unsubscribe(); } catch (e) {}
  }

  async function alternar() {
    if (ocupado) return;
    var b = document.getElementById('pushtgl');
    if (!b) return;
    ocupado = true;
    var quer = b.getAttribute('aria-checked') !== 'true';
    b.disabled = true;
    try {
      if (quer) await ativar(); else await desativar();
    } catch (e) {
      console.error(e);
      alert(e && e.userMsg ? e.userMsg : 'Não foi possível alterar as notificações. Tente novamente.');
    } finally {
      ocupado = false;
      await atualizar();
    }
  }

  async function salvarHora() {
    var i = document.getElementById('pushhora');
    var v = i ? i.value : '';
    if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(v || '')) return alert('Informe um horário válido.');
    var r = await sb.rpc('push_definir_hora', { p_hora: v });
    if (r.error) return alert('Não foi possível salvar o horário. Tente novamente.');
    alert('Horário salvo: ' + v + ' (horário de Brasília).');
  }

  /* Se a permissão está concedida e este aparelho tem inscrição, mas o servidor não a conhece
     (ex.: o navegador trocou o endereço), registra de novo, uma vez por abertura do app. */
  async function curar() {
    if (curado || !logado() || !suportado() || Notification.permission !== 'granted') return;
    curado = true;
    try {
      var reg = await prontoSW();
      var sub = reg ? await reg.pushManager.getSubscription() : null;
      if (!sub) return;
      var r = await sb.rpc('push_estado', { p_endpoint: sub.endpoint });
      if (r.error || !r.data || r.data.registrado) return;
      var j = sub.toJSON();
      if (j.endpoint && j.keys) await sb.rpc('push_registrar', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
    } catch (e) {}
  }

  function verificar() {
    if (agendado) return;
    agendado = true;
    Promise.resolve().then(function () {
      agendado = false;
      try { injetar(); tentarAbrir(); curar(); } catch (e) { console.error(e); }
    });
  }
  function iniciar() {
    var app = document.getElementById('app');
    if (!app) { document.addEventListener('DOMContentLoaded', iniciar, { once: true }); return; }
    if (suportado()) registrar();
    new MutationObserver(verificar).observe(app, { childList: true, subtree: true });
    verificar();
  }
  iniciar();
})();
