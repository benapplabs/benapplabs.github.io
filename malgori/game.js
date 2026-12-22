// 말고리 게임 규칙 (화면과 상관없는 순수 함수). 화면은 app.js, 시험은 test/game.test.mjs.
// 문제 한 개: { n: 회차(1부터), w: [낱말 7개], x: [헷갈리는 조각 4개], h: 어려움 }
// 빈칸 넷 = 2~5번째 낱말의 끝 글자(= 다음 낱말의 첫 글자).

export const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
export const cho = (s) => CHO[Math.floor((s.charCodeAt(0) - 0xac00) / 588)];

const DAY = 86400000;
const KST = 9 * 3600000;

/** 한국 시간 날짜 'YYYY-MM-DD'. 문제는 한국 자정에 바뀐다. */
export function kstDate(now = Date.now()) {
  return new Date(now + KST).toISOString().slice(0, 10);
}

/** 두 날짜('YYYY-MM-DD') 사이 날 수 (b - a). */
export function daysBetween(a, b) {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / DAY);
}

export function addDays(date, k) {
  return new Date(Date.parse(date + 'T00:00:00Z') + k * DAY).toISOString().slice(0, 10);
}

/** 다음 한국 자정까지 남은 밀리초. */
export function msToNextKstMidnight(now = Date.now()) {
  const t = now + KST;
  return DAY - (t % DAY);
}

/**
 * 그 날의 문제. 시작일 전이면 1회. 문제가 모자라면 처음부터 돌린다(쌓기가 늦었을 때의 안전망).
 * 돌아온 n은 시작일부터 센 회차라 계속 커진다.
 */
export function problemFor(data, date) {
  const diff = Math.max(0, daysBetween(data.start, date));
  const i = diff % data.days.length;
  const p = data.days[i];
  return { ...p, w: p.w || unseal(p.e, i), n: diff + 1, date: addDays(data.start, diff) };
}

// 공개 문제 파일에서 답 사슬을 바로 읽지 못하게 가린다(12/22, 마케팅 창 지적).
// 비밀은 아니다(앱이 풀어 쓴다). 파일을 열어 본 사람이 우연히 앞날 답을 보지 않게 하는 정도.
const mask = (i, k) => (i * 7919 + k * 131 + 0x5a5a) & 0xffff;
export function seal(w, i) {
  const s = w.join('|');
  let out = '';
  for (let k = 0; k < s.length; k++) out += (s.charCodeAt(k) ^ mask(i, k)).toString(16).padStart(4, '0');
  return out;
}
export function unseal(e, i) {
  let s = '';
  for (let k = 0; k * 4 < e.length; k++) s += String.fromCharCode(parseInt(e.slice(k * 4, k * 4 + 4), 16) ^ mask(i, k));
  return s.split('|');
}

export const answers = (p) => p.w.slice(1, 5).map((w) => w[1]);

