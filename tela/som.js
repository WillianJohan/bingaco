// Sons sintetizados na hora: nenhum arquivo de áudio.
let ctx, saida;
let ligado = true;

export function ligarSom(v) { ligado = v; if (!v) speechSynthesis?.cancel?.(); }
export function acordar() {
  if (!ligado) return;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      saida = ctx.createGain();
      saida.gain.value = 0.32;
      const limite = ctx.createDynamicsCompressor();
      saida.connect(limite).connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {}); // o iPhone também usa 'interrupted'
  } catch { /* sem áudio, o jogo segue mudo */ }
}

function nota(freq, inicio, dura, { tipo = 'triangle', vol = 0.5, ate } = {}) {
  const t = ctx.currentTime + inicio;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(freq, t);
  if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dura);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  o.connect(g).connect(saida);
  o.start(t);
  o.stop(t + dura + 0.03);
}
// Ruído filtrado: base do carimbo, do globo e das palmas.
let chiado;
function ruido(inicio, dura, freq, vol, q = 1) {
  if (!chiado) {
    chiado = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = chiado.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + inicio;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = chiado;
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  s.connect(f).connect(g).connect(saida);
  s.start(t, Math.random() * 0.5, dura + 0.02);
}
const escala = (lista, passo, dura, op) => lista.forEach((f, i) => nota(f, i * passo, dura, op));

const sons = {
  toque: () => nota(520, 0, 0.07, { vol: 0.25 }),
  bola: () => { nota(300, 0, 0.09, { tipo: 'sine', ate: 620, vol: 0.4 }); nota(900, 0.05, 0.05, { vol: 0.12 }); },
  marca: () => { nota(210, 0, 0.2, { tipo: 'sine', ate: 60, vol: 1 }); ruido(0, 0.09, 900, 0.9); escala([988, 1319], 0.07, 0.2, { vol: 0.28 }); },
  cortina: () => { ruido(0, 0.5, 700, 0.35, 0.6); nota(180, 0, 0.45, { tipo: 'sine', ate: 420, vol: 0.12 }); },
  carta: () => { ruido(0, 0.08, 2600, 0.5, 0.8); ruido(0.13, 0.08, 2300, 0.4, 0.8); },
  globo: () => { for (let i = 0; i < 11; i++) { const t = i * 0.045 + Math.random() * 0.02; ruido(t, 0.03, 1800 + Math.random() * 2200, 0.7, 4); nota(700 + Math.random() * 600, t, 0.03, { vol: 0.08 }); } },
  voo: () => nota(320, 0, 0.36, { tipo: 'sine', ate: 1250, vol: 0.28 }),
  nao: () => nota(260, 0, 0.16, { tipo: 'sine', ate: 190, vol: 0.25 }),
  bingo: () => { escala([523, 523, 784, 1047, 1319, 1568], 0.1, 0.45, { tipo: 'square', vol: 0.15 }); escala([262, 330, 392], 0.2, 0.6, { vol: 0.35 }); sons.palmas(); },
  palmas: () => { for (let i = 0; i < 70; i++) ruido(0.25 + Math.random() * 1.5, 0.035, 1100 + Math.random() * 1400, 0.22 + Math.random() * 0.2, 1.5); },
  tambor: () => { for (let i = 0; i < 12; i++) { ruido(i * 0.05, 0.05, 260, 0.35 + i * 0.05); nota(120, i * 0.05, 0.05, { tipo: 'sine', ate: 80, vol: 0.2 + i * 0.03 }); } },
  presente: () => escala([880, 1175, 1568], 0.06, 0.18, { vol: 0.3 }),
  linha: () => escala([523, 659, 784, 1047], 0.08, 0.28),
  especial: () => escala([523, 659, 784, 1047, 1319, 1568], 0.08, 0.4, { tipo: 'square', vol: 0.16 }),
  foguete: () => { nota(90, 0, 1.1, { tipo: 'sawtooth', ate: 900, vol: 0.28 }); escala([784, 988, 1175], 0.12, 0.3, { vol: 0.3 }); },
  bau: () => escala([392, 523, 659, 784], 0.1, 0.35),
  jackpot: () => { for (let v = 0; v < 4; v++) [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f * (1 + v * 0.122), v * 0.42 + i * 0.075, 0.4, { tipo: 'square', vol: 0.15 })); },
  nada: () => escala([392, 330], 0.14, 0.25, { vol: 0.25 }),
  moeda: () => escala([1319, 1760], 0.05, 0.14, { vol: 0.25 }),
  rival: () => escala([440, 554], 0.1, 0.2, { vol: 0.16 }),
  quase: () => escala([660, 660], 0.16, 0.1, { tipo: 'sine', vol: 0.3 }),
  tique: () => nota(1300, 0, 0.03, { vol: 0.2 }),
};
export function tocar(nome) {
  if (!ligado || !ctx || ctx.state !== 'running') return;
  sons[nome]?.();
}

export function falar(texto, continua) {
  if (!ligado || !window.speechSynthesis) return;
  if (!continua) speechSynthesis.cancel();
  const f = new SpeechSynthesisUtterance(texto);
  f.lang = 'pt-BR';
  f.rate = 1;
  speechSynthesis.speak(f);
}
