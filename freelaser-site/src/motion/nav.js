// Nav some ao descer (depois de meia tela) e volta ao subir, com véu.
export function animarNav(nav) {
  let ultimo = scrollY;
  const tick = () => {
    const y = scrollY;
    if (Math.abs(y - ultimo) < 4) return;
    const desce = y > ultimo && y > innerHeight * 0.5;
    nav.classList.toggle('is-oculta', desce);
    nav.classList.toggle('is-veu', !desce && y > innerHeight * 0.5);
    ultimo = y;
  };
  addEventListener('scroll', tick, { passive: true });
}
