import { carregar, somarXp, xpDoNivel, contarMissao, MISSOES, NOME_PODER, socorro } from '../nucleo/economia.js';
import { icone } from './arte.js';
import { tocar, ligarSom, acordar } from './som.js';

const CHAVE = 'bingaco';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const num = (n) => Math.round(n).toLocaleString('pt-BR');
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));
export const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

function ler() { try { return localStorage.getItem(CHAVE); } catch { return null; } }
export const est = carregar(ler());
export function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(est)); } catch { /* modo privado: joga sem guardar */ } }
salvar(); // grava já a devolução de uma rodada interrompida
ligarSom(est.prefs.som);
document.addEventListener('pointerdown', acordar, { capture: true });
document.addEventListener('keydown', acordar, { capture: true });

export function aviso(html, tempo = 2800) {
  const d = document.createElement('div');
  d.innerHTML = html;
  $('#avisos').append(d);
  setTimeout(() => d.classList.add('sai'), tempo);
  setTimeout(() => d.remove(), tempo + 350);
}

export function dialogo(titulo, html, { classe = '', fechavel = true } = {}) {
  const d = document.createElement('dialog');
  d.className = classe;
  d.innerHTML = `<div class="folha"><header><h2>${titulo}</h2>${fechavel ? `<button class="redondo" data-fechar aria-label="Fechar">${icone.fechar}</button>` : ''}</header><div class="corpo">${html}</div></div>`;
  document.body.append(d);
  d.addEventListener('click', (e) => { if (fechavel && (e.target === d || e.target.closest('[data-fechar]'))) d.close(); });
  d.addEventListener('cancel', (e) => { if (!fechavel) e.preventDefault(); });
  d.addEventListener('close', () => d.remove());
  d.showModal();
  return d;
}

export const barraTopo = (esquerda) => `
  <header class="topo">${esquerda}
    <div class="nivel" title="Nível"><b data-nivel></b><i><u data-xp></u></i></div>
    <div class="saldo">${icone.ficha}<b data-fichas></b></div>
    <button class="redondo" data-ajustes aria-label="Ajustes">${icone.ajustes}</button>
  </header>`;

let mostrado = est.fichas;
let quadro = 0;
export function atualizarTopo(jaja) {
  $$('[data-nivel]').forEach((e) => { e.textContent = est.nivel; });
  $$('[data-xp]').forEach((e) => { e.style.width = `${(100 * est.xp) / xpDoNivel(est.nivel)}%`; });
  cancelAnimationFrame(quadro);
  const de = mostrado, para = est.fichas, t0 = performance.now(), dura = jaja || calmo ? 0 : 600;
  const passo = (t) => {
    const k = dura ? Math.min(1, Math.max(0, (t - t0) / dura)) : 1;
    mostrado = de + (para - de) * k;
    $$('[data-fichas]').forEach((e) => { e.textContent = num(mostrado); });
    if (k < 1) quadro = requestAnimationFrame(passo);
  };
  passo(t0);
}

export function ganharXp(xp) {
  for (const s of somarXp(est, xp)) {
    tocar('especial');
    festa(90);
    aviso(`<b>Nível ${s.nivel}!</b> +${num(s.fichas)} fichas e 1 ${NOME_PODER[s.poder]}${s.sala ? `<br>Sala nova: <b>${s.sala.nome}</b>` : ''}`, 4500);
  }
}
export function missao(id, n = 1) {
  if (contarMissao(est, id, n)) aviso(`Missão cumprida: <b>${MISSOES.find((m) => m.id === id).texto}</b>`);
}
export function ajudaSemFichas() {
  const v = socorro(est);
  if (v) { aviso(`As fichas acabaram, mas a casa repôs <b>${num(v)}</b> pra você seguir.`, 4500); salvar(); atualizarTopo(); }
}

