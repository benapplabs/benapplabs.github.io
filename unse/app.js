// 신년운세 첫 화면: 고르기 → 올해 카드 → (다음 날) 오늘 한 줄. 고른 해는 이 기기에만 둔다.
import { YEAR, DAILY, SEOLLAL } from './data.js';
import * as L from './lib.js';
import { S, save, track, arrive, today } from './metrics.js';

const app = document.getElementById('app');
const recv = arrive();
const inKakao = /KAKAOTALK/i.test(navigator.userAgent);
let day = today();
let dec = S.y ? Math.floor(S.y / 10) * 10 : 1980;
let year = S.y || null;
let before = !!S.b;
let installEvt = null;

const daily = (d, z) => DAILY[d]?.[z];
// 받은 링크 → 고르기. 해를 기억하고 다른 날 다시 열었으면 → 오늘 한 줄. 같은 날이면 → 카드.
let view = recv || !S.y ? 'pick' : (S.picked !== day && daily(day, L.zodiac(year, before)) ? 'today' : 'card');
const start = view;

function pick() {
  const ys = Array.from({ length: 10 }, (_, i) => dec + i);
  const [m, d] = year ? SEOLLAL[year].split('-').map(Number) : [];
  return `${recv ? '<p class="recv">친구가 보낸 운세예요. 내 운세도 한 장 받아 보세요.</p>' : ''}
  <h1 class="q" tabindex="-1">몇 년에 태어났어요?</h1>
  <div class="dec" role="group" aria-label="몇 년대">${L.DECADES.map((x) => `<button data-dec="${x}" aria-pressed="${x === dec}">${x}년대</button>`).join('')}</div>
  <div class="years" role="group" aria-label="태어난 해">${ys.map((y) => `<button data-y="${y}" aria-pressed="${y === year}">${y}<small>${L.Z[L.zodiac(y)]}띠</small></button>`).join('')}</div>
  <button class="bf" id="bf" aria-pressed="${before}"><i aria-hidden="true"></i><span>1~2월 설 전에 태어났어요${year ? `<small>${year}년 설날은 ${m}월 ${d}일이었어요</small>` : ''}</span></button>
  <p class="me" aria-live="polite">${year ? `${year}년생 <b>${L.Z[L.zodiac(year, before)]}띠</b>` : '해를 누르면 띠를 알려 드려요'}</p>
  <button class="go" id="go" ${year ? '' : 'disabled'}>${year ? '올해 운세 보기' : '태어난 해를 골라 주세요'}</button>`;
}

const shareBox = () => `<div class="row"><button class="go" id="sh">친구에게 보내기</button><button class="sub" id="cp">링크 복사</button></div>
  <p class="msg" id="msg" role="status"></p>`;

function tomorrow(z) {
  const t = daily(L.addDays(day, 1), z);
  if (!t) return '';
  return `<section class="tmr"><h2>내일 ${L.Z[z]}띠 운세</h2><p>${t}</p>
  <p class="fine">매일 자정에 바뀌어요.${inKakao ? '' : ' 브라우저 메뉴의 "홈 화면에 추가"를 누르면 바로 열 수 있어요.'}</p>
  <button class="sub" id="ins" ${installEvt ? '' : 'hidden'}>홈 화면에 두기</button></section>`;
}

function card() {
  const z = L.zodiac(year, before);
  return `${L.cardHtml(z, YEAR[z])}<p class="fine">재미로 보는 운세예요.</p>${shareBox()}${tomorrow(z)}
  <button class="txt" id="again">다른 해로 보기</button>`;
}

function todayView() {
  const z = L.zodiac(year, before);
  return `<article class="fcard day"><p class="tag">${L.md(day)} ${L.weekday(day)}</p><h1 class="ft" tabindex="-1">${L.Z[z]}띠 오늘의 운세</h1><p class="line">${daily(day, z)}</p>${L.SHEEP}</article>
  <p class="fine">재미로 보는 운세예요.</p>${shareBox()}
  <div class="row"><button class="sub" id="year">올해 운세 보기</button><a class="sub" href="${day}/">열두 띠 모두 보기</a></div>${tomorrow(z)}
  <button class="txt" id="again">다른 해로 보기</button>`;
}

function draw(moved) {
  const left = app.querySelector('.years')?.scrollLeft;
  app.innerHTML = { pick, card, today: todayView }[view]();
  const ys = app.querySelector('.years');
  if (ys) {
    const on = ys.querySelector('[aria-pressed=true]');
    ys.scrollLeft = on ? on.offsetLeft - ys.clientWidth / 2 + on.offsetWidth / 2 : (moved === 'dec' ? 0 : left || 0);
  }
  if (moved === 'view') { scrollTo(0, 0); app.querySelector('h1').focus({ preventScroll: true }); }
}
/** 다시 그려도 누르던 단추에 초점을 남긴다(화면 읽기·키보드). */
function redraw(sel, moved) { draw(moved); app.querySelector(sel)?.focus({ preventScroll: true }); }

function go(v, push = true) {
  view = v;
  if (push) { try { history.pushState({ v }, ''); } catch { /* 뒤로 가기만 없음 */ } }
  draw('view');
}

const newLink = () => {
  const s = L.randomS(() => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32);
  return L.shareUrl(location.origin + location.pathname.replace(/index\.html$/, ''), s);
};
const msg = (t) => { const e = document.getElementById('msg'); if (e) e.textContent = t; };
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* 옛 방식으로 */ }
  const el = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
  el.style.cssText = 'position:fixed;top:0;opacity:0';
  document.body.append(el);
  el.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* 못 함 */ }
  el.remove();
  return ok;
}
async function send(linkOnly) {
  const url = newLink();
  const text = linkOnly ? url : `${L.SHARE_TEXT}\n${url}`;
  track('share_sent');
  if (!linkOnly && navigator.share) {
    try { await navigator.share({ text }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  }
  msg(await copy(text) ? '복사했어요. 카톡 대화방에 붙여 넣어 주세요.' : `복사하지 못했어요. 이 주소를 길게 눌러 보내 주세요: ${url}`);
}

app.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.dec) {
    dec = +b.dataset.dec;
    if (year && Math.floor(year / 10) * 10 !== dec) year = null;
    redraw(`[data-dec="${dec}"]`, 'dec');
  } else if (b.dataset.y) {
    year = +b.dataset.y;
    redraw(`[data-y="${year}"]`);
  } else if (b.id === 'bf') {
    before = !before;
    redraw('#bf');
  } else if (b.id === 'go') {
    S.y = year; S.b = before; S.picked = day;
    if (!S.fr) { S.fr = 1; track('first_result', { src: S.src }); }
    save();
    go('card');
  } else if (b.id === 'year') go('card');
  else if (b.id === 'again') go('pick');
  else if (b.id === 'sh') send(false);
  else if (b.id === 'cp') send(true);
  else if (b.id === 'ins') { installEvt?.prompt(); installEvt = null; b.hidden = true; }
});

addEventListener('popstate', (e) => {
  const v = e.state?.v || start;
  if (v !== 'pick' && !year) { year = S.y; before = !!S.b; dec = Math.floor(year / 10) * 10; }
  go(v, false);
});
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvt = e;
  const b = document.getElementById('ins');
  if (b) b.hidden = false;
});
// 켜 둔 채 자정이 지났으면 새 날로 바꾼다. 고르는 중이면 화면은 건드리지 않는다.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || today() === day) return;
  day = today();
  arrive();
  if (view === 'pick') return;
  view = daily(day, L.zodiac(year, before)) ? 'today' : 'card';
  draw('view');
});

draw();
