import test from 'node:test';
import assert from 'node:assert/strict';
import { Rodada, novaCartela, acasoFixo, LINHAS, ESPECIAIS, BOLAS, BOLAS_FOGUETE, CENTRO, letra, PREMIO, LINHAS_JACKPOT, faltaPraLinha } from '../nucleo/regras.js';

const cartela = (estrela = 1) => ({ ...novaCartela(acasoFixo(1)), estrela });
const rodada = (o = {}) => new Rodada({ cartelas: [cartela()], sala: 'jardim', acaso: acasoFixo(5), ...o });
const marcarCasas = (r, casas) => casas.filter((k) => k !== CENTRO).flatMap((k) => r.marcar(r.cartelas[0].numeros[k], 1));

test('cartela tem 24 números únicos, cada um na sua coluna', () => {
  for (let s = 0; s < 300; s++) {
    const c = novaCartela(acasoFixo(s));
    assert.equal(new Set(c.numeros).size, 25);
    c.numeros.forEach((n, k) => { if (k !== CENTRO) assert.equal(letra(n), 'BINGO'[k % 5]); });
    assert.notEqual(c.estrela, CENTRO);
  }
});

test('há 12 linhas e o padrão de toda sala tem 8 casas fora do centro', () => {
  assert.equal(LINHAS.length, 12);
  for (const e of Object.values(ESPECIAIS)) {
    assert.equal(new Set(e.casas).size, 8);
    assert.ok(!e.casas.includes(CENTRO));
  }
});

test('nenhuma bola repete e a rodada acaba no número certo', () => {
  for (let s = 0; s < 200; s++) {
    const r = rodada({ acaso: acasoFixo(s) });
    while (r.tirar());
    assert.equal(r.sorteadas.length, BOLAS + (r.fogueteUsado ? BOLAS_FOGUETE : 0));
    assert.equal(new Set(r.sorteadas).size, r.sorteadas.length);
  }
});

test('linha paga uma vez, e com estrela paga o dobro', () => {
  const r = rodada({ cartelas: [cartela(20)] });
  assert.equal(marcarCasas(r, [0, 1, 2, 3, 4]).filter((e) => e.tipo === 'linha').length, 1);
  assert.equal(r.ganho, PREMIO.linha[0]);
  marcarCasas(r, [0, 1, 2, 3, 4]);
  assert.equal(r.ganho, PREMIO.linha[0]);
  const e = rodada({ cartelas: [cartela(3)] });
  marcarCasas(e, [0, 1, 2, 3, 4]);
  assert.equal(e.ganho, 2 * PREMIO.linha[0]);
});

test('terceira linha dá um baú, só um', () => {
  const r = rodada();
  const ev = marcarCasas(r, Array.from({ length: 20 }, (_, i) => i));
  assert.equal(ev.filter((e) => e.tipo === 'triplo').length, 1);
  assert.equal(r.baus, 1);
  assert.ok(PREMIO.bau.includes(r.abrirBau()));
  assert.equal(r.abrirBau(), 0);
});

test('jackpot sai uma vez por cartela', () => {
  const r = rodada({ jackpot: 321 });
  const ev = marcarCasas(r, Array.from({ length: 25 }, (_, i) => i));
  const jp = ev.filter((e) => e.tipo === 'jackpot');
  assert.equal(jp.length, 1);
  assert.equal(jp[0].valor, 321);
  assert.ok(r.cartelas[0].linhas.size >= LINHAS_JACKPOT);
});

test('coringa já começa marcado e não volta no sorteio', () => {
  const c = cartela();
  const r = rodada({ cartelas: [c], coringa: c.numeros[6] });
  assert.ok(r.cartelas[0].marcas[6]);
  assert.ok(!r.saco.includes(c.numeros[6]));
});

test('ganho é a soma exata dos eventos', () => {
  for (let s = 0; s < 500; s++) {
    const a = acasoFixo(s);
    const r = new Rodada({ cartelas: [novaCartela(a), novaCartela(a), novaCartela(a)], sala: 'gala', acaso: a, poderes: { padrao: 1, foguete: 1 } });
    let soma = 0;
    while (!r.acabou) for (const e of r.tirar().eventos) soma += e.valor;
    assert.ok(Math.abs(soma - r.ganho) < 1e-9);
  }
});

test('preço do extra não mexe na rodada; máximo de três lotes', () => {
  const r = rodada();
  while (r.tirar());
  const antes = JSON.stringify([r.ganho, r.saco, r.cartelas[0].marcas]);
  assert.ok(r.precoExtra(50) > 0);
  assert.equal(JSON.stringify([r.ganho, r.saco, r.cartelas[0].marcas]), antes);
  for (let i = 0; i < 3; i++) { assert.ok(r.comprarExtra()); while (r.tirar()); }
  assert.equal(r.comprarExtra(), false);
});

test('"quase" aponta só casas que pagam', () => {
  for (let s = 0; s < 100; s++) {
    const r = rodada({ acaso: acasoFixo(s) });
    while (r.tirar());
    for (const k of r.quase(0)) {
      const c = r.copia(acasoFixo(1));
      assert.ok(c.marcar(c.cartelas[0].numeros[k], 1).length > 0);
    }
  }
});

test('primeira linha da mesa paga uma vez, e só para quem chegou antes', () => {
  let voce = 0, outro = 0;
  for (let s = 0; s < 400; s++) {
    const a = acasoFixo(s);
    const r = rodada({ acaso: a, cartelas: [novaCartela(a)], rivais: [0, 1, 2, 3].map(() => novaCartela(a)) });
    const ev = [];
    while (!r.acabou) ev.push(...r.tirar().eventos);
    const meu = ev.filter((e) => e.tipo === 'primeiro').length, dele = ev.filter((e) => e.primeiro).length;
    assert.equal(meu + dele, r.primeiro === null ? 0 : 1);
    voce += meu; outro += dele;
    r.rivais.forEach((c, i) => assert.equal(c.linhas.size, ev.filter((e) => e.tipo === 'rival' && e.quem === i).length));
  }
  assert.ok(outro > voce * 2.5 && outro < voce * 6, `${voce} x ${outro}`); // quatro rivais, chances iguais
});

test('falta para a linha', () => {
  const r = rodada();
  assert.equal(faltaPraLinha(r.cartelas[0]), 4);
  marcarCasas(r, [0, 1, 2, 3]);
  assert.equal(faltaPraLinha(r.cartelas[0]), 1);
});
