// Glueword 화면. 규칙은 game.js, 신호는 metrics.js, 저장·보내기·링크는 platform.js(웹/토스). 기록은 이 기기에만 둔다.
// 화면 말은 영어. 브라우저 말이 한국어면 안내 문구(가이드·알림)만 한국어, 끝 화면에 합성어 한국어 뜻(PRD 2장 4·8).
import * as G from './game.js';
import { track, flush, isOff, setOff, setLang } from './metrics.js';
import { platform } from './platform.js';

const $ = (id) => document.getElementById(id);
const KEY = 'glueword.v1';
const params = platform.params();
const local = platform.local;
const LANG = (local && /^(en|ko)$/.test(params.get('lang') || '')) ? params.get('lang') : G.langOf(navigator.languages || [navigator.language]);
setLang(LANG);

// 안내 문구. 한국어는 안내만(단추·제목은 영어 그대로).
const T = {
  en: {
    pick: 'Tap a blank, then pick a piece below',
    full: 'All filled — tap Check',
    needAll: 'Fill every blank first',
    wrong: (k) => `Blank ${k} doesn't glue — try again from there`,
    hinted: (k, c) => `Blank ${k} starts with “${c.toUpperCase()}”`,
    steps: [
      'Tap a blank. Each word glues onto the one above: SUN + FLOWER',
      'Pick a piece to fill the blank. When all five are in, tap Check',
      'Tap Share to send your color grid — never the words',
    ],
    copied: 'Copied — paste it anywhere',
    shareFail: "Couldn't share. Try again in a moment",
    countsOn: 'Sending anonymous counts. Never your answers',
    countsOff: 'Nothing is sent now',
    gotToday: 'A friend solved today’s chain',
    gotOther: 'A friend solved a Glueword',
    gotSubToday: (n) => `Glueword #${n} · about 3 minutes`,
    gotSubOther: (n, m) => `Theirs was #${n}, today is #${m} · about 3 minutes`,
  },
  ko: {
    pick: '빈칸을 누르고 아래 조각을 고르세요',
    full: '다 채웠어요. Check를 누르세요',
    needAll: '빈칸을 먼저 다 채워 주세요',
    wrong: (k) => `${k}번째 빈칸부터 다시 골라 보세요`,
    hinted: (k, c) => `${k}번째 빈칸은 “${c.toUpperCase()}”로 시작해요`,
    steps: [
      '빈칸을 누르세요. 위 낱말과 붙여 한 낱말이 돼요: SUN + FLOWER',
      '조각을 눌러 채우고, 다섯 칸이 다 차면 Check를 누르세요',
      'Share를 누르면 낱말은 빼고 색 격자만 친구에게 가요',
    ],
    copied: '복사했어요. 붙여 넣어 보내세요',
    shareFail: '보내지 못했어요. 잠시 뒤 다시 눌러 주세요',
    countsOn: '사용 횟수를 보내요. 답은 보내지 않아요',
    countsOff: '이제 아무것도 보내지 않아요',
    gotToday: '친구가 오늘 문제를 풀었어요',
    gotOther: '친구가 Glueword를 풀었어요',
    gotSubToday: (n) => `Glueword #${n} · 3분이면 돼요`,
    gotSubOther: (n, m) => `친구는 #${n}, 오늘은 #${m} · 3분이면 돼요`,
  },
}[LANG];

// ── 저장(화면은 먼저 바꾸고 저장은 뒤에서) ──
let S = {};
async function load() {
  try { S = JSON.parse(await platform.load(KEY)) || {}; } catch { S = {}; }
  S.history ||= {};
  S.seenS ||= [];
  S.replay ||= {}; // 지난 회 다시 푼 것(#1700). 연속 기록(history)과 따로 둔다.
}
function save() {
  platform.save(KEY, JSON.stringify(S));
}

