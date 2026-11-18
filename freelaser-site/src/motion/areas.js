// Filtros + foto que segue o cursor.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
export function animarAreas(sec, { reduzido }) {
  const linhas = [...sec.querySelectorAll('.ix__linha')];
  const conta = sec.querySelector('.ix__conta span');
  sec.querySelectorAll('[data-filtro]').forEach((b, _, todos) => b.addEventListener('click', () => {
    const f = b.dataset.filtro;
    todos.forEach((o) => { o.classList.toggle('pilula--preta', o === b); o.setAttribute('aria-pressed', o === b); });
    let n = 0;
    linhas.forEach((l) => { const v = f === 'todos' || l.dataset.grupo === f; l.hidden = !v; n += v; });
    conta.textContent = n;
    ScrollTrigger.refresh();
  }));

  const box = sec.querySelector('.ix__flutua'); const img = box.querySelector('img');
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const dur = reduzido ? 0.01 : 0.55;
  const qx = gsap.quickTo(box, 'x', { duration: dur, ease: 'power3' });
  const qy = gsap.quickTo(box, 'y', { duration: dur, ease: 'power3' });
  let dentro = false;
  const mostrar = (l, x, y) => {
    const src = `./fotos/${l.dataset.foto}.webp`;
    if (!img.src.endsWith(src.slice(1))) img.src = src;
    if (!dentro) { gsap.set(box, { x, y }); dentro = true; }
    gsap.to(box, { scale: 1, opacity: 1, rotation: (Math.random() - 0.5) * 10, duration: reduzido ? 0 : 0.4, ease: 'power3.out', overwrite: 'auto' });
  };
  linhas.forEach((l) => {
    const a = l.querySelector('a');
    a.addEventListener('pointerenter', (e) => mostrar(l, e.clientX + 140, e.clientY - box.offsetHeight / 2));
    a.addEventListener('focus', () => { const r = a.getBoundingClientRect(); mostrar(l, r.left + r.width * 0.55, r.top - box.offsetHeight / 2 + r.height / 2); });
    a.addEventListener('blur', () => { dentro = false; gsap.to(box, { scale: 0.6, opacity: 0, duration: 0.3 }); });
  });
  sec.querySelector('.ix__lista').addEventListener('pointermove', (e) => { qx(e.clientX + 140); qy(e.clientY - box.offsetHeight / 2); });
  sec.querySelector('.ix__lista').addEventListener('pointerleave', () => { dentro = false; gsap.to(box, { scale: 0.6, opacity: 0, duration: 0.3, ease: 'power2.in' }); });
}
