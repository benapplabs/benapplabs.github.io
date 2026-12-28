// 익명 횟수(ADR 0042, PRD 6-1). 이름·글·기기 정보는 보내지 않는다.
// 키가 비어 있으면 아무것도 보내지 않는다(배포 때 config.js에 넣는다, 저장소에는 넣지 않음).
import { addDays, dayKey } from './cards.js';
import { randomId } from './store.js';

export const EVENTS = ['app_open', 'first_result', 'share_sent', 'share_open', 'return_d7', 'guide_done', 'guide_skip', 'paid_tap', 'paid_interest'];
const ALLOWED_PROPS = new Set(['src', 'notif', 'kind', 's']);

/** 들어온 길: 공유 링크 무작위 8글자는 share, 광고·게시 링크(ad-…, post-…)는 앞머리, 없으면 direct(docs/growth/links.md). */
export function srcFromS(s) {
  if (!s) return 'direct';
  const m = /^(ad|post)-[a-z0-9-]{1,20}$/.exec(s);
  if (m) return m[1];
  if (/^[a-z0-9]{8}$/.test(s)) return 'share';
  return 'direct';
}

/** 7~13일째 날 다시 열었으면 true(기기마다 한 번). */
export function isReturnD7(firstDay, today) {
  if (!firstDay) return false;
  return today >= addDays(firstDay, 7) && today <= addDays(firstDay, 13);
}

/** 이벤트 속성에서 허락된 것만 남긴다(이름·글이 섞여 나가지 않게). */
export function cleanProps(props = {}) {
  const out = {};
  for (const [k, v] of Object.entries(props)) {
    if (ALLOWED_PROPS.has(k) && (typeof v === 'string' || typeof v === 'boolean' || typeof v === 'number')) out[k] = typeof v === 'string' ? v.slice(0, 48) : v;
  }
  return out;
}

export function createMetrics({ store, key = '', host = 'https://eu.i.posthog.com', platform = 'web', version = '1.0.0', fetchFn = globalThis.fetch, sink = null }) {
  const st = store.get();
  if (!st.installId) store.set({ installId: randomId(16) });
  const queueKey = 'anbu.q';
  const readQ = () => { try { return JSON.parse(localStorage.getItem(queueKey) || '[]'); } catch { return []; } };
  const writeQ = (q) => { try { localStorage.setItem(queueKey, JSON.stringify(q.slice(-50))); } catch { /* 무시 */ } };

  async function flush() {
    if (!key || !store.get().metrics || !fetchFn) return;
    const q = readQ();
    if (!q.length) return;
    try {
      const r = await fetchFn(`${host}/batch/`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
        body: JSON.stringify({ api_key: key, batch: q }),
      });
      if (r.ok) writeQ(readQ().slice(q.length));
    } catch { /* 조용히 다음에 다시 */ }
  }

  function track(event, props) {
    if (!EVENTS.includes(event) || !store.get().metrics) return;
    // 토스판: 토스 Analytics로만(외부 통계로 보내지 않음). 이름과 값은 같다.
    if (sink) { try { sink(event, { ...cleanProps(props), app_version: version, platform }); } catch { /* 무시 */ } return; }
    const q = readQ();
    q.push({
      event,
      distinct_id: store.get().installId,
      timestamp: new Date().toISOString(),
      // core_metrics(PostHogSink)와 같은 모양: app·app_version·platform·day
      properties: { ...cleanProps(props), app: 'anbu_card', app_version: version, platform, day: dayKey(), $process_person_profile: false, $geoip_disable: true },
    });
    writeQ(q);
    flush();
  }

  return { track, flush, clear: () => writeQ([]) };
}
