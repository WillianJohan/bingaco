import { Rodada, BOLAS, novaCartela, acasoSeguro, ESPECIAIS, MIOLO, CANTOS, CENTRO, PREMIO, PRECO_PODER, DESCONTO_COMBO, JACKPOT_INICIAL, JACKPOT_CRESCE, LINHAS_JACKPOT, LOTE_EXTRA, CARGAS, faltaPraLinha, letra } from '../nucleo/regras.js';
import { SALAS, APOSTAS, NOME_PODER, GENTE } from '../nucleo/economia.js';
import { cena, icone, selo, rosto, globo } from './arte.js';
import { tocar, falar } from './som.js';
import { estouro, moedas, voar, tremer, pular, vibrar, revelar, recolher, carimbar, riscar, chuva, distribuir, naCamada, contador } from './efeitos.js';
import { $, $$, est, salvar, num, curto, calmo, aviso, dialogo, barraTopo, atualizarTopo, festa, espera, ganharXp, missao, ajudaSemFichas } from './comum.js';

const RITMO = [1300, 650, 380]; // respiro depois de cada bola
const DEMORA = [1, 0.6, 0]; // quanto dura a cena da bola: globo, bola gigante e voo
const VELOCIDADE = ['Calmo', 'Normal', 'Rápido'];
const PODERES = ['coringa', 'padrao', 'foguete'];
const EXPLICA = {
  coringa: 'Você escolhe um número que já começa marcado.',
  padrao: 'As quatro casas em volta do centro também dão prêmio.',
  foguete: 'O foguete começa com uma das três cargas.',
};
let v = null; // a visita atual à sala; trocar de tela joga fora e o laço da rodada percebe

export function sairSala() {
  if (!v) return;
  const eu = v;
  v = null;
  eu.olho.disconnect();
  $('.revela')?.remove();
  eu.soltar?.();
  if (eu.rodada && eu.fase !== 'antes') {
    eu.rodada.encerrar();
    const g = acertar(eu);
    aviso(g ? `A rodada terminou sem você: <b>+${num(g)} fichas</b>` : 'A rodada terminou sem prêmio.');
  }
}

export function abrirSala(app, id) {
  const sala = SALAS.find((s) => s.id === id);
  if (!sala || est.nivel < sala.nivel) { history.replaceState(null, '', '#'); return false; }
  const max = APOSTAS.filter((a) => a.nivel <= est.nivel).at(-1).valor;
  est.prefs.aposta = Math.min(est.prefs.aposta, max);
  est.prefs.cartelas = Math.min(est.prefs.cartelas, maxCartelas());
  est.sala = id;
  v = { sala, fase: 'antes', rodada: null, usar: new Set(), combo: false, coringa: 0, pausa: false, cartelas: [], ganhoVisto: 0, conta: {}, gente: [] };
  while (v.gente.length < 4) chamarAlguem(v.gente.length);
  document.body.dataset.sala = id;
  app.innerHTML = `<div class="sala"><div class="cenario">${cena(id)}<div class="ar">${Array.from({ length: 9 }, (_, i) => `<i style="--i:${i}">${selo[id]}</i>`).join('')}</div></div>
    ${barraTopo(`<button class="redondo" data-voltar aria-label="Voltar ao salão">${icone.voltar}</button><h1>${sala.nome}</h1>
      <div class="jackpot"><small>Jackpot</small><b data-pote></b></div>`)}
    <aside class="lado premios"></aside>
    <section class="esteira" aria-label="Sorteio">
      <div class="bolona" data-bolona></div>
      <div class="fala"><p data-guia aria-live="polite"></p><div class="ultimas" data-ultimas></div></div>
      <div class="tanque" data-tanque title="Três bolas douradas disparam o foguete"><div>${icone.foguete}<span>${'<i></i>'.repeat(CARGAS)}</span></div><small data-faltam></small></div>
    </section>
    <section class="rivais" aria-label="Jogadores do computador"></section>
    <section class="mesa" aria-label="Suas cartelas"></section>
    <aside class="lado quadro"></aside>
    <footer class="painel"></footer></div>`;
  $('[data-voltar]').onclick = () => { location.hash = ''; };
  v.olho = new ResizeObserver(medir);
  v.olho.observe($('.mesa'));
  document.fonts?.ready.then(medir);
  trocarCartelas();
  atualizarTopo(true);
  pintarTudo();
  $('.sala').classList.add('entrando');
  setTimeout(() => { distribuir($$('.cartela')); tocar('carta'); }, 500);
  guia('Escolha e aperte <b>Jogar</b>!');
  ajudaSemFichas();
  return true;
}
addEventListener('prefs', () => { if (v) { if (est.prefs.auto && v.pendentes?.size) v.soltar?.(); pintarPainel(); } });

