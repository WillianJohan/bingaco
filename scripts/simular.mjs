// Mede quanto o jogo devolve do que foi apostado. Uso: node scripts/simular.mjs [rodadas] [cenário]
// Sem cenário, roda todos, cada um no próprio processo.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Rodada, novaCartela, acasoFixo, JACKPOT_INICIAL, JACKPOT_CRESCE } from '../nucleo/regras.js';

const CENARIOS = {
  basico: {},
  uma: { qtd: 1 },
  coringa: { comCoringa: true },
  padrao: { poderes: { padrao: 1 } },
  foguete: { poderes: { foguete: 1 } },
  extras: { extras: true },
};
const N = Number(process.argv[2] || 80000);
const qual = process.argv[3];
if (!qual) for (const c in CENARIOS) spawn(process.execPath, [fileURLToPath(import.meta.url), N, c], { stdio: 'inherit' });
else medir(qual, CENARIOS[qual]);

function medir(nome, { poderes = {}, comCoringa = false, extras = false, qtd = 3 }) {
  const n = extras ? Math.ceil(N / 25) : N;
  const acaso = acasoFixo(42);
  let ganho = 0, custo = 0, jp = 0, acertos = 0, fog = 0, bau = 0, pote = JACKPOT_INICIAL;
  const partes = {};
  for (let i = 0; i < n; i++) {
    const cartelas = Array.from({ length: qtd }, () => novaCartela(acaso));
    pote += JACKPOT_CRESCE * qtd;
    // coringa na casa 6, que está em quatro caminhos: linha, coluna, diagonal e xis
    const r = new Rodada({ cartelas, sala: 'vulcao', jackpot: pote, poderes, acaso, rivais: [0, 1, 2, 3].map(() => novaCartela(acaso)), coringa: comCoringa ? cartelas[0].numeros[6] : 0 });
    custo += qtd;
    const correr = () => {
      while (!r.acabou) for (const e of r.tirar().eventos) {
        partes[e.tipo] = (partes[e.tipo] || 0) + e.valor;
        if (e.tipo === 'jackpot') jp++;
        if (e.tipo === 'triplo') bau++;
      }
    };
    correr();
    if (extras) while (r.podeExtra) { custo += r.precoExtra(120); r.comprarExtra(); correr(); }
    pote = r.jackpot;
    while (r.baus) r.abrirBau();
    if (r.fogueteUsado) fog++;
    if (r.ganho >= 1) acertos++;
    ganho += r.ganho;
  }
  const p = (a, b) => (100 * a / b).toFixed(1) + '%';
  partes.bau = bau * 6.6;
  console.log(`${nome}: retorno ${p(ganho, custo)}, por cartela ${(ganho / n / qtd).toFixed(3)}; rodadas com prêmio ${p(acertos, n)}; foguete ${p(fog, n)}; baú 1 em ${(n / bau).toFixed(0)}; jackpot 1 em ${(n / jp).toFixed(0)}`);
  if (nome === 'basico') console.log(Object.entries(partes).filter(([, v]) => v).map(([k, v]) => `  ${k} ${p(v, custo)}`).join('\n'));
}