const today = (local && /^\d{4}-\d{2}-\d{2}$/.test(params.get('today') || '')) ? params.get('today') : G.utcDate();
let data, P, game, Y;
let day = today, replay = false; // 지금 푸는 날(지난 회 다시 풀기면 replay)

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
    const res = await fetch('problems.json'); // index.html의 preload와 같은 요청(두 번 받지 않게)
    if (!res.ok) throw new Error(res.status);
    data = await res.json();
  } catch {
    show('fail');
    return;
  }
  openDay(today);
  if (got) showGot(got);
}
// 오늘 또는 지난 7회 중 하루를 연다. 지난 회는 따로 저장하고 연속 기록에 넣지 않는다(#1700 수락 기준 1).
function openDay(d) {
  day = d;
  replay = d !== today;
  P = G.problemFor(data, day);
  Y = !replay && P.n > 1 ? G.problemFor(data, G.addDays(today, -1)) : null;
  const saved = (replay ? S.replay : S.history)[day];
  game = saved && saved.n === P.n && saved.game ? saved.game : G.newGame();
  // 1회 날짜 전에는 미리 보기로(날짜가 틀리게 보이지 않게)
  $('today').textContent = today < data.start ? `Preview · starts ${fmtDate(data.start)}` : `#${P.n} · ${fmtDate(day)}${replay ? ' · replay' : ''}`;
  document.title = `Glueword #${P.n} — a daily compound chain`;
  $('replayBar').hidden = !replay;
  say('');
  render();
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = (d) => `${MONTHS[+d.slice(5, 7) - 1]} ${+d.slice(8, 10)}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function show(which) {
  for (const id of ['loading', 'fail', 'play', 'done']) $(id).hidden = id !== which;
  $('dock').hidden = which !== 'play';
  $('main').classList.toggle('nodock', which !== 'play');
}

// ── 받은 링크 ──
function showGot(got) {
  $('got').hidden = false;
  const same = got.n === P.n;
  $('gotLead').textContent = same ? T.gotToday : T.gotOther;
  $('gotSub').textContent = same ? T.gotSubToday(got.n) : T.gotSubOther(got.n, P.n);
  drawGrid($('gotGrid'), got.rows);
  $('gotPlay').textContent = game.done ? 'See my result' : "Play today's chain";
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
  const fixed = (w) => `<span class="word fix">${esc(w)}</span>`;
  const blank = (b) => {
    const f = game.fill[b];
    const cls = ['word', 'blank'];
    if (f) cls.push('filled');
    if (game.ok[b]) cls.push('ok');
    if (game.sel === b) cls.push('on');
    if (game.hint === b) cls.push('hinted');
    const h = G.hintLetter(game, P, b);
    // 비었을 때는 글자 수만큼 점(힌트를 썼으면 첫 글자 + 점)
    const dots = h ? `<b>${esc(h)}</b>${'·'.repeat(a[b].length - 1)}` : '·'.repeat(a[b].length);
    // 화면 읽기: 맞힌 칸은 "correct", 지금 고른 칸은 aria-pressed로 알림
    const label = (f ? `Blank ${b + 1}, ${f}` : `Blank ${b + 1}, ${a[b].length} letters${h ? `, starts with ${h}` : ''}`) + (game.ok[b] ? ', correct' : '');
    return `<button class="${cls.join(' ')}" data-b="${b}" aria-label="${esc(label)}" aria-pressed="${game.sel === b}" ${game.ok[b] ? 'aria-disabled="true"' : ''}>${f ? esc(f) : `<span class="dots">${dots}</span>`}</button>`;
  };
  const words = [fixed(P.w[0]), ...a.map((_, b) => blank(b)), fixed(P.w[6])];
  $('chain').innerHTML = words.map((w, i) => `<li>${i ? '<span class="glue" aria-hidden="true">+</span>' : ''}${w}</li>`).join('');
  const tl = G.tiles(P);
  const left = {};
  for (const t of tl) left[t] = (left[t] || 0) + 1;
  for (const f of game.fill) if (f) left[f]--;
  const seen = {};
  $('tray').innerHTML = tl.map((t) => {
    seen[t] = (seen[t] || 0) + 1;
    const used = seen[t] > left[t];
    return `<button data-t="${esc(t)}" ${used ? 'disabled' : ''} aria-label="Piece ${esc(t)}">${esc(t)}</button>`;
  }).join('');
  $('checkBtn').disabled = game.fill.some((f) => !f);
  $('hintBtn').disabled = game.hint >= 0;
  $('hintBtn').textContent = game.hint >= 0 ? 'Hint used' : 'Hint';
  $('eraseBtn').disabled = !game.fill.some((f, i) => f && !game.ok[i]);
  if (!$('msg').textContent) say(T.pick);
  guide();
}

function renderDone() {
  show('done');
  $('doneNo').textContent = `Glueword #${P.n} · ${fmtDate(day)}`;
  drawGrid($('doneGrid'), game.rows);
  const st = G.streak(S.history, today);
  $('doneStats').textContent = `Solved in ${G.triesText(G.tries(game))}${game.hint >= 0 ? ' · 1 hint' : ''} · ${replay ? 'replay, not in your streak' : `${st}-day streak`}`;
  // 한국어 뜻은 끝 화면에만(수락 기준 7)
  const ko = LANG === 'ko' && Array.isArray(P.k);
  $('doneMade').innerHTML = G.compounds(P).map((c, i) => `<li><span class="pair">${esc(P.w[i])}<i>+</i>${esc(P.w[i + 1])}</span><b>${esc(c)}</b>${ko && P.k[i] ? `<small lang="ko">${esc(P.k[i])}</small>` : ''}</li>`).join('');
  // 지난 회 다시 풀기에서는 "오늘"이 아니다(12/30 Threads 캡처에서 발견)
  const mt = document.querySelector('[data-t="madeTitle"]');
  if (mt) mt.textContent = LANG === 'ko' ? (replay ? '이 회에 이은 합성어와 뜻' : '오늘 이은 합성어와 뜻') : (replay ? 'Compounds in this chain' : "Today's compounds");
  $('yday').hidden = !Y;
  if (Y) $('ydayChain').textContent = Y.w.join(' → ');
  tick();
  guide();
}

