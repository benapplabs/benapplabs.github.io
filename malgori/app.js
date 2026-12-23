// 말고리 화면. 규칙은 game.js, 신호는 metrics.js, 저장·보내기·링크는 platform.js(웹/토스). 기록은 이 기기에만 둔다.
import * as G from './game.js';
import { track, flush, isOff, setOff } from './metrics.js';
import { platform } from './platform.js';

const $ = (id) => document.getElementById(id);
const KEY = 'malgori.v1';
const params = platform.params();
const local = platform.local;

// ── 저장(화면은 먼저 바꾸고 저장은 뒤에서) ──
let S = {};
async function load() {
  try { S = JSON.parse(await platform.load(KEY)) || {}; } catch { S = {}; }
  S.history ||= {};
  S.seenS ||= [];
}
function save() {
  platform.save(KEY, JSON.stringify(S));
}

const today = (local && /^\d{4}-\d{2}-\d{2}$/.test(params.get('today') || '')) ? params.get('today') : G.kstDate();
let data, P, game, Y;

// ── 들어온 길과 하루 첫 열림 ──
function arrive() {
  const s = params.get('s');
  const first = !S.first;
  if (first) { S.first = today; S.src = G.srcOf(s); }
  if (S.lastOpen !== today) {
    track('open', { src: first ? S.src : G.srcOf(s) });
    if (G.shouldSendReturnD7(S.first, today, S.d7)) { S.d7 = true; track('return_d7', { src: S.src }); }
    S.lastOpen = today;
  }
  const got = G.readShared(params);
  if (got && G.srcOf(got.s) === 'share' && !S.seenS.includes(got.s)) {
    S.seenS = [...S.seenS.slice(-30), got.s];
    track('share_open', { s: got.s });
  }
  save();
  // 다시 읽어도 두 번 세지 않게 주소에서 값을 지운다(받은 격자는 화면에 남김).
  if (s) platform.cleanUrl();
  return got;
}

