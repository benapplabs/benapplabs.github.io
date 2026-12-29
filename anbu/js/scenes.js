// 카드 장면: 모두 코드로 그린 SVG(400×500). 사진·남의 그림을 쓰지 않는다(PRD 2장 5).
// 글은 위 40%에 놓이므로 그림은 아래쪽에 모은다.
// 각 장면: months(어울리는 달, 없으면 언제나), tags(morning·afternoon·evening·날 종류), palettes([배경, 강조, 글씨색] 다섯).

const range = (n) => Array.from({ length: n }, (_, i) => i);
const grad = (id, a, b, vertical = true) =>
  `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
const bg = (a) => `<rect width="400" height="500" fill="${a}"/>`;
const flower5 = (x, y, r, fill, core = '#f2c14e') =>
  `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((d) => `<circle cx="0" cy="${-r}" r="${r}" fill="${fill}" transform="rotate(${d})"/>`).join('')}<circle r="${r / 2}" fill="${core}"/></g>`;
const snow = (n, top, h, op = 0.85) =>
  range(n).map((i) => `<circle cx="${(i * 97) % 400}" cy="${((i * 53) % h) + top}" r="${2 + (i % 3)}" fill="#fff" opacity="${op}"/>`).join('');
const stars = (n, top, h) =>
  range(n).map((i) => `<circle cx="${(i * 89 + 23) % 400}" cy="${((i * 41) % h) + top}" r="${1 + (i % 2)}" fill="#fff" opacity="${0.5 + (i % 3) * 0.2}"/>`).join('');

// 카네이션 한 송이(어버이날·스승의 날 장면)
const carnationFlower = (x, y, s, c) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 L0 90" stroke="#3f7d4a" stroke-width="5"/><path d="M0 50 Q-30 35 -38 55 Q-20 62 0 58" fill="#4f9a5a"/><path d="M-30 -10 Q-34 -40 -12 -34 Q-8 -52 8 -40 Q26 -54 30 -30 Q42 -14 26 -4 Q14 8 0 2 Q-16 10 -30 -10Z" fill="${c}"/><path d="M-22 -8 Q0 -22 22 -8" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none"/><path d="M-12 2 L12 2 L8 14 L-8 14Z" fill="#3f7d4a"/></g>`;

