import './areas.css';
import { areas } from '../data/areas.js';
const filtros = [['todos', 'Todas'], ['rosto', 'Rosto'], ['frente', 'Frente'], ['membros', 'Braços e pernas'], ['costas', 'Costas']];
export const areasSec = () => `
<section class="ix" id="areas" aria-labelledby="ix-t">
  <div class="ix__topo">
    <h2 class="ix__titulo" id="ix-t">Todas as áreas</h2>
    <div class="ix__filtros" role="group" aria-label="Filtrar por região">
      ${filtros.map(([k, t], i) => `<button class="pilula${i === 0 ? ' pilula--preta' : ''}" data-filtro="${k}" aria-pressed="${i === 0}">${t}</button>`).join('')}
    </div>
  </div>
  <ul class="ix__lista">
    ${areas.map((a, i) => `
    <li class="ix__linha" data-grupo="${a.grupo}" data-foto="${a.foto}">
      <a href="#contato" class="ix__a">
        <span class="ix__faixa" aria-hidden="true"></span>
        <span class="ix__c ix__n">${String(i + 1).padStart(2, '0')}</span>
        <span class="ix__c ix__nome">${a.area}</span>
        <span class="ix__c ix__pub">${a.publico}</span>
        <span class="ix__c ix__reg">${a.regiao}</span>
        <img class="ix__mini" src="./fotos/${a.foto}.webp" alt="" loading="lazy" />
      </a>
    </li>`).join('')}
  </ul>
  <p class="ix__conta rotulo" aria-live="polite"><span>${areas.length}</span> de ${areas.length} áreas · avaliação grátis em qualquer unidade</p>
  <div class="ix__flutua" aria-hidden="true"><img alt="" /></div>
</section>`;