const maxCartelas = () => (innerWidth * innerHeight < 225000 ? 2 : 3); // em tela muito pequena, três ficariam ilegíveis
const aposta = () => v.apostaRodada || est.prefs.aposta;
const qtd = () => est.prefs.cartelas;
const pote = () => est.potes[v.sala.id] || JACKPOT_INICIAL;
const base = () => est.prefs.aposta * qtd();
const precoPoder = (p) => Math.ceil(PRECO_PODER[p] * base());
const precoCombo = () => Math.ceil(PODERES.reduce((s, p) => s + PRECO_PODER[p], 0) * DESCONTO_COMBO * base());
const ligado = (p) => v.combo || v.usar.has(p);
const custoPoderes = () => (v.combo ? precoCombo() : [...v.usar].reduce((s, p) => s + (est.poderes[p] ? 0 : precoPoder(p)), 0));
const umDe = (...l) => l[Math.floor(Math.random() * l.length)];
const casaEl = (i, k) => $(`.cartela[data-c="${i}"] [data-k="${k}"]`);
const corSelo = () => getComputedStyle(document.body).getPropertyValue('--selo').trim();

function trocarCartelas() {
  v.cartelas = [0, 1, 2].map(() => novaCartela(acasoSeguro));
  v.coringa = 0;
  v.rodada = null;
}

/* ---------- quem está na mesa ---------- */

function chamarAlguem(no) {
  const livres = GENTE.filter((g) => !v.gente.includes(g));
  v.gente[no] = umDe(...livres);
}

function pintarRivais() {
  $('.rivais').innerHTML = v.gente.map((g, i) => `<button class="rival" data-rival="${i}"><span class="rosto">${rosto(g.f)}</span><b>${g.nome}</b><small></small></button>`).join('');
  estadoRivais();
}

function estadoRivais() {
  const r = v.rodada;
  $$('.rival').forEach((el, i) => {
    const c = r?.rivais[i];
    const n = c ? c.linhas.size : 0, f = c ? faltaPraLinha(c) : 0;
    $('small', el).textContent = !c ? 'Pronto' : n ? `${n} linha${n > 1 ? 's' : ''}` : f === 1 ? 'Falta 1!' : `Faltam ${f}`;
    el.classList.toggle('perto', !!c && !n && f === 1);
    el.classList.toggle('ganhou', n > 0);
    el.classList.toggle('lider', !!r && r.primeiro === i);
  });
}

function dizer(i, texto) {
  const el = $(`.rival[data-rival="${i}"]`);
  if (!el) return;
  $$('.balao').forEach((b) => b.remove()); // um de cada vez, para não virar bagunça
  const b = document.createElement('span');
  b.className = 'balao';
  b.textContent = texto;
  el.append(b);
  pular($('.rosto', el), 1.25);
  setTimeout(() => b.remove(), 2300);
}
const alguem = (...falas) => dizer(Math.floor(Math.random() * 4), umDe(...falas));

function verRival(i) {
  const c = v.rodada?.rivais[i], g = v.gente[i];
  dialogo(g.nome, `<div class="espiar"><span class="rosto">${rosto(g.f)}</span><p>É um jogador do computador. Joga com as mesmas bolas e as mesmas chances que você.</p></div>
    ${c ? `<div class="outra">${[...'BINGO'].map((l) => `<b>${l}</b>`).join('')}${c.numeros.map((n, k) => `<i class="${c.marcas[k] ? 'x' : ''}">${k === CENTRO ? selo[v.sala.id] : n}</i>`).join('')}</div>` : '<p class="centro">A cartela aparece quando a rodada começa.</p>'}`);
}

// A frase ao lado da bola: diz sempre o que está acontecendo ou o que fazer.
function guia(html, tipo = '') {
  const g = $('[data-guia]');
  if (!g) return;
  g.innerHTML = html;
  g.className = tipo;
  pular(g, 1.05);
}

function textoQuase(r) {
  const nums = new Set();
  r.cartelas.forEach((c, i) => r.quase(i).forEach((k) => nums.add(c.numeros[k])));
  const l = [...nums].sort((a, b) => a - b);
  if (!l.length) return '';
  if (l.length === 1) return `Falta só o <b>${l[0]}</b>!`;
  return l.length <= 3 ? `Torça: <b>${l.slice(0, -1).join(', ')} ou ${l.at(-1)}</b>!` : `<b>${l.length} números</b> dão prêmio!`;
}

/* ---------- desenho ---------- */

function pintarTudo() {
  pintarMesa();
  pintarRivais();
  pintarEsteira();
  pintarPainel();
  pintarLados();
}

function pintarMesa() {
  $('.mesa').innerHTML = v.cartelas.slice(0, qtd()).map((c, i) => `<article class="cartela" data-c="${i}" aria-label="Cartela ${i + 1}">
    <header>${[...'BINGO'].map((l) => `<b>${l}</b>`).join('')}</header>
    <div class="grade">${c.numeros.map((n, k) => (k === CENTRO
    ? `<span class="casa livre marcada" data-k="${k}">${selo[v.sala.id]}</span>`
    : `<button class="casa${k === c.estrela ? ' estrela' : ''}" data-k="${k}" aria-label="${letra(n)} ${n}"><b>${n}</b>${selo[v.sala.id]}</button>`)).join('')}</div>
    <div class="soltos"></div></article>`).join('');
  $$('.cartela').forEach((el) => {
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button.casa');
      if (b) tocarCasa(+el.dataset.c, +b.dataset.k);
    });
  });
  medir();
  pintarMarcas();
}

