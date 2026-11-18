import 'lenis/dist/lenis.css';
import './styles/tokens.css';
import './styles/base.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { nav } from './sections/nav.js';
import { hero } from './sections/hero.js';
import { freelaser } from './sections/freelaser.js';
import { metodo } from './sections/metodo.js';
import { areasSec } from './sections/areas.js';
import { rodape } from './sections/rodape.js';
import { criarCena } from './motion/cena.js';
import { criarPercurso } from './motion/percurso.js';
import { animarFreelaser } from './motion/freelaser.js';
import { animarMetodo } from './motion/metodo.js';
import { animarAreas } from './motion/areas.js';
import { animarRodape } from './motion/rodape.js';
import { animarNav } from './motion/nav.js';
import { criarSuave } from './motion/suave.js';

gsap.registerPlugin(ScrollTrigger);
const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const app = document.getElementById('app');
app.innerHTML = nav() + '<main>' + hero() + freelaser() + metodo() + areasSec() + '</main>' + rodape();

const heroEl = app.querySelector('.hero');
const cena = criarCena(heroEl.querySelector('canvas'), { reduzido });
gsap.ticker.add(cena.quadro);
// pins primeiro, Lenis depois (senão ele guarda a altura antiga)
criarPercurso(heroEl, cena, { reduzido });
animarMetodo(app.querySelector('.mt'));
animarFreelaser(app.querySelector('.mf'), { reduzido });
animarAreas(app.querySelector('.ix'), { reduzido });
animarRodape(app, { reduzido });
animarNav(app.querySelector('.nav'));
const lenis = reduzido ? null : criarSuave();
ScrollTrigger.refresh();
document.fonts?.ready.then(() => { ScrollTrigger.refresh(); lenis?.resize(); });
addEventListener('load', () => ScrollTrigger.refresh());
