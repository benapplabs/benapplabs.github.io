// 카드 한 장을 캔버스로 그린다. 화면에 보이는 것과 보내는 그림(JPEG)이 같다.
import { sceneSvg, inkOf } from './scenes.js';
import { callName } from './josa.js';

export const W = 1080;
export const H = 1350;
export const SIZES = { s: 56, m: 64, l: 74, thumb: 96 }; // 글꼴 크기 셋(PRD 4장 3), thumb은 작은 카드에서 읽히게
export const FONT = '"Gowun Batang", "Nanum Myeongjo", serif';
export const FOOT_TEXT = '안부한장 · benapplabs.github.io/anbu';

/** 낱말(띄어쓰기) 단위로 줄을 나눈다. 한 낱말이 너무 길면 글자로 나눈다. */
export function wrapGreedy(text, maxW, measure) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  const pushLong = (w) => {
    let part = '';
    for (const ch of w) {
      if (part && measure(part + ch) > maxW) { lines.push(part); part = ch; } else part += ch;
    }
    return part;
  };
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (measure(t) <= maxW) { cur = t; continue; }
    if (cur) lines.push(cur);
    cur = measure(w) > maxW ? pushLong(w) : w;
  }
  if (cur) lines.push(cur);
  return lines;
}

/** 줄 수는 그대로 두고 줄 길이를 고르게(text-wrap: balance와 같은 뜻). */
export function wrapBalanced(text, maxW, measure) {
  const base = wrapGreedy(text, maxW, measure);
  if (base.length < 2) return base;
  let lo = maxW / base.length, hi = maxW, best = base;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    const t = wrapGreedy(text, mid, measure);
    if (t.length === base.length && t.every((l) => measure(l) <= maxW)) { best = t; hi = mid; } else lo = mid;
  }
  return best;
}

/** 글 자리 계산(캔버스 없이 시험할 수 있게). 너무 길면 글꼴을 줄인다. */
export function layoutText({ to, msg, size = 'm', measureAt }) {
  let px = SIZES[size] || SIZES.m;
  const maxW = W * 0.8;
  for (let tries = 0; tries < 8; tries++) {
    const m = (s) => measureAt(s, px);
    const lines = wrapBalanced(msg, maxW, m);
    const toLine = to ? `${to},` : '';
    const lh = px * 1.5;
    const height = (toLine ? px * 1.25 * 1.4 : 0) + lines.length * lh;
    if (height <= H * 0.36 || px <= 36) return { px, toLine, lines, lh, top: H * 0.08 };
    px -= 4;
  }
  return null;
}

function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

/**
 * 카드 그리기. opts: { card, name, mode, polite, text(고친 글), size, foot(아래 작은 글: true면 FOOT_TEXT, 글자면 그 글, 빈 글·false면 없음) }
 * 반환: 그린 캔버스.
 */
export async function drawCard(canvas, opts) {
  const { card, name = '', mode = 'none', polite = false, size = 'm', foot = true, scale = 1 } = opts;
  const msg = opts.text ?? (polite ? card.polite : card.plain);
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  const svg = sceneSvg(card.scene, card.pal, 'c');
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = await loadImage(url);
    ctx.drawImage(img, 0, 0, W, H);
  } catch {
    ctx.fillStyle = '#f6efe6';
    ctx.fillRect(0, 0, W, H);
  } finally {
    URL.revokeObjectURL(url);
  }
  try { await document.fonts?.load(`700 60px ${FONT}`); } catch { /* 글꼴이 없으면 기본 명조 */ }
  const ink = inkOf(card.scene, card.pal);
  const to = callName(name, mode, polite);
  const measureAt = (s, px) => { ctx.font = `400 ${px}px ${FONT}`; return ctx.measureText(s).width; };
  const lay = layoutText({ to, msg, size, measureAt });
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.shadowColor = ink === '#fff' ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.5)';
  ctx.shadowBlur = 6;
  let y = lay.top;
  if (lay.toLine) {
    ctx.font = `700 ${Math.round(lay.px * 1.25)}px ${FONT}`;
    ctx.fillText(lay.toLine, W / 2, y);
    y += lay.px * 1.25 * 1.4;
  }
  ctx.font = `400 ${lay.px}px ${FONT}`;
  for (const line of lay.lines) { ctx.fillText(line, W / 2, y); y += lay.lh; }
  if (foot) {
    ctx.shadowBlur = 4;
    ctx.font = `400 26px "Noto Sans KR", system-ui, sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.globalAlpha = 0.85;
    ctx.fillText(foot === true ? FOOT_TEXT : foot, W - 28, H - 20);
    ctx.globalAlpha = 1;
  }
  return canvas;
}

/** 보낼 그림. JPEG 0.9: PNG(108~225KB)의 4분의 1쯤(45~63KB)이라 받는 폰 용량을 덜 쓴다(기획 해외 비교 12/21, 200KB 안). */
export const SEND_TYPE = 'image/jpeg';
/**
 * toBlob이 끝나지 않는 WebView가 있다(12/22 Note10 Play 껍데기 시험: 콜백이 오지 않아 보내기가 멈춤).
 * [wait]ms 안에 안 오거나 null이면 toDataURL(바로 끝남)로 만든다.
 */
export function canvasToBlob(canvas, wait = 1500) {
  return new Promise((res) => {
    let done = false;
    const finish = (b) => { if (!done) { done = true; res(b); } };
    const viaDataUrl = () => {
      try { finish(dataUrlToBlob(canvas.toDataURL(SEND_TYPE, 0.9))); } catch { finish(null); }
    };
    const timer = setTimeout(viaDataUrl, wait);
    try {
      canvas.toBlob((b) => { clearTimeout(timer); if (b) finish(b); else viaDataUrl(); }, SEND_TYPE, 0.9);
    } catch { clearTimeout(timer); viaDataUrl(); }
  });
}
export function dataUrlToBlob(url) {
  const [head, b64] = url.split(',');
  const type = /^data:([^;]+)/.exec(head)?.[1] || SEND_TYPE;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}