// ── 문제 불러오기 ──
let got = null;
let started = false;
async function boot() {
  show('loading');
  if (!started) { started = true; await load(); got = arrive(); }
  try {
    const res = await fetch('problems.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    data = await res.json();
  } catch {
    show('fail');
    return;
  }
  P = G.problemFor(data, today);
  Y = P.n > 1 ? G.problemFor(data, G.addDays(today, -1)) : null;
  const saved = S.history[today];
  game = saved && saved.n === P.n && saved.game ? saved.game : G.newGame();
  // 1회 날짜 전에는 미리 보기로(날짜가 틀리게 보이지 않게)
  $('today').textContent = today < data.start ? `미리 보기 · ${fmtDate(data.start)} 시작` : `#${P.n} · ${fmtDate(today)}`;
  document.title = `말고리 #${P.n} — 하루 한 판 한글 퍼즐 · 끝말잇기 사슬`;
  render();
  if (got) showGot(got);
}
const fmtDate = (d) => `${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일`;

function show(which) {
  for (const id of ['loading', 'fail', 'play', 'done']) $(id).hidden = id !== which;
  $('dock').hidden = which !== 'play';
  $('main').classList.toggle('nodock', which !== 'play');
}

// ── 받은 링크 ──
function showGot(got) {
  $('got').hidden = false;
  $('gotLead').textContent = got.n === P.n ? '친구가 오늘 문제를 풀었어요' : '친구가 말고리를 풀었어요';
  $('gotSub').textContent = got.n === P.n ? `말고리 #${got.n} · 1분이면 돼요` : `친구는 #${got.n}, 오늘은 #${P.n} · 1분이면 돼요`;
  drawGrid($('gotGrid'), got.rows);
  $('gotPlay').textContent = game.done ? '내 결과 보기' : '오늘 문제 풀기';
  $('play').hidden = $('done').hidden = true;
  $('dock').hidden = true;
  $('guide').hidden = true;
  $('main').classList.add('nodock');
}
$('gotPlay').onclick = () => { $('got').hidden = true; render(); scrollTo(0, 0); };

// ── 그리기 ──
function render() {
  if (!P || !$('got').hidden) return;
  if (game.done) return renderDone();
  show('play');
  const a = G.answers(P);
  const syl = [P.w[0][0], P.w[0][1], null, null, null, null, P.w[6][0], P.w[6][1]];
  const blankCell = (b, echo) => {
    const f = game.fill[b];
    const cls = ['cell', 'blank'];
    if (f) cls.push('filled');
    if (game.lock[b]) cls.push('lock');
    if (game.sel === b) cls.push('on');
    if (echo) cls.push('echo');
    // 같은 빈칸이 다음 낱말 첫 글자로 한 번 더 그려진다(echo). 화면 읽기에는 한 번만 들리게 echo는 숨긴다.
    if (echo) return `<button class="${cls.join(' ')}" data-b="${b}" aria-hidden="true" tabindex="-1">${f || G.cho(a[b])}</button>`;
    const label = `${b + 1}번 빈칸, ${f ? f : `초성 ${G.cho(a[b])}`}${game.lock[b] ? ', 힌트로 채움' : ''}`;
    return `<button class="${cls.join(' ')}" data-b="${b}" aria-label="${label}" aria-pressed="${game.sel === b}">${f || G.cho(a[b])}</button>`;
  };
  const cellAt = (k, echo) => (syl[k] ? `<span class="cell fix">${syl[k]}</span>` : blankCell(k - 2, echo));
  $('chain').innerHTML = P.w.map((_, i) => `<li><span class="no">${i + 1}</span>${cellAt(i, true)}${cellAt(i + 1, false)}</li>`).join('');
  const tl = G.tiles(P);
  const left = {};
  for (const t of tl) left[t] = (left[t] || 0) + 1;
  for (const f of game.fill) if (f) left[f]--;
  const seen = {};
  $('tray').innerHTML = tl.map((t) => {
    seen[t] = (seen[t] || 0) + 1;
    const used = seen[t] > left[t];
    return `<button data-t="${t}" ${used ? 'disabled' : ''} aria-label="조각 ${t}">${t}</button>`;
  }).join('');
  $('checkBtn').disabled = game.fill.some((f) => !f);
  $('hintBtn').disabled = game.hint >= 0;
  $('hintBtn').textContent = game.hint >= 0 ? '힌트 씀' : '힌트';
  $('eraseBtn').disabled = !game.fill.some((f, i) => f && !game.lock[i]);
  if (!$('msg').textContent) say('초성을 보고 아래 조각을 눌러 채우세요');
  guide();
}

function renderDone() {
  show('done');
  $('doneNo').textContent = `#${P.n} · ${fmtDate(P.date)}`;
  $('doneChain').textContent = P.w.join(' → ');
  drawGrid($('doneGrid'), game.rows);
  const st = G.streak(S.history, today);
  const t = G.tries(game);
  $('doneStats').textContent = `${t === 1 ? '한 번에' : t + '번 만에'} 이었어요${game.hint >= 0 ? ' · 힌트 1' : ''} · 연속 ${st}일`;
  if (Y) { $('yday').hidden = false; $('ydayChain').textContent = Y.w.join(' → '); }
  tick();
  guide();
}

function drawGrid(el, rows) {
  el.innerHTML = G.gridRows(rows).map((r) => (r === '…' ? '<div class="more">⋮</div>'
    : `<div class="r">${[...r].map((c) => `<i class="${c}"></i>`).join('')}</div>`)).join('');
}

let timer;
function tick() {
  clearTimeout(timer);
  const ms = G.msToNextKstMidnight();
  const s = Math.floor(ms / 1000);
  const pad = (x) => String(x).padStart(2, '0');
  $('countdown').textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  if (ms < 1500 && !local) { timer = setTimeout(() => location.reload(), ms + 500); return; }
  timer = setTimeout(tick, 1000 - (Date.now() % 1000));
}

function say(t, bad = false) {
  $('msg').textContent = t;
  $('msg').classList.toggle('bad', bad);
}

function commit() {
  S.history[today] = { n: P.n, done: game.done, game };
  save();
  render();
}

// ── 누르기 ──
$('chain').addEventListener('click', (e) => {
  const b = e.target.closest('[data-b]');
  if (!b) return;
  game = G.select(game, +b.dataset.b);
  step(1);
  commit();
});
$('tray').addEventListener('click', (e) => {
  const b = e.target.closest('[data-t]');
  if (!b || b.disabled) return;
  game = G.place(game, b.dataset.t);
  step(1);
  if (game.fill.every(Boolean)) say('다 채웠어요. 맞춰 보기를 누르세요');
  else say('');
  commit();
});
$('eraseBtn').onclick = () => { game = G.erase(game); say(''); commit(); };
$('hintBtn').onclick = () => {
  const before = game.hint;
  game = G.useHint(game, P);
  if (game.hint !== before) say(`${game.hint + 1}번 빈칸에 글자를 넣었어요`);
  commit();
};
$('checkBtn').onclick = () => {
  const r = G.check(game, P);
  game = r.g;
  if (r.result === 'incomplete') { say('빈칸을 먼저 다 채워 주세요', true); return; }
  if (r.result === 'wrong') say(`${r.at + 1}번째 빈칸부터 다시 골라 보세요`, true);
  if (r.result === 'solved') {
    say('');
    track('result');
    if (!S.firstResult) { S.firstResult = today; track('first_result', { src: S.src || 'direct' }); }
    // 리뷰 부탁은 세 번째로 푼 날 한 번만(토스 성장 기준. 웹·Play는 아무것도 안 함)
    const solved = Object.values(S.history).filter((h) => h.done).length + 1;
    if (solved >= 3 && !S.reviewAsked) { S.reviewAsked = true; setTimeout(() => platform.askReview(), 1200); }
  }
  commit();
  if (r.result === 'solved') scrollTo(0, 0);
};

// ── 보내기 ──
$('shareBtn').onclick = async () => {
  const s = G.randomS(() => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32);
  const text = G.shareText({ n: P.n, g: game, streak: G.streak(S.history, today), url: '' });
  track('share_sent');
  step(3, true);
  let url = '';
  try { url = await platform.link(G.shareQuery({ s, n: P.n, rows: game.rows })); } catch { /* 링크를 못 만들면 글만 */ }
  const r = await platform.share(url ? text + '\n' + url : text);
  if (r === 'copied') toast('복사했어요. 단톡방에 붙여 넣으세요');
  if (r === 'failed') toast('보내지 못했어요. 잠시 뒤 다시 눌러 주세요');
};

// ── 처음 사용 가이드: 1/3 빈칸 누르기 → 2/3 조각 고르기 → 3/3 결과 보내기 ──
const STEPS = [
  '빈칸을 눌러 고르세요. 앞 낱말의 끝 글자가 다음 낱말의 첫 글자예요',
  '초성에 맞는 조각을 눌러 채우고, 다 채우면 맞춰 보기를 누르세요',
  '결과 보내기를 누르면 답은 빼고 격자만 친구에게 가요',
];
function guide() {
  const g = S.guide;
  if (g === 'done' || g === 'skip' || !$('got').hidden) { $('guide').hidden = true; return; }
  let k = g || 0;
  if (game.done) k = 2;
  else if (k > 1) k = 1;
  $('guide').hidden = false;
  $('guideStep').textContent = `${k + 1} / 3`;
  $('guideText').textContent = STEPS[k];
  $('guideSkip').textContent = k === 2 ? '알겠어요' : '건너뛰기';
  $('guideSkip').dataset.k = k;
}
function step(k, finish = false) {
  if (S.guide === 'done' || S.guide === 'skip') return;
  if (finish) { S.guide = 'done'; track('guide_done'); save(); guide(); return; }
  if ((S.guide || 0) < k) { S.guide = k; save(); }
}
$('guideSkip').onclick = () => {
  const done = $('guideSkip').dataset.k === '2';
  S.guide = done ? 'done' : 'skip';
  track(done ? 'guide_done' : 'guide_skip');
  save();
  guide();
};

// ── 메뉴(아래 시트) ──
function openSheet() {
  $('sheet').hidden = false;
  $('record').hidden = true;
  $('mMetrics').checked = !isOff();
  const t = S.theme || 'auto';
  document.querySelectorAll('[data-theme-set]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.themeSet === t)));
  $('mGuide').focus();
}
const closeSheet = () => { $('sheet').hidden = true; $('menuBtn').focus(); };
$('menuBtn').onclick = openSheet;
$('sheet').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheet(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('sheet').hidden) closeSheet(); });
$('mGuide').onclick = () => { S.guide = 0; save(); closeSheet(); if (game && !game.done) render(); else guide(); scrollTo(0, 0); };
$('mRecord').onclick = () => {
  const days = Object.values(S.history).filter((h) => h.done);
  const avg = days.length ? (days.reduce((s, h) => s + h.game.rows.length, 0) / days.length).toFixed(1) : '-';
  let best = 0, run = 0, prev = null;
  for (const d of Object.keys(S.history).filter((d) => S.history[d].done).sort()) {
    run = prev && G.daysBetween(prev, d) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  $('record').innerHTML = days.length
    ? `<dl><div><dt>푼 날</dt><dd>${days.length}</dd></div><div><dt>연속</dt><dd>${G.streak(S.history, today)}일</dd></div><div><dt>가장 긴 연속</dt><dd>${best}일</dd></div><div><dt>평균 맞춰 본 횟수</dt><dd>${avg}</dd></div></dl><p class="muted small" style="margin:12px 0 0">기록은 이 기기에만 있어요.</p>`
    : '<p class="muted" style="margin:0">아직 푼 날이 없어요. 오늘 문제부터 풀어 보세요.</p>';
  $('record').hidden = false;
};
$('mMetrics').onchange = (e) => { setOff(!e.target.checked); toast(e.target.checked ? '사용 횟수를 보내요. 내용은 보내지 않아요' : '이제 아무것도 보내지 않아요'); };
document.querySelectorAll('[data-theme-set]').forEach((b) => {
  b.onclick = () => {
    S.theme = b.dataset.themeSet; save();
    platform.save('malgori.theme', S.theme);
    if (S.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = S.theme;
    openSheet();
  };
});

// ── 알림 ──
let toastT;
function toast(t) {
  $('toastText').textContent = t;
  $('toast').hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { $('toast').hidden = true; }, 4000);
}
$('toastX').onclick = () => { $('toast').hidden = true; };
$('retry').onclick = () => boot();

// 자정을 넘겨 다시 보면 새 문제로
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !local && G.kstDate() !== today) location.reload();
});

boot();
flush();
if (platform.serviceWorker && 'serviceWorker' in navigator && !local && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
