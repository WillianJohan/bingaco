// Tudo o que mexe na tela só para dar retorno: partículas, moedas, ondas e tremidas.
import { icone } from './arte.js';

export const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tela = document.querySelector('#festa');
const c = tela.getContext('2d');
let soltos = [], rodando = false, larg = 0, alt = 0;

function ajeitar() {
  const d = Math.min(2, devicePixelRatio || 1);
  larg = innerWidth; alt = innerHeight;
  tela.width = larg * d; tela.height = alt * d;
  c.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', ajeitar);
ajeitar();

function animar() {
  if (rodando) return;
  rodando = true;
  let ant = performance.now();
  requestAnimationFrame(function passo(t) {
    const k = Math.min(3, Math.max(0, (t - ant) / 16.7)); ant = t;
    c.clearRect(0, 0, larg, alt);
    soltos = soltos.filter((p) => p.y < alt + 20 && (p.vida -= k) > 0);
    for (const p of soltos) {
      p.vy += p.peso * k; p.vx *= 0.985 ** k; p.x += p.vx * k; p.y += p.vy * k; p.r += p.g * k;
      c.save(); c.globalAlpha = Math.min(1, p.vida / 14); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c;
      if (p.redondo) { c.beginPath(); c.arc(0, 0, p.t / 2, 0, 7); c.fill(); } else c.fillRect(-p.t / 2, -p.t / 3, p.t, (p.t / 1.6) * Math.abs(Math.cos(p.r * 1.7)) + 1);
      c.restore();
    }
    if (soltos.length) requestAnimationFrame(passo); else { rodando = false; c.clearRect(0, 0, larg, alt); }
  });
}
const CORES = ['#ffcb3d', '#e8483f', '#39a7dc', '#2fae73', '#fff', '#ff8fb0'];
const sorte = (a) => (Math.random() - 0.5) * a;

export function festa(n = 60) {
  if (calmo) return;
  for (let i = 0; i < n; i++) soltos.push({ x: larg / 2 + sorte(larg * 0.5), y: alt * 0.42, vx: sorte(15), vy: -Math.random() * 15 - 3, r: Math.random() * 6, g: Math.random() * 0.3, t: 6 + Math.random() * 8, c: CORES[i % 6], peso: 0.42, vida: 400 });
  animar();
}

const meio = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };

export function estouro(el, cor, n = 12) {
  if (calmo || !el) return;
  const [x, y, r] = meio(el);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28 + sorte(0.5), f = r.width / 16 + Math.random() * 2;
    soltos.push({ x, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f - 1, r: 0, g: 0, t: 4 + Math.random() * 6, c: i % 3 ? cor : '#ffcb3d', peso: 0.12, vida: 30, redondo: true });
  }
  animar();
}

export function onda(x, y) {
  if (calmo) return;
  const d = document.createElement('i');
  d.className = 'onda';
  d.style.left = `${x}px`; d.style.top = `${y}px`;
  // um dialog aberto fica acima de tudo, então a onda precisa nascer dentro dele
  ([...document.querySelectorAll('dialog[open]')].at(-1) || document.body).append(d);
  setTimeout(() => d.remove(), 450);
}

export function moedas(de, n = 8) {
  const saldo = document.querySelector('.saldo');
  if (calmo || !saldo || !de) return;
  const [x0, y0] = meio(de), [x1, y1] = meio(saldo.querySelector('svg'));
  for (let i = 0; i < n; i++) {
    const m = document.createElement('i');
    m.className = 'moeda';
    m.innerHTML = icone.ficha;
    document.body.append(m);
    const px = x0 + sorte(130), py = y0 + sorte(90);
    const an = m.animate([
      { transform: `translate(${x0}px, ${y0}px) scale(.2)` },
      { transform: `translate(${px}px, ${py}px) scale(1.1)`, offset: 0.35, easing: 'ease-in' },
      { transform: `translate(${x1}px, ${y1}px) scale(.7)` },
    ], { duration: 850, delay: i * 55, easing: 'ease-out', fill: 'both' });
    an.onfinish = () => { m.remove(); pular(saldo); };
  }
}

export function pular(el, tamanho = 1.12) {
  if (calmo || !el) return;
  el.animate([{ transform: 'scale(1)' }, { transform: `scale(${tamanho})` }, { transform: 'scale(1)' }], { duration: 240 });
}
export function tremer(el, forca = 7) {
  if (calmo || !el) return;
  el.animate([0, -1, 1, -1, 1, -0.5, 0].map((k) => ({ transform: `translateX(${k * forca}px)` })), { duration: 380 });
}

// A bola sorteada voa até a casa da cartela.
export async function voar(bola, casa) {
  if (calmo || !bola || !casa) return;
  const [x0, y0, a] = meio(bola), [x1, y1, b] = meio(casa);
  const v = bola.cloneNode(true);
  v.classList.remove('entra');
  v.classList.add('voando');
  v.style.left = `${a.left}px`; v.style.top = `${a.top}px`;
  v.style.width = v.style.height = `${a.width}px`;
  document.body.append(v);
  const an = v.animate([{ transform: 'none' }, { transform: `translate(${x1 - x0}px, ${y1 - y0}px) scale(${b.width / a.width})` }], { duration: 380, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
  await Promise.race([an.finished.catch(() => {}), new Promise((r) => setTimeout(r, 600))]);
  v.remove();
}

export function vibrar(p) { try { navigator.vibrate?.(p); } catch { /* o iPhone não tem */ } }
