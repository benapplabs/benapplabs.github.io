// 익명 횟수만 센다(ADR 0042, PRD 4장). 보내는 것은 이벤트 이름, 들어온 길(src)·링크 s 값, 화면 말(en/ko), 앱 판, 날짜뿐.
// 사람을 구별하는 값(설치 id 등)은 만들지 않는다: distinct_id는 이벤트마다 새 무작위 값이다.
// 키(쓰기 전용 공개 키)는 config.js에 출시 때만 넣는다. 비어 있으면 아무것도 보내지 않는다.
import { CONFIG } from './config.js';
import { platformOf } from './game.js';
import { platform as host } from './platform.js';

const QKEY = 'glueword.q';
const OFFKEY = 'glueword.metricsOff';
const HOST = 'https://eu.i.posthog.com';

const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* 저장 못 해도 동작은 계속 */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* 무시 */ } },
};

export const isOff = () => ls.get(OFFKEY) === '1';
export function setOff(off) {
  if (off) { ls.set(OFFKEY, '1'); ls.del(QKEY); } else ls.del(OFFKEY);
}

function platform() {
  let r = null;
  try { r = sessionStorage.getItem('glueword.platform'); } catch { /* 무시 */ }
  const p = platformOf(document.referrer, r, CONFIG.platform);
  try { sessionStorage.setItem('glueword.platform', p); } catch { /* 무시 */ }
  return p;
}

let LANG = 'en';
/** 화면 말(en/ko) 하나만 모든 사건에 붙인다(PRD 4장). */
export function setLang(l) { LANG = l === 'ko' ? 'ko' : 'en'; }

const rid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));

/** 이름은 PRD 4장 여섯 개 + guide_done/guide_skip(ADR 0042)만 받는다. */
export const NAMES = new Set(['open', 'first_result', 'result', 'share_sent', 'share_open', 'return_d7', 'guide_done', 'guide_skip', 'replay_result']);
const PROPS = new Set(['src', 's']);

export function track(name, props = {}) {
  if (isOff() || !NAMES.has(name)) return;
  const clean = {};
  for (const [k, v] of Object.entries(props)) if (PROPS.has(k) && typeof v === 'string') clean[k] = v.slice(0, 24);
  if (host.log) { try { host.log(name, { ...clean, lang: LANG }); } catch { /* 미지원 환경 */ } return; }
  let q = [];
  try { q = JSON.parse(ls.get(QKEY) || '[]'); } catch { q = []; }
  q.push({ event: name, ts: new Date().toISOString(), platform: platform(), lang: LANG, ...clean });
  ls.set(QKEY, JSON.stringify(q.slice(-50)));
  flush();
}

let busy = false;
export async function flush() {
  if (busy || isOff() || !CONFIG.posthogKey || !navigator.onLine) return;
  let q = [];
  try { q = JSON.parse(ls.get(QKEY) || '[]'); } catch { q = []; }
  if (!q.length) return;
  busy = true;
  const body = {
    api_key: CONFIG.posthogKey,
    batch: q.map(({ event, ts, ...p }) => ({
      event,
      distinct_id: rid(),
      timestamp: ts,
      properties: { app: 'glueword', platform: CONFIG.platform, v: CONFIG.version, ...p, $process_person_profile: false, $geoip_disable: true },
    })),
  };
  try {
    const res = await fetch(HOST + '/batch/', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true,
      credentials: 'omit', referrerPolicy: 'no-referrer',
    });
    if (res.ok) {
      // 보내는 사이 새로 쌓인 것은 남긴다.
      let now = [];
      try { now = JSON.parse(ls.get(QKEY) || '[]'); } catch { now = []; }
      ls.set(QKEY, JSON.stringify(now.slice(q.length)));
    }
  } catch { /* 조용히 다음에 */ }
  busy = false;
}

addEventListener('online', () => flush());
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
