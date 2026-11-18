// Fotos flutuantes em profundidade + logo subindo.
import { gsap } from 'gsap';
export function animarRodape(root, { reduzido }) {
  const dp = root.querySelector('.dp');
  dp.querySelectorAll('.dp__f').forEach((f) => {
    const z = +f.dataset.z;
    gsap.fromTo(f, { y: 160 * z }, { y: -160 * z, ease: 'none', scrollTrigger: { trigger: dp, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  if (reduzido) return;
  const marca = root.querySelector('.rp__marca img');
  gsap.from(marca, { yPercent: 60, ease: 'none', scrollTrigger: { trigger: root.querySelector('.rp__marca'), start: 'top bottom', end: 'bottom bottom', scrub: true } });
}
