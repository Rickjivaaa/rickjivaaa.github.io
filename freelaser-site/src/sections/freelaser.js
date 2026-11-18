import './freelaser.css';
const foto = (src, palavra, pos = 'center') =>
  `<span class="mf__foto" role="img" aria-label="${palavra}"><img src="./fotos/${src}.webp" alt="" loading="lazy" style="object-position:${pos}" /></span>`;
// texto do manifesto; [[a]] marca a âncora de cada nota da margem
const texto = `Somos uma clínica de laser em [[0]]Salvador, desde 2018. [[1]]Cuidamos de ${foto('t05', 'pessoas', '50% 35%')} de todos os tons de pele[[2]]: rosto, ${foto('t16', 'axila', '60% 40%')}, perna, costas, barba.`;
const notas = ['desde 2018', '3 unidades em shoppings', 'avaliação sempre grátis'];
const tons = ['#f1d6c2', '#dcae88', '#b98058', '#8f5d3e', '#603e29', '#3a241a'];

function palavras(t) {
  // quebra em palavras com span (para a entrada em sequência), preservando as fotos
  return t.split(/(<span class="mf__foto".*?<\/span>|\s+)/).filter(Boolean).map((p) => {
    if (/^\s+$/.test(p)) return ' ';
    if (p.startsWith('<span')) return `<span class="mf__p">${p}</span>`;
    return `<span class="mf__p">${p.replace(/\[\[(\d)\]\]/g, '<i class="mf__ancora" data-nota="$1"></i>')}</span>`;
  }).join('');
}

export const freelaser = () => `
<section class="mf" id="freelaser" aria-labelledby="mf-t">
  <div class="mf__col">
    <p class="rotulo" id="mf-t">A Freelaser</p>
    <p class="mf__texto">${palavras(texto)}</p>
    <div class="mf__tons" aria-label="Todos os tons de pele">
      ${tons.map((c) => `<span style="background:${c}"></span>`).join('')}
      <small class="rotulo">Para todos os tipos de pele e pelo.*</small>
    </div>
    <p class="mf__obs rotulo">* Exceto pelos brancos: o laser precisa da melanina na raiz do pelo.</p>
  </div>
  <aside class="mf__margem" aria-label="Em números">
    ${notas.map((n, i) => `<p class="mf__nota" data-nota="${i}"><span class="mf__ponto"></span>${n}</p>`).join('')}
  </aside>
  <svg class="mf__fios" aria-hidden="true"></svg>
</section>`;