function drawGrid(el, rows) {
  // 화면 읽기: 격자를 그림 하나로, 줄마다 "Check 1: 1 green, 1 yellow, 3 not checked"처럼 읽는다
  const word = { g: 'green', y: 'yellow', w: 'not checked' };
  const say = (r) => Object.entries(word).map(([c, n]) => [[...r].filter((x) => x === c).length, n]).filter(([k]) => k).map(([k, n]) => `${k} ${n}`).join(', ');
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', G.gridRows(rows).map((r, i) => (r === '…' ? 'more checks' : `Check ${i + 1}: ${say(r)}`)).join('. '));
  el.innerHTML = G.gridRows(rows).map((r) => (r === '…' ? '<div class="more">⋮</div>'
    : `<div class="r">${[...r].map((c) => `<i class="${c}"></i>`).join('')}</div>`)).join('');
}

let timer;
function tick() {
  clearTimeout(timer);
  const ms = G.msToNextUtcMidnight();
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
  if (replay) {
    S.replay[day] = { n: P.n, done: game.done, game };
    // 7회 밖으로 밀려난 날은 지운다(기기 저장을 작게)
    for (const d of Object.keys(S.replay)) if (G.daysBetween(d, today) > G.REPLAY_DAYS) delete S.replay[d];
  } else S.history[today] = { n: P.n, done: game.done, game };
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
  say(game.fill.every(Boolean) ? T.full : '');
  commit();
});
$('eraseBtn').onclick = () => { game = G.erase(game); say(''); commit(); };
$('hintBtn').onclick = () => {
  const before = game.hint;
  game = G.useHint(game, P);
  if (game.hint !== before) say(T.hinted(game.hint + 1, G.answers(P)[game.hint][0]));
  commit();
};
$('checkBtn').onclick = () => {
  const r = G.check(game, P);
  game = r.g;
  if (r.result === 'incomplete') { say(T.needAll, true); return; }
  if (r.result === 'wrong') say(T.wrong(r.at + 1), true);
  if (r.result === 'solved') {
    say('');
    if (replay) track('replay_result'); // 지난 회는 result·first_result에 넣지 않는다(#1700 수락 기준 3)
    else {
      track('result');
      if (!S.firstResult) { S.firstResult = today; track('first_result', { src: S.src || 'direct' }); }
    }
  }
  commit();
  if (r.result === 'solved') scrollTo(0, 0);
};

// ── 보내기 ──
$('shareBtn').onclick = async () => {
  const s = G.randomS(() => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32);
  const text = G.shareText({ n: P.n, g: game, streak: G.streak(S.history, today), url: '', replay });
  track('share_sent');
  step(3, true);
  let url = '';
  try { url = await platform.link(G.shareQuery({ s, n: P.n, rows: game.rows })); } catch { /* 링크를 못 만들면 글만 */ }
  const r = await platform.share(url ? text + '\n' + url : text);
  if (r === 'copied') toast(T.copied);
  if (r === 'failed') toast(T.shareFail);
};