// Escolhe em quantas colunas as cartelas ficam maiores.
function medir() {
  const m = $('.mesa');
  if (!m || !v) return;
  const n = qtd(), folga = 11;
  const larguras = [];
  let melhor = 0, col = 1;
  for (let c = 1; c <= n; c++) {
    const l = Math.ceil(n / c);
    const w = Math.min((m.clientWidth - 8) / c, (m.clientHeight - folga * (l + 1)) / l / 1.2);
    larguras[c] = w;
    if (w > melhor + 0.5) { melhor = w; col = c; }
  }
  // só muda o arranjo se valer a pena, para as cartelas não pularem de lugar quando o painel troca de altura
  const antes = v.arranjo;
  if (antes?.n === n && larguras[antes.col] > melhor * 0.92) { col = antes.col; melhor = larguras[col]; }
  v.arranjo = { n, col };
  m.style.setProperty('--w', `${Math.max(60, Math.floor(Math.min(melhor, 460)))}px`);
  m.style.setProperty('--col', col);
  m.dataset.col = col;
}

function pintarMarcas() {
  const r = v.rodada;
  $$('.cartela').forEach((el, i) => {
    const c = r?.cartelas[i];
    const quase = r && v.fase !== 'antes' ? r.quase(i) : new Set();
    const pagas = new Set((c?.casasPagas || []).flat());
    const nums = v.cartelas[i].numeros;
    $$('.casa', el).forEach((b, k) => {
      if (k === CENTRO) return b.classList.toggle('paga', pagas.has(k));
      const falta = v.pendentes?.has(`${i}-${k}`);
      b.classList.toggle('marcada', !!c?.marcas[k] && !falta);
      b.classList.toggle('espera', !!falta && !est.prefs.auto);
      b.classList.toggle('nova', !!v.novas?.has(`${i}-${k}`) && !falta);
      b.classList.toggle('paga', pagas.has(k) && !falta);
      b.classList.toggle('quase', quase.has(k));
      b.classList.toggle('coringa', !!v.coringa && nums[k] === v.coringa);
    });
    el.classList.toggle('escolher', v.fase === 'antes' && ligado('coringa') && !v.coringa);
  });
}

const cor = (n) => letra(n).toLowerCase();
const bolaHtml = (n, presente) => `<span class="bola ${cor(n)}${presente ? ' dourada' : ''}"><small>${letra(n)}</small><b>${n}</b></span>`;

function pintarEsteira() {
  const r = v.rodada;
  const s = r?.sorteadas || [];
  const ult = s.at(-1);
  $('[data-bolona]').innerHTML = ult ? bolaHtml(ult, r.presentes.has(ult)) : `<span class="globo">${globo}</span>`;
  $('[data-ultimas]').innerHTML = s.slice(-7, -1).reverse().map((n) => bolaHtml(n, r.presentes.has(n))).join('');
  const f = r ? r.faltam : BOLAS;
  $('[data-faltam]').textContent = `${f} bola${f === 1 ? '' : 's'}`;
  const cargas = r ? Math.min(CARGAS, r.cargas) : ligado('foguete') ? 1 : 0;
  $$('[data-tanque] i').forEach((e, i) => e.classList.toggle('cheio', i < cargas));
  $('.sala').classList.toggle('turbo', !!r && r.foguete > 0);
  $('[data-pote]').textContent = curto((r && v.fase !== 'antes' ? r.jackpot : pote()) * aposta());
  $$('.quadro i').forEach((e) => {
    const n = +e.dataset.n;
    e.className = s.includes(n) || (r && n === r.coringa) ? `saiu ${cor(n)}` : '';
  });
}

const mini = (casas) => `<i class="mini">${Array.from({ length: 25 }, (_, k) => `<u class="${casas.includes(k) ? 'x' : k === CENTRO ? 'c' : ''}"></u>`).join('')}</i>`;
function htmlPremios() {
  const e = ESPECIAIS[v.sala.id], a = aposta();
  const l = (casas, nome, mult, nota = '') => `<li>${casas ? mini(casas) : ''}<span>${nome}${nota ? `<small>${nota}</small>` : ''}</span><b>${typeof mult === 'number' ? num(mult * a) : mult}</b></li>`;
  return `<h3>Prêmios</h3><ul class="tabela">
    ${l([10, 11, 12, 13, 14], '1ª linha', PREMIO.linha[0], 'Pela estrela, em dobro')}
    ${l(null, 'Primeira da mesa', `+${num(PREMIO.primeiro * a)}`, 'Linha antes dos outros')}
    ${l([5, 6, 7, 8, 9, 15, 16, 17, 18, 19], '2ª linha', PREMIO.linha[1])}
    ${l([0, 1, 2, 3, 4, 10, 11, 12, 13, 14, 20, 21, 22, 23, 24], '3ª linha', PREMIO.linha[2], 'E mais um baú')}
    ${l(CANTOS, 'Quatro cantos', PREMIO.cantos)}
    ${l(e.casas.concat(CENTRO), e.nome, PREMIO.especial, 'Prêmio especial da sala')}
    ${l(MIOLO, 'Miolo', PREMIO.miolo, 'Só com Padrão bônus')}
    ${l(null, `${LINHAS_JACKPOT} linhas`, 'Jackpot', 'Na mesma cartela')}</ul>`;
}
const htmlQuadro = () => `<h3>Números</h3><div class="numeros">${[...'BINGO'].map((l, c) => `<b class="${l.toLowerCase()}">${l}</b>${Array.from({ length: 15 }, (_, i) => `<i data-n="${c * 15 + i + 1}">${c * 15 + i + 1}</i>`).join('')}`).join('')}</div>`;
function pintarLados() {
  $('.premios').innerHTML = htmlPremios();
  $('.lado.quadro').innerHTML = htmlQuadro();
  pintarEsteira();
}

