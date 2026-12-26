import { carregar, somarXp, xpDoNivel, contarMissao, MISSOES, NOME_PODER, socorro } from '../nucleo/economia.js';
import { icone } from './arte.js';
import { tocar, ligarSom, acordar } from './som.js';
import { festa, calmo, aoTopo, ligarEfeitos } from './efeitos.js';
export { festa, calmo };

const CHAVE = 'bingaco';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const num = (n) => Math.round(n).toLocaleString('pt-BR');
export const curto = (n) => (n >= 1e6 ? `${(Math.floor(n / 1e4) / 100).toLocaleString('pt-BR')} mi` : num(n));
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));

function ler() { try { return localStorage.getItem(CHAVE); } catch { return null; } }
export const est = carregar(ler());
export function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(est)); } catch { /* modo privado: joga sem guardar */ } }
salvar(); // grava já a devolução de uma rodada interrompida
ligarSom(est.prefs.som);
ligarEfeitos(est.prefs.efeitos);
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
  d.addEventListener('click', (e) => {
    if (!fechavel || (e.target !== d && !e.target.closest('[data-fechar]'))) return;
    d.classList.add('saindo');
    setTimeout(() => d.close(), calmo ? 0 : 170);
  });
  d.addEventListener('cancel', (e) => { if (!fechavel) e.preventDefault(); });
  d.addEventListener('close', () => d.remove());
  d.showModal();
  aoTopo();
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
    $$('[data-fichas]').forEach((e) => { e.textContent = curto(mostrado); });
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
    ${op('efeitos', 'Animações', 'Desligue se o movimento incomodar')}
    ${op('voz', 'Locutor', 'Fala cada número sorteado')}
    ${op('auto', 'Marcar sozinho', 'Desligado, a bola espera você tocar no número')}
    <button class="botao claro largo" data-ajuda>Como se joga</button>
    <p class="miudo">As fichas são de brincadeira: não se compram, não se vendem e não valem prêmio. Seu progresso fica guardado só neste aparelho.</p>`);
  d.addEventListener('change', (e) => {
    est.prefs[e.target.dataset.pref] = e.target.checked;
    ligarSom(est.prefs.som);
    ligarEfeitos(est.prefs.efeitos);
    salvar();
    dispatchEvent(new Event('prefs'));
  });
  $('[data-ajuda]', d).onclick = () => { d.close(); ajuda(); };
}

// Primeira visita: o essencial e uma escolha só.
export function boasVindas() {
  const d = dialogo('Bem-vindo ao Bingaço!', `<ol class="passos grande">
    <li>Aperte <b class="etiqueta">Jogar</b> e as bolas começam a sair.</li>
    <li>Seus números são marcados na cartela.</li>
    <li>Fechou uma linha? <b>Você ganha fichas!</b></li>
  </ol><p class="centro pergunta">Quem marca os números?</p>
  <button class="botao verde largo" data-marca="1">O jogo marca pra mim</button>
  <button class="botao claro largo" data-marca="">Eu mesmo toco nos números</button>
  <p class="miudo centro">Dá pra mudar depois, nos ajustes.</p>`, { fechavel: false });
  d.addEventListener('click', (e) => {
    const b = e.target.closest('[data-marca]');
    if (!b) return;
    est.prefs.auto = !!b.dataset.marca;
    est.viuAjuda = true;
    salvar();
    d.close();
  });
}

export function ajuda() {
  dialogo('Como se joga', `<ol class="passos">
    <li><b>Escolha quantas cartelas e a aposta.</b> Depois aperte Jogar.</li>
    <li><b>Saem 34 bolas.</b> Fechou uma linha deitada, em pé ou na diagonal, ganhou. Se ela passa pela estrela, vale o dobro.</li>
    <li><b>Tem mais gente na mesa.</b> São jogadores do computador, com as mesmas bolas e as mesmas chances. Quem fecha a primeira linha antes deles leva um prêmio a mais.</li>
    <li><b>Bola dourada é presente.</b> Com três delas sai o foguete: mais 5 bolas, com prêmio em dobro.</li>
    <li><b>Três linhas na mesma cartela</b> abrem um baú. Cinco linhas levam o jackpot.</li>
    <li><b>Faltou um número?</b> No fim dá pra comprar mais 3 bolas. O preço sobe quando você está perto de um prêmio grande.</li>
  </ol><button class="botao verde largo" data-fechar>Entendi</button>`);
}