/** 조각 여덟 개를 날마다 같은 순서로 섞는다(모두 같은 판을 본다). */
export function tiles(p) {
  let seed = 0;
  for (const w of p.w) seed = (seed * 31 + w.charCodeAt(0) + w.charCodeAt(1)) >>> 0;
  const rand = () => ((seed = (seed * 1103515245 + 12345) >>> 0) >>> 8) / 0x1000000;
  const a = [...answers(p), ...p.x];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function newGame() {
  // rows: 맞춰 볼 때마다 한 줄. 칸마다 g(맞음) y(틀림·힌트) w(아직 모름)
  return { fill: [null, null, null, null], lock: [false, false, false, false], rows: [], hint: -1, sel: 0, done: false };
}

const nextOpen = (g, from) => {
  for (let k = 0; k < 4; k++) {
    const i = (from + k) % 4;
    if (!g.fill[i] && !g.lock[i]) return i;
  }
  return -1;
};

export function select(g, i) {
  if (g.done || g.lock[i]) return g;
  return { ...g, sel: i };
}

/** 고른 빈칸에 조각을 넣고 다음 빈칸으로 간다. 이미 찬 칸이면 바꾼다. */
export function place(g, ch) {
  if (g.done) return g;
  let i = g.sel;
  if (i < 0 || g.lock[i]) i = nextOpen(g, 0);
  if (i < 0) return g;
  const fill = [...g.fill];
  fill[i] = ch;
  const ng = { ...g, fill };
  const nx = nextOpen(ng, i + 1);
  return { ...ng, sel: nx < 0 ? i : nx };
}

/** 고른 칸(비었으면 그 앞의 찬 칸)을 지운다. 힌트 칸은 지우지 않는다. */
export function erase(g) {
  if (g.done) return g;
  let i = g.sel;
  if (i < 0 || g.lock[i] || !g.fill[i]) {
    i = -1;
    for (let k = 3; k >= 0; k--) if (g.fill[k] && !g.lock[k] && (g.sel < 0 || k <= g.sel)) { i = k; break; }
    if (i < 0) for (let k = 3; k >= 0; k--) if (g.fill[k] && !g.lock[k]) { i = k; break; }
  }
  if (i < 0) return g;
  const fill = [...g.fill];
  fill[i] = null;
  return { ...g, fill, sel: i };
}

/** 쓰이고 있는 조각 수(같은 글자가 둘이면 둘). 조각 단추를 흐리게 할 때 쓴다. */
export function usedCount(g, ch) {
  return g.fill.filter((f) => f === ch).length;
}

/**
 * 맞춰 보기. 앞에서부터 보아 처음 틀린 칸까지만 알려 준다("○번째 빈칸부터 다시").
 * 그 뒤 칸은 판정하지 않고 비운다(힌트 칸은 남긴다).
 */
export function check(g, p) {
  if (g.done) return { g, result: 'done' };
  if (g.fill.some((f) => !f)) return { g, result: 'incomplete' };
  const a = answers(p);
  const wrong = g.fill.findIndex((f, i) => f !== a[i]);
  const row = g.fill.map((f, i) => {
    if (g.lock[i]) return 'y';
    if (wrong < 0 || i < wrong) return 'g';
    return i === wrong ? 'y' : 'w';
  });
  const rows = [...g.rows, row.join('')];
  if (wrong < 0) return { g: { ...g, rows, done: true, sel: -1 }, result: 'solved' };
  const fill = g.fill.map((f, i) => (i < wrong || g.lock[i] ? f : null));
  return { g: { ...g, fill, rows, sel: wrong }, result: 'wrong', at: wrong };
}

/** 힌트 하나(한 판에 한 번): 고른 칸(아니면 처음 빈 칸)의 글자를 넣고 잠근다. */
export function useHint(g, p) {
  if (g.done || g.hint >= 0) return g;
  const a = answers(p);
  const need = (k) => k >= 0 && !g.lock[k] && g.fill[k] !== a[k];
  let i = need(g.sel) ? g.sel : nextOpen(g, 0);
  if (i < 0) i = g.fill.findIndex((f, k) => f !== a[k]); // 다 찼으면 처음 틀린 칸
  if (i < 0) return g; // 다 맞게 채웠으면 힌트가 필요 없다
  const fill = [...g.fill];
  const lock = [...g.lock];
  fill[i] = a[i];
  lock[i] = true;
  const ng = { ...g, fill, lock, hint: i };
  const nx = nextOpen(ng, i + 1);
  return { ...ng, sel: nx < 0 ? -1 : nx };
}

export const tries = (g) => g.rows.length;

/** 맨 끝 결과 칸(공유 격자 마지막 줄과 같다): 힌트를 썼거나 한 번이라도 틀린 칸은 y. */
export function finalMarks(g) {
  const m = ['g', 'g', 'g', 'g'];
  for (const r of g.rows) [...r].forEach((c, i) => { if (c === 'y') m[i] = 'y'; });
  if (g.hint >= 0) m[g.hint] = 'y';
  return m.join('');
}

const EMO = { g: '🟩', y: '🟨', w: '⬜' };
export const rowEmoji = (r) => [...r].map((c) => EMO[c] || '⬜').join('');

export const MAX_ROWS = 5;
/** 격자 줄: 다섯 줄이 넘으면 앞 줄을 줄이고 "…"를 둔다(단톡방에서 다섯 줄 안팎). */
export function gridRows(rows) {
  if (rows.length <= MAX_ROWS) return rows;
  return [...rows.slice(0, 1), '…', ...rows.slice(-(MAX_ROWS - 2))];
}

/** 보낼 글. 답 글자는 들어가지 않는다. */
export function shareText({ n, g, streak, url }) {
  const t = tries(g);
  const head = `말고리 #${n}  ${t === 1 ? '한 번에' : t + '번 만에'} 이었어요${g.hint >= 0 ? ' (힌트 1)' : ''}`;
  const lines = [head, ...gridRows(g.rows).map((r) => (r === '…' ? '…' : rowEmoji(r)))];
  if (streak >= 3) lines.push(`🔥 ${streak}일째`);
  if (url) lines.push(url);
  return lines.join('\n');
}

// ── 링크 ──────────────────────────────────────────────

const S_RE = /^[a-z0-9]{8}$/;
const OURS_RE = /^(ad|post)-[a-z0-9-]{1,17}$/;

/** 보낼 때마다 새 무작위 8글자. 이름·내용·기기 정보는 넣지 않는다. */
export function randomS(rand = Math.random) {
  const cs = 'abcdefghijkmnpqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < 8; i++) s += cs[Math.floor(rand() * cs.length)];
  return s;
}

/** 링크의 s 값에서 들어온 길. 우리 게시·광고는 앞머리(ad·post), 그 밖의 올바른 값은 share. */
export function srcOf(s) {
  if (!s) return 'direct';
  if (OURS_RE.test(s)) return s.split('-')[0];
  if (S_RE.test(s)) return 'share';
  return 'direct';
}
export const validS = (s) => S_RE.test(s || '') || OURS_RE.test(s || '');

/** 링크에 붙일 값: 무작위 s, 회차, 격자(답 없음). */
export function shareQuery({ s, n, rows }) {
  const r = gridRows(rows).filter((x) => x !== '…').join('.');
  return `s=${s}&d=${n}&r=${r}`;
}
export const shareUrl = (base, o) => `${base}?${shareQuery(o)}`;

/** 받은 링크의 결과(격자만). 틀린 값은 버린다. */
export function readShared(params) {
  const s = params.get('s');
  const d = Number(params.get('d'));
  const r = (params.get('r') || '').split('.').filter((x) => /^[gyw]{4}$/.test(x)).slice(0, MAX_ROWS);
  if (!validS(s) || !Number.isInteger(d) || d < 1 || d > 100000 || !r.length) return null;
  return { s, n: d, rows: r };
}

// ── 기록(폰 안) ──────────────────────────────────────

/** 연속 푼 날: 오늘(또는 오늘 아직이면 어제)부터 거꾸로 이어진 날 수. */
export function streak(history, today) {
  let d = history[today]?.done ? today : addDays(today, -1);
  let k = 0;
  while (history[d]?.done) { k++; d = addDays(d, -1); }
  return k;
}

/** 처음 연 날로부터 7~13일째 다시 열면 한 번. */
export function shouldSendReturnD7(firstDate, today, alreadySent) {
  if (!firstDate || alreadySent) return false;
  const k = daysBetween(firstDate, today);
  return k >= 7 && k <= 13;
}

/** 웹·Play(TWA)·토스 구분. TWA는 첫 열림의 referrer가 android-app://<앱 id>라 세션 동안 기억한다. */
export function platformOf(referrer, remembered, fallback) {
  if (remembered) return remembered;
  if (/^android-app:\/\/com\.benapplabs\.malgori/.test(referrer || '')) return 'play';
  return fallback;
}