const atalho = (a, ic, nome, extra = '') => `<button class="atalho ${extra}" data-a="${a}">${ic}<b>${nome}</b></button>`;
function pintarPainel() {
  const p = $('.painel');
  if (!p) return;
  if ($('.sala').dataset.fase !== v.fase && !calmo) p.animate([{ transform: 'translateY(60%)' }, { transform: 'translateY(-4%)', offset: 0.7 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
  $('.sala').dataset.fase = v.fase;
  p.className = `painel ${v.fase === 'girando' ? 'jogo' : v.fase === 'extra' ? 'compra' : ''}`;
  if (v.fase === 'antes') {
    const ops = APOSTAS.filter((a) => a.nivel <= est.nivel).map((a) => a.valor);
    const i = ops.indexOf(est.prefs.aposta);
    const escolher = ligado('coringa') && !v.coringa;
    const usando = v.combo ? 3 : v.usar.size;
    p.innerHTML = `<div class="ajuste"><small>Cartelas</small><button data-a="q-" ${qtd() < 2 ? 'disabled' : ''} aria-label="Menos cartelas">${icone.menos}</button><b>${qtd()}</b><button data-a="q+" ${qtd() >= maxCartelas() ? 'disabled' : ''} aria-label="Mais cartelas">${icone.mais}</button></div>
      <div class="ajuste"><small>Aposta</small><button data-a="a-" ${i < 1 ? 'disabled' : ''} aria-label="Diminuir aposta">${icone.menos}</button><b>${num(est.prefs.aposta)}</b><button data-a="a+" ${i >= ops.length - 1 ? 'disabled' : ''} aria-label="Aumentar aposta">${icone.mais}</button></div>
      <div class="atalhos">${atalho('premios', icone.premios, 'Prêmios')}${atalho('trocar', icone.trocar, 'Trocar')}<button class="atalho${usando ? ' ligado' : ''}" data-a="poderes">${icone.coringa}<b>Poderes</b>${usando ? `<em>${usando}</em>` : ''}</button></div>
      <button class="botao verde jogar${escolher ? ' espera' : ' brilha'}" data-a="jogar">${escolher ? '<b>Toque num número</b><small>ele já começa marcado</small>' : `<b>Jogar</b><small>${num(base() + custoPoderes())} fichas</small>`}</button>`;
  } else if (v.fase === 'extra') {
    p.innerHTML = `<div class="oferta"><b>Quer mais ${LOTE_EXTRA} bolas?</b><small>Você já ganhou ${num(v.rodada.ganho * aposta())} fichas nesta rodada.</small></div>
      <button class="botao claro" data-a="encerrar"><b>Não, parar</b></button>
      <button class="botao verde jogar" data-a="extra"><b>Quero!</b><small>${num(v.preco)} fichas</small></button>`;
  } else {
    p.innerHTML = `<div class="ganhando"><small>Você ganhou</small><b data-ganho>${num(v.ganhoVisto)}</b></div>
      <div class="ritmo" role="group" aria-label="Velocidade">${VELOCIDADE.map((n, i) => `<button data-a="r${i + 1}" aria-pressed="${est.prefs.ritmo === i + 1}">${n}</button>`).join('')}</div>
      <div class="atalhos">${atalho('premios', icone.premios, 'Prêmios')}${atalho('numeros', icone.numeros, 'Números')}${v.pausa ? atalho('pausa', icone.toca, 'Seguir', 'pausa') : atalho('pausa', icone.pausa, 'Pausar', 'pausa')}</div>`;
  }
  medir(); // o painel mudou de altura: acerta a cartela já neste quadro
}

function abrirPoderes() {
  const linha = (k, ic, nome, texto, on, custo) => `<li class="${on ? 'on' : ''}">${ic}<span><b>${nome}</b><small>${texto}</small></span><button class="botao ${on ? 'claro' : 'verde'}" data-poder="${k}" aria-pressed="${on}">${on ? 'Tirar' : `Usar<small>${custo}</small>`}</button></li>`;
  const html = () => PODERES.map((k) => linha(k, icone[k], NOME_PODER[k], EXPLICA[k], ligado(k), est.poderes[k] ? `tem ${est.poderes[k]}` : `${num(precoPoder(k))} fichas`)).join('')
    + linha('combo', icone.combo, 'Os três juntos', 'Com desconto, sem gastar os seus.', v.combo, `${num(precoCombo())} fichas`);
  const d = dialogo('Poderes', `<p>Valem só para a próxima rodada.</p><ul class="escolhas">${html()}</ul><button class="botao claro largo" data-fechar>Pronto</button>`);
  d.addEventListener('click', (e) => {
    const b = e.target.closest('[data-poder]');
    if (!b) return;
    poder(b.dataset.poder);
    $('.escolhas', d).innerHTML = html();
    if (ligado('coringa') && !v.coringa && ['coringa', 'combo'].includes(b.dataset.poder)) d.close();
  });
}

/* ---------- toques ---------- */

document.addEventListener('click', (e) => {
  if (!v) return;
  const o = e.target.closest('.rival');
  if (o) return verRival(+o.dataset.rival);
  const a = e.target.closest('.painel button')?.dataset.a;
  if (!a) return;
  if (a === 'jogar') return jogar();
  if (a === 'poderes') return abrirPoderes();
  if (a === 'premios') return dialogo('Prêmios', `<div class="lado-solto">${htmlPremios()}</div>`);
  if (a === 'numeros') { dialogo('Números', `<div class="lado-solto quadro">${htmlQuadro()}</div>`); return pintarEsteira(); }
  if (a === 'pausa') {
    v.pausa = !v.pausa;
    if (!v.pausa) v.seguir?.();
    guia(v.pausa ? 'Jogo <b>parado</b>. Aperte Seguir.' : 'Seguindo!');
    return pintarPainel();
  }
  if (a[0] === 'r') { est.prefs.ritmo = +a[1]; salvar(); return pintarPainel(); }
  if (a === 'extra' || a === 'encerrar') return v.decidir?.(a === 'extra');
  if (v.fase !== 'antes') return;
  if (a === 'trocar') { trocarCartelas(); guia('Cartelas <b>novas</b>!'); }
  if (a === 'q+' || a === 'q-') {
    est.prefs.cartelas += a === 'q+' ? 1 : -1;
    v.rodada = null;
    if (v.coringa && !v.cartelas.slice(0, qtd()).some((c) => c.numeros.includes(v.coringa))) v.coringa = 0;
    guia(`Você joga com <b>${qtd()} cartela${qtd() > 1 ? 's' : ''}</b>.`);
  }
  if (a === 'a+' || a === 'a-') {
    const ops = APOSTAS.map((x) => x.valor);
    est.prefs.aposta = ops[ops.indexOf(est.prefs.aposta) + (a === 'a+' ? 1 : -1)];
    guia(`<b>${num(est.prefs.aposta)}</b> fichas por cartela.`);
  }
  salvar();
  pintarTudo();
  if (a === 'trocar') distribuir($$('.cartela'));
  if (a === 'q+') distribuir($$('.cartela').slice(-1));
  if (a === 'trocar' || a === 'q+') tocar('carta');
});

function poder(p) {
  if (v.fase !== 'antes') return;
  if (p === 'combo') { v.combo = !v.combo; v.usar.clear(); } else if (v.combo) {
    v.combo = false;
    PODERES.forEach((x) => x !== p && v.usar.add(x));
  } else if (!v.usar.delete(p)) v.usar.add(p);
  if (!ligado('coringa')) v.coringa = 0;
  v.rodada = null;
  if (ligado('coringa') && !v.coringa) guia('<b>Toque no número</b> que já vai começar marcado.', 'boa');
  else guia('Tudo certo. Aperte <b>Jogar</b>!');
  pintarMarcas();
  estadoRivais();
  pintarEsteira();
  pintarPainel();
}

function tocarCasa(i, k) {
  const casa = casaEl(i, k);
  if (v.fase === 'antes') {
    if (!ligado('coringa')) return pular(casa, 1.08);
    v.coringa = v.cartelas[i].numeros[k];
    tocar('marca');
    pintarMarcas();
    estouro(casa, corSelo());
    guia(`O <b>${v.coringa}</b> já começa marcado. Aperte Jogar!`);
    return pintarPainel();
  }
  if (!v.pendentes?.has(`${i}-${k}`) || est.prefs.auto) return tremer(casa, 3);
  v.pendentes.delete(`${i}-${k}`);
  casa.classList.remove('alvo');
  missao('marcas');
  pintarMarcas();
  bater([casa]);
  if (!v.pendentes.size) v.soltar?.();
}

/* ---------- rodada ---------- */

async function jogar() {
  if (v.fase !== 'antes') return;
  if (ligado('coringa') && !v.coringa) {
    tremer($('.mesa'));
    return guia('<b>Toque num número</b> da sua cartela.', 'boa');
  }
  const total = base() + custoPoderes();
  if (est.fichas < total) {
    tocar('nada');
    tremer($('.jogar'));
    ajudaSemFichas();
    return aviso('Faltam fichas pra essa rodada. Baixe a aposta ou pegue um bônus no salão.', 4500);
  }
  const eu = v;
  const usados = Object.fromEntries(PODERES.map((p) => [p, ligado(p)]));
  if (!eu.combo) for (const p of eu.usar) if (est.poderes[p]) est.poderes[p]--;
  est.fichas -= total;
  est.emJogo = total;
  eu.custo = total;
  eu.apostaRodada = est.prefs.aposta;
  eu.fase = 'girando';
  eu.pausa = false;
  eu.ganhoVisto = 0;
  eu.conta = {};
  eu.novas = null;
  estouro($('.jogar'), '#7dffb0', 30);
  eu.rodada = new Rodada({ cartelas: eu.cartelas.slice(0, qtd()), sala: eu.sala.id, jackpot: pote() + JACKPOT_CRESCE * qtd(), poderes: usados, coringa: usados.coringa ? eu.coringa : 0, rivais: eu.gente.map(() => novaCartela(acasoSeguro)) });
  eu.rodada.cartelas.forEach((c) => { c.casasPagas = []; });
  salvar();
  missao('rodadas');
  if (qtd() > 1) missao('trio');
  atualizarTopo();
  pintarTudo();
  guia('Valendo! <b>Boa sorte!</b>');
  if (est.prefs.voz) falar('Boa sorte!'); // o iPhone só libera a voz se a primeira fala nascer de um toque
  alguem('Boa sorte!', 'Hoje eu ganho!', 'Vamos lá!', 'Capricha!');
  await espera(est.prefs.ritmo === 3 ? 350 : 1100);

  for (;;) {
    while (v === eu && !eu.rodada.acabou) await umaBola(eu);
    if (v !== eu) return;
    if (!eu.rodada.podeExtra) break;
    eu.preco = Math.ceil(eu.rodada.precoExtra() * eu.apostaRodada);
    if (est.fichas < eu.preco) break;
    eu.fase = 'extra';
    guia(textoQuase(eu.rodada) || 'As bolas <b>acabaram</b>.', 'quase');
    pintarPainel();
    const quer = await new Promise((r) => { eu.decidir = r; eu.soltar = () => r(false); });
    eu.decidir = eu.soltar = null;
    if (v !== eu) return;
    if (!quer || est.fichas < eu.preco) break;
    est.fichas -= eu.preco;
    est.emJogo += eu.preco;
    eu.custo += eu.preco;
    eu.rodada.comprarExtra();
    eu.fase = 'girando';
    salvar();
    atualizarTopo();
    pintarPainel();
    pintarEsteira();
  }
  eu.novas = null;
  const { custo, conta } = eu, primeiro = eu.rodada.primeiro;
  const ganho = acertar(eu);
  eu.usar.clear();
  eu.combo = false;
  eu.coringa = 0;
  eu.apostaRodada = 0;
  pintarMarcas();
  pintarPainel();
  pintarLados();
  guia(ganho ? `Você ganhou <b>${num(ganho)}</b>!` : 'Não foi dessa vez.');
  if (ganho >= custo * 4) {
    festa(120);
    chuva(90);
    await cartaz('Que rodada!', `+${num(ganho)}`, 'jackpot', 1500);
  } else {
    tocar(ganho ? 'moeda' : 'nada');
    await espera(700); // deixa ver a cartela antes do resumo
  }
  if (v !== eu) return;
  ajudaSemFichas();
  resumo(eu, ganho, custo, conta, primeiro);
}

function resumo(eu, ganho, custo, conta, primeiro) {
  const nomes = { linha: 'Linhas', primeiro: 'Primeira da mesa', cantos: 'Quatro cantos', miolo: 'Miolo', especial: ESPECIAIS[eu.sala.id].nome, presente: 'Bolas douradas', bau: 'Baú', jackpot: 'Jackpot' };
  const itens = Object.keys(nomes).filter((k) => conta[k]).map((k) => `<li><span>${nomes[k]}</span><b>${num(conta[k])}</b></li>`).join('');
  const quem = primeiro === 'voce' ? '<b>Você</b> fez a primeira linha da mesa!' : primeiro === null ? 'Ninguém fechou linha nesta rodada.' : `<b>${eu.gente[primeiro].nome}</b> fez a primeira linha da mesa.`;
  const d = dialogo(ganho >= custo ? 'Você ganhou!' : ganho ? 'Fim da rodada' : 'Não foi dessa vez', `${ganho ? `<p class="premio">${icone.ficha}<b>${num(ganho)}</b></p><ul class="recibo">${itens}</ul>` : ''}
    <p class="centro">Você apostou ${num(custo)} fichas.</p>
    <p class="centro">${quem}</p>
    <button class="botao verde largo brilha" data-de-novo autofocus>Jogar de novo</button><button class="botao claro largo" data-fechar>Mudar cartelas ou aposta</button>`, { classe: 'resumo' });
  if (ganho) { moedas($('.premio', d), 10); contador($('.premio b', d), ganho); }
  if (ganho >= custo) { festa(90); chuva(50); }
  let deNovo = false;
  $('[data-de-novo]', d).onclick = () => { deNovo = true; d.close(); };
  d.addEventListener('close', () => {
    if (v !== eu) return;
    if (Math.random() < 0.35) { // de vez em quando alguém levanta e outra pessoa senta
      const i = Math.floor(Math.random() * 4);
      chamarAlguem(i);
      pintarRivais();
      if (!deNovo) dizer(i, umDe('Cheguei!', 'Oi, gente!', 'Tem lugar?'));
    }
    if (deNovo) jogar();
    else guia('Escolha e aperte <b>Jogar</b>!');
  });
}

function acertar(eu) {
  const r = eu.rodada;
  const ganho = Math.round(r.ganho * eu.apostaRodada);
  est.fichas += ganho;
  est.emJogo = 0;
  est.potes[eu.sala.id] = Math.round(r.jackpot * 100) / 100;
  est.recorde = Math.max(est.recorde, ganho);
  eu.fase = 'antes';
  ganharXp(10 * r.cartelas.length + 5 * r.cartelas.reduce((s, c) => s + c.linhas.size, 0));
  salvar();
  atualizarTopo();
  return ganho;
}

// Som, tremida e tinta no instante em que o carimbo encosta.
function bater(casas) {
  casas.forEach((c) => carimbar(c, corSelo()));
  setTimeout(() => { tocar('marca'); vibrar(25); }, 190);
}

// Apaga tudo menos as casas que importam agora.
function focar(casas) {
  $$('.casa.alvo').forEach((c) => c.classList.remove('alvo'));
  casas.forEach((c) => c.classList.add('alvo'));
  $('.mesa')?.classList.toggle('foco', casas.length > 0);
}

async function umaBola(eu) {
  if (eu.pausa) await new Promise((r) => { eu.seguir = eu.soltar = r; });
  eu.seguir = eu.soltar = null;
  if (v !== eu) return;
  const r = eu.rodada;
  const passo = RITMO[est.prefs.ritmo - 1], k1 = DEMORA[est.prefs.ritmo - 1];
  const antes = textoQuase(r);
  if (k1) {
    $('[data-bolona]').innerHTML = `<span class="globo girando">${globo}</span>`;
    tocar('globo');
    await espera(560 * k1);
    if (v !== eu) return;
  }
  const t = r.tirar();
  const minhas = [];
  r.cartelas.forEach((c, i) => { const k = c.numeros.indexOf(t.bola); if (k >= 0) minhas.push([i, k]); });
  const ids = minhas.map(([i, k]) => `${i}-${k}`);
  const casas = minhas.map(([i, k]) => casaEl(i, k));
  eu.pendentes = new Set(ids);
  eu.novas = new Set(ids);
  pintarMarcas();
  pintarEsteira();
  tocar('bola');
  if (est.prefs.voz && k1) falar(`${letra(t.bola)}, ${t.bola}`);
  const slot = $('[data-bolona]');
  const nome = `<b>${letra(t.bola)} ${t.bola}</b>`;
  guia(`Saiu ${nome}!`);
  let bola = $('.bola', slot);
  if (k1) {
    bola = revelar(bolaHtml(t.bola, t.presente), slot, $('.mesa'));
    if (t.presente) estouro(slot, '#ffcb3d', 18);
    await espera(1050 * k1);
    if (v !== eu) return;
  } else bola.classList.add('entra');

  if (!casas.length) {
    if (k1) { tocar('nao'); recolher(slot); }
    guia(`Saiu ${nome}. Esse você não tem.`);
  } else if (!est.prefs.auto) {
    recolher(slot);
    guia(`Saiu ${nome}. <b>Toque nele!</b>`, 'boa');
    focar(casas);
    await new Promise((ok) => { eu.soltar = ok; });
    eu.soltar = null;
    if (v !== eu) return;
    if ($('.casa.alvo')) { eu.pendentes.clear(); pintarMarcas(); bater($$('.casa.alvo')); } // ligou o "marcar sozinho" no meio
    await espera(420);
    if (v !== eu) return;
    focar([]);
  } else {
    guia(`Saiu ${nome}. <b>Você tem!</b>`, 'boa');
    if (k1) {
      focar(casas);
      tocar('voo');
      const voos = casas.map((c) => voar(bola, c));
      $('.revela')?.remove();
      await Promise.all(voos);
      if (v !== eu) return;
    }
    eu.pendentes.clear();
    pintarMarcas();
    bater(casas);
    if (k1) {
      await espera(800 * k1);
      if (v !== eu) return;
      focar([]);
    }
  }
  eu.pendentes.clear();
  for (const e of t.eventos) if (e.casas) r.cartelas[e.cartela].casasPagas.push(e.casas);
  pintarMarcas();
  estadoRivais();
  for (const e of t.eventos) {
    await contar(eu, e, t.turbo);
    if (v !== eu) return;
  }
  const quase = textoQuase(r);
  if (k1 && quase && !r.acabou) {
    await espera(passo * 0.35);
    if (v !== eu) return;
    guia(quase, 'quase');
    if (quase !== antes) tocar('tambor');
    await espera(passo * 0.65);
  } else await espera(passo * 0.6);
}

const NOME = { linha: (e) => (e.ordem === 1 ? 'Linha!' : `${e.ordem}ª linha!`), cantos: () => 'Quatro cantos!', miolo: () => 'Miolo!', especial: () => `${ESPECIAIS[v.sala.id].nome}!`, presente: () => 'Presente!', primeiro: () => 'Primeira da mesa!' };

async function contar(eu, e, turbo) {
  const ritmo = est.prefs.ritmo;
  if (e.tipo === 'rival') {
    if (!e.primeiro && e.ordem > 1) return;
    dizer(e.quem, e.primeiro ? 'Bingo! Cheguei antes!' : umDe('Fiz uma linha!', 'Bingo!', 'Agora foi!'));
    tocar('rival');
    if (!e.primeiro) return;
    guia(`<b>${eu.gente[e.quem].nome}</b> fez a primeira linha.`);
    return espera([900, 500, 80][ritmo - 1]);
  }
  const valor = e.valor * eu.apostaRodada;
  somarGanho(eu, e.tipo, valor);
  if (['cantos', 'presente', 'foguete'].includes(e.tipo)) missao(e.tipo);
  if (e.tipo === 'linha') missao('linhas');
  if (e.tipo === 'foguete') return cartaz('Foguete!', 'Mais 5 bolas, prêmio em dobro', 'foguete', 1700, icone.foguete);
  if (e.tipo === 'jackpot') {
    festa(200);
    chuva(160);
    tremer($('.sala'), 12);
    vibrar([80, 60, 80, 60, 200]);
    return cartaz('JACKPOT!', `+${num(valor)}`, 'jackpot', 2800);
  }
  if (e.tipo === 'especial') { festa(110); chuva(60); return cartaz(NOME.especial(), `+${num(valor)}`, 'especial', 1800, selo[v.sala.id]); }
  if (e.tipo === 'triplo') return bau(eu);
  const el = $(`.cartela[data-c="${e.cartela}"]`);
  if (e.casas && el) {
    vibrar([30, 40, 60]);
    if (e.tipo === 'linha') riscar(el, e.casas);
    else e.casas.forEach((k, i) => setTimeout(() => { const c = $$('.casa', el)[k]; pular(c, 1.45); estouro(c, '#ffcb3d', 14); }, i * 110));
    guia(`${NOME[e.tipo](e)} <b>+${num(valor)} fichas</b>`, 'boa');
    if (est.prefs.voz && ritmo < 3) falar('Bingo!', true);
    if (Math.random() < 0.6) setTimeout(() => v === eu && alguem('Parabéns!', 'Que sorte!', 'Muito bem!', 'Assim não vale!'), 500);
  }
  if (e.tipo === 'linha' && ritmo < 3) {
    tocar('linha');
    await espera(900);
    if (v !== eu) return;
    festa(110);
    chuva(e.estrela || e.ordem > 1 ? 60 : 30);
    const vezes = e.estrela || turbo ? ' em dobro' : '';
    return cartaz([...'BINGO!'].map((l, i) => `<i class="bola ${'binggo'[i]}" style="--i:${i}">${l}</i>`).join(''), `${e.ordem === 1 ? 'Linha' : `${e.ordem}ª linha`}${vezes} <em>+${num(valor)}</em>`, 'bingo', [2100, 1500][ritmo - 1]);
  }
  if (e.tipo === 'presente') { estouro($('[data-bolona]'), '#ffcb3d', 26); moedas($('[data-bolona]'), 4); }
  tocar(e.tipo === 'presente' ? 'presente' : 'linha');
  const onde = e.tipo === 'presente' ? $('.esteira') : $('.soltos', el);
  const s = document.createElement('span');
  s.className = 'solto';
  s.innerHTML = `${NOME[e.tipo](e)} <b>+${num(valor)}</b>${e.estrela || (turbo && e.casas) ? '<small>em dobro</small>' : ''}`;
  $$('.solto', onde).forEach((x) => x.remove());
  onde.append(s);
  setTimeout(() => s.remove(), 1900);
  await espera([1100, 650, 160][ritmo - 1]);
}

function somarGanho(eu, tipo, valor) {
  eu.conta[tipo] = (eu.conta[tipo] || 0) + valor;
  eu.ganhoVisto += valor;
  const g = $('[data-ganho]');
  if (!g || !valor) return;
  g.textContent = num(eu.ganhoVisto);
  pular(g, 1.35);
}

async function cartaz(titulo, texto, som, tempo, arte = '') {
  tocar(som);
  const d = document.createElement('div');
  d.className = 'cartaz';
  d.innerHTML = `<div>${arte}<b>${titulo}</b><span>${texto}</span></div>`;
  naCamada(d);
  await espera(tempo);
  d.classList.add('sai');
  setTimeout(() => d.remove(), 260);
}

async function bau(eu) {
  tocar('bau');
  const d = dialogo('Três linhas!', `<p class="centro">Você ganhou um baú. <b>Toque em um deles.</b></p><div class="baus">${PREMIO.bau.map((_, i) => `<button data-b="${i}" aria-label="Baú ${i + 1}">${icone.bau}<b></b></button>`).join('')}</div>`, { fechavel: false, classe: 'triplo' });
  const i = await new Promise((ok) => {
    eu.soltar = () => ok(-1);
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (b) ok(+b.dataset.b); });
  });
  eu.soltar = null;
  if (v !== eu) return d.close();
  const ganhou = eu.rodada.abrirBau();
  const resto = PREMIO.bau.slice();
  resto.splice(resto.indexOf(ganhou), 1);
  resto.sort(() => Math.random() - 0.5);
  $$('[data-b]', d).forEach((b, k) => {
    b.disabled = true;
    b.classList.add(k === i ? 'meu' : 'outro');
    $('b', b).textContent = num((k === i ? ganhou : resto.pop()) * eu.apostaRodada);
  });
  somarGanho(eu, 'bau', ganhou * eu.apostaRodada);
  $('.centro', d).innerHTML = `O baú tinha <b>${num(ganhou * eu.apostaRodada)} fichas</b>!`;
  tocar('especial');
  festa(80);
  chuva(40);
  estouro($('.meu', d), '#ffcb3d', 30);
  moedas($('.meu', d), 8);
  await espera(2400);
  d.close();
}
