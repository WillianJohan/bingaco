import { SALAS, RODA, MISSOES, NOME_PODER, virarDia, rodaLivre, girarRoda, faltaHora, pegarHora, valorHora, pegarMissao } from '../nucleo/economia.js';
import { acasoSeguro, ESPECIAIS } from '../nucleo/regras.js';
import { cena, icone } from './arte.js';
import { tocar } from './som.js';
import { moedas } from './efeitos.js';
import { $, $$, est, salvar, num, aviso, dialogo, barraTopo, atualizarTopo, festa, espera, calmo, ajudaSemFichas } from './comum.js';

let relogio;
const ultima = () => SALAS.find((s) => s.id === est.sala && s.nivel <= est.nivel) || SALAS[0];
export function sairSalao() { clearInterval(relogio); }

export function abrirSalao(app, entrar) {
  virarDia(est, Date.now());
  salvar();
  document.body.dataset.sala = '';
  app.innerHTML = `<div class="salao">${barraTopo('<span class="folga"></span>')}
    <h1 class="letreiro"><span>${[...'BINGAÇO'].map((l, i) => `<b style="--i:${i}">${l}</b>`).join('')}</span></h1>
    <button class="botao verde brilha comecar" data-comecar><b>Jogar agora</b><small>${ultima().nome}</small></button>
    <nav class="bonus" aria-label="Bônus">
      <button data-roda>${icone.roda}<b>Roda do dia</b><small></small></button>
      <button data-hora>${icone.relogio}<b>Bônus da hora</b><small></small></button>
      <button data-missoes>${icone.missao}<b>Missões</b><small></small></button>
    </nav>
    <section class="salas" aria-label="Salas">${SALAS.map((s) => {
    const aberta = est.nivel >= s.nivel;
    return `<button class="porta" data-porta="${s.id}" ${aberta ? '' : 'aria-disabled="true"'}>${cena(s.id)}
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
    tocar('moeda'); festa(40);
    salvar(); atualizarTopo(); depois();
    $('.missoes', d).innerHTML = lista();
  });
}

function roda(depois) {
  const n = RODA.length, passo = 360 / n;
  const cores = ['#ffcb3d', '#e8483f', '#2fae73', '#39a7dc', '#ff8a1f'];
  const p = (a, r) => `${(Math.sin((a * Math.PI) / 180) * r).toFixed(2)} ${(-Math.cos((a * Math.PI) / 180) * r).toFixed(2)}`;
  const fatias = RODA.map((f, i) => {
    const claro = i % 5 === 0;
    return `<g transform="rotate(${i * passo})"><path d="M0 0L${p(-passo / 2, 96)}A96 96 0 0 1 ${p(passo / 2, 96)}Z" fill="${f.fichas === 10000 ? '#6d1026' : cores[i % 5]}"/>
      ${f.fichas ? `<text y="-66" text-anchor="middle" fill="${claro ? '#6d1026' : '#fff'}">${num(f.fichas)}</text>` : `<g transform="translate(-14 -88)">${icone[f.poder].replace('<svg', '<svg width="28" height="28"')}</g>`}</g>`;
  }).join('');
  const livre = rodaLivre(est, Date.now());
  const d = dialogo('Roda do dia', `<div class="roda"><svg viewBox="-104 -104 208 208" aria-hidden="true"><circle r="103" fill="#c87c08"/><g class="disco">${fatias}</g>
    ${Array.from({ length: 20 }, (_, i) => `<circle r="2.600" fill="#fff6cf" transform="rotate(${i * 18}) translate(0 -99.500)"/>`).join('')}<circle r="17" fill="#ffcb3d" stroke="#c87c08" stroke-width="4"/><path d="M-10-104H10L0-82Z" fill="#fff" stroke="#6d1026" stroke-width="3" stroke-linejoin="round"/></svg></div>
    <p class="centro" data-res>${livre ? 'Um giro grátis por dia.' : 'Você já girou hoje. Amanhã tem mais.'}</p>
    <button class="botao verde largo" data-girar ${livre ? '' : 'disabled'}>Girar</button>`);
  $('[data-girar]', d).onclick = async (e) => {
    const i = girarRoda(est, Date.now(), acasoSeguro);
    if (i < 0) return;
    e.target.disabled = true;
    salvar();
    const tempo = calmo ? 50 : 4200;
    const disco = $('.disco', d);
    disco.style.transition = `transform ${tempo}ms cubic-bezier(.12,.7,.1,1)`;
    disco.style.transform = `rotate(${360 * 6 - i * passo}deg)`;
    if (!calmo) for (let k = 0; k < 24; k++) setTimeout(() => d.isConnected && tocar('tique'), tempo * (k / 24) ** 2.6);
    await espera(tempo + 150);
    const f = RODA[i];
    const txt = f.fichas ? `+${num(f.fichas)} fichas` : `1 ${NOME_PODER[f.poder]}`;
    atualizarTopo(); depois(); tocar('especial'); festa(80);
    if (d.isConnected) $('[data-res]', d).innerHTML = `Você ganhou <b>${txt}</b>!`;
    else aviso(`Roda do dia: <b>${txt}</b>`);
  };
}
