// Regras da rodada. Nada aqui toca na tela: a mesma lógica roda no jogo, nos testes e no simulador.
// Todo prêmio é um múltiplo da aposta por cartela.

export const BOLAS = 34;
export const BOLAS_FOGUETE = 5;
export const CARGAS = 3;
export const PRESENTES = 4;
export const LOTE_EXTRA = 3;
export const MAX_LOTES = 3;
export const LINHAS_JACKPOT = 5;
export const CENTRO = 12;

export const PREMIO = {
  linha: [1, 1.5, 3, 4, 5], // 1ª, 2ª, 3ª... linha na mesma cartela
  cantos: 2,
  especial: 20,
  miolo: 4,
  primeiro: 0.5, // fechou a primeira linha da mesa, antes dos outros jogadores
  presente: 0.08, // sobre a aposta total
  bau: [2, 3, 5, 8, 15],
};
export const JACKPOT_INICIAL = 200;
export const JACKPOT_CRESCE = 0.02; // por cartela jogada

// preço dos poderes, sobre a aposta total (veja scripts/simular.mjs)
export const PRECO_PODER = { coringa: 0.25, padrao: 0.2, foguete: 0.35 };
export const DESCONTO_COMBO = 0.9;

export const LINHAS = (() => {
  const l = [];
  for (let i = 0; i < 5; i++) {
    l.push([0, 1, 2, 3, 4].map((c) => i * 5 + c));
    l.push([0, 1, 2, 3, 4].map((r) => r * 5 + i));
  }
  l.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
  return l;
})();
export const CANTOS = [0, 4, 20, 24];
export const MIOLO = [7, 11, 13, 17];

// Todos têm 8 casas além do centro, então a chance é igual em todas as salas.
export const ESPECIAIS = {
  jardim: { nome: 'Flor', casas: [2, 7, 17, 22, 10, 11, 13, 14] },
  robos: { nome: 'Engrenagem', casas: [6, 7, 8, 11, 13, 16, 17, 18] },
  trevo: { nome: 'Diamante', casas: [2, 6, 8, 10, 14, 16, 18, 22] },
  vulcao: { nome: 'Xis', casas: [0, 6, 18, 24, 4, 8, 16, 20] },
  gala: { nome: 'Taça', casas: [0, 1, 2, 3, 4, 7, 17, 22] },
};

export function acasoSeguro() {
  const v = new Uint32Array(1);
  globalThis.crypto.getRandomValues(v);
  return v[0] / 2 ** 32;
}

