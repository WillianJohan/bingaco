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
const escala = (lista, passo, dura, op) => lista.forEach((f, i) => nota(f, i * passo, dura, op));

const sons = {
  toque: () => nota(520, 0, 0.07, { vol: 0.25 }),
  bola: () => { nota(300, 0, 0.09, { tipo: 'sine', ate: 620, vol: 0.4 }); nota(900, 0.05, 0.05, { vol: 0.12 }); },
  marca: () => nota(190, 0, 0.12, { tipo: 'sine', ate: 90, vol: 0.8 }),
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