// ── 처음 사용 가이드: 1/3 빈칸 누르기 → 2/3 조각 고르기 → 3/3 결과 보내기 ──
function guide() {
  const g = S.guide;
  if (g === 'done' || g === 'skip' || !$('got').hidden) { $('guide').hidden = true; return; }
  let k = g || 0;
  if (game.done) k = 2;
  else if (k > 1) k = 1;
  $('guide').hidden = false;
  $('guideStep').textContent = `${k + 1} / 3`;
  $('guideText').textContent = T.steps[k];
  $('guideSkip').textContent = k === 2 ? 'Got it' : 'Skip';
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
  $('past').hidden = true;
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
    ? `<dl><div><dt>Solved</dt><dd>${days.length}</dd></div><div><dt>Streak</dt><dd>${G.streak(S.history, today)}</dd></div><div><dt>Best streak</dt><dd>${best}</dd></div><div><dt>Avg. checks</dt><dd>${avg}</dd></div></dl><p class="muted small" style="margin:12px 0 0">Your stats stay on this device.</p>`
    : '<p class="muted" style="margin:0">No solved chains yet. Start with today’s.</p>';
  $('record').hidden = false;
  $('past').hidden = true;
};
// 지난 7회(#1700): 문제 파일에 다 들어 있어 오프라인에서도 열린다(수락 기준 4)
$('mPast').onclick = () => {
  const days = data ? G.pastDays(data, today) : [];
  $('past').innerHTML = days.length
    ? `<p class="muted small" style="margin:0 0 8px">Last ${G.REPLAY_DAYS} chains. Replays don't count toward your streak.</p><ul>${days.map(({ date, n }) => {
      const st = S.history[date]?.done || S.replay[date]?.done ? 'Solved' : 'Play';
      return `<li><button data-day="${date}" aria-label="Chain #${n}, ${fmtDate(date)}, ${st}"><b>#${n}</b><span>${fmtDate(date)}</span><em${st === 'Solved' ? ' class="ok"' : ''}>${st}</em></button></li>`;
    }).join('')}</ul>`
    : '<p class="muted" style="margin:0">No past chains yet. Today’s is the first.</p>';
  $('past').hidden = false;
  $('record').hidden = true;
};
$('past').addEventListener('click', (e) => {
  const b = e.target.closest('[data-day]');
  if (!b || !G.isReplayable(data, today, b.dataset.day)) return;
  closeSheet();
  openDay(b.dataset.day);
  scrollTo(0, 0);
});
$('replayBack').onclick = () => { openDay(today); scrollTo(0, 0); };
$('mMetrics').onchange = (e) => { setOff(!e.target.checked); toast(e.target.checked ? T.countsOn : T.countsOff); };
document.querySelectorAll('[data-theme-set]').forEach((b) => {
  b.onclick = () => {
    S.theme = b.dataset.themeSet; save();
    platform.save('glueword.theme', S.theme);
    if (S.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = S.theme;
    openSheet();
  };
});

// 한국어일 때 안내 문구를 한국어로(data-t)
if (LANG === 'ko') {
  const KO = {
    loading: '오늘 문제를 불러오는 중이에요',
    failTitle: '문제를 불러오지 못했어요',
    failBody: '인터넷이 연결되면 다시 시도해 주세요.',
    gotBody: '위아래 두 낱말을 붙이면 한 낱말(합성어)이 되도록 빈칸 다섯을 채우는 하루 한 판 영어 퍼즐이에요. 색만 왔고 답은 보이지 않아요.',
    shareNote: '색 격자만 보내요. 낱말은 안 보여요',
    madeTitle: '오늘 이은 합성어와 뜻',
    replayText: '지난 회 다시 풀기 · 연속 기록에는 안 들어가요',
  };
  document.querySelectorAll('[data-t]').forEach((el) => { if (KO[el.dataset.t]) { el.textContent = KO[el.dataset.t]; el.lang = 'ko'; } });
}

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

// 자정(UTC)을 넘겨 다시 보면 새 문제로
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !local && G.utcDate() !== today) location.reload();
});

boot();
flush();
if (platform.serviceWorker && 'serviceWorker' in navigator && !local && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
