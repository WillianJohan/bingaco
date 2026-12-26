import { SALAS, RODA, MISSOES, NOME_PODER, virarDia, rodaLivre, girarRoda, faltaHora, pegarHora, valorHora, pegarMissao } from '../nucleo/economia.js';
import { acasoSeguro, ESPECIAIS } from '../nucleo/regras.js';
import { cena, icone } from './arte.js';
import { tocar } from './som.js';
import { moedas, chuva, vibrar, contador, tremer } from './efeitos.js';
import { $, $$, est, salvar, num, aviso, dialogo, barraTopo, atualizarTopo, festa, espera, calmo, ajudaSemFichas } from './comum.js';

// Lâmpadas em volta do letreiro, acendendo alternadas.
const lampadas = () => {
  const l = [];
  for (let i = 0; i <= 12; i++) l.push([(i / 12) * 100, 0], [(i / 12) * 100, 100]);
  for (let i = 1; i < 4; i++) l.push([0, i * 25], [100, i * 25]);
  return `<i class="lampadas">${l.map(([x, y], i) => `<u style="left:${x}%;top:${y}%;--i:${i % 3}"></u>`).join('')}</i>`;
};
let relogio;
const ultima = () => SALAS.find((s) => s.id === est.sala && s.nivel <= est.nivel) || SALAS[0];
export function sairSalao() { clearInterval(relogio); }

export function abrirSalao(app, entrar) {
  virarDia(est, Date.now());
  salvar();
  document.body.dataset.sala = '';
  app.innerHTML = `<div class="salao">${barraTopo('<span class="folga"></span>')}
    <div class="soltas" aria-hidden="true">${[[7, 'b', 'B'], [22, 'i', 'I'], [38, 'n', 'N'], [57, 'g', 'G'], [71, 'o', 'O'], [88, 'b', 'B'], [48, 'o', 'O']].map(([x, k, l], i) => `<span class="bola ${k}" style="--x:${x}%;--i:${i}"><b>${l}</b></span>`).join('')}</div>
    <h1 class="letreiro"><span>${lampadas()}${[...'BINGAÇO'].map((l, i) => `<b style="--i:${i}">${l}</b>`).join('')}</span></h1>
    <button class="botao verde brilha comecar" data-comecar><b>Jogar agora</b><small>${ultima().nome}</small></button>
    <nav class="bonus" aria-label="Bônus">
      <button data-roda>${icone.roda}<b>Roda do dia</b><small></small></button>
      <button data-hora>${icone.relogio}<b>Bônus da hora</b><small></small></button>
      <button data-missoes>${icone.missao}<b>Missões</b><small></small></button>
    </nav>
    <section class="salas" aria-label="Salas">${SALAS.map((s) => {
    const aberta = est.nivel >= s.nivel;
    return `<button class="porta" style="--i:${SALAS.indexOf(s)}" data-porta="${s.id}" ${aberta ? '' : 'aria-disabled="true"'}>${cena(s.id)}
        <span class="placa"><b>${s.nome}</b><small>${aberta ? `Prêmio especial: ${ESPECIAIS[s.id].nome}` : `Abre no nível ${s.nivel}`}</small></span>
        ${aberta ? '<em>Entrar</em>' : `<span class="tranca">${icone.cadeado}</span>`}</button>`;
  }).join('')}</section>
    <p class="miudo rodape">Fichas de brincadeira. Aqui não entra nem sai dinheiro.</p></div>`;
  atualizarTopo(true);
  const pinta = () => {
    if (virarDia(est, Date.now())) salvar();
    const r = $('[data-roda]'), h = $('[data-hora]'), m = $('[data-missoes]');
    const livre = rodaLivre(est, Date.now()), falta = faltaHora(est, Date.now());
    r.classList.toggle('pronto', livre);
    $('small', r).textContent = livre ? 'Gire agora' : 'Volta amanhã';
    h.classList.toggle('pronto', !falta);
    $('small', h).textContent = falta ? `${Math.floor(falta / 60000)}:${String(Math.floor(falta / 1000) % 60).padStart(2, '0')}` : `Pegue ${num(valorHora(est))}`;
    const prontas = est.missoes.filter((x) => !x.pego && x.feito >= MISSOES.find((y) => y.id === x.id).alvo).length;
    m.classList.toggle('pronto', prontas > 0);
    $('small', m).textContent = prontas ? `${prontas} pra receber` : `${est.missoes.filter((x) => x.pego).length} de 3 feitas`;
  };
  pinta();
  clearInterval(relogio);
  relogio = setInterval(pinta, 1000);
  $('[data-comecar]').onclick = () => entrar(ultima().id);
  $('[data-roda]').onclick = () => { roda(pinta); };
  $('[data-hora]').onclick = () => {
    const v = pegarHora(est, Date.now());
    if (!v) return aviso('Ainda não deu a hora. Volte daqui a pouco.');
    tocar('moeda'); moedas($('[data-hora]'), 10); aviso(`Bônus da hora: <b>+${num(v)} fichas</b>`);
    salvar(); atualizarTopo(); pinta();
  };
  $('[data-missoes]').onclick = () => { missoes(pinta); };
  $$('[data-porta]').forEach((b) => {
    b.onclick = () => {
      const s = SALAS.find((x) => x.id === b.dataset.porta);
      if (est.nivel < s.nivel) { tocar('nada'); tremer(b, 6); }
      if (est.nivel < s.nivel) return aviso(`<b>${s.nome}</b> abre no nível ${s.nivel}. Você está no ${est.nivel}.`);
      entrar(s.id);
    };
  });
  ajudaSemFichas();
}

