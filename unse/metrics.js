// 익명 횟수만 센다(ADR 0042, BUILD.md 4장). 보내는 것은 이벤트 이름, 들어온 길(src)·링크 s 값, 판, 시각뿐.
// 고른 해·띠는 보내는 값에 넣지 않는다. 사람을 구별하는 값도 만들지 않는다: distinct_id는 이벤트마다 새 무작위 값.
// 키(쓰기 전용 공개 키)는 config.js에 공개 때만 넣는다. 비어 있으면 아무것도 보내지 않는다.
import { CONFIG } from './config.js';
import { dayOf, daysBetween, srcOf } from './lib.js';

const QKEY = 'unse.q';
const OFFKEY = 'unse.metricsOff';
const KEY = 'unse.v1';
const HOST = 'https://eu.i.posthog.com';

const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* 저장 못 해도 화면은 그대로 */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* 무시 */ } },
};
const parse = (t, d) => { try { return JSON.parse(t) || d; } catch { return d; } };

// ── 이 기기의 기록(고른 해, 처음 연 날) ──
export const S = parse(ls.get(KEY), {});
export const save = () => ls.set(KEY, JSON.stringify(S));

const params = new URLSearchParams(location.search);
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const fake = local && /^\d{4}-\d{2}-\d{2}$/.test(params.get('today') || '') ? params.get('today') : null;
/** 오늘(기기 날짜). 로컬 시험에서만 ?today= 로 바꾼다. */
export const today = () => fake || dayOf(new Date());

export const isOff = () => ls.get(OFFKEY) === '1';
export function setOff(off) {
  if (off) { ls.set(OFFKEY, '1'); ls.del(QKEY); } else ls.del(OFFKEY);
}

const NAMES = new Set(['open', 'first_result', 'share_sent', 'share_open', 'return_d7']);
const rid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));

export function track(name, { src, s } = {}) {
  if (isOff() || !NAMES.has(name)) return;
  const q = parse(ls.get(QKEY), []);
  q.push({ event: name, ts: new Date().toISOString(), ...(src && { src }), ...(s && { s }) });
  ls.set(QKEY, JSON.stringify(q.slice(-50)));
  flush();
}

let busy = false;
export async function flush() {
  if (busy || isOff() || !CONFIG.posthogKey || !navigator.onLine) return;
  const q = parse(ls.get(QKEY), []);
  if (!q.length) return;
  busy = true;
  let ok = false;
  try {
    const res = await fetch(HOST + '/batch/', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
      body: JSON.stringify({
        api_key: CONFIG.posthogKey,
        batch: q.map(({ event, ts, ...p }) => ({
          event, distinct_id: rid(), timestamp: ts,
          properties: { app: 'fortune2027', platform: 'web', v: CONFIG.version, ...p, $process_person_profile: false, $geoip_disable: true },
        })),
      }),
    });
    ok = res.ok;
  } catch { /* 조용히 다음에 */ }
  busy = false;
  if (!ok) return;
  const rest = parse(ls.get(QKEY), []).slice(q.length); // 보내는 사이 새로 쌓인 것은 남긴다
  ls.set(QKEY, JSON.stringify(rest));
  if (rest.length) flush();
}

/** 하루 첫 열림·7일 뒤 다시·받은 링크를 센다. 받은 링크로 왔으면 true. 모든 쪽이 처음 한 번 부른다. */
export function arrive() {
  const s = params.get('s');
  const src = srcOf(s, document.referrer);
  const t = today();
  if (!S.first) { S.first = t; S.src = src; }
  if (S.lastOpen !== t) {
    S.lastOpen = t;
    track('open', { src });
    const n = daysBetween(S.first, t);
    if (!S.d7 && n >= 7 && n <= 13) { S.d7 = 1; track('return_d7', { src: S.src }); }
  }
  const got = src === 'share';
  if (got && !(S.seenS || []).includes(s)) {
    S.seenS = [...(S.seenS || []).slice(-30), s];
    track('share_open', { s });
  }
  save();
  if (s) { // 다시 읽어도 두 번 세지 않게 주소에서 지운다
    params.delete('s');
    const rest = params.toString();
    try { history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '')); } catch { /* 그대로 */ }
  }
  return got;
}

addEventListener('online', () => flush());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
flush();
