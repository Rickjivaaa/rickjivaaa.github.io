import './rodape.css';
import { unidades, contato } from '../data/unidades.js';
// 14 fotos flutuando: [foto, x%, y%, profundidade 0 (longe) a 1 (perto)]
const fl = [['t01',6,8,.9],['t07',22,2,.3],['t11',78,6,.7],['t15',90,30,.25],['t13',4,46,.35],['t09',86,62,1],['t17',14,78,.6],
  ['t03',62,84,.4],['t19',38,6,.15],['t05',70,26,.2],['t12',30,88,.85],['t21',50,74,.1],['t16',94,88,.45],['t08',2,24,.55]];
export const rodape = () => `
<section class="dp" aria-label="O que dizem as clientes">
  <div class="dp__fotos" aria-hidden="true">
    ${fl.map(([f, x, y, z]) => `<img class="dp__f" data-z="${z}" src="./fotos/${f}.webp" alt="" loading="lazy"
      style="left:${x}%;top:${y}%;width:${(5 + z * 9).toFixed(1)}vw;filter:blur(${((1 - z) * 6).toFixed(1)}px);opacity:${(0.45 + z * 0.55).toFixed(2)};z-index:${Math.round(z * 10)}" />`).join('')}
  </div>
  <figure class="dp__q">
    <div class="dp__halo" aria-hidden="true"></div>
    <blockquote>“Além de indolor, os cuidados com o cliente no pré e no pós atendimento são impecáveis. Super recomendo!”</blockquote>
    <figcaption class="rotulo">Bianca V., cliente Freelaser</figcaption>
  </figure>
</section>
<footer class="rp" id="contato">
  <div class="rp__cols">
    <div>
      <p class="rp__t">Pronta(o) para ser free?</p>
      <a class="pilula pilula--preta pilula--grande" href="${contato.whats}" target="_blank" rel="noopener">Agendar avaliação grátis</a>
      <p class="rotulo rp__sub">Pelo WhatsApp, com uma atendente · SAC ${contato.sac}</p>
    </div>
    <div class="rp__un">
      ${unidades.map((u) => `<p><b>${u.nome}</b><span>${u.end}</span><span>${u.horas}</span></p>`).join('')}
    </div>
    <ul class="rp__links">
      <li><a href="${contato.instagram}" target="_blank" rel="noopener">Instagram</a></li>
      <li><a href="${contato.whats}" target="_blank" rel="noopener">WhatsApp</a></li>
      <li><a href="https://freelaser.com.br/perguntas" target="_blank" rel="noopener">Dúvidas frequentes</a></li>
    </ul>
  </div>
  <div class="rp__marca"><img src="./logo.png" alt="Freelaser Clinic" loading="lazy" width="1446" height="401" /></div>
</footer>`;