function missoes(depois) {
  const lista = () => est.missoes.map((m) => {
    const d = MISSOES.find((x) => x.id === m.id);
    const pronto = m.feito >= d.alvo;
    return `<li><div><b>${d.texto}</b><i class="trilho"><u style="width:${(100 * m.feito) / d.alvo}%"></u></i>
      <small>${m.feito} de ${d.alvo} · ${num(d.fichas * (1 + est.nivel * 0.1))} fichas${d.poder ? ` + 1 ${NOME_PODER[d.poder]}` : ''}</small></div>
      ${m.pego ? '<span class="feito">Recebida</span>' : `<button class="botao verde" data-pegar="${m.id}" ${pronto ? '' : 'disabled'}>Receber</button>`}</li>`;
  }).join('');
  const d = dialogo('Missões de hoje', `<ul class="missoes">${lista()}</ul>`);
  d.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pegar]');
    const g = b && pegarMissao(est, b.dataset.pegar);
    if (!g) return;
    tocar('moeda'); festa(70); moedas(b, 8);
    salvar(); atualizarTopo(); depois();
    $('.missoes', d).innerHTML = lista();
  });
}

function roda(depois) {
  const n = RODA.length, passo = 360 / n;
  const cores = ['#ffcb3d', '#e8483f', '#2fae73', '#39a7dc', '#ff8a1f'];
  const p = (a, r) => `${(Math.sin((a * Math.PI) / 180) * r).toFixed(2)} ${(-Math.cos((a * Math.PI) / 180) * r).toFixed(2)}`;
  const fatias = RODA.map((f, i) => `<g transform="rotate(${i * passo})" data-f="${i}"><path d="M0 0L${p(-passo / 2, 100)}A100 100 0 0 1 ${p(passo / 2, 100)}Z" fill="${f.fichas === 10000 ? '#6d1026' : cores[i % 5]}" stroke="#fff" stroke-width="1.500"/>
      ${f.fichas ? `<text transform="translate(0 -62) rotate(-90)" text-anchor="middle" dy="6" fill="${i % 5 === 0 ? '#6d1026' : '#fff'}">${num(f.fichas)}</text>` : `<g transform="translate(-17 -86)">${icone[f.poder].replace('<svg', '<svg width="34" height="34"')}</g>`}</g>`).join('');
  const livre = rodaLivre(est, Date.now());
  const d = dialogo('Roda do dia', `<div class="roda"><div class="aro">${Array.from({ length: 20 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
      <div class="disco"><svg viewBox="-100 -100 200 200" aria-hidden="true">${fatias}</svg></div><div class="ponteiro"></div><button class="miolo-roda" data-girar ${livre ? '' : 'disabled'}>Girar</button></div>
    <div data-res><p class="centro">${livre ? 'Um giro grátis por dia.' : 'Você já girou hoje. Amanhã tem mais.'}</p>
    <button class="botao verde largo ${livre ? 'brilha' : ''}" data-girar ${livre ? '' : 'disabled'}>${livre ? 'Girar a roda' : 'Volte amanhã'}</button></div>`, { classe: 'da-roda' });
  let girando = false;
  d.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-girar]') || girando) return;
    const i = girarRoda(est, Date.now(), acasoSeguro);
    if (i < 0) return;
    girando = true;
    salvar();
    $$('[data-girar]', d).forEach((b) => { b.disabled = true; });
    $('.roda', d).classList.add('girando-roda');
    $('[data-res]', d).innerHTML = '<p class="centro torcida">Girando...</p>';
    // para num ponto qualquer da fatia, para não cair sempre no meio
    await girarDisco($('.disco', d), $('.ponteiro', d), 360 * 7 - i * passo + (Math.random() - 0.5) * passo * 0.6, passo);
    const f = RODA[i];
    const txt = f.fichas ? `${num(f.fichas)} fichas` : `1 ${NOME_PODER[f.poder]}`;
    depois();
    if (!d.isConnected) { atualizarTopo(); return aviso(`Roda do dia: <b>${txt}</b>`); }
    $('.roda', d).classList.replace('girando-roda', 'parou');
    $(`[data-f="${i}"]`, d).classList.add('ganhou');
    tocar('bingo');
    vibrar([60, 50, 60, 50, 160]);
    festa(130);
    await espera(calmo ? 0 : 900);
    chuva(f.fichas ? 110 : 40);
    $('.corpo', d).innerHTML = `<div class="ganhei"><i class="raios"></i>${f.fichas ? icone.ficha : icone[f.poder]}<p>Você ganhou</p><b>${f.fichas ? num(f.fichas) : 1}</b><span>${f.fichas ? 'fichas' : NOME_PODER[f.poder]}</span></div><button class="botao verde largo brilha" data-fechar>Oba! Quero jogar</button>`;
    if (f.fichas) contador($('.ganhei b', d), f.fichas, 1100);
    festa(90);
    await espera(calmo ? 0 : 700);
    if (f.fichas) moedas($('.ganhei', d), 12);
    atualizarTopo();
  });
}

// Gira quadro a quadro: recua, dispara e vai parando; o ponteiro bate em cada divisória.
function girarDisco(disco, ponteiro, total, passo) {
  if (calmo) { disco.style.transform = `rotate(${total}deg)`; return Promise.resolve(); }
  const dura = 6200, t0 = performance.now();
  let ultima = 0;
  return new Promise((ok) => {
    const quadro = (t) => {
      const s = Math.max(0, t - t0);
      let a;
      if (s < 350) a = -14 * Math.sin((s / 350) * (Math.PI / 2));
      else a = -14 + (total + 14) * (1 - (1 - Math.min(1, (s - 350) / (dura - 350))) ** 3.4);
      disco.style.transform = `rotate(${a}deg)`;
      const casa = Math.floor((a + passo / 2) / passo);
      if (casa !== ultima) {
        ultima = casa;
        tocar('tique');
        ponteiro.animate([{ transform: 'rotate(-24deg)' }, { transform: 'rotate(0)' }], { duration: 130, easing: 'ease-out' });
      }
      if (s < dura && disco.isConnected) requestAnimationFrame(quadro); else ok();
    };
    requestAnimationFrame(quadro);
  });
}
