// Todo o desenho do jogo, em SVG escrito à mão.
const svg = (vb, dentro, extra = '') => `<svg viewBox="${vb}" ${extra} aria-hidden="true">${dentro}</svg>`;
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const flor = (x, y, r, cor, miolo = '#ffd34d') =>
  `<g transform="translate(${x} ${y})">${rep(6, (i) => `<ellipse rx="${r * 0.42}" ry="${r * 0.62}" cy="${-r * 0.6}" fill="${cor}" transform="rotate(${i * 60})"/>`)}<circle r="${r * 0.36}" fill="${miolo}"/></g>`;
const engrenagem = (x, y, r, cor, furo, n = 8) =>
  `<g transform="translate(${x} ${y})" fill="${cor}">${rep(n, (i) => `<rect x="${-r * 0.17}" y="${-r}" width="${r * 0.34}" height="${r * 0.5}" rx="${r * 0.06}" transform="rotate(${(i * 360) / n})"/>`)}<circle r="${r * 0.76}"/><circle r="${r * 0.32}" fill="${furo}"/></g>`;
const trevo = (x, y, r, cor, folhas = 4) =>
  `<g transform="translate(${x} ${y})" fill="${cor}"><path d="M0 0q${r * 0.1} ${r * 0.7} ${r * 0.45} ${r * 1.15}" fill="none" stroke="${cor}" stroke-width="${r * 0.16}" stroke-linecap="round"/>${rep(folhas, (i) => `<path d="M0 0C${-r} ${-r * 0.35} ${-r * 0.7} ${-r * 1.15} 0 ${-r * 0.72}C${r * 0.7} ${-r * 1.15} ${r} ${-r * 0.35} 0 0Z" transform="rotate(${45 + (i * 360) / folhas}) scale(.92)"/>`)}</g>`;
const estrela = (x, y, r, cor) => {
  const p = rep(10, (i) => {
    const a = (Math.PI * i) / 5 - Math.PI / 2, q = i % 2 ? r * 0.46 : r;
    return `${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q).toFixed(1)} `;
  });
  return `<polygon points="${p}" fill="${cor}" stroke="${cor}" stroke-width="${r * 0.16}" stroke-linejoin="round"/>`;
};
const chama = (x, y, s, a = '#ff7a1a', b = '#ffd34d') =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-22C4-12 15-7 15 6A15 15 0 0 1-15 6C-15-2-9-5-8-12-4-10-2-8-1-5 2-10 2-16 0-22Z" fill="${a}"/><path d="M1-6C3 0 8 2 8 9A8 8 0 0 1-8 9C-8 4-3 2 1-6Z" fill="${b}"/></g>`;

export const selo = {
  jardim: svg('0 0 40 40', flor(20, 20, 17, 'currentColor', '#fff8')),
  robos: svg('0 0 40 40', engrenagem(20, 20, 17, 'currentColor', '#fff8')),
  trevo: svg('0 0 40 40', trevo(20, 19, 15, 'currentColor')),
  vulcao: svg('0 0 40 40', chama(20, 22, 0.86, 'currentColor', '#fff8')),
  gala: svg('0 0 40 40', estrela(20, 21, 16, 'currentColor')),
};

