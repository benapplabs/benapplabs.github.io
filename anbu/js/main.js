// 안부한장 웹 본체. 열기 → 카드 고르기 → (이름) → 보내기. 보내기까지 1~3번 누름(PRD 7장 1).
import { CONFIG } from './config.js';
import { todayCards, seollalCards, seollalPhase, newYearSection, newYearCards, paidTeaserOn, maySection, mayCards, occasionCards, cardFromId, dayKey, addDays } from './cards.js';
import { OCCASIONS } from './texts.js';
import { callName, withName, defaultPolite } from './josa.js';
import { drawCard, canvasToBlob } from './render.js';
import { createStore, MAX_PEOPLE } from './store.js';
import { createMetrics, srcFromS, isReturnD7 } from './metrics.js';
import { readLink } from './share.js';
import { platform } from './platform.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const WD = '일월화수목금토';

const store = createStore();
// 웹·Play·토스 차이는 platform.js 하나에(토스판은 그 파일만 바꿔 끼움).
const metrics = createMetrics({ store, key: CONFIG.POSTHOG_KEY, platform: platform.name, version: CONFIG.VERSION, sink: platform.log });
const SEARCH = platform.search();
const link = readLink(SEARCH);

const ui = {
  today: link.day || dayKey(),
  entries: new Map(), // 날짜 → 그날 글(없으면 null)
  cal: null,
  selected: null,
  edited: null, // 고친 글(카드를 바꾸면 지운다)
  polite: false,
  occ: 'birthday',
  received: null,
};

// ---------- 글 불러오기(없거나 오프라인이면 글 묶음으로 채운다) ----------
async function loadJson(path) {
  try {
    const r = await fetch(path, { cache: 'no-cache' });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
async function loadEntry(key) {
  if (ui.entries.has(key)) return ui.entries.get(key);
  if ((ui.cal?.years && !ui.cal.years.includes(Number(key.slice(0, 4)))) || (ui.cal?.from && (key < ui.cal.from || key > ui.cal.to))) { ui.entries.set(key, null); return null; }
  const [y, m, d] = key.split('-');
  const e = await loadJson(`content/${y}/${m}-${d}.json`);
  ui.entries.set(key, e);
  return e;
}
const entryFor = (key) => ui.entries.get(key) || null;

// ---------- 받는 사람 ----------
function person() { return store.currentPerson(); }
function nameArgs() {
  const p = person();
  return p ? { name: p.name, mode: p.mode } : { name: '', mode: 'none' };
}

function renderChips() {
  const st = store.get();
  const chips = [`<button type="button" class="chip" data-id="" aria-pressed="${!st.current}">이름 없이</button>`];
  for (const p of st.people) chips.push(`<button type="button" class="chip" data-id="${p.id}" aria-pressed="${st.current === p.id}">${esc(p.name)}</button>`);
  chips.push(`<button type="button" class="chip add" data-add="1">${st.people.length ? '+ 사람' : '+ 이름 넣기'}</button>`);
  $('chips').innerHTML = chips.join('');
}
$('chips').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.add) return openPeople(true);
  store.set({ current: b.dataset.id });
  const p = person();
  ui.polite = p ? p.polite : ui.polite;
  ui.edited = null;
  renderAll();
});

// ---------- 카드 작은 그림 ----------
// 작은 카드도 보낼 그림과 같은 캔버스로 그린다(보이는 그대로 보낸다).
const cardIndex = new Map();
function thumbHtml(card, { pressed = false, label = card.when } = {}) {
  const msg = ui.polite ? card.polite : card.plain;
  return `<button type="button" class="thumb" data-card="${card.id}" aria-pressed="${pressed}" aria-label="${esc(label || card.when || '')} 카드: ${esc(msg)}"><canvas width="324" height="405"></canvas>${label ? `<span class="when">${esc(label)}</span>` : ''}</button>`;
}
async function paintThumbs(el, cards, { named = true, polite = ui.polite } = {}) {
  const { name, mode } = named ? nameArgs() : { name: '', mode: 'none' };
  const canv = [...el.querySelectorAll('canvas')];
  for (let i = 0; i < cards.length; i++) {
    if (!canv[i]?.isConnected) return; // 그사이 다시 그렸으면 멈춘다
    await drawCard(canv[i], { card: cards[i], name, mode, polite, size: 'thumb', foot: false, scale: 0.3 });
  }
}
function putCards(el, cards, opts = {}) {
  for (const c of cards) cardIndex.set(c.id, c);
  el.innerHTML = cards.map((c) => thumbHtml(c, { pressed: ui.selected?.id === c.id, ...opts })).join('');
  paintThumbs(el, cards, { named: opts.named !== false, polite: opts.polite ?? ui.polite });
}

