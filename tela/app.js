import { $, est, ajustes, boasVindas } from './comum.js';
import { onda, vibrar } from './efeitos.js';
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
addEventListener('hashchange', mostrar);
document.addEventListener('click', (e) => { if (e.target.closest('[data-ajustes]')) ajustes(); });
mostrar();
if (!est.viuAjuda) boasVindas();

// Todo botão responde ao toque: som, vibração (onde existe) e uma onda no lugar do dedo.
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  onda(e.clientX, e.clientY);
  vibrar(12);
});
document.addEventListener('click', (e) => { if (e.target.closest('button:not(.casa)')) tocar('toque'); }, true);
