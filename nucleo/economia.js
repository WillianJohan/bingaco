// Fichas, níveis, bônus e missões. As fichas são de brincadeira: não se compra nem se troca por nada.

export const SALAS = [
  { id: 'jardim', nome: 'Jardim da Vovó', nivel: 1 },
  { id: 'robos', nome: 'Oficina dos Robôs', nivel: 2 },
  { id: 'trevo', nome: 'Vale do Trevo', nivel: 4 },
  { id: 'vulcao', nome: 'Ilha do Vulcão', nivel: 6 },
  { id: 'gala', nome: 'Noite de Gala', nivel: 9 },
];
export const APOSTAS = [
  { valor: 10, nivel: 1 }, { valor: 25, nivel: 1 }, { valor: 50, nivel: 1 }, { valor: 100, nivel: 1 },
  { valor: 250, nivel: 2 }, { valor: 500, nivel: 3 }, { valor: 1000, nivel: 5 }, { valor: 2500, nivel: 7 },
  { valor: 5000, nivel: 9 }, { valor: 10000, nivel: 12 },
];
export const RODA = [
  { fichas: 500 }, { poder: 'coringa' }, { fichas: 1000 }, { fichas: 750 }, { poder: 'foguete' },
  { fichas: 2500 }, { fichas: 500 }, { poder: 'padrao' }, { fichas: 1500 }, { fichas: 10000, peso: 0.25 },
];
export const NOME_PODER = { coringa: 'Coringa', padrao: 'Padrão bônus', foguete: 'Carga de foguete' };
const HORA = 3600e3;

export const MISSOES = [
  { id: 'rodadas', texto: 'Jogue 10 rodadas', alvo: 10, fichas: 800 },
  { id: 'linhas', texto: 'Feche 12 linhas', alvo: 12, fichas: 1000 },
  { id: 'foguete', texto: 'Dispare o foguete 3 vezes', alvo: 3, fichas: 1000, poder: 'foguete' },
  { id: 'presente', texto: 'Pegue 20 bolas-presente', alvo: 20, fichas: 900 },
  { id: 'cantos', texto: 'Feche os quatro cantos 2 vezes', alvo: 2, fichas: 900, poder: 'padrao' },
  { id: 'marcas', texto: 'Marque 60 números com o dedo', alvo: 60, fichas: 800, poder: 'coringa' },
  { id: 'trio', texto: 'Jogue 6 rodadas com três cartelas', alvo: 6, fichas: 1000 },
];

export const inicial = () => ({
  versao: 1, fichas: 5000, xp: 0, nivel: 1, roda: '', hora: 0,
  poderes: { coringa: 2, padrao: 2, foguete: 2 },
  potes: {}, dia: '', missoes: [], emJogo: 0,
  prefs: { som: true, voz: false, auto: true, ritmo: 1, cartelas: 1, aposta: 50 },
  recorde: 0, viuAjuda: false,
});

// Junta o que estava salvo com o que a versão atual espera; devolve a aposta de uma rodada interrompida.
export function carregar(texto) {
  const base = inicial();
  let s;
  try { s = JSON.parse(texto); } catch { return base; }
  if (!s || typeof s !== 'object' || !Number.isFinite(s.fichas)) return base;
  const e = { ...base, ...s, poderes: { ...base.poderes, ...s.poderes }, prefs: { ...base.prefs, ...s.prefs } };
  e.fichas += e.emJogo || 0;
  e.emJogo = 0;
  return e;
}

export const xpDoNivel = (n) => 60 + 40 * n;

export function somarXp(e, xp) {
  e.xp += xp;
  const subiu = [];
  while (e.xp >= xpDoNivel(e.nivel)) {
    e.xp -= xpDoNivel(e.nivel);
    e.nivel++;
    const poder = ['coringa', 'padrao', 'foguete'][e.nivel % 3];
    const fichas = 500 * e.nivel;
    e.fichas += fichas;
    e.poderes[poder]++;
    subiu.push({ nivel: e.nivel, fichas, poder, sala: SALAS.find((s) => s.nivel === e.nivel) });
  }
  return subiu;
}

export function diaDe(agora) {
  const d = new Date(agora);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function virarDia(e, agora) {
  const dia = diaDe(agora);
  if (e.dia === dia) return false;
  e.dia = dia;
  let h = 0;
  for (const c of dia) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  const lista = MISSOES.map((m) => m.id);
  e.missoes = [0, 1, 2].map(() => {
    const id = lista.splice(h % lista.length, 1)[0];
    h = (h * 1103515245 + 12345) >>> 0;
    h = (h ^ (h >>> 15)) >>> 0;
    return { id, feito: 0, pego: false };
  });
  return true;
}

export function contarMissao(e, id, n = 1) {
  const m = e.missoes.find((x) => x.id === id);
  const alvo = MISSOES.find((x) => x.id === id).alvo;
  if (!m || m.feito >= alvo) return false;
  m.feito = Math.min(alvo, m.feito + n);
  return m.feito === alvo;
}

export function pegarMissao(e, id) {
  const m = e.missoes.find((x) => x.id === id);
  const d = MISSOES.find((x) => x.id === id);
  if (!m || m.pego || m.feito < d.alvo) return null;
  m.pego = true;
  const fichas = Math.round(d.fichas * (1 + e.nivel * 0.1));
  e.fichas += fichas;
  if (d.poder) e.poderes[d.poder]++;
  return { fichas, poder: d.poder };
}

export const valorHora = (e) => 300 + 60 * e.nivel;
export const faltaHora = (e, agora) => Math.max(0, e.hora + HORA - agora);
export function pegarHora(e, agora) {
  if (faltaHora(e, agora)) return 0;
  e.hora = agora;
  e.fichas += valorHora(e);
  return valorHora(e);
}

export const rodaLivre = (e, agora) => e.roda !== diaDe(agora);
export function girarRoda(e, agora, acaso) {
  if (!rodaLivre(e, agora)) return -1;
  e.roda = diaDe(agora);
  let x = acaso() * RODA.reduce((s, f) => s + (f.peso || 1), 0);
  let i = 0;
  while (i < RODA.length - 1 && (x -= RODA[i].peso || 1) >= 0) i++;
  if (RODA[i].fichas) e.fichas += RODA[i].fichas;
  else e.poderes[RODA[i].poder]++;
  return i;
}

// Ficou sem fichas nem para a menor cartela: a casa repõe.
export function socorro(e) {
  if (e.fichas >= APOSTAS[0].valor) return 0;
  e.fichas += 1000;
  return 1000;
}