const cenas = {
  jardim: () => `
    <rect width="400" height="240" fill="#8fd9ee"/><circle cx="322" cy="50" r="25" fill="#fff0a8"/>
    <g fill="#fff"><path d="M40 62a16 16 0 0 1 30-8 20 20 0 0 1 38 6 13 13 0 0 1 0 14H46a10 10 0 0 1-6-12Z"/><path d="M236 40a11 11 0 0 1 20-5 14 14 0 0 1 25 5 8 8 0 0 1 0 10h-41a7 7 0 0 1-4-10Z" opacity=".8"/></g>
    <path d="M0 140Q90 88 190 130T400 112V240H0Z" fill="#6cc17c"/><path d="M0 172Q120 128 240 165T400 150V240H0Z" fill="#3f9f5c"/>
    <g><path d="M150 150v-44h84v44Z" fill="#fff4de"/><path d="M138 110 192 68l54 42Z" fill="#e2574c"/><path d="M212 82v-18h12v28Z" fill="#b8443c"/><rect x="182" y="118" width="22" height="32" rx="11" fill="#8a4b2f"/><rect x="158" y="116" width="16" height="14" rx="2" fill="#7ccbe0"/><rect x="212" y="116" width="16" height="14" rx="2" fill="#7ccbe0"/></g>
    <g fill="#fff" >${rep(17, (i) => `<path d="M${i * 25 - 2} 214v-34l7-8 7 8v34Z"/>`)}<path d="M0 187h400v6H0ZM0 203h400v5H0Z"/></g>
    <path d="M0 212Q200 200 400 212V240H0Z" fill="#2c7f49"/>
    ${[[30, 196, 20, '#ff6f91'], [82, 210, 16, '#ffb03a'], [128, 199, 18, '#b57bff'], [270, 206, 18, '#ff6f91'], [318, 196, 21, '#fff'], [370, 206, 19, '#ffb03a']].map(([x, y, r, c]) => `<path d="M${x} ${y}V240" stroke="#1f6638" stroke-width="4"/>` + flor(x, y, r, c, c === '#ffb03a' ? '#a34a1c' : '#ffd34d')).join('')}`,
  robos: () => `
    <rect width="400" height="240" fill="#1d3b58"/>
    ${engrenagem(60, 70, 52, '#2a5276', '#1d3b58', 10)}${engrenagem(140, 26, 34, '#254a6b', '#1d3b58')}${engrenagem(345, 78, 62, '#2a5276', '#1d3b58', 12)}${engrenagem(262, 22, 30, '#254a6b', '#1d3b58')}
    <path d="M0 196H400V240H0Z" fill="#12283d"/><path d="M0 196H400v9H0Z" fill="#f2b632"/>${rep(21, (i) => `<path d="M${i * 20} 196h10l-6 9h-10Z" fill="#12283d"/>`)}
    <g transform="translate(200 128)"><path d="M0-78V-60" stroke="#b9c9d6" stroke-width="5"/><circle cy="-82" r="8" fill="#ff5d5d"/><rect x="-44" y="-62" width="88" height="62" rx="18" fill="#dfe9f0"/><rect x="-34" y="-50" width="68" height="34" rx="14" fill="#16324a"/><circle cx="-15" cy="-33" r="9" fill="#5ff2e0"/><circle cx="15" cy="-33" r="9" fill="#5ff2e0"/><path d="M-11-9H11" stroke="#8da5b5" stroke-width="5" stroke-linecap="round"/><rect x="-54" y="-42" width="11" height="24" rx="5" fill="#f2b632"/><rect x="43" y="-42" width="11" height="24" rx="5" fill="#f2b632"/><rect x="-36" y="4" width="72" height="56" rx="14" fill="#c4d3de"/><circle cy="30" r="17" fill="#e8483f"/><text y="37" text-anchor="middle" font-family="Lilita" font-size="19" fill="#fff">B</text><path d="M-36 18q-32 4-32 34M36 18q34-4 38-36" fill="none" stroke="#8da5b5" stroke-width="10" stroke-linecap="round"/><circle cx="76" cy="-24" r="12" fill="#f2b632"/><rect x="-28" y="60" width="18" height="12" fill="#8da5b5"/><rect x="10" y="60" width="18" height="12" fill="#8da5b5"/></g>
    <g transform="translate(74 166)"><rect x="-26" y="-22" width="52" height="40" rx="10" fill="#ff9d45"/><circle cx="-9" cy="-4" r="6" fill="#fff"/><circle cx="9" cy="-4" r="6" fill="#fff"/><circle cx="-8" cy="-4" r="3" fill="#222"/><circle cx="10" cy="-4" r="3" fill="#222"/><circle cx="-14" cy="23" r="8" fill="#24445f"/><circle cx="14" cy="23" r="8" fill="#24445f"/></g>
    <g transform="translate(330 164)"><path d="M-22 26V-6a22 22 0 0 1 44 0V26Z" fill="#54c98f"/><rect x="-14" y="-12" width="28" height="12" rx="6" fill="#12392a"/><circle cx="-5" cy="-6" r="3" fill="#fff"/><circle cx="6" cy="-6" r="3" fill="#fff"/></g>`,
  trevo: () => `
    <rect width="400" height="240" fill="#fbe3a2"/>
    <g fill="none" stroke-width="11">${['#ef5b4c', '#f79a3b', '#fbd24a', '#58b96b', '#4aa3d8'].map((c, i) => `<circle cx="215" cy="205" r="${168 - i * 11}" stroke="${c}"/>`).join('')}</g>
    <path d="M0 150Q80 96 170 142T400 128V240H0Z" fill="#4ea85a"/><path d="M0 184Q130 142 250 180T400 172V240H0Z" fill="#23763f"/>
    <g transform="translate(336 168)"><ellipse cy="38" rx="50" ry="8" fill="#14512a"/><path d="M-42-4C-58 44 58 44 42-4Z" fill="#33363f"/><ellipse cy="-4" rx="46" ry="11" fill="#4a4e5a"/>${[[-26, -10], [-10, -15], [8, -14], [25, -9], [-17, -21], [0, -26], [17, -20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#ffc933" stroke="#d98f12" stroke-width="2.5"/>`).join('')}</g>
    ${trevo(120, 146, 40, '#0f5a2b')}${trevo(118, 142, 38, '#38b45a')}${trevo(40, 192, 20, '#5fcf76', 3)}${trevo(206, 198, 18, '#5fcf76', 3)}${trevo(258, 214, 14, '#38b45a', 3)}${trevo(16, 226, 13, '#38b45a', 3)}`,
  vulcao: () => `
    <rect width="400" height="240" fill="#ff9e58"/><rect width="400" height="70" fill="#f4695a"/><path d="M0 70Q100 54 200 70T400 70V100H0Z" fill="#ff8657"/>
    <circle cx="86" cy="112" r="36" fill="#ffe08a"/>
    <path d="M196 30q-26-20-6-32h66q18 18-12 32Z" fill="#7a3d52" opacity=".55"/>
    <path d="M88 176 192 46q14 9 30 0L340 176Z" fill="#6b2f45"/><path d="M192 46q14 9 30 0l18 22q-9 26-17 6-6 34-16 10-6 20-12-8-8 14-18-9Z" fill="#ffcf3f"/><path d="M196 48q12 7 22 0l8 12q-9 16-16 2-8 18-20-6Z" fill="#ff6a2b"/>
    <path d="M0 166H400V240H0Z" fill="#1f9fae"/><path d="M0 176q25-9 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0V186H0Z" fill="#58cfd0" opacity=".7"/>
    <path d="M0 216Q90 186 200 208T400 200V240H0Z" fill="#ffdf9b"/>
    <g transform="translate(330 212)"><path d="M0 0Q-16-50 8-98" stroke="#8a4b2f" stroke-width="11" fill="none" stroke-linecap="round"/><g fill="#2a8c4f"><path d="M8-98q-44-26-66 10 34-14 66-10ZM8-98q40-32 66 2-36-10-66-2ZM8-98q-34 10-34 46 14-30 34-46ZM8-98q34 8 38 42-18-26-38-42ZM8-98Q-6-134-34-126 0-116 8-98Z"/></g></g>
    <g transform="translate(56 176)"><rect x="-23" y="-42" width="46" height="84" rx="12" fill="#a65a2e"/><path d="M-23-24H23M-23 22H23" stroke="#ffcf3f" stroke-width="6"/><path d="M-15-10-4-5M15-10 4-5" stroke="#3b1a14" stroke-width="5" stroke-linecap="round"/><circle cx="-8" cy="1" r="4" fill="#fff"/><circle cx="8" cy="1" r="4" fill="#fff"/><rect x="-14" y="8" width="28" height="9" rx="4" fill="#fff"/><path d="M-7 8v9M0 8v9M7 8v9" stroke="#3b1a14" stroke-width="1.6"/></g>
    ${chama(120, 212, 0.8)}`,
  gala: () => `
    <rect width="400" height="240" fill="#2a1030"/><path d="M200 0 60 240H340Z" fill="#fff" opacity=".07"/><path d="M60 0 170 240H280ZM340 0 230 240H120Z" fill="#ffd98a" opacity=".08"/>
    ${rep(14, (i) => estrela(70 + ((i * 97) % 262), 18 + ((i * 53) % 110), 2.5 + (i % 3) * 1.5, '#ffe6a3'))}
    <g fill="#b3203c">${rep(4, (i) => `<path d="M${i * 22 - 4} 0H${i * 22 + 20}L${i * 12 + 12} 240H${i * 12 - 8}Z" fill="${i % 2 ? '#8d1530' : '#b3203c'}"/><path d="M${404 - i * 22} 0H${380 - i * 22}L${388 - i * 12} 240H${408 - i * 12}Z" fill="${i % 2 ? '#8d1530' : '#b3203c'}"/>`)}</g>
    ${rep(6, (i) => `<path d="M${i * 68 - 4} 0h72q-6 38-36 38t-36-38Z" fill="${i % 2 ? '#c92a49' : '#a81b38'}"/><path d="M${i * 68 + 2} 24q30 30 60 0" fill="none" stroke="#ffc94d" stroke-width="3"/>`)}
    <path d="M0 206H400V240H0Z" fill="#5c2036"/><path d="M0 206H400v6H0Z" fill="#ffc94d"/>
    <g transform="translate(200 128)"><path d="M-40-52H40Q40 14 0 22-40 14-40-52Z" fill="#ffc94d"/><path d="M-40-42q-28-2-26 20 4 20 34 20M40-42q28-2 26 20-4 20-34 20" fill="none" stroke="#e39a1f" stroke-width="8"/><path d="M-26-52H-12Q-14 0-4 18-26 6-26-52Z" fill="#fff" opacity=".45"/><rect x="-7" y="20" width="14" height="28" fill="#e39a1f"/><path d="M-32 62q0-16 32-16t32 16Z" fill="#ffc94d"/><rect x="-38" y="62" width="76" height="16" rx="4" fill="#7a2c18"/>${estrela(6, -20, 15, '#b3203c')}</g>`,
};
export const cena = (id) => svg('0 0 400 240', cenas[id](), 'preserveAspectRatio="xMidYMid slice"');

export function rosto({ pele, cabelo, corte, oculos, bigode, brinco, roupa }) {
  const atras = { coque: `<circle cx="30" cy="8" r="8" fill="${cabelo}"/><circle cx="30" cy="25" r="17.500" fill="${cabelo}"/>`, chanel: `<path d="M11 27a19 19 0 0 1 38 0v17H11Z" fill="${cabelo}"/>`, crespo: `<circle cx="30" cy="22" r="20" fill="${cabelo}"/><circle cx="14" cy="30" r="8" fill="${cabelo}"/><circle cx="46" cy="30" r="8" fill="${cabelo}"/>` }[corte] || '';
  const frente = { coque: `<path d="M15 26q3-13 15-13t15 13q-8-7-15-7t-15 7Z" fill="${cabelo}"/>`, chanel: `<path d="M15 28q0-15 15-15t15 15q-12-3-19-9-4 7-11 9Z" fill="${cabelo}"/>`, crespo: `<path d="M15 25q4-10 15-10t15 10q-15-7-30 0Z" fill="${cabelo}"/>`, curto: `<path d="M14 29q-3-18 16-18t16 18q-3-9-7-10-9 2-18 0-4 1-7 10Z" fill="${cabelo}"/>`, careca: `<path d="M14 30q-2-6 1-9 2 4 1 9ZM46 30q2-6-1-9-2 4-1 9Z" fill="${cabelo}"/>`, bone: `<path d="M14 23q1-13 16-13t16 13Z" fill="${roupa}"/><path d="M12 22h42q-2 5-10 4H14Z" fill="${roupa}" stroke="#0003"/>` }[corte] || '';
  return svg('0 0 60 60', `<circle cx="30" cy="30" r="30" fill="#ffe9b8"/><g>${atras}<path d="M8 62q0-17 22-17t22 17Z" fill="${roupa}"/><rect x="25" y="38" width="10" height="11" rx="4" fill="${pele}"/><circle cx="14.500" cy="31" r="3.500" fill="${pele}"/><circle cx="45.500" cy="31" r="3.500" fill="${pele}"/><ellipse cx="30" cy="29" rx="15" ry="16" fill="${pele}"/>${frente}
    <circle cx="24" cy="29" r="2" fill="#2b1a1c"/><circle cx="36" cy="29" r="2" fill="#2b1a1c"/>${oculos ? '<g fill="#fff5" stroke="#3a2a30" stroke-width="1.600"><circle cx="24" cy="29" r="5"/><circle cx="36" cy="29" r="5"/><path d="M29 29h2"/></g>' : ''}
    <path d="M24 37q6 5 12 0" fill="none" stroke="#8a3038" stroke-width="2" stroke-linecap="round"/>${bigode ? `<path d="M22 36q4-5 8-2 4-3 8 2-5 1-8-1-3 2-8 1Z" fill="${cabelo}"/>` : ''}${brinco ? '<circle cx="14.500" cy="36" r="2" fill="#ffcb3d"/><circle cx="45.500" cy="36" r="2" fill="#ffcb3d"/>' : ''}</g>`);
}

// Globo de sorteio com as bolas pulando dentro.
export const globo = svg('0 0 80 80', `<path d="M22 78h36M30 78l6-14M50 78l-6-14" stroke="#c87c08" stroke-width="5" stroke-linecap="round"/>
  <circle cx="40" cy="36" r="33" fill="#fff5" stroke="#ffcb3d" stroke-width="4"/>
  <g class="bolinhas">${[[26, 50, '#2f7fd6'], [40, 55, '#e0403f'], [54, 49, '#219a57'], [33, 38, '#ea8412'], [48, 36, '#7a8794'], [22, 34, '#e0403f'], [58, 32, '#2f7fd6'], [40, 22, '#219a57']].map(([x, y, k], i) => `<g style="--i:${i}"><circle cx="${x}" cy="${y}" r="8" fill="${k}"/><circle cx="${x}" cy="${y}" r="4.500" fill="#fff"/></g>`).join('')}</g>
  <g class="grade-globo" fill="none" stroke="#ffcb3d" stroke-width="2"><ellipse cx="40" cy="36" rx="14" ry="33"/><path d="M7 36h66M12 20h56M12 52h56"/></g>`);

const I = (d) => svg('0 0 24 24', d);
const linha = (d) => I(`<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</g>`);
export const icone = {
  ficha: I('<circle cx="12" cy="12" r="11" fill="#d98f12"/><circle cx="12" cy="11.2" r="10.4" fill="#ffcb3d"/><circle cx="12" cy="11.2" r="7.2" fill="none" stroke="#d98f12" stroke-width="1.6"/><path d="M12 6.6l1.4 3 3.2.4-2.4 2.2.7 3.2-2.9-1.6-2.9 1.6.7-3.2-2.4-2.2 3.2-.4Z" fill="#c87c08"/>'),
  coringa: I(estrela(12, 12.6, 9.4, '#ffcb3d') + '<text x="12" y="16.4" text-anchor="middle" font-family="Lilita" font-size="10" fill="#7a2c18">C</text>'),
  padrao: I('<rect x="2" y="2" width="20" height="20" rx="4" fill="#fff"/><g fill="#2fae73"><rect x="9.4" y="4" width="5.2" height="5.2" rx="1.2"/><rect x="9.4" y="14.8" width="5.2" height="5.2" rx="1.2"/><rect x="4" y="9.4" width="5.2" height="5.2" rx="1.2"/><rect x="14.8" y="9.4" width="5.2" height="5.2" rx="1.2"/></g><circle cx="12" cy="12" r="1.8" fill="#ffb03a"/>'),
  foguete: I('<g transform="rotate(40 12 12)"><path d="M9 18h6l-3 6Z" fill="#ff8a1f"/><path d="M8 12 4 18h4ZM16 12l4 6h-4Z" fill="#c42f3e"/><path d="M12 0C17 4 17 12 16 18H8C7 12 7 4 12 0Z" fill="#f4f6fa"/><path d="M12 0c2 1.600 3.200 3.700 3.800 6H8.200C8.800 3.700 10 1.600 12 0Z" fill="#e8483f"/><circle cx="12" cy="10" r="2.300" fill="#39a7dc"/></g>'),
  combo: I('<path d="M3 9h18v13H3Z" fill="#e8483f"/><path d="M2 6h20v5H2Z" fill="#ff6a5c"/><path d="M10 6h4v16h-4Z" fill="#ffcb3d"/><path d="M12 6C6 6 5 1 8 1s4 5 4 5 1-5 4-5 2 5-4 5Z" fill="none" stroke="#ffcb3d" stroke-width="2"/>'),
  presente: I('<path d="M3 10h18v12H3Z" fill="#fff"/><path d="M2 6h20v5H2Z" fill="#fff"/><path d="M10 6h4v16h-4Z" fill="#e8483f"/><path d="M12 6C6 6 5 1 8 1s4 5 4 5 1-5 4-5 2 5-4 5Z" fill="none" stroke="#e8483f" stroke-width="2"/>'),
  roda: I(`${rep(8, (i) => `<path d="M12 12V1.500A10.500 10.500 0 0 1 19.420 4.580Z" fill="${['#e8483f', '#ffcb3d', '#2fae73', '#39a7dc'][i % 4]}" transform="rotate(${i * 45} 12 12)"/>`)}<circle cx="12" cy="12" r="3" fill="#fff"/>`),
  relogio: I('<circle cx="12" cy="12" r="10.500" fill="#fff"/><circle cx="12" cy="12" r="10.500" fill="none" stroke="#39a7dc" stroke-width="2.500"/><path d="M12 6v6l4 3" fill="none" stroke="#24354a" stroke-width="2.400" stroke-linecap="round"/>'),
  missao: I('<rect x="4" y="3" width="16" height="20" rx="3" fill="#fff"/><rect x="8" y="1" width="8" height="5" rx="2" fill="#e39a1f"/><path d="M7.500 11l2 2 3.500-4M7.500 18l2 2 3.500-4" fill="none" stroke="#2fae73" stroke-width="2.200" stroke-linecap="round"/><path d="M15 12h2M15 19h2" stroke="#9aa7b5" stroke-width="2" stroke-linecap="round"/>'),
  cadeado: I('<path d="M7 11V7a5 5 0 0 1 10 0v4" fill="none" stroke="currentColor" stroke-width="2.600"/><rect x="4" y="10.500" width="16" height="12" rx="3" fill="currentColor"/>'),
  bau: svg('0 0 60 50', '<path d="M4 22Q4 4 20 4H40Q56 4 56 22Z" fill="#a85a28"/><path d="M4 22H56V46H4Z" fill="#8a4520"/><path d="M12 5v41M48 5v41" stroke="#ffcb3d" stroke-width="5"/><path d="M4 22H56" stroke="#ffcb3d" stroke-width="5"/><rect x="23" y="16" width="14" height="16" rx="3" fill="#ffe08a" stroke="#c87c08" stroke-width="2"/><circle cx="30" cy="23" r="2.500" fill="#7a2c18"/>'),
  voltar: linha('<path d="M15 5 8 12l7 7"/>'),
  fechar: linha('<path d="M6 6 18 18M18 6 6 18"/>'),
  ajustes: linha('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/>'),
  premios: linha('<path d="M7 4h10v5a5 5 0 0 1-10 0ZM7 5H4c0 4 1 5 3 5M17 5h3c0 4-1 5-3 5M12 14v4M8 20h8"/>'),
  numeros: linha('<rect x="3.500" y="3.500" width="17" height="17" rx="3"/><path d="M3.500 9.200h17M3.500 14.800h17M9.200 3.500v17M14.800 3.500v17"/>'),
  trocar: linha('<path d="M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5"/>'),
  menos: linha('<path d="M6 12h12"/>'),
  mais: linha('<path d="M6 12h12M12 6v12"/>'),
  pausa: linha('<path d="M9 6v12M15 6v12"/>'),
  toca: I('<path d="M7 4.500v15l13-7.500Z" fill="currentColor"/>'),
};
