// Túnel de fotos em Three.js. Desenha só quando algo muda.
import * as THREE from 'three';
import pecas from '../data/pecas.json';
import { casos } from '../data/casos.js';

export const Z_DESTAQUES = [-14, -33, -52, -71];
const N = 78;
const BG = 0xf3f0ee;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// viés de mipmap por material (profundidade de campo barata)
function material(tex) {
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 });
  m.userData.uBias = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBias = m.userData.uBias;
    sh.fragmentShader = 'uniform float uBias;\n' + sh.fragmentShader.replace(
      '#include <map_fragment>',
      '#ifdef USE_MAP\n vec4 sampledDiffuseColor = texture2D( map, vMapUv, uBias );\n diffuseColor *= sampledDiffuseColor;\n#endif');
  };
  return m;
}

export function criarCena(canvas, { reduzido }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(BG, 1);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(BG, 9, 44);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 120);
  camera.position.set(0, 0, 6);

  const estado = { camZ: 6, puxar: [0, 0, 0, 0] };
  const mouse = { tx: 0, ty: 0, x: 0, y: 0 };
  let sujo = true;
  const marcar = () => { sujo = true; };

  const loader = new THREE.TextureLoader();
  const texturas = {};
  const tex = (nome) => texturas[nome] || (texturas[nome] = loader.load(`./fotos/${nome}.webp`, marcar, undefined, marcar));
  Object.values(texturas).forEach((t) => (t.colorSpace = THREE.SRGBColorSpace));
  const geo = new THREE.PlaneGeometry(1, 1);
  const nomes = Object.keys(pecas);

  // paredes
  const r = rng(2018);
  const planos = [];
  for (let i = 0; i < N; i++) {
    let ang = i * 2.39996 + (r() - 0.5) * 0.5;
    if (i < 10) while (Math.cos(ang) < -0.15 && Math.sin(ang) < -0.15) ang += 1.1; // longe do logo
    const raio = 3.5 + r() * 2.1;
    const z = lerp(3.5, -96, i / (N - 1)) + (r() - 0.5) * 0.8;
    const nome = nomes[(i * 7) % nomes.length];
    const p = pecas[nome];
    const h = 1.05 + r() * 1.15;
    const t = tex(nome); t.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(geo, material(t));
    mesh.scale.set(h * (p.w / p.h), h, 1);
    mesh.rotation.x = Math.sin(ang) * 0.28;
    mesh.rotation.y = -Math.cos(ang) * 0.32;
    mesh.userData = { ang, raio, z };
    scene.add(mesh); planos.push(mesh);
  }
  // destaques
  const angD = [0.55, 2.55, 3.9, 5.6];
  const destaques = casos.map((c, k) => {
    const t = tex(c.foto); t.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(geo, material(t));
    mesh.userData = { ang: angD[k], raio: 4.4, z: Z_DESTAQUES[k] };
    mesh.renderOrder = 2;
    scene.add(mesh);
    return mesh;
  });

  let retrato = false, ex = 1.45, ey = 1;
  function posicionar() {
    for (const m of planos) { const { ang, raio, z } = m.userData; m.position.set(Math.cos(ang) * raio * ex, Math.sin(ang) * raio * ey, z); }
  }
  function tamanho() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    retrato = camera.aspect < 0.8;
    camera.fov = retrato ? 62 : 50;
    ex = retrato ? 0.72 : 1.45; ey = retrato ? 1.55 : 1;
    camera.updateProjectionMatrix();
    posicionar(); marcar();
  }
  // distância em que o destaque cobre a tela (ou cabe na largura, em retrato)
  function distCobrir() {
    const t2 = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    if (retrato) return 6 / (0.9 * t2 * camera.aspect);
    return 0.94 * Math.min(4 / t2, 6 / (t2 * camera.aspect));
  }

  let camZ = 6;
  function quadro() {
    const alvo = estado.camZ;
    const pMax = Math.max(...estado.puxar);
    camZ = reduzido ? alvo : lerp(camZ, alvo, 0.14);
    if (Math.abs(camZ - alvo) < 1e-4) camZ = alvo;
    const forca = 1 - pMax * 0.92;
    mouse.x = lerp(mouse.x, mouse.tx, 0.06); mouse.y = lerp(mouse.y, mouse.ty, 0.06);
    const mudou = sujo || Math.abs(camZ - camera.position.z) > 1e-4 || Math.abs(mouse.x - mouse.tx) > 1e-4 || Math.abs(mouse.y - mouse.ty) > 1e-4 || estado._p !== pMax;
    if (!mudou) return;
    sujo = false; estado._p = pMax;
    const cx = mouse.x * 0.55 * forca, cy = mouse.y * 0.35 * forca;
    camera.position.set(cx, cy, camZ);
    camera.lookAt(cx * 0.3, cy * 0.3, camZ - 12);
    const recuo = 1 - pMax * 0.88;
    for (const m of planos) {
      const d = camZ - m.position.z;
      m.material.opacity = ss(0.4, 2.2, d) * recuo;
      m.visible = d > 0.05 && d < 46;
      m.material.userData.uBias.value = d < 6 ? (6 - d) * 0.45 : d > 22 ? Math.min(3, (d - 22) * 0.12) : 0;
    }
    destaques.forEach((m, k) => {
      const p = ss(0, 1, estado.puxar[k]);
      const { ang, raio, z } = m.userData;
      m.position.set(lerp(Math.cos(ang) * raio * ex, 0, p), lerp(Math.sin(ang) * raio * ey, 0, p), z);
      const s = lerp(0.36, 1, p);
      m.scale.set(6 * s, 4 * s, 1);
      m.rotation.set(lerp(Math.sin(ang) * 0.28, 0, p), lerp(-Math.cos(ang) * 0.32, 0, p), 0);
      const d = camZ - z;
      // some nos últimos centímetros da travessia
      m.material.opacity = p > 0.5 ? ss(0.08, 0.9, d) : ss(0.4, 2.2, d);
      m.visible = d > 0.02 && d < 46;
      m.material.userData.uBias.value = p > 0.5 ? 0 : d < 6 ? (6 - d) * 0.45 : d > 22 ? Math.min(3, (d - 22) * 0.12) : 0;
    });
    renderer.render(scene, camera);
  }

  if (!reduzido && matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      mouse.tx = (e.clientX / innerWidth) * 2 - 1;
      mouse.ty = -((e.clientY / innerHeight) * 2 - 1);
    }, { passive: true });
  }
  tamanho();
  window.addEventListener('resize', tamanho);
  return { estado, quadro, distCobrir, marcar, ehRetrato: () => retrato };
}
