// 신년운세 규칙과 화면 조각(브라우저와 build.mjs가 함께 쓴다). 저장·네트워크 없음.
export const Z = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
export const SLUG = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'rooster', 'dog', 'pig'];
export const DECADES = [1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010];

/** 띠 번호(0=쥐). before = 그해 설 전에 태어남 → 앞 해 띠. */
export const zodiac = (year, before = false) => ((((before ? year - 1 : year) - 4) % 12) + 12) % 12;

// ── 날짜(기기 날짜 기준) ──
const p2 = (n) => String(n).padStart(2, '0');
export const dayOf = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const addDays = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const md = (day) => `${+day.slice(5, 7)}월 ${+day.slice(8, 10)}일`;
export const weekday = (day) => '일월화수목금토'[new Date(day + 'T00:00:00Z').getUTCDay()] + '요일';

// ── 링크와 들어온 길 ──
const S_RE = /^[a-z0-9]{8}$/;
const OURS_RE = /^(ad|post)-[a-z0-9-]{1,17}$/;
const SEARCH_RE = /^(www\.|m\.)?(google|bing)\.[a-z.]+$|(^|\.)search\.(naver|daum|zum)\.(com|net)$|^com\.google\.android\.googlequicksearchbox$/;

export function randomS(rand = Math.random) {
  const cs = 'abcdefghijkmnpqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < 8; i++) s += cs[Math.floor(rand() * cs.length)];
  return s;
}
/** 들어온 길: 우리 글·광고(post·ad) → 받은 링크(share) → 검색(search) → 바로(direct). 어느 주소에서 왔는지는 남기지 않는다. */
export function srcOf(s, referrer = '') {
  if (OURS_RE.test(s || '')) return s.split('-')[0];
  if (S_RE.test(s || '')) return 'share';
  let host = '';
  try { host = new URL(referrer).hostname; } catch { /* 없음 */ }
  return SEARCH_RE.test(host) ? 'search' : 'direct';
}

export const SHARE_TEXT = '올해 운세 나왔어, 너도 해 봐';
/** 보낼 링크. 무작위 8글자만 붙는다. 고른 해·띠는 넣지 않는다. */
export const shareUrl = (base, s) => `${base}?s=${s}`;

// ── 그림과 카드 ──
export const SHEEP = '<svg class="sheep" viewBox="0 0 160 130" aria-hidden="true"><g fill="#3b1a14"><rect x="62" y="96" width="9" height="26" rx="4"/><rect x="78" y="99" width="9" height="26" rx="4"/><rect x="106" y="99" width="9" height="26" rx="4"/><rect x="121" y="95" width="9" height="26" rx="4"/></g><g fill="#fff4ea"><circle cx="66" cy="78" r="21"/><circle cx="76" cy="56" r="20"/><circle cx="98" cy="47" r="21"/><circle cx="121" cy="55" r="20"/><circle cx="135" cy="76" r="18"/><circle cx="118" cy="90" r="20"/><circle cx="90" cy="91" r="21"/><circle cx="98" cy="70" r="28"/></g><g fill="none" stroke="#ecc9b4" stroke-width="3" stroke-linecap="round"><path d="M88 62c6-7 16-5 17 3 0 6-8 7-9 2"/><path d="M114 80c5-6 14-4 14 3 0 5-7 6-8 1"/><path d="M80 86c5-6 13-4 13 2 0 5-6 6-7 1"/></g><path d="M29 58c-12 2-15 15-5 17M57 52c12-3 19 8 11 15" fill="none" stroke="#f2b632" stroke-width="7" stroke-linecap="round"/><path d="M27 63c-1-15 33-19 36-4 3 17-2 39-15 41C34 101 28 80 27 63z" fill="#3b1a14"/><g fill="#fff4ea"><circle cx="36" cy="52" r="9"/><circle cx="47" cy="47" r="10"/><circle cx="57" cy="52" r="8"/><circle cx="38" cy="70" r="3"/><circle cx="54" cy="68" r="3"/></g><path d="M43 87c3 3 7 2 9-1" fill="none" stroke="#fff4ea" stroke-width="2.5" stroke-linecap="round"/><g fill="#ff8a7a"><circle cx="35" cy="79" r="3.5"/><circle cx="58" cy="77" r="3.5"/></g></svg>';

/** 올해 운세 카드. r = {line, month, color, care} */
export const cardHtml = (z, r) => `<article class="fcard"><p class="tag">2027 정미년 · 붉은 양의 해</p>
<h1 class="ft" tabindex="-1">${Z[z]}띠 올해 한 줄</h1>
<p class="line">${r.line}</p>
<dl class="kv"><div><dt>좋은 달</dt><dd>${r.month}</dd></div><div><dt>행운 색</dt><dd>${r.color}</dd></div><div><dt>조심</dt><dd>${r.care}</dd></div></dl>${SHEEP}</article>`;