function dayTitle(key, entry) {
  const [y, m, d] = key.split('-').map(Number);
  const wd = WD[new Date(y, m - 1, d).getDay()];
  const isToday = key === dayKey();
  return `${isToday ? '' : `${y}년 `}${m}월 ${d}일 ${wd}요일${entry?.day ? ` · ${entry.day}` : ''}`;
}

async function renderToday() {
  const entry = await loadEntry(ui.today);
  const cards = todayCards(ui.today, entry, ui.cal);
  $('dayTitle').textContent = dayTitle(ui.today, entry);
  if (!ui.selected) ui.selected = cards[0];
  putCards($('todayCards'), cards);
}

function renderSeollal() {
  // 신정 무렵은 "새해 인사 카드", 설 33일 전부터 연휴 뒤 사흘까지는 "설 카드"(newYearSection)
  const sec = newYearSection(ui.today, ui.cal);
  // 5월: 어버이날·스승의 날 카드가 같은 칸을 쓴다(#1958)
  const may = sec ? '' : maySection(ui.today);
  $('seollalSec').hidden = !sec && !may;
  if (may) {
    $('seollalTitle').textContent = may === 'parents' ? '어버이날 카드' : '스승의 날 카드';
    putCards($('seollalCards'), mayCards(may), { label: '' });
    return;
  }
  if (!sec) return;
  $('seollalTitle').textContent = sec === 'newyear' ? '새해 인사 카드' : '설 카드';
  putCards($('seollalCards'), sec === 'newyear' ? newYearCards() : seollalCards(seollalPhase(ui.today, ui.cal) || 'before'), { label: '' });
  if (sec === 'seollal' && platform.paidTeaser && paidTeaserOn(ui.today)) {
    $('seollalCards').insertAdjacentHTML('beforeend', `<button type="button" class="paid-tile" id="paidTile" aria-label="설 특별 카드 묶음, 준비 중"><span class="stack" aria-hidden="true"><i></i><i></i><i></i></span><svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><b>설 특별 카드 묶음</b><small>준비 중</small></button>`);
  }
}

// 설 특별 카드 '준비 중'(#1816): 값·결제 없음. 누른 횟수만 기기마다 하루 한 번 센다.
function oncePerDay(field, event) {
  if (store.get()[field] === dayKey()) return;
  store.set({ [field]: dayKey() });
  metrics.track(event);
}
function openPaidTeaser() {
  oncePerDay('paidTapDay', 'paid_tap');
  openSheet(`<h3 id="sheetTitle">아직 준비 중이에요</h3>
<p>손으로 그린 듯한 설 카드를 따로 묶어, 유료로 낼지 살펴보고 있어요. 지금 있는 설 카드 20장은 앞으로도 무료예요.</p>
<p id="paidThanks" class="muted" hidden>고마워요! 참고할게요</p>
<button type="button" class="primary" data-act="paidInterest">이런 카드가 있으면 좋겠어요</button>
<button type="button" class="secondary" data-act="close">닫기</button>`);
}
document.addEventListener('click', (e) => { if (e.target.closest('#paidTile')) openPaidTeaser(); });

function renderOcc() {
  $('occTabs').innerHTML = Object.entries(OCCASIONS).map(([k, o]) => `<button type="button" role="tab" data-k="${k}" aria-selected="${ui.occ === k}">${o.label}</button>`).join('');
  putCards($('occCards'), occasionCards(ui.occ), { label: '' });
}
$('occTabs').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  ui.occ = b.dataset.k;
  renderOcc();
});

async function renderPast() {
  const days = Array.from({ length: 7 }, (_, i) => addDays(ui.today, -(i + 1)));
  await Promise.all(days.map(loadEntry));
  const cards = days.map((k) => ({ ...todayCards(k, entryFor(k), ui.cal)[0], when: `${Number(k.slice(5, 7))}/${Number(k.slice(8))}` }));
  putCards($('pastCards'), cards);
  $('pastEmpty').hidden = cards.length > 0;
}

