// 보내기(share-loop 스킬). 링크에는 카드 번호와 무작위 s 값만 넣는다. 이름·고친 글은 넣지 않는다.
import { randomId } from './store.js';

export function shareLink(base, cardId, polite) {
  const u = new URL(base);
  u.searchParams.set('c', cardId);
  if (polite) u.searchParams.set('t', 'p');
  u.searchParams.set('s', randomId(8));
  return u.toString();
}

/** 있는 날짜인지(2027-13-40 같은 것은 버린다). */
function realDay(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const t = new Date(`${d}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d;
}

/** 받은 링크 읽기. 모르는 값은 버린다. */
export function readLink(search) {
  const p = new URLSearchParams(search);
  const c = p.get('c') || '';
  const s = (p.get('s') || '').toLowerCase();
  const day = p.get('day') || '';
  return {
    card: /^[a-z]\.[a-z0-9-]+(\.\d{1,2})?$/.test(c) ? c : '',
    polite: p.get('t') === 'p',
    s: /^[a-z0-9-]{1,48}$/.test(s) ? s : '',
    day: realDay(day) ? day : '',
  };
}

/**
 * 그림과 글을 보낸다. 공유 시트에 파일을 넘길 수 없으면 그림을 내려받고 글을 복사한다.
 * 반환: 'shared' | 'fallback' | 'cancelled'
 */
export async function sendCard({ blob, text, bridge = null, nav = globalThis.navigator, doc = globalThis.document }) {
  if (bridge) {
    // Play 껍데기: 그림을 폰 공유 시트로(WebView는 파일 공유를 못 한다)
    const image = await blobToBase64(blob);
    const r = await bridge.call('share', { image, text });
    return r === 'shared' ? 'shared' : 'cancelled';
  }
  const name = blob.type === 'image/png' ? 'anbu-card.png' : 'anbu-card.jpg';
  const file = new File([blob], name, { type: blob.type || 'image/jpeg' });
  if (nav?.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], text });
      return 'shared';
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = doc.createElement('a');
  a.href = url;
  a.download = name;
  doc.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  try { await nav.clipboard?.writeText(text); } catch { /* 복사가 막혀도 그림은 저장됨 */ }
  return 'fallback';
}

function blobToBase64(blob) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] || '');
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
}

/**
 * Play 껍데기(apps/anbu_card_play, webview_flutter)의 다리. 없으면 null.
 * 웹 → 앱: AnbuNative.postMessage(JSON {id, name, arg}), 앱 → 웹: window.__anbuReply(id, 값).
 */
export function nativeBridge(w = globalThis) {
  const ch = w.AnbuNative;
  if (!ch?.postMessage) return null;
  if (!w.__anbuReply) {
    const pend = new Map();
    let n = 0;
    w.__anbuPend = pend;
    w.__anbuNext = () => ++n;
    w.__anbuReply = (id, v) => { const f = pend.get(id); pend.delete(id); f?.(v); };
  }
  return {
    call: (name, arg = null) => new Promise((res) => {
      const id = w.__anbuNext();
      w.__anbuPend.set(id, res);
      try { ch.postMessage(JSON.stringify({ id, name, arg })); } catch { w.__anbuPend.delete(id); res(null); return; }
      // 앱이 답하지 않으면 2분 뒤 포기(공유 시트를 오래 열어 둘 수 있어 넉넉히)
      const t = setTimeout(() => { if (w.__anbuPend.has(id)) { w.__anbuPend.delete(id); res(null); } }, 120000);
      t?.unref?.();
    }),
  };
}
