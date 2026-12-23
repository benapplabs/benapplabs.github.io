// Glueword 게임 규칙 (화면과 상관없는 순수 함수). 화면은 app.js, 시험은 test/game.test.mjs.
// 말고리 엔진(apps/malgori/web/game.js)을 다시 썼다. 다른 점: 빈칸 다섯이 낱말 하나씩, 조각 열 개,
// 문제는 UTC 자정에 바뀜(영어권 기준, 한국 아침 9시), 힌트는 그 칸 낱말의 첫 글자.
// 문제 한 개: { n: 회차(1부터), w: [낱말 7개], x: [헷갈리는 조각 5개], h: 어려움, k: [합성어 6개 한국어 뜻] }
// 이웃한 두 낱말을 붙이면 진짜 합성어가 된다(w[i] + w[i+1]).

export const BLANKS = 5;
const DAY = 86400000;

/** UTC 날짜 'YYYY-MM-DD'. 문제는 UTC 자정에 바뀐다. */
export function utcDate(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}

/** 두 날짜('YYYY-MM-DD') 사이 날 수 (b - a). */
export function daysBetween(a, b) {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / DAY);
}

export function addDays(date, k) {
  return new Date(Date.parse(date + 'T00:00:00Z') + k * DAY).toISOString().slice(0, 10);
}

/** 다음 UTC 자정까지 남은 밀리초. */
export function msToNextUtcMidnight(now = Date.now()) {
  return DAY - (now % DAY);
}

/**
 * 그 날의 문제. 시작일 전이면 1회. 문제가 모자라면 처음부터 돌린다(쌓기가 늦었을 때의 안전망).
 * 돌아온 n은 시작일부터 센 회차라 계속 커진다.
 */
export function problemFor(data, date) {
  const diff = Math.max(0, daysBetween(data.start, date));
  const i = diff % data.days.length;
  const p = data.days[i];
  return { ...p, ...(p.e ? unseal(p.e, i) : {}), n: diff + 1, date: addDays(data.start, diff) };
}

// 공개 문제 파일에서 답 사슬(w)·한국어 뜻(k)을 바로 읽지 못하게 가린다(12/23, 마케팅 창 지적, 말고리 #1458과 같은 방식).
// 비밀은 아니다(앱이 그날 것을 풀어 쓴다). 파일을 열어 본 사람이 우연히 앞날 답을 보지 않게 하는 정도.
// 글자를 그날 번호만큼 민다(압축이 잘 되게 — 느린 3G에서 받는 크기가 거의 그대로).
const shift = (i) => 3 + (i % 11);
export function seal(p, i) {
  const n = shift(i);
  return [...JSON.stringify({ w: p.w, k: p.k })].map((c) => String.fromCharCode(c.charCodeAt(0) + n)).reverse().join('');
}
export function unseal(e, i) {
  const n = shift(i);
  return JSON.parse([...e].reverse().map((c) => String.fromCharCode(c.charCodeAt(0) - n)).join(''));
}

export const answers = (p) => p.w.slice(1, 1 + BLANKS);
/** 이어진 합성어 여섯 개(끝 화면). */
export const compounds = (p) => p.w.slice(0, -1).map((w, i) => w + p.w[i + 1]);