// ---------- 고른 카드 미리보기 ----------
let drawTimer = 0;
function currentText() {
  return ui.edited ?? (ui.polite ? ui.selected.polite : ui.selected.plain);
}
function scheduleDraw() {
  clearTimeout(drawTimer);
  drawTimer = setTimeout(drawPreview, 60);
}
async function drawPreview() {
  if (!ui.selected) return;
  const { name, mode } = nameArgs();
  const st = store.get();
  await drawCard($('preview'), { card: ui.selected, name, mode, polite: ui.polite, text: currentText(), size: st.size, foot: st.foot ? platform.footText : '' });
}
function renderEditor() {
  if (document.activeElement !== $('msg')) $('msg').value = currentText();
  for (const b of $('toneSeg').children) b.setAttribute('aria-checked', String((b.dataset.v === 'polite') === ui.polite));
  for (const b of $('sizeSeg').children) b.setAttribute('aria-checked', String(b.dataset.v === store.get().size));
  scheduleDraw();
}
$('msg').addEventListener('input', () => { ui.edited = $('msg').value.replace(/\s+/g, ' ').trimStart(); scheduleDraw(); });
$('toneSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  ui.polite = b.dataset.v === 'polite';
  ui.edited = null;
  const p = person();
  if (p) store.updatePerson(p.id, { polite: ui.polite });
  renderAll();
});
$('sizeSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  store.set({ size: b.dataset.v });
  renderEditor();
});