export function acasoFixo(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

export function embaralhar(lista, acaso) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(acaso() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

export const letra = (n) => 'BINGO'[Math.floor((n - 1) / 15)];

export function novaCartela(acaso) {
  const numeros = new Array(25);
  for (let c = 0; c < 5; c++) {
    const coluna = embaralhar(Array.from({ length: 15 }, (_, i) => c * 15 + i + 1), acaso);
    for (let r = 0; r < 5; r++) numeros[r * 5 + c] = coluna[r];
  }
  numeros[CENTRO] = 0;
  let estrela = Math.floor(acaso() * 24);
  if (estrela >= CENTRO) estrela++;
  return { numeros, estrela };
}

// Quantos números faltam para a próxima linha de uma cartela.
export function faltaPraLinha(c) {
  return Math.min(...LINHAS.map((l, k) => (c.linhas.has(k) ? 9 : l.filter((x) => !c.marcas[x]).length)));
}

export class Rodada {
  constructor({ cartelas, sala, jackpot = JACKPOT_INICIAL, poderes = {}, coringa = 0, rivais = [], acaso = acasoSeguro }) {
    this.acaso = acaso;
    this.sala = sala;
    this.jackpot = jackpot;
    this.cartelas = cartelas.map((c) => ({
      ...c,
      marcas: c.numeros.map((n) => n === 0),
      linhas: new Set(), cantos: false, especial: false, miolo: false, jackpot: false,
    }));
    this.rivais = rivais.map((c) => ({ ...c, marcas: c.numeros.map((n) => n === 0), linhas: new Set() }));
    this.primeiro = null; // quem fechou a primeira linha: 'voce' ou o índice do rival
    this.padraoBonus = !!poderes.padrao;
    this.cargas = poderes.foguete ? 1 : 0;
    this.saco = embaralhar(Array.from({ length: 75 }, (_, i) => i + 1).filter((n) => n !== coringa), acaso);
    this.presentes = new Set(embaralhar(this.saco.slice(), acaso).slice(0, PRESENTES));
    this.sorteadas = [];
    this.faltam = BOLAS;
    this.foguete = 0; // bolas turbinadas que ainda restam
    this.fogueteUsado = false;
    this.lotes = 0;
    this.baus = 0; // baús ganhos e ainda fechados
    this.ganho = 0;
    this.coringa = coringa;
    if (coringa) this.marcar(coringa, 1);
  }

  get acabou() { return this.faltam === 0; }

  // Tira uma bola. Devolve tudo o que aconteceu, na ordem, para a tela contar a história.
  tirar() {
    if (this.faltam === 0) return null;
    const bola = this.saco.pop();
    this.faltam--;
    this.sorteadas.push(bola);
    const turbo = this.foguete > 0;
    if (turbo) this.foguete--;
    const eventos = this.marcar(bola, turbo ? 2 : 1);
    const presente = this.presentes.has(bola);
    if (presente) {
      const valor = PREMIO.presente * this.cartelas.length;
      this.ganho += valor;
      if (!this.fogueteUsado) this.cargas++;
      eventos.push({ tipo: 'presente', valor });
      if (!this.fogueteUsado && this.cargas >= CARGAS) {
        this.fogueteUsado = true;
        this.foguete = BOLAS_FOGUETE;
        this.faltam += BOLAS_FOGUETE;
        eventos.push({ tipo: 'foguete', valor: 0 });
      }
    }
    this.marcarRivais(bola, eventos);
    return { bola, turbo, presente, eventos };
  }

  // Os rivais jogam com as mesmas bolas e as mesmas chances. Em empate, a primeira linha é sua.
  marcarRivais(bola, eventos) {
    this.rivais.forEach((c, quem) => {
      const casa = c.numeros.indexOf(bola);
      if (casa < 0) return;
      c.marcas[casa] = true;
      LINHAS.forEach((casas, k) => {
        if (c.linhas.has(k) || !casas.every((x) => c.marcas[x])) return;
        c.linhas.add(k);
        const primeiro = this.primeiro === null;
        if (primeiro) this.primeiro = quem;
        eventos.push({ tipo: 'rival', quem, ordem: c.linhas.size, primeiro, valor: 0 });
      });
    });
  }

  marcar(bola, vezes) {
    const eventos = [];
    this.cartelas.forEach((c, i) => {
      const casa = c.numeros.indexOf(bola);
      if (casa < 0) return;
      c.marcas[casa] = true;
      const pagar = (tipo, base, extra) => {
        const valor = base * vezes;
        this.ganho += valor;
        eventos.push({ tipo, cartela: i, valor, ...extra });
      };
      const cheia = (casas) => casas.every((k) => c.marcas[k]);
      LINHAS.forEach((casas, k) => {
        if (c.linhas.has(k) || !casas.includes(casa) || !cheia(casas)) return;
        c.linhas.add(k);
        const ordem = c.linhas.size;
        const estrela = casas.includes(c.estrela);
        const base = PREMIO.linha[Math.min(ordem, PREMIO.linha.length) - 1] * (estrela ? 2 : 1);
        pagar('linha', base, { casas, ordem, estrela });
        if (this.primeiro === null && this.rivais.length) {
          this.primeiro = 'voce';
          this.ganho += PREMIO.primeiro;
          eventos.push({ tipo: 'primeiro', cartela: i, valor: PREMIO.primeiro });
        }
        if (ordem === 3) {
          this.baus++;
          eventos.push({ tipo: 'triplo', cartela: i, valor: 0 });
        }
      });
      if (!c.cantos && cheia(CANTOS)) { c.cantos = true; pagar('cantos', PREMIO.cantos, { casas: CANTOS }); }
      const esp = ESPECIAIS[this.sala];
      if (!c.especial && cheia(esp.casas)) { c.especial = true; pagar('especial', PREMIO.especial, { casas: esp.casas }); }
      if (this.padraoBonus && !c.miolo && cheia(MIOLO)) { c.miolo = true; pagar('miolo', PREMIO.miolo, { casas: MIOLO }); }
      if (!c.jackpot && c.linhas.size >= LINHAS_JACKPOT) {
        c.jackpot = true;
        this.ganho += this.jackpot;
        eventos.push({ tipo: 'jackpot', cartela: i, valor: this.jackpot });
        this.jackpot = JACKPOT_INICIAL;
      }
    });
    return eventos;
  }

  // O valor sai na hora da escolha: os cinco baús têm a mesma chance.
  abrirBau() {
    if (!this.baus) return 0;
    this.baus--;
    const v = PREMIO.bau[Math.floor(this.acaso() * PREMIO.bau.length)];
    this.ganho += v;
    return v;
  }

  // Casas que fecham alguma premiação com mais um número.
  quase(i) {
    const c = this.cartelas[i];
    const alvo = new Set();
    const ver = (casas) => {
      const f = casas.filter((k) => !c.marcas[k]);
      if (f.length === 1) alvo.add(f[0]);
    };
    LINHAS.forEach((l, k) => c.linhas.has(k) || ver(l));
    if (!c.cantos) ver(CANTOS);
    if (!c.especial) ver(ESPECIAIS[this.sala].casas);
    if (this.padraoBonus && !c.miolo) ver(MIOLO);
    return alvo;
  }

  copia(acaso) {
    const r = Object.create(Rodada.prototype);
    Object.assign(r, this, { acaso });
    r.cartelas = this.cartelas.map((c) => ({ ...c, marcas: c.marcas.slice(), linhas: new Set(c.linhas) }));
    r.rivais = this.rivais.map((c) => ({ ...c, marcas: c.marcas.slice(), linhas: new Set(c.linhas) }));
    r.saco = embaralhar(this.saco.slice(), acaso);
    r.sorteadas = [];
    return r;
  }

  get podeExtra() { return this.acabou && this.lotes < MAX_LOTES; }

  // Preço do lote extra: o que ele rende em média agora, mais uma margem. Perto de um prêmio grande, custa mais.
  precoExtra(amostras = 500) {
    const acaso = acasoFixo(this.sorteadas.reduce((a, b) => (a * 31 + b) | 0, 7));
    const mediaBau = PREMIO.bau.reduce((a, b) => a + b) / PREMIO.bau.length;
    let soma = 0;
    for (let i = 0; i < amostras; i++) {
      const r = this.copia(acaso);
      r.faltam = LOTE_EXTRA;
      while (!r.acabou) r.tirar();
      soma += r.ganho - this.ganho + (r.baus - this.baus) * mediaBau;
    }
    return Math.max(0.2 * this.cartelas.length, soma / amostras / 0.92);
  }

  comprarExtra() {
    if (!this.podeExtra) return false;
    this.lotes++;
    this.faltam = LOTE_EXTRA;
    return true;
  }

  // Joga o resto de uma vez (saída no meio da rodada).
  encerrar() {
    while (!this.acabou) this.tirar();
    while (this.baus) this.abrirBau();
    return this.ganho;
  }
}