/** 조각 열 개를 날마다 같은 순서로 섞는다(모두 같은 판을 본다). */
export function tiles(p) {
  let seed = 0;
  for (const w of p.w) for (const c of w) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  const rand = () => ((seed = (seed * 1103515245 + 12345) >>> 0) >>> 8) / 0x1000000;
  const a = [...answers(p), ...p.x];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const empty = () => Array(BLANKS).fill(null);

export function newGame() {
  // rows: 맞춰 볼 때마다 한 줄. 칸마다 g(맞음) y(틀림·힌트) w(아직 모름)
  // ok: 맞다고 판정된 칸(다시 고를 수 없음). hint: 첫 글자를 본 칸.
  return { fill: empty(), ok: Array(BLANKS).fill(false), rows: [], hint: -1, sel: 0, done: false };
}

const nextOpen = (g, from) => {
  for (let k = 0; k < BLANKS; k++) {
    const i = (from + k) % BLANKS;
    if (!g.fill[i] && !g.ok[i]) return i;
  }
  return -1;
};

export function select(g, i) {
  if (g.done || g.ok[i]) return g;
  return { ...g, sel: i };
}

/** 고른 빈칸에 조각을 넣고 다음 빈칸으로 간다. 이미 찬 칸이면 바꾼다. */
export function place(g, word) {
  if (g.done) return g;
  let i = g.sel;
  if (i < 0 || g.ok[i]) i = nextOpen(g, 0);
  if (i < 0) return g;
  const fill = [...g.fill];
  fill[i] = word;
  const ng = { ...g, fill };
  const nx = nextOpen(ng, i + 1);
  return { ...ng, sel: nx < 0 ? i : nx };
}

/** 고른 칸(비었으면 그 앞의 찬 칸)을 지운다. 맞다고 판정된 칸은 지우지 않는다. */
export function erase(g) {
  if (g.done) return g;
  const can = (k) => g.fill[k] && !g.ok[k];
  let i = g.sel >= 0 && can(g.sel) ? g.sel : -1;
  if (i < 0) for (let k = BLANKS - 1; k >= 0; k--) if (can(k) && (g.sel < 0 || k <= g.sel)) { i = k; break; }
  if (i < 0) for (let k = BLANKS - 1; k >= 0; k--) if (can(k)) { i = k; break; }
  if (i < 0) return g;
  const fill = [...g.fill];
  fill[i] = null;
  return { ...g, fill, sel: i };
}

/** 쓰이고 있는 조각 수. 조각 단추를 흐리게 할 때 쓴다. */
export function usedCount(g, word) {
  return g.fill.filter((f) => f === word).length;
}

/**
 * 맞춰 보기. 앞에서부터 보아 처음 틀린 칸까지만 알려 준다("Blank 2 onward").
 * 그 뒤 칸은 판정하지 않고 비운다. 맞은 칸은 그대로 두고 잠근다.
 */
export function check(g, p) {
  if (g.done) return { g, result: 'done' };
  if (g.fill.some((f) => !f)) return { g, result: 'incomplete' };
  const a = answers(p);
  const wrong = g.fill.findIndex((f, i) => f !== a[i]);
  const row = g.fill.map((f, i) => {
    if (wrong >= 0 && i > wrong) return 'w';
    if (i === wrong) return 'y';
    return i === g.hint ? 'y' : 'g';
  });
  const rows = [...g.rows, row.join('')];
  if (wrong < 0) return { g: { ...g, rows, ok: Array(BLANKS).fill(true), done: true, sel: -1 }, result: 'solved' };
  const fill = g.fill.map((f, i) => (i < wrong ? f : null));
  const ok = g.fill.map((_, i) => i < wrong);
  return { g: { ...g, fill, ok, rows, sel: wrong }, result: 'wrong', at: wrong };
}

/** 힌트 하나(한 판에 한 번): 고른 칸(아니면 처음 맞지 않은 칸) 낱말의 첫 글자를 보여 준다. */
export function useHint(g, p) {
  if (g.done || g.hint >= 0) return g;
  const a = answers(p);
  const need = (k) => k >= 0 && !g.ok[k] && g.fill[k] !== a[k];
  let i = need(g.sel) ? g.sel : -1;
  if (i < 0) i = g.fill.findIndex((f, k) => !g.ok[k] && !f);
  if (i < 0) i = g.fill.findIndex((f, k) => f !== a[k]);
  if (i < 0) return g; // 다 맞게 채웠으면 힌트가 필요 없다
  return { ...g, hint: i, sel: i };
}

/** 힌트로 보인 첫 글자(없으면 ''). */
export const hintLetter = (g, p, i) => (g.hint === i ? answers(p)[i][0] : '');

export const tries = (g) => g.rows.length;

/** 맨 끝 결과 칸: 힌트를 썼거나 한 번이라도 틀린 칸은 y. */
export function finalMarks(g) {
  const m = Array(BLANKS).fill('g');
  for (const r of g.rows) [...r].forEach((c, i) => { if (c === 'y') m[i] = 'y'; });
  if (g.hint >= 0) m[g.hint] = 'y';
  return m.join('');
}

const EMO = { g: '🟩', y: '🟨', w: '⬜' };
export const rowEmoji = (r) => [...r].map((c) => EMO[c] || '⬜').join('');

export const MAX_ROWS = 5;
/** 격자 줄: 다섯 줄이 넘으면 앞 줄을 줄이고 "…"를 둔다. */
export function gridRows(rows) {
  if (rows.length <= MAX_ROWS) return rows;
  return [...rows.slice(0, 1), '…', ...rows.slice(-(MAX_ROWS - 2))];
}

export const triesText = (t) => (t === 1 ? '1 try' : `${t} tries`);

/** 보낼 글(영어 — 받는 사람이 누구든 읽게). 답 낱말은 들어가지 않는다. */
export function shareText({ n, g, streak, url, replay = false }) {
  const head = `Glueword #${n}${replay ? ' (replay)' : ''} · solved in ${triesText(tries(g))}${g.hint >= 0 ? ' (1 hint)' : ''}`;
  const lines = [head, ...gridRows(g.rows).map((r) => (r === '…' ? '…' : rowEmoji(r)))];
  if (!replay && streak >= 3) lines.push(`🔥 ${streak}-day streak`);
  if (url) lines.push(url);
  return lines.join('\n');
}

// ── 링크 ──────────────────────────────────────────────

const S_RE = /^[a-z0-9]{8}$/;
const OURS_RE = /^(ad|post)-[a-z0-9-]{1,17}$/;
const ROW_RE = new RegExp(`^[gyw]{${BLANKS}}$`);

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
  const r = (params.get('r') || '').split('.').filter((x) => ROW_RE.test(x)).slice(0, MAX_ROWS);
  if (!validS(s) || !Number.isInteger(d) || d < 1 || d > 100000 || !r.length) return null;
  return { s, n: d, rows: r };
}

