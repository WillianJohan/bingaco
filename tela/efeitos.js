// Tudo o que mexe na tela só para dar retorno: partículas, moedas, ondas e tremidas.
import { icone } from './arte.js';

// O jogo é feito de animação, então elas vêm ligadas; quem prefere sem, desliga nos ajustes.
export let calmo = false;
export function ligarEfeitos(v) { calmo = !v; document.body.classList.toggle('sem-efeitos', !v); }

// Tudo o que voa mora nesta camada, que fica acima até das janelas abertas.
const camada = document.querySelector('#camada');
export function aoTopo() {
  if (!camada.showPopover) return;
  if (camada.matches(':popover-open')) camada.hidePopover();
  camada.showPopover();
}
aoTopo();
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
      c.save(); c.globalAlpha = Math.min(1, p.vida / 14); c.translate(p.x, p.y); if (!p.moeda) c.rotate(p.r); c.fillStyle = p.c;
      if (p.moeda) {
        c.scale(Math.abs(Math.cos(p.r)) * 0.9 + 0.1, 1); // gira em torno do próprio eixo
        c.fillStyle = '#c87c08'; c.beginPath(); c.arc(0, 0, p.t / 2, 0, 7); c.fill();
        c.fillStyle = p.c; c.beginPath(); c.arc(0, 0, p.t / 2.6, 0, 7); c.fill();
      } else if (p.redondo) { c.beginPath(); c.arc(0, 0, p.t / 2, 0, 7); c.fill(); } else c.fillRect(-p.t / 2, -p.t / 3, p.t, (p.t / 1.6) * Math.abs(Math.cos(p.r * 1.7)) + 1);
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
  camada.append(d);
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
    camada.append(m);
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
  camada.append(v);
  const an = v.animate([{ transform: 'none' }, { transform: `translate(${x1 - x0}px, ${y1 - y0}px) scale(${b.width / a.width})` }], { duration: 380, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
  await Promise.race([an.finished.catch(() => {}), new Promise((r) => setTimeout(r, 600))]);
  v.remove();
}

export function vibrar(p) { try { navigator.vibrate?.(p); } catch { /* o iPhone não tem */ } }

// A bola sai do globo e cresce no meio das cartelas, com raios da cor da letra.
export function revelar(html, slot, mesa) {
  document.querySelector('.revela')?.remove();
  const d = document.createElement('div');
  d.className = 'revela';
  d.innerHTML = `<i class="raios"></i>${html}`;
  const bola = d.querySelector('.bola');
  bola.classList.add('gigante');
  d.style.setProperty('--cor', getComputedStyle(slot.querySelector('.bola') || slot).getPropertyValue('--c'));
  const [x1, y1, m] = meio(mesa), [x0, y0] = meio(slot);
  const t = Math.round(Math.max(96, Math.min(200, m.height * 0.62, m.width * 0.5)));
  d.style.setProperty('--t', `${t}px`);
  d.style.left = `${x1 - t / 2}px`; d.style.top = `${y1 - t / 2}px`;
  camada.append(d);
  if (!calmo) bola.animate([
    { transform: `translate(${x0 - x1}px, ${y0 - y1}px) scale(.3) rotate(-300deg)` },
    { transform: 'scale(1.18) rotate(8deg)', offset: 0.75 },
    { transform: 'none' },
  ], { duration: 460, easing: 'ease-out' });
  return bola;
}

export function recolher(slot) {
  const d = document.querySelector('.revela');
  if (!d) return;
  const fim = () => d.remove();
  if (calmo || !slot) return fim();
  const [x0, y0] = meio(d), [x1, y1] = meio(slot);
  d.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${x1 - x0}px, ${y1 - y0}px) scale(.35)`, opacity: 0.2 }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
  setTimeout(fim, 270);
}

// O carimbo cai de cima, bate na casa e espalha tinta.
export function carimbar(casa, cor) {
  if (calmo || !casa) return;
  casa.querySelector('svg')?.animate([
    { transform: 'scale(4) rotate(-35deg)', opacity: 0 },
    { transform: 'scale(.82) rotate(6deg)', opacity: 1, offset: 0.55 },
    { transform: 'scale(1.2)', opacity: 1, offset: 0.78 },
    { transform: 'none', opacity: 1 },
  ], { duration: 380, easing: 'ease-in' });
  setTimeout(() => {
    if (!casa.isConnected) return;
    estouro(casa, cor, 22);
    const [x, y, r] = meio(casa);
    const a = document.createElement('i');
    a.className = 'impacto';
    a.style.cssText = `left:${x}px;top:${y}px;--l:${r.width * 2.6}px;--cor:${cor}`;
    camada.append(a);
    setTimeout(() => a.remove(), 600);
    const cartela = casa.closest('.cartela');
    cartela?.animate([{ transform: 'none' }, { transform: 'translateY(5px) rotate(.7deg)' }, { transform: 'translateY(-2px) rotate(-.4deg)' }, { transform: 'none' }], { duration: 220 });
  }, 200);
}

// Risca a linha premiada de ponta a ponta, soltando faísca pelo caminho.
export function riscar(cartela, casas) {
  const el = casas.map((k) => cartela.querySelector(`[data-k="${k}"]`));
  if (calmo || el.some((e) => !e)) return;
  const b = cartela.getBoundingClientRect();
  const p = [el[0], el.at(-1)].map((e) => { const [x, y] = meio(e); return [x - b.left, y - b.top]; });
  const s = document.createElement('div');
  s.className = 'risco';
  const d = `M${p[0].join(' ')}L${p[1].join(' ')}`;
  const g = el[0].getBoundingClientRect().width;
  s.innerHTML = `<svg width="${b.width}" height="${b.height}"><path d="${d}" pathLength="1" stroke="#fff" stroke-width="${g * 0.42}"/><path d="${d}" pathLength="1" stroke="#ff3d3d" stroke-width="${g * 0.24}"/></svg>`;
  cartela.append(s);
  el.forEach((e, i) => setTimeout(() => { pular(e, 1.45); estouro(e, '#ffcb3d', 14); }, 60 + i * 110));
  setTimeout(() => s.remove(), 2400);
}

// Chuva de moedas douradas do alto da tela.
export function chuva(n = 60) {
  if (calmo) return;
  for (let i = 0; i < n; i++) soltos.push({ x: Math.random() * larg, y: -20 - Math.random() * alt * 0.8, vx: sorte(2), vy: 3 + Math.random() * 4, r: Math.random() * 6, g: 0.1 + Math.random() * 0.15, t: 14 + Math.random() * 14, c: '#ffcb3d', peso: 0.12, vida: 500, moeda: true });
  animar();
}

export function naCamada(el) { camada.append(el); return el; }

// Conta de zero até o valor, para o prêmio "encher" na frente da pessoa.
export function contador(el, valor, dura = 900) {
  if (calmo || !el) return;
  const t0 = performance.now();
  const passo = (t) => {
    const k = Math.min(1, Math.max(0, (t - t0) / dura));
    el.textContent = Math.round(valor * (1 - (1 - k) ** 3)).toLocaleString('pt-BR');
    if (k < 1 && el.isConnected) requestAnimationFrame(passo);
  };
  passo(t0);
}

// Cartelas chegam voando, uma de cada vez, como carta na mesa.
export function distribuir(els) {
  if (calmo) return;
  els.forEach((e, i) => e.animate([
    { transform: 'translate(70vw, 45vh) rotate(50deg) scale(.5)', opacity: 0 },
    { transform: 'translate(-8px, -6px) rotate(-3deg) scale(1.04)', opacity: 1, offset: 0.75 },
    { transform: 'none', opacity: 1 },
  ], { duration: 520, delay: i * 130, easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'backwards' }));
}

// Cortina de teatro entre o salão e as salas.
export async function cortina(titulo, arte, trocar, som, aberta = true) {
  if (calmo) return trocar();
  const d = document.createElement('div');
  d.className = 'cortina';
  d.innerHTML = `<i></i><i></i><div>${arte}<b>${titulo}</b></div>`;
  camada.append(d);
  const [e, r] = d.querySelectorAll('i'), meio = d.querySelector('div');
  const mover = (el, de, para, ms, easing) => el.animate([{ transform: `translateX(${de})` }, { transform: `translateX(${para})` }], { duration: ms, easing, fill: 'both' });
  const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));
  if (aberta) {
    som('cortina');
    mover(e, '-104%', '0', 430, 'cubic-bezier(.5,0,.3,1)'); mover(r, '104%', '0', 430, 'cubic-bezier(.5,0,.3,1)');
  }
  meio.animate([{ transform: 'scale(0) rotate(-20deg)' }, { transform: 'scale(1.15) rotate(4deg)', offset: 0.7 }, { transform: 'none' }], { duration: 420, delay: aberta ? 260 : 0, fill: 'both' });
  await pausa(aberta ? 450 : 50);
  trocar();
  await pausa(620);
  som('cortina');
  meio.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(1.8)', opacity: 0 }], { duration: 260, fill: 'both' });
  mover(e, '0', '-104%', 560, 'cubic-bezier(.6,0,.5,1)'); mover(r, '0', '104%', 560, 'cubic-bezier(.6,0,.5,1)');
  await pausa(570);
  d.remove();
}