export function ajustes() {
  const op = (id, nome, dica) => `<label class="chave"><span><b>${nome}</b><small>${dica}</small></span><input type="checkbox" data-pref="${id}" ${est.prefs[id] ? 'checked' : ''}><i></i></label>`;
  const d = dialogo('Ajustes', `
    ${op('som', 'Som', 'Efeitos do jogo')}
    ${op('voz', 'Locutor', 'Fala cada número sorteado')}
    ${op('auto', 'Marcar sozinho', 'Desligado, a bola espera você tocar no número')}
    <button class="botao claro largo" data-ajuda>Como se joga</button>
    <p class="miudo">As fichas são de brincadeira: não se compram, não se vendem e não valem prêmio. Seu progresso fica guardado só neste aparelho.</p>`);
  d.addEventListener('change', (e) => {
    est.prefs[e.target.dataset.pref] = e.target.checked;
    ligarSom(est.prefs.som);
    salvar();
    dispatchEvent(new Event('prefs'));
  });
  $('[data-ajuda]', d).onclick = () => { d.close(); ajuda(); };
}

export function ajuda() {
  dialogo('Como se joga', `<ol class="passos">
    <li><b>Escolha as cartelas e a aposta.</b> São de uma a três cartelas por rodada.</li>
    <li><b>Saem 34 bolas.</b> Fechou linha, coluna ou diagonal, ganhou. Linha que passa pela estrela paga o dobro.</li>
    <li><b>Bola-presente dá fichas e carga.</b> Com três cargas o foguete dispara: mais 5 bolas, com prêmio em dobro.</li>
    <li><b>Bingo triplo abre um baú.</b> São três linhas na mesma cartela. Com cinco, o jackpot é seu.</li>
    <li><b>Faltou uma?</b> No fim dá pra comprar mais 3 bolas, até três vezes. O preço sobe quando você está perto de um prêmio grande.</li>
  </ol><h3>Poderes</h3><ul class="lista-poderes">
    <li>${icone.coringa}<span><b>Coringa:</b> você escolhe um número que já começa marcado.</span></li>
    <li>${icone.padrao}<span><b>Padrão bônus:</b> as quatro casas em volta do centro também pagam.</span></li>
    <li>${icone.foguete}<span><b>Carga:</b> o foguete começa com uma das três cargas.</span></li>
  </ul><button class="botao verde largo" data-fechar>Entendi</button>`);
}

// Confete
const tela = $('#festa');
let papeis = [], rodando = false;
export function festa(n = 60) {
  if (calmo) return;
  const c = tela.getContext('2d');
  tela.width = innerWidth; tela.height = innerHeight;
  const cores = ['#ffcb3d', '#e8483f', '#39a7dc', '#2fae73', '#fff', '#ff8fb0'];
  for (let i = 0; i < n; i++) papeis.push({ x: innerWidth / 2 + (Math.random() - 0.5) * innerWidth * 0.5, y: innerHeight * 0.42, vx: (Math.random() - 0.5) * 15, vy: -Math.random() * 15 - 3, r: Math.random() * 6, g: Math.random() * 0.3, t: 5 + Math.random() * 7, c: cores[i % 6] });
  if (rodando) return;
  rodando = true;
  let ant = performance.now();
  requestAnimationFrame(function passo(t) {
    const k = Math.min(3, (t - ant) / 16.7); ant = t;
    c.clearRect(0, 0, tela.width, tela.height);
    papeis = papeis.filter((p) => p.y < tela.height + 20);
    for (const p of papeis) {
      p.vy += 0.42 * k; p.vx *= 0.985 ** k; p.x += p.vx * k; p.y += p.vy * k; p.r += p.g * k;
      c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c;
      c.fillRect(-p.t / 2, -p.t / 3, p.t, (p.t / 1.6) * Math.abs(Math.cos(p.r * 1.7)) + 1); c.restore();
    }
    if (papeis.length) requestAnimationFrame(passo); else rodando = false;
  });
}
