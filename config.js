/* Chave PÚBLICA do Cloudflare Turnstile (site key). Enquanto estiver vazia, o login funciona sem CAPTCHA. */
window.TURNSTILE_SITE_KEY='0x4AAAAAAGQN8Kxfc8Ze662f';
/* Tema visual "Âmbar" (só aparência). Para voltar ao visual anterior, apague as duas linhas abaixo. */
document.write('<link rel="stylesheet" href="tema.css?v=2">');
(function(){var m=document.querySelector('meta[name="theme-color"]');if(!m||!window.matchMedia)return;var d=matchMedia('(prefers-color-scheme: dark)'),s=function(){m.setAttribute('content',d.matches?'#16120f':'#f6f1ea')};s();if(d.addEventListener)d.addEventListener('change',s)})();
/* Notificações push de aniversariantes (arquivo push.js). Para desativar o recurso no app, apague a linha abaixo. */
document.write('<script src="push.js?v=20261202"><\/script>');
/* Tela de abertura animada + login dourado (só aparência). Para voltar ao visual anterior, apague as três linhas abaixo. */
document.write('<link rel="stylesheet" href="abertura.css?v=20261203">');
document.write('<link rel="stylesheet" href="abertura-claro.css?v=20261203">');
document.write('<script src="abertura.js?v=20261203"><\/script>');
