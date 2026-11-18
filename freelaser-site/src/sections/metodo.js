import './metodo.css';
const etapas = [
  ['01', 'Avaliação', 'Grátis: antes de tudo, conhecemos a sua pele e o seu pelo.'],
  ['02', 'Plano', 'As suas áreas, no seu tempo e no seu bolso.'],
  ['03', 'Sessões', 'Rápidas, com cuidado no pré e no pós.'],
  ['04', 'Liberdade', 'O pelo atingido não volta. A lâmina fica na gaveta.'],
];
const grade = () => {
  let l = '';
  for (let x = 25; x < 300; x += 25) l += `<line x1="${x}" y1="0" x2="${x}" y2="400"/>`;
  for (let y = 25; y < 400; y += 25) l += `<line x1="0" y1="${y}" x2="300" y2="${y}"/>`;
  return l;
};
// quadro 2 desenhado em código: o "f" da marca sobre a grade de construção
const quadroSvg = `
<svg viewBox="0 0 300 400" role="img" aria-label="O f da Freelaser sobre a grade de construção">
  <rect width="300" height="400" fill="#f8f5f6"/>
  <g stroke="#b9adb6" stroke-width=".5" fill="none">${grade()}
    <circle cx="200" cy="105" r="45"/><circle cx="110" cy="300" r="55"/><circle cx="150" cy="200" r="120"/>
    <line x1="0" y1="200" x2="300" y2="200" stroke-dasharray="3 3"/><line x1="150" y1="0" x2="150" y2="400" stroke-dasharray="3 3"/>
  </g>
  <g fill="none" stroke="#97309f" stroke-width="16" stroke-linecap="round">
    <path d="M58 318 C 92 372, 160 362, 158 270 L 156 140 C 154 82, 205 52, 246 86"/>
    <path d="M100 196 H 224" stroke="#f7790e"/>
  </g>
</svg>`;

export const metodo = () => `
<section class="mt" id="metodo" aria-labelledby="mt-t">
  <div class="mt__fixo">
    <h2 class="mt__titulo" id="mt-t">Como funciona por aqui</h2>
    <div class="mt__janela">
      <div class="mt__tira">
        <figure class="mt__q"><img src="./fotos/metodo-avaliacao.webp" alt="Cliente sorrindo na avaliação" loading="lazy" /></figure>
        <figure class="mt__q">${quadroSvg}</figure>
        <figure class="mt__q"><img src="./fotos/metodo-sessao.webp" alt="Sessão de depilação a laser na coxa" loading="lazy" /></figure>
        <figure class="mt__q"><img src="./fotos/metodo-livre.webp" alt="Mulher de braços erguidos" loading="lazy" /></figure>
      </div>
    </div>
    <div class="mt__regua">
      <div class="mt__fio"><span></span></div>
      <ol>${etapas.map(([n, t, f], i) => `
        <li class="mt__etapa${i === 0 ? ' is-ativa' : ''}"><i></i><b>${n} ${t}</b><span>${f}</span></li>`).join('')}
      </ol>
    </div>
  </div>
</section>`;