export const SCENES = {
  // ---- 설 시안(기획 12/18)의 장면 여덟 ----
  sunrise: {
    months: [1, 2], tags: ['morning', 'seollal', 'newyear'],
    palettes: [['#2b4a7a', '#f6b17a', '#fff'], ['#5a3c6e', '#f7c58a', '#fff'], ['#1f3550', '#f2a65a', '#fff'], ['#3d5a80', '#f4a261', '#fff'], ['#41365e', '#f0b67f', '#fff']],
    draw: (a, b, u) => `<rect width="400" height="500" fill="url(#${u}g)"/>${grad(u + 'g', a, b)}<circle cx="200" cy="330" r="70" fill="#ffcf5a" opacity=".95"/><path d="M0 360 Q100 300 200 345 T400 330 V500 H0Z" fill="#2c3f5c"/><path d="M0 400 Q120 360 230 395 T400 385 V500 H0Z" fill="#1c2b42"/>`,
  },
  pouch: {
    months: [1, 2], tags: ['seollal', 'holiday'],
    palettes: [['#fdf0e6', '#c8363a', '#3a1f14'], ['#e9f1ea', '#2f7d4a', '#1c3322'], ['#fbe9ee', '#7b4ea3', '#2e1a36'], ['#eef3fb', '#2c5aa0', '#1d2433'], ['#fff6e0', '#c8363a', '#3a1f14']],
    draw: (a, b) => `${bg(a)}<g transform="translate(200 345)"><path d="M-70 -30 Q-95 70 0 85 Q95 70 70 -30 Z" fill="${b}"/><path d="M-62 -32 Q0 -55 62 -32 L55 -18 Q0 -38 -55 -18Z" fill="#f2c14e"/><path d="M-40 -48 Q-30 -95 0 -70 Q30 -95 40 -48" fill="${b}"/><circle cx="0" cy="25" r="18" fill="#f2c14e"/><circle cx="0" cy="25" r="9" fill="none" stroke="${b}" stroke-width="3"/></g>`,
  },
  magpie: {
    months: [1, 2, 3], tags: ['morning', 'seollal', 'cheer'],
    palettes: [['#dfeef7', '#c8363a', '#1d1a16'], ['#fbeee6', '#2c5aa0', '#1d1a16'], ['#e8f3ee', '#e8473f', '#1c3322'], ['#f3efe6', '#2f7d4a', '#1d1a16'], ['#eef1f6', '#c8363a', '#1d2433']],
    draw: (a, b) => `${bg(a)}<path d="M40 330 Q200 290 380 340" stroke="#5a3e2b" stroke-width="7" fill="none"/><path d="M120 318 l-18 -30 M260 306 l12 -34" stroke="#5a3e2b" stroke-width="4"/>${[110, 150, 290, 330].map((x, i) => `<circle cx="${x}" cy="${290 + (i % 2) * 14}" r="9" fill="#f3a6b8"/><circle cx="${x}" cy="${290 + (i % 2) * 14}" r="3" fill="#f2c14e"/>`).join('')}<g transform="translate(205 285)"><ellipse rx="34" ry="20" fill="#1d1d1d"/><ellipse cx="6" cy="6" rx="18" ry="10" fill="#fff"/><circle cx="30" cy="-12" r="14" fill="#1d1d1d"/><path d="M43 -12 l12 3 -12 3Z" fill="#333"/><path d="M-30 0 l-45 -18 -3 10Z" fill="#1d1d1d"/><circle cx="34" cy="-15" r="2" fill="#fff"/></g><rect y="440" width="400" height="60" fill="${b}"/>`,
  },
  plum: {
    months: [1, 2, 3], tags: ['morning', 'seollal', 'cheer'],
    palettes: [['#f7efe8', '#e05a7a', '#3a2a20'], ['#eef1f6', '#c8363a', '#1d2433'], ['#fdf3e7', '#f3a6b8', '#3a2a20'], ['#f4f0fa', '#b84f8a', '#2e1a36'], ['#fbf7ee', '#d9465f', '#3a2a20']],
    draw: (a, b) => `${bg(a)}<path d="M40 470 Q90 380 160 360 Q230 340 260 270 M160 360 Q220 380 300 350 M120 400 Q90 340 110 300" stroke="#3b2a20" stroke-width="8" fill="none" stroke-linecap="round"/>${[[260, 270], [300, 350], [110, 300], [200, 345], [235, 305], [140, 385], [280, 330]].map(([x, y]) => flower5(x, y, 7, b)).join('')}`,
  },
  tteok: {
    months: [1, 2], tags: ['seollal', 'holiday'],
    palettes: [['#f4e9d8', '#2f4a6b', '#2a2018'], ['#fff6e8', '#c8363a', '#2a2018'], ['#eef3ee', '#2f7d4a', '#1c3322'], ['#f6efe6', '#7b4ea3', '#2a2018'], ['#fbf3e4', '#a0522d', '#2a2018']],
    draw: (a, b) => `${bg(a)}<ellipse cx="200" cy="420" rx="150" ry="22" fill="#000" opacity=".08"/><path d="M70 330 Q200 470 330 330 Z" fill="${b}"/><ellipse cx="200" cy="330" rx="130" ry="30" fill="#f6efe2"/>${[[150, 325], [195, 318], [240, 328], [175, 338], [220, 340]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="18" ry="9" fill="#fff" stroke="#e5dccb"/>`).join('')}<path d="M165 312 h70" stroke="#f2c14e" stroke-width="4"/><path d="M180 322 h30" stroke="#2f7d4a" stroke-width="3"/><path d="M175 300 q8 -20 0 -40 M200 296 q8 -20 0 -40 M225 300 q8 -20 0 -40" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>`,
  },
  kite: {
    months: [1, 2, 3, 4], tags: ['afternoon', 'seollal', 'cheer'],
    palettes: [['#8fc3e8', '#c8363a', '#10283a'], ['#f6e3c8', '#2c5aa0', '#2a2018'], ['#bfe0f2', '#2f7d4a', '#10283a'], ['#a9d6e5', '#e76f51', '#10283a'], ['#d8ecf6', '#7b4ea3', '#10283a']],
    draw: (a, b) => `${bg(a)}<g transform="translate(250 290) rotate(-12)"><rect x="-55" y="-70" width="110" height="140" fill="#fff" stroke="#333" stroke-width="2"/><circle r="22" fill="${a}"/><path d="M-55 -70 L55 70 M55 -70 L-55 70" stroke="#333" stroke-width="1.5"/><rect x="-55" y="-70" width="110" height="20" fill="${b}"/></g><path d="M240 360 Q180 420 120 470" stroke="#333" stroke-width="1.5" fill="none"/>${range(4).map((i) => `<path d="M${60 + i * 90} 220 q20 -10 40 0" stroke="#fff" stroke-width="3" fill="none" opacity=".6"/>`).join('')}`,
  },
  hanok: {
    months: [12, 1, 2], tags: ['evening', 'seollal', 'holiday', 'comfort'],
    palettes: [['#3c4f6b', '#fff', '#fff'], ['#1f2b3d', '#fff', '#fff'], ['#2e3a55', '#ffe8a3', '#fff'], ['#40486b', '#fff', '#fff'], ['#2a3b4c', '#ffd9a0', '#fff']],
    draw: (a, b) => `${bg(a)}<path d="M40 330 Q200 290 360 330 L330 345 Q200 315 70 345Z" fill="#2b2b2b"/><path d="M40 330 Q200 285 360 330" stroke="#fff" stroke-width="7" fill="none"/><rect x="95" y="345" width="210" height="95" fill="#e9dcc3"/><g fill="${b === '#fff' ? 'none' : b}" fill-opacity=".55" stroke="#7a5a3a" stroke-width="3">${range(3).map((i) => `<rect x="${115 + i * 62}" y="360" width="46" height="62"/>`).join('')}</g><rect y="440" width="400" height="60" fill="#fff"/>${snow(40, 170, 160)}`,
  },
  saekdong: {
    months: [1, 2, 9], tags: ['seollal', 'holiday', 'celebrate'],
    palettes: [['#fdf6ea', '#c8363a', '#3a1f14'], ['#eaf2fb', '#2c5aa0', '#1d2433'], ['#f2f7ec', '#2f7d4a', '#1c3322'], ['#fbeff4', '#7b4ea3', '#2e1a36'], ['#fff8e6', '#e8473f', '#3a1f14']],
    draw: (a, b) => `${bg(a)}${['#e8473f', '#f2c14e', '#2f7d4a', '#2c5aa0', '#f3a6b8', '#7b4ea3', '#fff'].map((c, i) => `<rect x="0" y="${300 + i * 28}" width="400" height="28" fill="${c}"/>`).join('')}<circle cx="200" cy="300" r="46" fill="${b}"/><circle cx="200" cy="300" r="30" fill="#f2c14e"/>`,
  },

  // ---- 매일 장면 ----
  morningSky: {
    tags: ['morning'],
    palettes: [['#bde0fe', '#ffd6a5', '#16324f'], ['#ffd6c9', '#ffe5a8', '#4a2c2a'], ['#cde7f0', '#fff3c4', '#1d3b4f'], ['#e2d4f0', '#ffdcb5', '#2e1a36'], ['#c9f0e4', '#fff0b8', '#1c3322']],
    draw: (a, b, u) => `<rect width="400" height="500" fill="url(#${u}g)"/>${grad(u + 'g', a, b)}<circle cx="290" cy="360" r="48" fill="#ffc94d"/>${range(8).map((i) => `<path d="M290 360 L${290 + Math.cos((i * Math.PI) / 4) * 90} ${360 + Math.sin((i * Math.PI) / 4) * 90}" stroke="#ffc94d" stroke-width="3" opacity=".45"/>`).join('')}<g fill="#fff" opacity=".9"><ellipse cx="110" cy="300" rx="60" ry="20"/><ellipse cx="140" cy="288" rx="38" ry="22"/><ellipse cx="320" cy="250" rx="45" ry="14"/></g><path d="M0 430 Q200 390 400 430 V500 H0Z" fill="#7cb07f"/><path d="M0 460 Q200 430 400 465 V500 H0Z" fill="#5c9466"/>`,
  },
  teacup: {
    tags: ['morning', 'afternoon', 'comfort', 'thanks'],
    palettes: [['#f6efe6', '#b5651d', '#3a2a20'], ['#eef3ee', '#2f7d4a', '#1c3322'], ['#f3eef8', '#7b4ea3', '#2e1a36'], ['#fdf2e9', '#c8363a', '#3a1f14'], ['#eaf1f8', '#2c5aa0', '#1d2433']],
    draw: (a, b) => `${bg(a)}<rect y="400" width="400" height="100" fill="${b}" opacity=".18"/><ellipse cx="200" cy="420" rx="110" ry="16" fill="#fff" stroke="#e2d6c6"/><path d="M120 320 h160 v40 q0 60 -80 60 q-80 0 -80 -60z" fill="#fff" stroke="#e2d6c6" stroke-width="2"/><path d="M280 335 q45 0 40 30 q-5 25 -45 20" fill="none" stroke="#e2d6c6" stroke-width="10"/><rect x="120" y="335" width="160" height="14" fill="${b}" opacity=".8"/><path d="M170 300 q12 -22 0 -44 M200 296 q12 -22 0 -44 M230 300 q12 -22 0 -44" stroke="${b}" stroke-width="3" fill="none" opacity=".4" stroke-linecap="round"/>`,
  },
  window: {
    tags: ['morning', 'afternoon'],
    palettes: [['#f3ede4', '#7cb07f', '#2a2018'], ['#eef1f6', '#5c8bd6', '#1d2433'], ['#fbf1ea', '#e07a5f', '#3a2a20'], ['#f2f5ec', '#2f7d4a', '#1c3322'], ['#f6f0fa', '#9d7bd8', '#2e1a36']],
    draw: (a, b) => `${bg(a)}<rect x="90" y="230" width="220" height="200" rx="6" fill="#cfe8f7" stroke="#8a6b4e" stroke-width="8"/><path d="M200 230 v200 M90 330 h220" stroke="#8a6b4e" stroke-width="6"/><circle cx="260" cy="270" r="20" fill="#ffd86b"/><rect x="70" y="430" width="260" height="14" fill="#8a6b4e"/><path d="M175 430 l-10 -40 h70 l-10 40z" fill="#c97b5a"/><path d="M200 390 q-30 -40 -10 -80 M200 390 q25 -35 15 -75 M200 390 q-5 -45 0 -70" stroke="${b}" stroke-width="6" fill="none" stroke-linecap="round"/>${[[190, 312], [215, 318], [200, 322]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="6" fill="${b}"/>`).join('')}`,
  },
  snowfield: {
    months: [12, 1, 2], tags: ['morning', 'afternoon', 'evening'],
    palettes: [['#cfdcec', '#2f5d50', '#1d2433'], ['#dfe7f1', '#3d6b5a', '#1d2433'], ['#2f3d5c', '#3d6b5a', '#fff'], ['#e8eef5', '#4a6b8a', '#1d2433'], ['#c4d3e6', '#2f5d50', '#1d2433']],
    draw: (a, b) => `${bg(a)}<path d="M0 370 Q120 330 230 365 T400 350 V500 H0Z" fill="#fff"/><path d="M0 420 Q160 390 400 425 V500 H0Z" fill="#f2f6fb"/>${[[80, 360], [120, 372], [300, 350], [340, 362]].map(([x, y]) => `<path d="M${x} ${y} l-22 0 l22 -60 l22 60z" fill="${b}"/><path d="M${x - 12} ${y - 22} h24" stroke="#fff" stroke-width="4"/>`).join('')}${snow(36, 160, 200)}`,
  },
  moonNight: {
    tags: ['evening', 'comfort'],
    palettes: [['#1d2b4a', '#f7e7a6', '#fff'], ['#2a2245', '#ffe9a8', '#fff'], ['#16324f', '#fff1c1', '#fff'], ['#25314d', '#f4d58d', '#fff'], ['#1e2a38', '#ffe3a3', '#fff']],
    draw: (a, b) => `${bg(a)}${stars(30, 170, 200)}<circle cx="290" cy="280" r="46" fill="${b}"/><circle cx="310" cy="268" r="44" fill="${a}"/><path d="M0 410 Q110 360 220 400 T400 395 V500 H0Z" fill="#101a2c"/><rect x="150" y="380" width="40" height="30" fill="#0b1220"/><rect x="162" y="390" width="14" height="12" fill="${b}" opacity=".9"/>`,
  },
  rain: {
    months: [5, 6, 7, 8, 9], tags: ['afternoon', 'comfort'],
    palettes: [['#d7e3ea', '#e76f51', '#1d2b36'], ['#dfe6ee', '#f2c14e', '#1d2b36'], ['#cfd9e3', '#2a9d8f', '#1d2b36'], ['#e4e7ee', '#7b4ea3', '#1d2b36'], ['#d3e0e6', '#c8363a', '#1d2b36']],
    draw: (a, b) => `${bg(a)}${range(40).map((i) => `<path d="M${(i * 71) % 400} ${((i * 37) % 260) + 170} l-6 18" stroke="#7d98b3" stroke-width="2" opacity=".6"/>`).join('')}<path d="M120 340 q80 -90 160 0 q-20 -14 -40 0 q-20 -14 -40 0 q-20 -14 -40 0 q-20 -14 -40 0z" fill="${b}"/><path d="M200 340 v80 q0 14 -14 14 q-12 0 -12 -12" stroke="#3a3a3a" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="200" cy="465" rx="140" ry="10" fill="#7d98b3" opacity=".3"/>`,
  },
  leaves: {
    months: [9, 10, 11], tags: ['morning', 'afternoon', 'evening'],
    palettes: [['#fbefe1', '#d1495b', '#3a2a20'], ['#f6ead8', '#e07a26', '#3a2a20'], ['#f4ecdf', '#b5651d', '#3a2a20'], ['#efe9e1', '#c0392b', '#2a2018'], ['#fdf3e2', '#d98e04', '#3a2a20']],
    draw: (a, b) => `${bg(a)}${[[80, 300, 20], [160, 360, -30], [270, 290, 50], [320, 390, 10], [120, 430, 70], [230, 440, -10], [60, 390, -50], [350, 320, 30]].map(([x, y, r], i) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${0.8 + (i % 3) * 0.2})"><path d="M0 -24 L6 -8 L20 -12 L12 0 L22 8 L6 8 L0 24 L-6 8 L-22 8 L-12 0 L-20 -12 L-6 -8Z" fill="${i % 2 ? b : '#e9a23b'}"/><path d="M0 -20 V26" stroke="#5a3e2b" stroke-width="1.5"/></g>`).join('')}<rect y="470" width="400" height="30" fill="#c9a47a" opacity=".4"/>`,
  },
  blossom: {
    months: [3, 4], tags: ['morning', 'afternoon', 'cheer', 'celebrate'],
    palettes: [['#fdf0f3', '#f4a7b9', '#3a2a30'], ['#eef5fb', '#f6b8c8', '#1d2433'], ['#fff6ef', '#f29cb2', '#3a2a20'], ['#f4f0fa', '#f5b5c9', '#2e1a36'], ['#f2f8ee', '#f7a8be', '#1c3322']],
    draw: (a, b) => `${bg(a)}<path d="M400 300 Q300 320 230 380 Q180 420 120 430 M300 330 Q290 380 320 420 M230 380 Q240 340 200 310" stroke="#5a3e2b" stroke-width="7" fill="none" stroke-linecap="round"/>${[[230, 380], [300, 330], [200, 310], [320, 420], [120, 430], [260, 355], [350, 310], [160, 410]].map(([x, y]) => flower5(x, y, 9, b, '#f7d76b')).join('')}${range(8).map((i) => `<ellipse cx="${(i * 61) % 380 + 10}" cy="${(i * 47) % 120 + 200}" rx="5" ry="3" fill="${b}" transform="rotate(${i * 40} ${(i * 61) % 380 + 10} ${(i * 47) % 120 + 200})"/>`).join('')}`,
  },
  tulips: {
    months: [3, 4, 5], tags: ['morning', 'afternoon', 'thanks', 'celebrate'],
    palettes: [['#fdf6ec', '#e63946', '#3a1f14'], ['#eef4fb', '#f4a261', '#1d2433'], ['#f6f1fb', '#b5179e', '#2e1a36'], ['#f1f8ee', '#ff7b9c', '#1c3322'], ['#fff9e8', '#e76f51', '#3a2a20']],
    draw: (a, b) => `${bg(a)}${[90, 150, 210, 270, 330].map((x, i) => `<path d="M${x} 470 V${360 + (i % 2) * 20}" stroke="#3d7a45" stroke-width="5"/><path d="M${x} 440 q-25 -10 -30 -35 q22 5 30 25" fill="#4f9a5a"/><path d="M${x - 18} ${345 + (i % 2) * 20} q0 30 18 30 q18 0 18 -30 l-9 10 l-9 -14 l-9 14z" fill="${i % 2 ? '#f2c14e' : b}"/>`).join('')}<rect y="470" width="400" height="30" fill="#8a6b4e"/>`,
  },
  sea: {
    months: [6, 7, 8], tags: ['morning', 'afternoon', 'cheer'],
    palettes: [['#cdeefc', '#1f6f9f', '#0f2a3d'], ['#ffe3cf', '#2a7ab0', '#0f2a3d'], ['#d9f2f0', '#168aad', '#0f2a3d'], ['#e5f1fb', '#2b59c3', '#0f2a3d'], ['#fff1d6', '#2a9d8f', '#0f2a3d']],
    draw: (a, b) => `${bg(a)}<circle cx="300" cy="320" r="36" fill="#ffcf5a"/><rect y="350" width="400" height="150" fill="${b}"/>${range(4).map((i) => `<path d="M0 ${370 + i * 30} q25 -10 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" stroke="#fff" stroke-width="3" fill="none" opacity="${0.7 - i * 0.12}"/>`).join('')}<path d="M90 345 l30 -50 l0 50z" fill="#fff"/><path d="M80 348 h50 l-8 10 h-34z" fill="#c8363a"/>`,
  },
  mountains: {
    tags: ['morning', 'afternoon', 'cheer'],
    palettes: [['#e6f0f5', '#3d6b5a', '#1c3322'], ['#fbeee0', '#6b4f8a', '#2e1a36'], ['#eaf3e6', '#2f5d50', '#1c3322'], ['#f1efe9', '#4a6b8a', '#1d2433'], ['#fdf0e3', '#a05a3a', '#3a2a20']],
    draw: (a, b) => `${bg(a)}<path d="M0 420 L90 300 L160 370 L250 260 L400 410 V500 H0Z" fill="${b}" opacity=".55"/><path d="M0 460 L120 360 L200 420 L300 340 L400 440 V500 H0Z" fill="${b}"/><path d="M250 260 l-22 30 l12 -4 l10 10 l10 -10 l12 4z" fill="#fff"/><circle cx="90" cy="250" r="26" fill="#ffd27a" opacity=".9"/>`,
  },
  sunflower: {
    months: [7, 8], tags: ['morning', 'afternoon', 'cheer'],
    palettes: [['#e5f3fb', '#f2b705', '#1d2b36'], ['#fff7e6', '#f4a300', '#3a2a20'], ['#eef8ee', '#f2c14e', '#1c3322'], ['#fdf2e9', '#ffb703', '#3a2a20'], ['#e9f0fb', '#f9c74f', '#1d2433']],
    draw: (a, b) => `${bg(a)}${[[130, 330, 1], [270, 300, 1.2], [205, 380, 0.8]].map(([x, y, s]) => `<path d="M${x} ${y} V500" stroke="#3d7a45" stroke-width="${6 * s}"/><path d="M${x} ${y + 70} q30 -20 50 0 q-30 15 -50 0" fill="#4f9a5a"/><g transform="translate(${x} ${y}) scale(${s})">${range(12).map((i) => `<ellipse cx="0" cy="-30" rx="9" ry="20" fill="${b}" transform="rotate(${i * 30})"/>`).join('')}<circle r="20" fill="#6b4226"/></g>`).join('')}`,
  },
  stars: {
    tags: ['evening'],
    palettes: [['#1b2340', '#ffd86b', '#fff'], ['#241b3a', '#ffe29a', '#fff'], ['#122436', '#ffd27a', '#fff'], ['#2a2a48', '#fff0a8', '#fff'], ['#1a2a2f', '#ffe08a', '#fff']],
    draw: (a, b) => `${bg(a)}${stars(50, 160, 260)}${[[110, 240], [150, 260], [190, 235], [230, 270], [270, 250]].map(([x, y], i, arr) => `<circle cx="${x}" cy="${y}" r="4" fill="${b}"/>${i ? `<path d="M${arr[i - 1][0]} ${arr[i - 1][1]} L${x} ${y}" stroke="${b}" stroke-width="1" opacity=".5"/>` : ''}`).join('')}<path d="M0 440 Q200 400 400 440 V500 H0Z" fill="#0b1220"/><path d="M260 420 l30 -26 l30 26 v20 h-60z" fill="#141c2e"/><rect x="282" y="420" width="16" height="14" fill="${b}"/>`,
  },
  cake: {
    tags: ['birthday', 'celebrate'],
    palettes: [['#fdf0f3', '#e05a7a', '#3a2a30'], ['#eef5fb', '#5c8bd6', '#1d2433'], ['#fff6e5', '#f4a261', '#3a2a20'], ['#f2f8ee', '#2a9d8f', '#1c3322'], ['#f5f0fb', '#9d4edd', '#2e1a36']],
    draw: (a, b) => `${bg(a)}<ellipse cx="200" cy="450" rx="140" ry="16" fill="#000" opacity=".07"/><rect x="100" y="370" width="200" height="80" rx="10" fill="${b}"/><rect x="130" y="320" width="140" height="56" rx="8" fill="#fff6ee"/><path d="M100 390 q25 18 50 0 t50 0 t50 0 t50 0" stroke="#fff" stroke-width="8" fill="none"/>${[160, 200, 240].map((x, i) => `<rect x="${x - 4}" y="285" width="8" height="35" fill="${['#f2c14e', '#7cb07f', '#5c8bd6'][i]}"/><path d="M${x} 270 q8 10 0 16 q-8 -6 0 -16" fill="#ffb703"/>`).join('')}${[[140, 345], [180, 350], [220, 345], [260, 350]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${b}"/>`).join('')}`,
  },
  balloons: {
    tags: ['birthday', 'celebrate', 'cheer'],
    palettes: [['#f3f7fd', '#e63946', '#1d2433'], ['#fff6ec', '#2a9d8f', '#3a2a20'], ['#f6f1fb', '#f4a261', '#2e1a36'], ['#eef8f1', '#e05a7a', '#1c3322'], ['#fdf2f2', '#457b9d', '#3a1f14']],
    draw: (a, b) => `${bg(a)}${[[130, 300, b], [200, 270, '#f2c14e'], [270, 310, '#5c8bd6'], [170, 340, '#7cb07f'], [240, 350, '#f3a6b8']].map(([x, y, c]) => `<path d="M${x} ${y + 42} q-8 40 6 80 q10 30 -4 60" stroke="#666" stroke-width="1.2" fill="none"/><ellipse cx="${x}" cy="${y}" rx="30" ry="38" fill="${c}"/><path d="M${x - 5} ${y + 37} h10 l-5 8z" fill="${c}"/><ellipse cx="${x - 10}" cy="${y - 14}" rx="7" ry="11" fill="#fff" opacity=".35"/>`).join('')}`,
  },
  gift: {
    tags: ['thanks', 'celebrate', 'birthday'],
    palettes: [['#f6f1ea', '#c8363a', '#3a1f14'], ['#eef3fb', '#2c5aa0', '#1d2433'], ['#f1f8ee', '#2f7d4a', '#1c3322'], ['#fbf0f5', '#b5179e', '#2e1a36'], ['#fff8e8', '#e76f51', '#3a2a20']],
    draw: (a, b) => `${bg(a)}<ellipse cx="200" cy="455" rx="120" ry="12" fill="#000" opacity=".07"/><rect x="110" y="340" width="180" height="110" fill="${b}"/><rect x="100" y="315" width="200" height="34" fill="${b}"/><rect x="185" y="315" width="30" height="135" fill="#f2c14e"/><path d="M200 315 q-50 -60 -60 -20 q0 20 60 20 q60 0 60 -20 q-10 -40 -60 20" fill="none" stroke="#f2c14e" stroke-width="8"/>`,
  },
  clover: {
    tags: ['cheer', 'morning'],
    palettes: [['#f1f8ee', '#3d9a5a', '#1c3322'], ['#fdf8ec', '#2f7d4a', '#3a2a20'], ['#eef5fb', '#40916c', '#1d2433'], ['#f7f3ea', '#52b788', '#2a2018'], ['#f6f1fb', '#2d6a4f', '#2e1a36']],
    draw: (a, b) => `${bg(a)}<path d="M200 470 q-10 -60 0 -110" stroke="${b}" stroke-width="6" fill="none"/>${[0, 90, 180, 270].map((d) => `<g transform="translate(200 340) rotate(${d})"><path d="M0 0 q-38 -12 -30 -40 q10 -18 30 -4 q20 -14 30 4 q8 28 -30 40" fill="${b}"/></g>`).join('')}<circle cx="200" cy="340" r="6" fill="#1c3322" opacity=".3"/>${range(6).map((i) => `<path d="M${40 + i * 64} 480 q6 -20 0 -34" stroke="${b}" stroke-width="3" fill="none" opacity=".5"/>`).join('')}`,
  },
  blanket: {
    months: [10, 11, 12, 1, 2, 3], tags: ['evening', 'comfort'],
    palettes: [['#f4ebe1', '#c8553d', '#3a2a20'], ['#ebeff5', '#4a6b8a', '#1d2433'], ['#f1ece4', '#7a8b5a', '#2a2018'], ['#f5eef5', '#9d6b9a', '#2e1a36'], ['#f6efe4', '#b5651d', '#3a2a20']],
    draw: (a, b) => `${bg(a)}<path d="M40 380 q160 -40 320 0 v90 h-320z" fill="${b}"/>${range(6).map((i) => `<path d="M${60 + i * 52} 372 v100" stroke="#fff" stroke-width="3" opacity=".35" stroke-dasharray="6 6"/>`).join('')}<path d="M250 330 h60 v40 q0 26 -30 26 q-30 0 -30 -26z" fill="#fff"/><path d="M310 340 q22 0 20 16 q-2 12 -20 10" fill="none" stroke="#fff" stroke-width="6"/><path d="M270 320 q8 -14 0 -28 M290 320 q8 -14 0 -28" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>`,
  },
  bench: {
    tags: ['afternoon', 'comfort'],
    palettes: [['#eef5ea', '#4f9a5a', '#1c3322'], ['#fbf2e4', '#d98e04', '#3a2a20'], ['#eef1f6', '#5c8bd6', '#1d2433'], ['#f6efe9', '#c0392b', '#3a2a20'], ['#f2f6ee', '#2a9d8f', '#1c3322']],
    draw: (a, b) => `${bg(a)}<rect y="440" width="400" height="60" fill="#c9b79c" opacity=".5"/><path d="M90 440 V250" stroke="#6b4a33" stroke-width="16"/><circle cx="90" cy="230" r="60" fill="${b}"/><circle cx="50" cy="270" r="40" fill="${b}" opacity=".85"/><circle cx="135" cy="265" r="42" fill="${b}" opacity=".85"/><rect x="180" y="380" width="170" height="12" rx="3" fill="#8a6b4e"/><rect x="180" y="355" width="170" height="10" rx="3" fill="#8a6b4e"/><path d="M195 392 v48 M335 392 v48" stroke="#4a3a2c" stroke-width="6"/>`,
  },
  rainbow: {
    months: [5, 6, 7, 8, 9], tags: ['cheer', 'afternoon', 'celebrate'],
    palettes: [['#e5f3fb', '#fff', '#1d2b36'], ['#fdf6ec', '#fff', '#3a2a20'], ['#eef8f1', '#fff', '#1c3322'], ['#f3eefb', '#fff', '#2e1a36'], ['#eaf1f8', '#fff', '#1d2433']],
    draw: (a, b) => `${bg(a)}${['#e63946', '#f4a261', '#f2c14e', '#7cb07f', '#5c8bd6', '#7b4ea3'].map((c, i) => `<path d="M${50 + i * 14} 460 A${150 - i * 14} ${150 - i * 14} 0 0 1 ${350 - i * 14} 460" stroke="${c}" stroke-width="14" fill="none"/>`).join('')}<g fill="${b}"><ellipse cx="70" cy="455" rx="50" ry="22"/><ellipse cx="330" cy="455" rx="50" ry="22"/><ellipse cx="100" cy="440" rx="30" ry="20"/><ellipse cx="300" cy="440" rx="30" ry="20"/></g>`,
  },
  letter: {
    tags: ['thanks', 'comfort', 'morning'],
    palettes: [['#f7f1e8', '#c8363a', '#3a2a20'], ['#eef3fb', '#2c5aa0', '#1d2433'], ['#f1f8ee', '#2f7d4a', '#1c3322'], ['#fbf0f5', '#b84f8a', '#2e1a36'], ['#fff8e8', '#e07a26', '#3a2a20']],
    draw: (a, b) => `${bg(a)}<g transform="translate(200 370) rotate(-6)"><rect x="-120" y="-70" width="240" height="150" rx="6" fill="#fff" stroke="#e2d6c6" stroke-width="2"/><path d="M-120 -70 L0 20 L120 -70" fill="none" stroke="#e2d6c6" stroke-width="2"/><rect x="70" y="-60" width="38" height="44" fill="${b}" opacity=".85"/>${flower5(89, -38, 5, '#fff', '#f2c14e')}<circle cx="0" cy="20" r="16" fill="${b}"/></g>`,
  },
  bird: {
    months: [3, 4, 5, 6], tags: ['morning'],
    palettes: [['#eef6fb', '#f4a261', '#1d2433'], ['#fdf5ea', '#2a9d8f', '#3a2a20'], ['#f2f8ee', '#e76f51', '#1c3322'], ['#f6f1fb', '#f2c14e', '#2e1a36'], ['#fff7ef', '#5c8bd6', '#3a2a20']],
    draw: (a, b) => `${bg(a)}<path d="M0 360 Q160 330 400 380" stroke="#6b4a33" stroke-width="8" fill="none"/>${[[60, 352], [330, 372], [370, 378]].map(([x, y]) => `<ellipse cx="${x}" cy="${y - 10}" rx="12" ry="7" fill="#7cb07f" transform="rotate(-30 ${x} ${y - 10})"/>`).join('')}<g transform="translate(200 322)"><ellipse rx="34" ry="26" fill="${b}"/><circle cx="24" cy="-18" r="16" fill="${b}"/><path d="M38 -18 l12 4 -12 4z" fill="#f2c14e"/><circle cx="28" cy="-21" r="2.5" fill="#222"/><path d="M-30 -4 l-30 -10 0 16z" fill="${b}"/><path d="M-6 -6 q12 14 24 0" fill="#fff" opacity=".5"/><path d="M0 26 v12 M10 26 v12" stroke="#6b4a33" stroke-width="2"/></g>`,
  },
  fullMoon: {
    months: [2, 9], tags: ['evening', 'holiday', 'chuseok'],
    palettes: [['#1d2b4a', '#ffe08a', '#fff'], ['#2a2245', '#ffd56b', '#fff'], ['#16324f', '#fff0b3', '#fff'], ['#2b2a4c', '#ffe7a0', '#fff'], ['#1e2f3a', '#ffd98a', '#fff']],
    draw: (a, b) => `${bg(a)}${stars(20, 160, 120)}<circle cx="200" cy="300" r="70" fill="${b}"/><circle cx="200" cy="300" r="90" fill="${b}" opacity=".15"/><path d="M0 420 Q100 370 200 410 T400 400 V500 H0Z" fill="#101a2c"/>${[[90, 395], [300, 398]].map(([x, y]) => `<path d="M${x} ${y} v-30" stroke="#0b1220" stroke-width="5"/><circle cx="${x}" cy="${y - 40}" r="18" fill="#0b1220"/>`).join('')}`,
  },
  persimmon: {
    months: [10, 11], tags: ['afternoon', 'holiday', 'chuseok', 'thanks'],
    palettes: [['#eaf2f8', '#f08a24', '#1d2433'], ['#fbf1e4', '#e8742c', '#3a2a20'], ['#f1f5ee', '#f3902b', '#1c3322'], ['#f4f0fa', '#ef7d22', '#2e1a36'], ['#fdf6ea', '#f28c28', '#3a2a20']],
    draw: (a, b) => `${bg(a)}<path d="M400 260 Q280 290 200 350 Q140 400 40 410 M280 300 Q300 360 270 420 M200 350 Q180 300 140 290" stroke="#4a3528" stroke-width="7" fill="none" stroke-linecap="round"/>${[[270, 420], [140, 290], [40, 410], [210, 375], [330, 300], [110, 405]].map(([x, y]) => `<circle cx="${x}" cy="${y + 14}" r="18" fill="${b}"/><path d="M${x - 9} ${y} h18 l-4 6 h-10z" fill="#3d6b3a"/>`).join('')}`,
  },
  xmasTree: {
    months: [12], tags: ['evening', 'celebrate', 'holiday'],
    palettes: [['#1f3a2f', '#f2c14e', '#fff'], ['#2a2245', '#ffd56b', '#fff'], ['#f6f0e6', '#c8363a', '#1c3322'], ['#16324f', '#ffe08a', '#fff'], ['#eef3ee', '#c8363a', '#1c3322']],
    draw: (a, b) => `${bg(a)}${snow(24, 160, 260, 0.6)}<path d="M200 230 L280 330 H250 L300 400 H260 L320 460 H80 L140 400 H100 L150 330 H120Z" fill="#2f7d4a"/><rect x="188" y="460" width="24" height="26" fill="#6b4a33"/><path d="M200 214 l6 12 13 2 -9 9 2 13 -12 -6 -12 6 2 -13 -9 -9 13 -2z" fill="${b}"/>${[[180, 300], [220, 340], [170, 380], [240, 410], [150, 440], [250, 445], [205, 420]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="6" fill="${['#c8363a', '#f2c14e', '#5c8bd6', '#fff'][i % 4]}"/>`).join('')}`,
  },
  sprout: {
    months: [3, 4, 5], tags: ['cheer', 'morning'],
    palettes: [['#f3f8ee', '#4f9a5a', '#1c3322'], ['#fdf6ec', '#3d9a5a', '#3a2a20'], ['#eef4fb', '#52b788', '#1d2433'], ['#f7f1ea', '#2f7d4a', '#2a2018'], ['#f6f1fb', '#40916c', '#2e1a36']],
    draw: (a, b) => `${bg(a)}<path d="M140 380 h120 l-14 80 h-92z" fill="#c97b5a"/><rect x="132" y="370" width="136" height="18" rx="4" fill="#b8694a"/><path d="M200 370 v-60" stroke="${b}" stroke-width="6"/><path d="M200 330 q-50 -10 -60 -50 q45 0 60 40" fill="${b}"/><path d="M200 314 q40 -16 56 -56 q-46 6 -56 46" fill="${b}"/><circle cx="300" cy="260" r="26" fill="#ffd27a" opacity=".85"/>`,
  },
  // 어버이날·스승의 날(기획 시안 #1958, 12/28). 날마다 고르는 장면에는 넣지 않는다(tags에 아침·오후·저녁 없음).
  carnation: {
    months: [4, 5], tags: ['thanks', 'may'],
    palettes: [['#fbeef0',  '#d6334a',  '#3a1f24'],  ['#fff4f6',  '#f07a96',  '#3a1f24'],  ['#fdf6ea',  '#d6334a',  '#3a2a20'],  ['#eef1f6',  '#e05a7a',  '#1d2433'],  ['#f3eefb',  '#d6334a',  '#2e1a36']],
    draw: (a, b) => `${bg(a)}${carnationFlower(200, 300, 1.6, b)}`,
  },
  bouquet: {
    months: [4, 5], tags: ['thanks', 'may'],
    palettes: [['#fdf6ea',  '#e05a7a',  '#3a2a20'],  ['#f3eefb',  '#d6334a',  '#2e1a36'],  ['#fdf6ea',  '#d6334a',  '#3a2a20'],  ['#fff4f6',  '#e8a0b0',  '#3a1f24'],  ['#eef1f6',  '#e05a7a',  '#1d2433']],
    draw: (a, b) => `${bg(a)}${carnationFlower(160, 300, 1.1, b)}${carnationFlower(240, 295, 1.1, b)}${carnationFlower(200, 275, 1.2, '#f3a6b8')}<path d="M140 380 L260 380 L225 470 L175 470Z" fill="#fff" opacity=".9"/><path d="M175 410 Q200 425 225 410" stroke="${b}" stroke-width="6" fill="none"/>`,
  },
  envelope: {
    months: [4, 5], tags: ['thanks', 'may'],
    palettes: [['#eaf2fb',  '#d6334a',  '#1d2433'],  ['#fdf3e7',  '#e05a7a',  '#3a2a20'],  ['#eef1f6',  '#d6334a',  '#1d2433'],  ['#f3eefb',  '#d6334a',  '#2e1a36'],  ['#fdf6ea',  '#d6334a',  '#3a2a20']],
    draw: (a, b) => `${bg(a)}<g transform="translate(200 350) rotate(-6)"><rect x="-120" y="-70" width="240" height="150" rx="6" fill="#fff" stroke="#d8cdbd"/><path d="M-120 -70 L0 20 L120 -70" fill="none" stroke="#d8cdbd" stroke-width="3"/><circle cx="0" cy="20" r="20" fill="${b}"/>${carnationFlower(0, 8, 0.28, '#fff')}</g>`,
  },
  chalkboard: {
    months: [4, 5], tags: ['thanks', 'may'],
    palettes: [['#f3f6ee',  '#d6334a',  '#1c3322'],  ['#eaf2fb',  '#f07a96',  '#1d2433'],  ['#f2efe8',  '#d6334a',  '#2a2018'],  ['#fdf6ea',  '#d6334a',  '#3a2a20'],  ['#eef1f6',  '#e05a7a',  '#1d2433']],
    draw: (a, b) => `${bg(a)}<rect x="60" y="270" width="280" height="170" rx="6" fill="#2f4a3a" stroke="#8a6a44" stroke-width="10"/><path d="M90 320 Q140 300 180 322 M90 360 Q150 345 230 362" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none"/><rect x="250" y="425" width="40" height="8" fill="#fff"/>${carnationFlower(300, 345, 0.55, b)}`,
  },
  warmTea: {
    months: [4, 5], tags: ['thanks', 'may'],
    palettes: [['#f4ede2',  '#d6334a',  '#2a2018'],  ['#e9f1f6',  '#d6334a',  '#1d2433'],  ['#f4ede2',  '#e05a7a',  '#2a2018'],  ['#fdf6ea',  '#d6334a',  '#3a2a20'],  ['#eef1f6',  '#e05a7a',  '#1d2433']],
    draw: (a, b) => `${bg(a)}<ellipse cx="200" cy="440" rx="120" ry="16" fill="#000" opacity=".08"/><path d="M130 340 L270 340 L255 430 Q200 445 145 430Z" fill="#fff" stroke="#d8cdbd" stroke-width="3"/><path d="M270 360 Q310 365 300 395 Q290 415 262 410" stroke="#d8cdbd" stroke-width="8" fill="none"/><path d="M180 320 Q170 295 185 275 M215 320 Q205 290 222 268" stroke="${b}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>`,
  },
  flowerPot: {
    months: [4, 5], tags: ['thanks', 'may'],
    palettes: [['#eef6ee',  '#d6334a',  '#1c3322'],  ['#f2efe8',  '#e8a0b0',  '#3a2a20'],  ['#eef6ee',  '#e05a7a',  '#1c3322'],  ['#fdf6ea',  '#d6334a',  '#3a2a20'],  ['#eef1f6',  '#e05a7a',  '#1d2433']],
    draw: (a, b) => `${bg(a)}<path d="M150 400 L250 400 L238 470 L162 470Z" fill="#c9774a"/><rect x="142" y="388" width="116" height="18" rx="4" fill="#b5653c"/>${carnationFlower(180, 300, 0.9, b)}${carnationFlower(222, 290, 0.95, '#f3a6b8')}`,
  },
};

export const SCENE_IDS = Object.keys(SCENES);

/** 그 달에 어울리고 그 tag가 있는 장면들. */
export function scenesFor(month, tag) {
  return SCENE_IDS.filter((id) => {
    const s = SCENES[id];
    return (!s.months || s.months.includes(month)) && (!tag || s.tags.includes(tag));
  });
}

/** SVG 문서 한 장(카드 크기 400×500). uid는 한 화면에 여러 장일 때 그라디언트 이름이 겹치지 않게. */
export function sceneSvg(sceneId, paletteIndex = 0, uid = 's') {
  const s = SCENES[sceneId] || SCENES.morningSky;
  const [a, b] = s.palettes[paletteIndex % s.palettes.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="400" height="500">${s.draw(a, b, uid)}</svg>`;
}

export function inkOf(sceneId, paletteIndex = 0) {
  const s = SCENES[sceneId] || SCENES.morningSky;
  return s.palettes[paletteIndex % s.palettes.length][2];
}
