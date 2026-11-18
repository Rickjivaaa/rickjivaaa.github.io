import './hero.css';
import { casos } from '../data/casos.js';
export const hero = () => `
<section class="hero" id="topo" aria-label="Freelaser Clinic">
  <canvas class="hero__canvas" aria-hidden="true"></canvas>
  <div class="hero__intro">
    <div class="hero__halo" aria-hidden="true"></div>
    <h1 class="hero__frase">Escolha ser livre.<br>Tudo em laser, pra você.</h1>
  </div>
  <img class="hero__logo" src="./logo.png" alt="" aria-hidden="true" width="1446" height="401" />
  <div class="hero__rotulos">
    <span class="hero__rot hero__rot--a">Role para entrar</span>
    <span class="hero__rot hero__rot--b">Salvador · 3 unidades desde 2018</span>
  </div>
  ${casos.map((c, i) => `
  <article class="caso" data-caso="${i}" aria-hidden="true">
    <div class="caso__nevoa"></div>
    <p class="caso__num caso__item">${String(i + 1).padStart(2, '0')} / 04</p>
    <div class="caso__pe">
      <div>
        <p class="caso__linha caso__item">${c.linha}</p>
        <h2 class="caso__nome caso__item">${c.nome}</h2>
        <p class="caso__resumo caso__item">${c.resumo}</p>
      </div>
      <a class="pilula pilula--preta caso__item" href="#areas" tabindex="-1">Ver as áreas →</a>
    </div>
  </article>`).join('')}
  <div class="hero__fim" aria-hidden="true">
    <p>Quatro jeitos de ser free.</p>
    <a class="pilula pilula--preta" href="#contato" tabindex="-1">Agendar avaliação grátis</a>
  </div>
  <div class="hero__progresso" aria-hidden="true"><span></span></div>
</section>`;
