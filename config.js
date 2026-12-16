/* Chave PÚBLICA do Cloudflare Turnstile (site key). Enquanto estiver vazia, o login funciona sem CAPTCHA. */
window.TURNSTILE_SITE_KEY='0x4AAAAAAGQN8Kxfc8Ze662f';
/* Tema visual "Âmbar" (só aparência). Para voltar ao visual anterior, apague as duas linhas abaixo. */
document.write('<link rel="stylesheet" href="tema.css?v=2">');
(function(){var m=document.querySelector('meta[name="theme-color"]');if(!m||!window.matchMedia)return;var d=matchMedia('(prefers-color-scheme: dark)'),s=function(){m.setAttribute('content',d.matches?'#16120f':'#f6f1ea')};s();if(d.addEventListener)d.addEventListener('change',s)})();
/* Notificações push de aniversariantes (arquivo push.js). Para desativar o recurso no app, apague a linha abaixo. */
document.write('<script src="push.js?v=20261202"><\/script>');
/* Diálogos em modal (sem janelas nativas confirm/prompt/alert, que a automação não consegue clicar). Para reverter, apague a linha abaixo. */
document.write('<script src="dialogos.js?v=20261211"><\/script>');
/* Prazo de renovação por paciente (escolhido ao concluir a precificação e editável depois). Para reverter, apague a linha abaixo. */
document.write('<script src="renovacao-prazo.js?v=20261216"><\/script>');
/* Tela de abertura animada + login dourado (só aparência). Para voltar ao visual anterior, apague as três linhas abaixo. */
document.write('<link rel="stylesheet" href="abertura.css?v=20261203">');
document.write('<link rel="stylesheet" href="abertura-claro.css?v=20261203">');
document.write('<script src="abertura.js?v=20261203"><\/script>');
/* Ícone do app (o mesmo do login): aba do navegador e tela inicial do iPhone. Para reverter, apague as linhas abaixo. */
(function(){var h=document.head;function a(r,u,t,s){var l=document.createElement('link');l.rel=r;l.href=u;if(t)l.type=t;if(s)l.setAttribute('sizes',s);h.appendChild(l)}
a('icon','icone.svg','image/svg+xml');
try{var N=180,c=document.createElement('canvas');c.width=c.height=N;var x=c.getContext('2d'),g=x.createLinearGradient(N*.21,N*.09,N*.79,N*.91);g.addColorStop(0,'#f1d68f');g.addColorStop(.6,'#d9b25e');g.addColorStop(1,'#b98d3e');x.fillStyle=g;x.fillRect(0,0,N,N);x.translate(N/4,N/4);x.scale(N/48,N/48);x.strokeStyle='#1a130a';x.lineWidth=1.8;x.lineCap='round';x.lineJoin='round';
x.beginPath();x.moveTo(7.5,3.5);x.lineTo(16.5,3.5);x.arcTo(20.5,3.5,20.5,7.5,4);x.lineTo(20.5,16.5);x.arcTo(20.5,20.5,16.5,20.5,4);x.lineTo(7.5,20.5);x.arcTo(3.5,20.5,3.5,16.5,4);x.lineTo(3.5,7.5);x.arcTo(3.5,3.5,7.5,3.5,4);x.closePath();x.stroke();
x.beginPath();x.moveTo(8,16);x.lineTo(8,12);x.moveTo(12,16);x.lineTo(12,8);x.moveTo(16,16);x.lineTo(16,10);x.stroke();
a('apple-touch-icon',c.toDataURL('image/png'),'image/png','180x180')}catch(e){}})();
