# Bingaço

Bingo de cassino no navegador, feito para celular e computador. Jogue em https://willianjohan.github.io/bingaco/

As fichas são de brincadeira: não se compram, não se vendem e não valem prêmio. O progresso fica no `localStorage` do
aparelho.

## O jogo

- Cinco salas, cada uma com o próprio desenho, padrão especial e jackpot. Elas abrem conforme você sobe de nível.
- De uma a três cartelas por rodada, com 34 bolas de 75.
- Linha, coluna, diagonal, quatro cantos e o padrão da sala pagam. Linha que passa pela estrela paga em dobro.
- Bola-presente dá fichas e carrega o foguete. Com três cargas ele dispara: mais 5 bolas, com prêmio em dobro.
- Três linhas na mesma cartela abrem um baú. Cinco levam o jackpot, que cresce a cada rodada.
- Quatro jogadores do computador na mesa, com as mesmas bolas e as mesmas chances. Quem fecha a primeira linha antes
  deles leva um prêmio a mais.
- Pensado para idosos: letra grande, botões com nome, uma frase que diz o que está acontecendo, locutor e ritmo calmo.
- Poderes para usar antes da rodada, bolas extras no fim, roda do dia, bônus da hora e missões.

## Rodar

Não tem dependências nem build. Precisa do Node só para servir os arquivos e testar.

```bash
npm run dev       # http://localhost:8123
npm test
npm run simular   # mede quanto o jogo devolve do que foi apostado
```

## Onde fica cada coisa

- `nucleo/`: regras da rodada e economia, sem nada de tela. Prêmios e chances ficam no começo de `regras.js`.
- `tela/`: telas, desenhos em SVG, sons sintetizados e estilo.
- `scripts/`: servidor local e simulador.
- `fontes/`: Lilita One e Nunito, ambas sob a SIL Open Font License 1.1.