// ── 기록(기기 안) ──────────────────────────────────────

/** 연속 푼 날: 오늘(또는 오늘 아직이면 어제)부터 거꾸로 이어진 날 수. */
export function streak(history, today) {
  let d = history[today]?.done ? today : addDays(today, -1);
  let k = 0;
  while (history[d]?.done) { k++; d = addDays(d, -1); }
  return k;
}

/** 지난 회 다시 풀기(#1700): 어제부터 7회까지만, 1회 앞은 없음. 새것부터. */
export const REPLAY_DAYS = 7;
export function pastDays(data, today) {
  const out = [];
  for (let k = 1; k <= REPLAY_DAYS; k++) {
    const date = addDays(today, -k);
    if (date < data.start) break;
    out.push({ date, n: daysBetween(data.start, date) + 1 });
  }
  return out;
}
export const isReplayable = (data, today, date) => pastDays(data, today).some((d) => d.date === date);

/** 처음 연 날로부터 7~13일째 다시 열면 한 번. */
export function shouldSendReturnD7(firstDate, today, alreadySent) {
  if (!firstDate || alreadySent) return false;
  const k = daysBetween(firstDate, today);
  return k >= 7 && k <= 13;
}

/** 화면 말: 브라우저 말이 한국어면 ko(안내 문구와 끝 화면 뜻만 한국어), 아니면 en. */
export const langOf = (languages) => (/^ko\b/i.test((languages || [])[0] || '') ? 'ko' : 'en');

/** 웹·Play(TWA)·토스 구분. TWA는 첫 열림의 referrer가 android-app://<앱 id>라 세션 동안 기억한다. */
export function platformOf(referrer, remembered, fallback) {
  if (remembered) return remembered;
  if (/^android-app:\/\/com\.benapplabs\.glueword/.test(referrer || '')) return 'play';
  return fallback;
}
