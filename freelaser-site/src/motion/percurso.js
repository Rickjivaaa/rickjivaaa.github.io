// Linha do tempo do túnel: viagem → puxar destaque → case → atravessar.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Z_DESTAQUES } from './cena.js';

export function criarPercurso(sec, cena, { reduzido }) {
  const { estado } = cena;
  const intro = sec.querySelectorAll('.hero__frase, .hero__halo, .hero__logo, .hero__rot');
  const casosEl = [...sec.querySelectorAll('.caso')];
  const fim = sec.querySelector('.hero__fim');
  const barra = sec.querySelector('.hero__progresso span');

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: sec, start: 'top top', end: () => '+=' + innerHeight * 11,
      pin: true, scrub: reduzido ? true : 0.6, invalidateOnRefresh: true,
      onUpdate: (st) => { gsap.set(barra, { scaleX: st.progress }); cena.marcar(); },
    },
    onUpdate: cena.marcar,
  });

  tl.to(intro, { y: -30, autoAlpha: 0, duration: 0.9 }, 0);
  let z = 6;
  Z_DESTAQUES.forEach((zd, k) => {
    const ate = zd + 10;
    tl.to(estado, { camZ: ate, duration: (z - ate) / 9 });
    const obj = { p: 0 };
    tl.to(obj, { p: 1, duration: 1.3, ease: 'power2.inOut', onUpdate: () => (estado.puxar[k] = obj.p) }, '>')
      .to(estado, { camZ: () => zd + cena.distCobrir(), duration: 1.3, ease: 'power2.inOut' }, '<');
    const el = casosEl[k];
    const itens = el.querySelectorAll('.caso__item');
    tl.set(el, { visibility: 'visible' })
      .fromTo(itens, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.06, ease: 'power2.out' })
      .call(() => el.classList.add('is-ativo'))
      .to({}, { duration: 1 })
      .call(() => el.classList.remove('is-ativo'))
      .to(itens, { y: -12, autoAlpha: 0, duration: 0.3, stagger: 0 })
      .set(el, { visibility: 'hidden' })
      .to(estado, { camZ: zd - 0.6, duration: 0.9, ease: 'power2.in' })
      .set(obj, { p: 0, onComplete: () => (estado.puxar[k] = 0), onReverseComplete: () => (estado.puxar[k] = 1) });
    z = zd - 0.6;
  });
  tl.to(estado, { camZ: -88, duration: (z + 88) / 9 })
    .fromTo(fim, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' }, '-=0.5')
    .to({}, { duration: 0.6 });
  // links do fim só clicáveis quando visíveis
  ScrollTrigger.addEventListener('refresh', cena.marcar);
  return tl;
}
