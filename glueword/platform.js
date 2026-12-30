// 플랫폼 이음매(웹판). 토스판은 이 파일 하나를 토스 SDK판으로 바꿔 끼운다(benapp-glueword 저장소).
// 화면(app.js)은 저장·보내기·링크·신호를 여기로만 부른다. Play판(TWA)은 웹판을 그대로 쓴다.

// Play판이 사이트에 닿지 않을 때 여는 앱 안 사본(android OfflineActivity, 말고리와 같은 방식). 링크는 진짜 사이트로, 보내기는 안드로이드 공유창으로.
const APP_COPY = location.hostname === 'appassets.androidplatform.net';
const SITE = 'https://benapplabs.github.io/glueword/';

export const platform = {
  name: 'web',

  /** 처음 연 주소의 값(s·d·r). 토스판은 intoss 링크의 쿼리를 읽는다. */
  params() {
    return new URLSearchParams(location.search);
  },

  /** 받은 값을 읽은 뒤 주소에서 지운다(다시 열어도 두 번 세지 않게). */
  cleanUrl() {
    try { history.replaceState(null, '', location.pathname); } catch { /* 막힌 곳(미리보기 틀)에서는 그대로 */ }
  },

  /** 저장소 읽기(비동기: 토스 Storage와 모양을 맞춤). */
  async load(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  save(key, value) {
    try { localStorage.setItem(key, value); } catch { /* 사생활 보호 창에서도 판은 그대로 */ }
  },

  /** 보낼 링크. 웹은 이 사이트 주소에 값을 붙인다. */
  async link(query) {
    if (APP_COPY) return `${SITE}?${query}`;
    const base = location.origin + location.pathname.replace(/\d+\/?$/, '').replace(/index\.html$/, '');
    return `${base}?${query}`;
  },

  /** 보내기. 'shared' | 'copied' | 'cancelled' | 'failed' */
  async share(text) {
    if (APP_COPY && window.GluewordAndroid) { window.GluewordAndroid.share(text); return 'shared'; }
    if (navigator.share) {
      try { await navigator.share({ text }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    }
    try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'failed'; }
  },

  /** 신호를 플랫폼이 직접 받으면 여기서(토스 Analytics). 웹은 null → metrics.js가 PostHog로. */
  log: null,

  /** 다 풀고 난 뒤 리뷰 부탁(토스 Review). 웹은 없음. */
  askReview() {},

  /** 개발용 날짜 바꾸기·서비스 워커를 쓸지. */
  local: /^(localhost|127\.0\.0\.1|)$/.test(location.hostname),
  serviceWorker: !APP_COPY,
};
