import { $, est, salvar, ajustes, ajuda } from './comum.js';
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
if (!est.viuAjuda) { est.viuAjuda = true; salvar(); ajuda(); }
