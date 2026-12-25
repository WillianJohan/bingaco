import { Rodada, BOLAS, novaCartela, acasoSeguro, ESPECIAIS, MIOLO, CANTOS, CENTRO, PREMIO, PRECO_PODER, DESCONTO_COMBO, JACKPOT_INICIAL, JACKPOT_CRESCE, LINHAS_JACKPOT, LOTE_EXTRA, CARGAS, letra } from '../nucleo/regras.js';
import { SALAS, APOSTAS, NOME_PODER } from '../nucleo/economia.js';
import { cena, icone, selo } from './arte.js';
import { tocar, falar } from './som.js';
import { $, $$, est, salvar, num, aviso, dialogo, barraTopo, atualizarTopo, festa, espera, ganharXp, missao, ajudaSemFichas } from './comum.js';

const RITMO = [1050, 560, 240];
const PODERES = ['coringa', 'padrao', 'foguete'];
let v = null; // a visita atual à sala; trocar de tela joga fora e o laço da rodada percebe

export function sairSala() {
  if (!v) return;
  const eu = v;
  v = null;
  eu.olho.disconnect();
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
  v = { sala, fase: 'antes', rodada: null, usar: new Set(), combo: false, coringa: 0, pausa: false, cartelas: [], ganhoVisto: 0 };
  document.body.dataset.sala = id;
  app.innerHTML = `<div class="sala"><div class="cenario">${cena(id)}</div>
    ${barraTopo(`<button class="redondo" data-voltar aria-label="Voltar ao salão">${icone.voltar}</button><h1>${sala.nome}</h1>`)}
    <div class="jackpot"><small>Jackpot</small><b data-pote></b></div>
    <aside class="lado premios"></aside>
    <section class="esteira" aria-label="Sorteio">
      <div class="bolona" data-bolona></div>
      <div class="ultimas" data-ultimas></div>
      <div class="conta"><b data-faltam></b><small>bolas</small></div>
      <div class="tanque" data-tanque aria-label="Cargas do foguete">${icone.foguete}<span>${'<i></i>'.repeat(CARGAS)}</span></div>
    </section>
    <section class="mesa" aria-label="Cartelas"></section>
    <aside class="lado quadro"></aside>
    <footer class="painel"></footer></div>`;
  $('[data-voltar]').onclick = () => { location.hash = ''; };
  v.olho = new ResizeObserver(medir);
  v.olho.observe($('.mesa'));
  trocarCartelas();
  atualizarTopo(true);
  pintarTudo();
  ajudaSemFichas();
  return true;
}
addEventListener('prefs', () => { if (v) { if (est.prefs.auto) v.soltar?.(); pintarPainel(); } });

const aposta = () => v.apostaRodada || est.prefs.aposta;
const qtd = () => est.prefs.cartelas;
const pote = () => est.potes[v.sala.id] || JACKPOT_INICIAL;
const base = () => est.prefs.aposta * qtd();
const precoPoder = (p) => Math.ceil(PRECO_PODER[p] * base());
const precoCombo = () => Math.ceil(PODERES.reduce((s, p) => s + PRECO_PODER[p], 0) * DESCONTO_COMBO * base());
const ligado = (p) => v.combo || v.usar.has(p);
const custoPoderes = () => (v.combo ? precoCombo() : [...v.usar].reduce((s, p) => s + (est.poderes[p] ? 0 : precoPoder(p)), 0));

function trocarCartelas() {
  v.cartelas = [0, 1, 2].map(() => novaCartela(acasoSeguro));
  v.coringa = 0;
  v.rodada = null;
}

/* ---------- desenho ---------- */

function pintarTudo() {
  pintarMesa();
  pintarEsteira();
  pintarPainel();
  pintarLados();
}

