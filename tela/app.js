import { $, est, ajustes, boasVindas } from './comum.js';
import { SALAS } from '../nucleo/economia.js';
import { selo } from './arte.js';
import { onda, vibrar, cortina } from './efeitos.js';
import { tocar } from './som.js';
import { abrirSalao, sairSalao } from './salao.js';
import { abrirSala, sairSala } from './sala.js';

const app = $('#app');
function mostrar() {
  const id = location.hash.slice(1);
  sairSala();
  sairSalao();
  if (id && abrirSala(app, id)) return;
  abrirSalao(app, (s) => { location.hash = s; });
}

// Troca de tela por trás da cortina. Se o endereço mudar no meio, vale o último.
let trocando = false, mudou = false;
async function trocar(aberta = true) {
  mudou = true;
  if (trocando) return;
  trocando = true;
  while (mudou) {
    const s = SALAS.find((x) => x.id === location.hash.slice(1) && x.nivel <= est.nivel);
    await cortina(s ? s.nome : 'Bingaço', s ? `<span class="medalha" style="--k:${COR[s.id]}">${selo[s.id]}</span>` : '', () => { mudou = false; mostrar(); }, tocar, aberta);
    aberta = true;
  }
  trocando = false;
}
const COR = { jardim: '#ec4f7c', robos: '#0fa89a', trevo: '#2aa04c', vulcao: '#f26a1f', gala: '#7a45c9' };
addEventListener('hashchange', () => trocar());
document.addEventListener('click', (e) => { if (e.target.closest('[data-ajustes]')) ajustes(); });
trocar(false).then(() => { if (!est.viuAjuda) boasVindas(); });

// Todo botão responde ao toque: som, vibração (onde existe) e uma onda no lugar do dedo.
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  onda(e.clientX, e.clientY);
  vibrar(12);
});
document.addEventListener('click', (e) => { if (e.target.closest('button:not(.casa)')) tocar('toque'); }, true);
