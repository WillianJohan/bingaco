import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../nucleo/economia.js';

const T = new Date(2026, 11, 25, 12).getTime();

test('rodada interrompida devolve a aposta uma vez', () => {
  const e = { ...E.inicial(), fichas: 100, emJogo: 50 };
  const v = E.carregar(JSON.stringify(e));
  assert.equal(v.fichas, 150);
  assert.equal(E.carregar(JSON.stringify(v)).fichas, 150);
});

test('salvo quebrado volta ao começo', () => {
  for (const t of [null, '', '{', '7', 'null', '{"fichas":"x"}']) assert.equal(E.carregar(t).fichas, 5000);
});

test('bônus da hora só uma vez por hora', () => {
  const e = E.inicial();
  assert.ok(E.pegarHora(e, T) > 0);
  assert.equal(E.pegarHora(e, T + 1000), 0);
  assert.ok(E.pegarHora(e, T + 3600e3) > 0);
});

test('roda gira uma vez por dia e cai em fatia válida', () => {
  for (const x of [0, 0.3, 0.999999]) {
    const e = E.inicial();
    const i = E.girarRoda(e, T, () => x);
    assert.ok(E.RODA[i]);
    assert.equal(E.girarRoda(e, T, () => x), -1);
    assert.ok(E.girarRoda(e, T + 86400e3, () => x) >= 0);
  }
});

test('missões: três diferentes por dia, prêmio uma vez só', () => {
  for (let d = 0; d < 60; d++) {
    const e = E.inicial();
    E.virarDia(e, T + d * 86400e3);
    assert.equal(new Set(e.missoes.map((m) => m.id)).size, 3);
    const id = e.missoes[0].id;
    assert.equal(E.pegarMissao(e, id), null);
    assert.equal(E.contarMissao(e, id, 999), true);
    assert.equal(E.contarMissao(e, id), false);
    assert.ok(E.pegarMissao(e, id).fichas > 0);
    assert.equal(E.pegarMissao(e, id), null);
  }
});

test('subir vários níveis de uma vez paga cada um', () => {
  const e = E.inicial();
  assert.equal(E.somarXp(e, E.xpDoNivel(1) + E.xpDoNivel(2)).length, 2);
  assert.equal(e.nivel, 3);
  assert.equal(e.xp, 0);
});
