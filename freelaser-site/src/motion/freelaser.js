// Manifesto: palavras sobem em sequência; fios curvos ligam a linha à nota da margem.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function animarFreelaser(sec, { reduzido }) {
  const svg = sec.querySelector('.mf__fios');
  const notas = [...sec.querySelectorAll('.mf__nota')];
  const ancoras = [...sec.querySelectorAll('.mf__ancora')];
  const palavras = [...sec.querySelectorAll('.mf__p')];
  const mobile = () => matchMedia('(max-width: 720px)').matches;
  let gatilhos = [];

  function desenhar() {
    gatilhos.forEach((g) => g.kill()); gatilhos = [];
    svg.innerHTML = '';
    if (mobile()) { notas.forEach((n) => (n.style.top = '')); gsap.set(notas, { autoAlpha: 1 }); return; }
    const base = sec.getBoundingClientRect();
    const margem = sec.querySelector('.mf__margem').getBoundingClientRect();
    ancoras.forEach((a, i) => {
      const pa = a.closest('.mf__p').getBoundingClientRect();
      // fim da linha: a palavra mais à direita com o mesmo topo
      const linha = palavras.map((p) => p.getBoundingClientRect()).filter((r) => Math.abs(r.top - pa.top) < 4);
      const x1 = Math.max(...linha.map((r) => r.right)) - base.left + 14;
      const y = pa.top + pa.height * 0.55 - base.top;
      const x2 = margem.left - base.left + 28 - 28; // ponto da nota fica sobre o fio vertical + 0
      const nota = notas[i];
      nota.style.top = y - (margem.top - base.top) + 'px';
      const xp = x2 + 1; const dx = xp - x1;
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M${x1} ${y} C ${x1 + dx * 0.35} ${y + 34}, ${xp - dx * 0.35} ${y + 34}, ${xp} ${y}`);
      svg.appendChild(path);
      const L = path.getTotalLength();
      path.style.strokeDasharray = L;
      if (reduzido) { path.style.strokeDashoffset = 0; gsap.set(nota, { autoAlpha: 1 }); return; }
      gsap.set(path, { strokeDashoffset: L }); gsap.set(nota, { autoAlpha: 0, x: -8 });
      const tl = gsap.timeline({ scrollTrigger: { trigger: path, start: 'top 78%', end: 'top 52%', scrub: 0.5 } })
        .to(path, { strokeDashoffset: 0, ease: 'none', duration: 1 })
        .to(nota, { autoAlpha: 1, x: 0, duration: 0.3 }, '>-0.05');
      gatilhos.push(tl.scrollTrigger);
    });
  }

  if (!reduzido) {
    gsap.from(palavras, { yPercent: 45, autoAlpha: 0, duration: 0.7, stagger: 0.022, ease: 'power3.out',
      scrollTrigger: { trigger: sec.querySelector('.mf__texto'), start: 'top 80%' } });
    gsap.from(sec.querySelectorAll('.mf__tons span'), { scale: 0, y: 10, duration: 0.5, stagger: 0.06, ease: 'back.out(3)',
      scrollTrigger: { trigger: sec.querySelector('.mf__tons'), start: 'top 90%' } });
  }
  desenhar();
  ScrollTrigger.addEventListener('refreshInit', () => { svg.innerHTML = ''; });
  ScrollTrigger.addEventListener('refresh', () => { if (!svg.childElementCount) desenhar(); });
}