function pintarMesa() {
  const mostra = v.cartelas.slice(0, qtd());
  $('.mesa').innerHTML = mostra.map((c, i) => `<article class="cartela" data-c="${i}" aria-label="Cartela ${i + 1}">
    <header>${[...'BINGO'].map((l) => `<b>${l}</b>`).join('')}</header>
    <div class="grade">${c.numeros.map((n, k) => (k === CENTRO
    ? `<span class="casa livre marcada">${selo[v.sala.id]}</span>`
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
  const n = qtd(), folga = 8;
  const larguras = [];
  let melhor = 0, col = 1;
  for (let c = 1; c <= n; c++) {
    const l = Math.ceil(n / c);
    const w = Math.min((m.clientWidth - folga * (c + 1)) / c, (m.clientHeight - folga * (l + 1)) / l / 1.19);
    larguras[c] = w;
    if (w > melhor + 0.5) { melhor = w; col = c; }
  }
  // só muda o arranjo se valer a pena, para as cartelas não pularem de lugar quando o painel troca de altura
  const antes = v.arranjo;
  if (antes?.n === n && larguras[antes.col] > melhor * 0.85) { col = antes.col; melhor = larguras[col]; }
  v.arranjo = { n, col };
  m.style.setProperty('--w', `${Math.floor(Math.min(melhor, 460))}px`);
  m.style.setProperty('--col', col);
  m.dataset.col = col;
}

function pintarMarcas() {
  const r = v.rodada;
  $$('.cartela').forEach((el, i) => {
    const c = r?.cartelas[i];
    const quase = r && v.fase !== 'antes' ? r.quase(i) : new Set();
    const pagas = new Set();
    if (c) {
      for (const l of c.casasPagas || []) l.forEach((k) => pagas.add(k));
    }
    const nums = v.cartelas[i].numeros;
    $$('.casa', el).forEach((b, k) => {
      if (k === CENTRO) return b.classList.toggle('paga', pagas.has(k));
      const espera = v.pendentes?.has(`${i}-${k}`);
      b.classList.toggle('marcada', !!c?.marcas[k] && !espera);
      b.classList.toggle('espera', !!espera);
      b.classList.toggle('paga', pagas.has(k) && !espera);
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
  $('[data-bolona]').innerHTML = ult ? bolaHtml(ult, r.presentes.has(ult)) : '<span class="bola vazia"><b>?</b></span>';
  $('[data-ultimas]').innerHTML = s.length > 1 ? s.slice(-7, -1).reverse().map((n) => bolaHtml(n, r.presentes.has(n))).join('')
    : `<p>${v.fase === 'antes' ? 'Aperte Jogar!' : 'Boa sorte!'}</p>`;
  $('[data-faltam]').textContent = r ? r.faltam : BOLAS;
  const cargas = r ? Math.min(CARGAS, r.cargas) : ligado('foguete') ? 1 : 0;
  $$('[data-tanque] i').forEach((e, i) => e.classList.toggle('cheio', i < cargas));
  $('[data-tanque]').classList.toggle('voando', !!r && r.foguete > 0);
  $('.sala').classList.toggle('turbo', !!r && r.foguete > 0);
  $('[data-pote]').textContent = num((r && v.fase !== 'antes' ? r.jackpot : pote()) * aposta());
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
    ${l([5, 6, 7, 8, 9, 15, 16, 17, 18, 19], '2ª linha', PREMIO.linha[1])}
    ${l([0, 1, 2, 3, 4, 10, 11, 12, 13, 14, 20, 21, 22, 23, 24], 'Bingo triplo', PREMIO.linha[2], 'E mais um baú')}
    ${l(CANTOS, 'Quatro cantos', PREMIO.cantos)}
    ${l(e.casas.concat(CENTRO), e.nome, PREMIO.especial, 'Padrão da sala')}
    ${l(MIOLO, 'Miolo', PREMIO.miolo, 'Só com Padrão bônus')}
    ${l(null, `${LINHAS_JACKPOT} linhas`, 'Jackpot', 'Na mesma cartela')}</ul>`;
}
const htmlQuadro = () => `<h3>Números</h3><div class="numeros">${[...'BINGO'].map((l, c) => `<b class="${l.toLowerCase()}">${l}</b>${Array.from({ length: 15 }, (_, i) => `<i data-n="${c * 15 + i + 1}">${c * 15 + i + 1}</i>`).join('')}`).join('')}</div>`;
function pintarLados() {
  $('.premios').innerHTML = htmlPremios();
  $('.lado.quadro').innerHTML = htmlQuadro();
  pintarEsteira();
}

function pintarPainel(res) {
  const p = $('.painel');
  if (!p) return;
  const atalhos = `<div class="atalhos"><button class="redondo" data-a="premios" aria-label="Tabela de prêmios">${icone.premios}</button><button class="redondo" data-a="numeros" aria-label="Números sorteados">${icone.numeros}</button></div>`;
  if (v.fase === 'antes') {
    const total = base() + custoPoderes();
    const ops = APOSTAS.filter((a) => a.nivel <= est.nivel).map((a) => a.valor);
    const i = ops.indexOf(est.prefs.aposta);
    const faltaCoringa = ligado('coringa') && !v.coringa;
    p.innerHTML = `<div class="poderes">${PODERES.map((k) => `<button class="poder${ligado(k) ? ' ligado' : ''}" data-poder="${k}" title="${NOME_PODER[k]}" aria-label="${NOME_PODER[k]}" aria-pressed="${ligado(k)}">${icone[k]}<b>${NOME_PODER[k].replace(' de foguete', '')}</b><small>${v.combo ? 'no combo' : est.poderes[k] ? `tem ${est.poderes[k]}` : num(precoPoder(k))}</small></button>`).join('')}
        <button class="poder${v.combo ? ' ligado' : ''}" data-poder="combo" title="Os três poderes juntos" aria-label="Combo: os três poderes" aria-pressed="${v.combo}">${icone.combo}<b>Combo</b><small>${num(precoCombo())}</small></button></div>
      <div class="ajuste"><small>Cartelas</small><button data-a="q-" ${qtd() < 2 ? 'disabled' : ''} aria-label="Menos cartelas">${icone.menos}</button><b>${qtd()}</b><button data-a="q+" ${qtd() > 2 ? 'disabled' : ''} aria-label="Mais cartelas">${icone.mais}</button></div>
      <div class="ajuste"><small>Aposta por cartela</small><button data-a="a-" ${i < 1 ? 'disabled' : ''} aria-label="Diminuir aposta">${icone.menos}</button><b>${num(est.prefs.aposta)}</b><button data-a="a+" ${i >= ops.length - 1 ? 'disabled' : ''} aria-label="Aumentar aposta">${icone.mais}</button></div>
      ${atalhos}<button class="redondo trocar" data-a="trocar" aria-label="Trocar cartelas">${icone.trocar}</button>
      <button class="botao verde jogar" data-a="jogar" ${faltaCoringa ? 'disabled' : ''}>${faltaCoringa ? '<b>Escolha uma casa</b><small>toque no número do coringa</small>' : `<b>Jogar</b><small>${num(total)} fichas</small>`}</button>
      ${res ? `<p class="resultado ${res.ganho ? 'bom' : ''}">${res.ganho ? `Você ganhou <b>${num(res.ganho)}</b>` : 'Não foi dessa vez'}</p>` : ''}`;
  } else if (v.fase === 'extra') {
    p.innerHTML = `<div class="oferta"><b>Mais ${LOTE_EXTRA} bolas?</b><small>Ganho até aqui: ${num(v.rodada.ganho * aposta())}. ${3 - v.rodada.lotes === 1 ? 'Última chance.' : `Dá pra comprar ${3 - v.rodada.lotes} vezes.`}</small></div>
      ${atalhos}<button class="botao claro" data-a="encerrar"><b>Encerrar</b></button>
      <button class="botao verde jogar" data-a="extra"><b>Comprar</b><small>${num(v.preco)} fichas</small></button>`;
  } else {
    p.innerHTML = `<div class="ganhando"><small>Ganho</small><b data-ganho>${num(v.ganhoVisto)}</b></div>${atalhos}
      <div class="ritmo" role="group" aria-label="Velocidade">${[1, 2, 3].map((n) => `<button data-a="r${n}" aria-pressed="${est.prefs.ritmo === n}">${n}x</button>`).join('')}</div>
      <button class="botao claro jogar" data-a="pausa">${v.pausa ? icone.toca : icone.pausa}<b>${v.pausa ? 'Seguir' : 'Pausar'}</b></button>`;
  }
}

/* ---------- toques ---------- */

document.addEventListener('click', (e) => {
  if (!v) return;
  const b = e.target.closest('.painel button');
  if (!b) return;
  if (b.dataset.poder) return poder(b.dataset.poder);
  const a = b.dataset.a;
  if (!a) return;
  if (a === 'jogar') return jogar();
  tocar('toque');
  if (a === 'premios') return dialogo('Prêmios', `<div class="lado-solto">${htmlPremios()}</div>`);
  if (a === 'numeros') { dialogo('Números', `<div class="lado-solto quadro">${htmlQuadro()}</div>`); return pintarEsteira(); }
  if (a === 'pausa') { v.pausa = !v.pausa; if (!v.pausa) v.seguir?.(); return pintarPainel(); }
  if (a[0] === 'r') { est.prefs.ritmo = +a[1]; salvar(); return pintarPainel(); }
  if (a === 'extra' || a === 'encerrar') return v.decidir?.(a === 'extra');
  if (v.fase !== 'antes') return;
  if (a === 'trocar') trocarCartelas();
  if (a === 'q+' || a === 'q-') {
    est.prefs.cartelas += a === 'q+' ? 1 : -1;
    v.rodada = null;
    if (v.coringa && !v.cartelas.slice(0, qtd()).some((c) => c.numeros.includes(v.coringa))) v.coringa = 0;
  }
  if (a === 'a+' || a === 'a-') {
    const ops = APOSTAS.map((x) => x.valor);
    est.prefs.aposta = ops[ops.indexOf(est.prefs.aposta) + (a === 'a+' ? 1 : -1)];
  }
  salvar();
  pintarTudo();
});

function poder(p) {
  if (v.fase !== 'antes') return;
  tocar('toque');
  if (p === 'combo') { v.combo = !v.combo; v.usar.clear(); } else if (v.combo) {
    v.combo = false;
    PODERES.forEach((x) => x !== p && v.usar.add(x));
  } else if (!v.usar.delete(p)) v.usar.add(p);
  if (!ligado('coringa')) v.coringa = 0;
  v.rodada = null;
  pintarMarcas();
  pintarEsteira();
  pintarPainel();
}

function tocarCasa(i, k) {
  if (v.fase === 'antes') {
    if (!ligado('coringa')) return;
    v.coringa = v.cartelas[i].numeros[k];
    tocar('marca');
    pintarMarcas();
    return pintarPainel();
  }
  const id = `${i}-${k}`;
  if (!v.pendentes?.delete(id)) return;
  tocar('marca');
  missao('marcas');
  pintarMarcas();
  if (!v.pendentes.size) v.soltar?.();
}

/* ---------- rodada ---------- */

async function jogar() {
  if (v.fase !== 'antes' || (ligado('coringa') && !v.coringa)) return;
  const total = base() + custoPoderes();
  if (est.fichas < total) {
    tocar('nada');
    ajudaSemFichas();
    return aviso('Faltam fichas pra essa rodada. Baixe a aposta ou pegue um bônus no salão.');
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
  eu.rodada = new Rodada({ cartelas: eu.cartelas.slice(0, qtd()), sala: eu.sala.id, jackpot: pote() + JACKPOT_CRESCE * qtd(), poderes: usados, coringa: usados.coringa ? eu.coringa : 0 });
  eu.rodada.cartelas.forEach((c) => { c.casasPagas = []; });
  salvar();
  tocar('toque');
  missao('rodadas');
  if (qtd() === 3) missao('trio');
  atualizarTopo();
  pintarTudo();
  await espera(350);

  for (;;) {
    while (v === eu && !eu.rodada.acabou) await umaBola(eu);
    if (v !== eu) return;
    if (!eu.rodada.podeExtra) break;
    eu.preco = Math.ceil(eu.rodada.precoExtra() * eu.apostaRodada);
    if (est.fichas < eu.preco) break;
    eu.fase = 'extra';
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
  const ganho = acertar(eu);
  eu.fase = 'antes';
  eu.usar.clear();
  eu.combo = false;
  eu.coringa = 0;
  eu.apostaRodada = 0;
  pintarMarcas();
  pintarPainel({ ganho });
  pintarLados();
  if (ganho >= eu.custo * 4) await cartaz(`Que rodada!`, `+${num(ganho)}`, 'jackpot', 1500);
  else tocar(ganho ? 'moeda' : 'nada');
  if (v === eu) ajudaSemFichas();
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

async function umaBola(eu) {
  if (eu.pausa) await new Promise((r) => { eu.seguir = eu.soltar = r; });
  eu.seguir = eu.soltar = null;
  if (v !== eu) return;
  const r = eu.rodada;
  const passo = RITMO[est.prefs.ritmo - 1];
  const t = r.tirar();
  tocar('bola');
  if (est.prefs.voz) falar(`${letra(t.bola)}, ${t.bola}`);
  eu.pendentes = new Set();
  if (!est.prefs.auto) r.cartelas.forEach((c, i) => { const k = c.numeros.indexOf(t.bola); if (k >= 0) eu.pendentes.add(`${i}-${k}`); });
  pintarEsteira();
  $('[data-bolona] .bola').classList.add('entra');
  if (eu.pendentes.size) {
    pintarMarcas();
    await new Promise((ok) => { eu.soltar = ok; });
    eu.soltar = null;
    eu.pendentes.clear();
    if (v !== eu) return;
  } else await espera(Math.min(200, passo * 0.3));
  if (v !== eu) return;
  for (const e of t.eventos) if (e.casas) r.cartelas[e.cartela].casasPagas.push(e.casas);
  if (est.prefs.auto && r.cartelas.some((c) => c.numeros.includes(t.bola))) tocar('marca');
  pintarMarcas();
  for (const e of t.eventos) {
    await contar(eu, e, t.turbo);
    if (v !== eu) return;
  }
  await espera(passo * 0.7);
}

const NOME = { linha: (e) => (e.ordem === 1 ? 'Linha!' : `${e.ordem}ª linha!`), cantos: () => 'Quatro cantos!', miolo: () => 'Miolo!', especial: () => `${ESPECIAIS[v.sala.id].nome}!`, presente: () => 'Presente!' };

async function contar(eu, e, turbo) {
  const valor = e.valor * eu.apostaRodada;
  eu.ganhoVisto += valor;
  const g = $('[data-ganho]');
  if (g) g.textContent = num(eu.ganhoVisto);
  if (e.tipo === 'linha') missao('linhas');
  if (e.tipo === 'cantos') missao('cantos');
  if (e.tipo === 'presente') missao('presente');
  if (e.tipo === 'foguete') {
    missao('foguete');
    return cartaz('Foguete!', 'Mais 5 bolas, prêmio em dobro', 'foguete', 1300, icone.foguete);
  }
  if (e.tipo === 'jackpot') { festa(160); return cartaz('JACKPOT!', `+${num(valor)}`, 'jackpot', 2600); }
  if (e.tipo === 'especial') { festa(70); return cartaz(NOME.especial(), `+${num(valor)}`, 'especial', 1500, selo[v.sala.id]); }
  if (e.tipo === 'triplo') return bau(eu);
  tocar(e.tipo === 'presente' ? 'presente' : 'linha');
  const onde = e.tipo === 'presente' ? $('.esteira') : $(`.cartela[data-c="${e.cartela}"] .soltos`);
  const s = document.createElement('span');
  s.className = 'solto';
  s.innerHTML = `${NOME[e.tipo](e)} <b>+${num(valor)}</b>${e.estrela || turbo && e.tipo !== 'presente' ? '<small>em dobro</small>' : ''}`;
  onde.append(s);
  setTimeout(() => s.remove(), 1500);
  await espera(e.tipo === 'presente' ? 120 : [450, 300, 160][est.prefs.ritmo - 1]);
}

async function cartaz(titulo, texto, som, tempo, arte = '') {
  tocar(som);
  const d = document.createElement('div');
  d.className = 'cartaz';
  d.innerHTML = `<div>${arte}<b>${titulo}</b><span>${texto}</span></div>`;
  document.body.append(d);
  await espera(tempo);
  d.classList.add('sai');
  setTimeout(() => d.remove(), 260);
}

async function bau(eu) {
  tocar('bau');
  const d = dialogo('Bingo triplo!', `<p class="centro">Escolha um baú.</p><div class="baus">${PREMIO.bau.map((_, i) => `<button data-b="${i}" aria-label="Baú ${i + 1}">${icone.bau}<b></b></button>`).join('')}</div>`, { fechavel: false, classe: 'triplo' });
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
  eu.ganhoVisto += ganhou * eu.apostaRodada;
  const g = $('[data-ganho]');
  if (g) g.textContent = num(eu.ganhoVisto);
  $('.centro', d).innerHTML = `O baú tinha <b>${num(ganhou * eu.apostaRodada)} fichas</b>!`;
  tocar('especial');
  festa(60);
  await espera(1900);
  d.close();
}