document.addEventListener('click', (e) => {
  const t = e.target.closest('.thumb');
  if (!t || t.closest('.received-card')) return;
  const card = cardIndex.get(t.dataset.card);
  if (!card) return;
  ui.selected = card;
  ui.edited = null;
  document.querySelectorAll('.thumb[aria-pressed="true"]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
  document.querySelectorAll(`.thumb[data-card="${CSS.escape(card.id)}"]`).forEach((x) => x.setAttribute('aria-pressed', 'true'));
  renderEditor();
  advanceGuide(0);
  if (t.closest('#todayCards') === null) $('editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// ---------- 보내기 ----------
let sending = false;
$('sendBtn').addEventListener('click', async () => {
  if (sending || !ui.selected) return;
  sending = true;
  $('sendBtn').disabled = true;
  try {
    await drawPreview();
    const blob = await canvasToBlob($('preview'));
    const { name, mode } = nameArgs();
    const url = await platform.link(ui.selected.id, ui.polite);
    const text = `${withName(currentText(), name, mode, ui.polite)}\n${url}`;
    const how = await platform.send({ blob, text });
    if (how === 'cancelled') return;
    metrics.track('share_sent', { kind: ui.selected.kind });
    store.set({ sentCount: (store.get().sentCount || 0) + 1 });
    platform.afterSend(store.get().sentCount);
    const st = store.get();
    if (!st.sentFirst) {
      store.set({ sentFirst: true });
      metrics.track('first_result', { src: st.src || 'direct' });
      Promise.resolve(platform.afterFirstSend()).then((m) => m && toast(m), () => {}); // 토스판은 알림 안내 문장을 돌려준다
    }
    advanceGuide(2);
    if (how === 'fallback') toast('글과 링크를 복사했어요. 카톡에 붙여 넣고, 그림을 저장했다면 함께 보내세요.'); // 저장 창에서 '아니요'를 눌러도 뜨므로 저장했다고 단정하지 않는다(폰 테스트 12/30)
  } catch {
    toast('카드를 만들지 못했어요. 다시 눌러 주세요.');
  } finally {
    sending = false;
    $('sendBtn').disabled = false;
  }
});

// ---------- 처음 사용 가이드(1/3 고르기 → 2/3 이름 → 3/3 보내기) ----------
const GUIDE = [
  '마음에 드는 카드를 하나 눌러 고르세요.',
  '"+ 이름 넣기"로 받는 사람을 넣어 보세요. 이름은 이 폰에만 있어요.',
  '아래 "카드 보내기"를 눌러 카톡 등으로 보내세요.',
];
function renderGuide() {
  const g = store.get().guide;
  const on = g >= 0 && g < GUIDE.length;
  $('guide').hidden = !on;
  if (!on) return;
  $('guideStep').textContent = `${g + 1} / ${GUIDE.length}`;
  $('guideText').textContent = GUIDE[g];
}
function advanceGuide(step) {
  const g = store.get().guide;
  if (g !== step) return;
  const next = g + 1;
  store.set({ guide: next });
  if (next >= GUIDE.length) { metrics.track('guide_done'); toast('다 됐어요! 사용법은 메뉴에서 다시 볼 수 있어요.'); }
  renderGuide();
}
$('guideSkip').addEventListener('click', () => { store.set({ guide: -1 }); metrics.track('guide_skip'); renderGuide(); });

// ---------- 시트(메뉴·받는 사람) ----------
function openSheet(html) {
  $('sheetBody').innerHTML = html;
  $('sheet').hidden = false;
  $('sheetBack').hidden = false;
  $('sheet').querySelector('input,button')?.focus();
}
function closeSheet() { $('sheet').hidden = true; $('sheetBack').hidden = true; }
$('sheetBack').addEventListener('click', closeSheet);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

const ICON = {
  people: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.9.8 3.1 2.5 3.5 5.2"/></svg>',
  guide: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/></svg>',
  doc: '<svg viewBox="0 0 24 24"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/></svg>',
};
function sw(id, on, label, sub) {
  return `<div class="line"><div>${label}<small>${sub}</small></div><button type="button" class="switch" role="switch" id="${id}" aria-checked="${on}" aria-label="${label}"></button></div>`;
}
function openMenu() {
  const st = store.get();
  openSheet(`<h3 id="sheetTitle">메뉴</h3>
    <div class="grid">
      <button type="button" class="tile" data-act="people">${ICON.people}받는 사람 ${st.people.length}명</button>
      <button type="button" class="tile" data-act="guide">${ICON.guide}사용법 다시 보기</button>
      <button type="button" class="tile" data-act="privacy">${ICON.doc}처리방침</button>
    </div>
    ${sw('swFoot', st.foot, platform.footLabel[0], platform.footLabel[1])}
    ${sw('swMetrics', st.metrics, '사용 횟수 보내기', '몇 번 열고 보냈는지만, 이름·글은 안 보내요')}
    ${platform.reminderMenu ? '<div class="line"><div>매일 아침 알림<small>오늘의 카드가 왔다고 알려 드려요</small></div><button type="button" class="text-btn" data-act="reminder">설정</button></div>' : ''}
    <button type="button" class="secondary" data-act="close">닫기</button>`);
}
$('menuBtn').addEventListener('click', openMenu);
$('sheet').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const act = b.dataset.act;
  if (act === 'close') return closeSheet();
  if (act === 'paidInterest') { oncePerDay('paidInterestDay', 'paid_interest'); $('paidThanks').hidden = false; b.disabled = true; setTimeout(closeSheet, 1200); return; }
  if (act === 'people') return openPeople(false);
  if (act === 'guide') { store.set({ guide: 0 }); renderGuide(); closeSheet(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (act === 'privacy') { location.href = 'privacy.html'; return; }
  if (act === 'reminder') { closeSheet(); Promise.resolve(platform.openReminder()).then((m) => m && toast(m), () => {}); return; }
  if (act === 'del') { store.removePerson(b.dataset.id); renderAll(); return openPeople(false); }
  if (b.id === 'swFoot') { store.set({ foot: !store.get().foot }); b.setAttribute('aria-checked', String(store.get().foot)); scheduleDraw(); return; }
  if (b.id === 'swMetrics') {
    const on = !store.get().metrics;
    store.set({ metrics: on });
    if (!on) metrics.clear();
    b.setAttribute('aria-checked', String(on));
  }
});

function openPeople(focusAdd) {
  const st = store.get();
  const full = st.people.length >= MAX_PEOPLE;
  const list = st.people.length
    ? st.people.map((p) => `<div class="person-row"><div>${esc(p.name)}<small class="muted" style="display:block;margin:0">${p.mode === 'title' ? '부르는 말 그대로' : '이름으로 부르기'} · ${p.polite ? '존댓말' : '반말'}</small></div><button type="button" class="text-btn" data-act="del" data-id="${p.id}">지우기</button></div>`).join('')
    : '<p class="muted">아직 넣은 사람이 없어요. 넣지 않아도 카드를 보낼 수 있어요.</p>';
  openSheet(`<h3 id="sheetTitle">받는 사람</h3>
    <p class="muted" style="margin:0 0 12px">이름은 이 폰에만 저장돼요. 최대 ${MAX_PEOPLE}명.</p>
    ${list}
    ${full ? '<p class="muted">10명이 다 찼어요. 한 사람을 지우면 더 넣을 수 있어요.</p>' : `<form id="pform" style="margin-top:16px">
      <label class="field">이름이나 부르는 말 <input id="pname" maxlength="12" placeholder="예: 영숙, 엄마, 김 선생님" autocomplete="off" required></label>
      <label class="field">부르는 방식 <select id="pmode"><option value="friend">이름으로 부르기(영숙아, 지우야)</option><option value="title">부르는 말 그대로(엄마, 선생님)</option></select></label>
      <label class="field">말투 <select id="ptone"><option value="plain">반말(친구·가족)</option><option value="polite">존댓말(부모님·어른·선생님)</option></select></label>
      <button type="submit" class="primary">이 사람 넣기</button>
    </form>`}
    <button type="button" class="secondary" data-act="close">닫기</button>`);
  const form = $('pform');
  if (!form) return;
  $('pmode').addEventListener('change', () => { $('ptone').value = defaultPolite($('pmode').value) ? 'polite' : 'plain'; });
  if (focusAdd) $('pname').focus();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const p = store.addPerson({ name: $('pname').value, mode: $('pmode').value, polite: $('ptone').value === 'polite' });
    if (!p) return;
    ui.polite = p.polite;
    ui.edited = null;
    closeSheet();
    renderAll();
    advanceGuide(1);
    toast(`${p.name} 님을 넣었어요. 카드에 이름이 들어가요.`);
  });
}

// ---------- 알림 줄 ----------
let toastTimer = 0;
function toast(text) {
  $('toastText').textContent = text;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 5000);
}
$('toastClose').addEventListener('click', () => { $('toast').hidden = true; });

// ---------- 받은 링크 ----------
async function renderReceived() {
  if (!link.card) return;
  const day = link.card.startsWith('d.') ? link.card.split('.')[1] : '';
  if (day) await loadEntry(day);
  const card = cardFromId(link.card, entryFor, ui.cal);
  if (!card) return;
  ui.received = card;
  putCards($('receivedCard'), [card], { named: false, label: '', polite: link.polite });
  $('received').hidden = false;
  cardIndex.set(card.id, card);
  ui.selected = card; // "나도 보내기": 같은 카드가 바로 골라져 있다
  $('sendBtn').textContent = '나도 이 카드 보내기';
}

// ---------- 열기 횟수 ----------
function countOpen() {
  const st = store.get();
  const today = dayKey();
  const patch = {};
  if (!st.firstDay) { patch.firstDay = today; patch.src = srcFromS(link.s); }
  if (st.lastOpenDay !== today) {
    patch.lastOpenDay = today;
    metrics.track('app_open', { src: patch.src || st.src || 'direct', notif: new URLSearchParams(SEARCH).get('n') === '1' });
    if (!st.d7Sent && isReturnD7(st.firstDay, today)) { patch.d7Sent = true; metrics.track('return_d7', { src: st.src || 'direct' }); }
  }
  if (link.s) metrics.track('share_open', { s: link.s });
  store.set(patch);
}

function renderAll() {
  renderChips();
  renderToday();
  renderSeollal();
  renderOcc();
  renderPast();
  renderEditor();
}

async function start() {
  ui.cal = await loadJson('content/calendar.json');
  const p = person();
  ui.polite = p ? p.polite : false;
  countOpen();
  await renderReceived();
  if (link.polite && !p) ui.polite = true;
  await renderToday();
  renderAll();
  renderGuide();
  if (link.card || link.s || link.day) history.replaceState(null, '', location.pathname);
  // 자정이 지나 다시 보면 오늘 카드로
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !link.day && ui.today !== dayKey()) {
      ui.today = dayKey();
      ui.selected = null;
      ui.edited = null;
      countOpen();
      renderAll();
    }
    if (document.visibilityState === 'hidden') metrics.flush();
  });
  if (platform.serviceWorker && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}

start();
