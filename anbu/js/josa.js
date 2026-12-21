// 받는 사람 부르기. 이름은 폰 안에서만 쓴다(PRD 4장 2, 7장 3).
// mode: 'friend'(이름으로: 영숙아/지우야), 'title'(부르는 말 그대로: 엄마, 선생님), 'none'(이름 없이)

export function lastHangul(word) {
  const c = word.trim().slice(-1).charCodeAt(0);
  return c >= 0xac00 && c <= 0xd7a3 ? c : 0;
}

/** 받침이 있으면 true. 한글이 아니면 null(조사를 붙이지 않는다). */
export function hasBatchim(word) {
  const c = lastHangul(word);
  if (!c) return null;
  return (c - 0xac00) % 28 !== 0;
}

/** 카드 맨 앞 부르는 말. 반말이면 "영숙아", 존댓말이면 "영숙 님". 빈 문자열이면 넣지 않는다. */
export function callName(name, mode, polite = false) {
  const n = (name || '').trim();
  if (mode === 'none' || !n) return '';
  if (mode === 'title') return n;
  if (polite) return `${n} 님`;
  const b = hasBatchim(n);
  if (b === null) return n;
  return n + (b ? '아' : '야');
}

/** 주어로 쓸 때("영숙이가", "지우가", "엄마가"). 시험 표용. */
export function subject(name, mode) {
  const n = (name || '').trim();
  if (mode === 'none' || !n) return '';
  const b = hasBatchim(n);
  if (b === null) return n;
  if (mode === 'title') return n + (b ? '이' : '가');
  return n + (b ? '이가' : '가');
}

/** 카드에 쓰는 한 줄: "영숙아, 오늘 입춘이야." */
export function withName(text, name, mode, polite) {
  const c = callName(name, mode, polite);
  return c ? `${c}, ${text}` : text;
}

/** 부르는 말 그대로를 고르면 존댓말이 기본(설 시안에서 정함). */
export function defaultPolite(mode) {
  return mode === 'title';
}
