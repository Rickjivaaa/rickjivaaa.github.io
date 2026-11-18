// Tira de filme presa: o quadro ativo passa pelo centro.
import { gsap } from 'gsap';
export function animarMetodo(sec) {
  const fixo = sec.querySelector('.mt__fixo');
  const tira = sec.querySelector('.mt__tira');
  const janela = sec.querySelector('.mt__janela');
  const quadros = [...sec.querySelectorAll('.mt__q')];
  const etapas = [...sec.querySelectorAll('.mt__etapa')];
  const fio = sec.querySelector('.mt__fio span');
  let ativo = -1;
  // deslocamento para centralizar o quadro i, preso às pontas (sem vazio)
  const desloc = (f) => {
    const W = janela.clientWidth, q = quadros[0].offsetWidth, total = q * quadros.length;
    if (total <= W) return (W - total) / 2;
    const centro = q * (0.5 + f * (quadros.length - 1));
    return Math.min(0, Math.max(W - total, W / 2 - centro));
  };
  gsap.timeline({
    scrollTrigger: {
      trigger: fixo, start: 'top top', end: () => '+=' + innerHeight * 2.6, pin: true, scrub: 0.5, invalidateOnRefresh: true,
      onUpdate: (st) => {
        const f = st.progress;
        gsap.set(tira, { x: desloc(f) });
        gsap.set(fio, { scaleX: f });
        const i = Math.min(3, Math.round(f * 3));
        if (i !== ativo) {
          ativo = i;
          quadros.forEach((q, k) => q.classList.toggle('is-ativo', k === i));
          etapas.forEach((e, k) => e.classList.toggle('is-ativa', k === i));
        }
      },
      onRefresh: (st) => gsap.set(tira, { x: desloc(st.progress) }),
    },
  });
}
