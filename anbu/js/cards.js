// 오늘의 카드 세 장 고르기(PRD 4장 1, 5장). 같은 날이면 누구에게나 같은 카드(받은 링크로 다시 그릴 수 있게).
import { scenesFor, SCENES } from './scenes.js';
import { AFTERNOON, EVENING, OCCASIONS, SEOLLAL, SEOLLAL_ORDER, NEWYEAR, MAY } from './texts.js';

export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** 기기 시간 기준 날짜 'YYYY-MM-DD'(자정에 바뀐다). */
export function dayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

export function dayOfYear(key) {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000);
}

/** 설 카드를 보여 줄 때: 'before'(입춘 무렵~연휴 전), 'day'(설날·연휴 첫날), 'after'(연휴 뒤 이틀), 아니면 ''. */
export function seollalPhase(key, cal) {
  const s = cal?.seollal;
  if (!s) return '';
  if (key === s.day || key === s.holidays[0]) return 'day';
  if (s.holidays.includes(key) && key > s.day) return 'after';
  const first = s.holidays[0];
  if (key < first && key >= addDays(first, -20)) return 'before';
  if (key > s.holidays.at(-1) && key <= addDays(s.holidays.at(-1), 2)) return 'after';
  return '';
}

// 그날 이름에 맞는 장면(절기·명절·기념일)
const DAY_SCENES = [
  [/설/, ['sunrise', 'pouch', 'magpie', 'tteok']],
  [/대보름|추석|한가위/, ['fullMoon', 'persimmon']],
  [/크리스마스/, ['xmasTree']],
  [/어린이날/, ['balloons']],
  [/어버이날|스승의 날/, ['tulips', 'letter']],
  [/입춘|우수|경칩/, ['plum', 'sprout']],
  [/동지|소한|대한|대설|소설/, ['snowfield', 'hanok', 'blanket']],
  [/새해/, ['sunrise']],
];

function pickScene(key, month, tag, salt, dayName) {
  let pool = [];
  if (dayName) for (const [re, ids] of DAY_SCENES) if (re.test(dayName)) { pool = ids; break; }
  if (!pool.length) pool = scenesFor(month, tag);
  if (!pool.length) pool = scenesFor(0, tag);
  const h = hash(key + salt);
  const scene = pool[h % pool.length];
  return { scene, pal: (h >>> 8) % SCENES[scene].palettes.length };
}

/** 하루 카드 세 장. entry는 content/YYYY/MM-DD.json(없으면 null: 오후·저녁 글 묶음으로 채운다). */
export function todayCards(key, entry, cal) {
  const month = Number(key.slice(5, 7));
  const doy = dayOfYear(key);
  const cards = [];
  const phase = seollalPhase(key, cal);
  const dayName = entry?.day || '';

  const morningText = entry ? [entry.plain, entry.polite] : AFTERNOON[(doy + 15) % AFTERNOON.length];
  const s0 = pickScene(key, month, 'morning', 'm', dayName);
  cards.push({ id: `d.${key}.0`, kind: 'today', when: '아침', day: dayName, ...s0, plain: morningText[0], polite: morningText[1] });

  if (phase) {
    // 설 무렵: 둘째·셋째 장은 설 카드(보낼 날에 맞는 것 먼저, 날마다 돌아가며)
    const order = SEOLLAL_ORDER[phase];
    for (let k = 1; k <= 2; k++) {
      const i = order[(doy + k - 1) % order.length];
      cards.push(seollalCard(i));
    }
    return cards;
  }
  const a = AFTERNOON[doy % AFTERNOON.length];
  cards.push({ id: `d.${key}.1`, kind: 'today', when: '오후', day: '', ...pickScene(key, month, 'afternoon', 'a'), plain: a[0], polite: a[1] });
  const e = EVENING[doy % EVENING.length];
  cards.push({ id: `d.${key}.2`, kind: 'today', when: '저녁', day: '', ...pickScene(key, month, 'evening', 'e'), plain: e[0], polite: e[1] });
  return cards;
}

export function seollalCard(i) {
  const [scene, pal, plain, polite] = SEOLLAL[i];
  return { id: `n.${i}`, kind: 'seollal', when: '설', day: '설', scene, pal, plain, polite };
}

/**
 * 새해 칸: 신정 무렵(12/29~1/3)은 'newyear', 설 33일 전(토스 '새해 인사' 검색어 기간 1/5~ 포함)부터 연휴 뒤 사흘까지는 'seollal', 아니면 ''.
 * 둘이 이어져 12/29부터 설 연휴 뒤까지 빈 날이 없다(12/23).
 */
export function newYearSection(key, cal) {
  const [, m, d] = key.split('-').map(Number);
  if ((m === 12 && d >= 29) || (m === 1 && d <= 3)) return 'newyear';
  const s = cal?.seollal;
  if (s && key >= addDays(s.holidays[0], -33) && key <= addDays(s.holidays.at(-1), 3)) return 'seollal';
  return '';
}
export function newYearCards() { return NEWYEAR.map(seollalCard); }

export function seollalCards(phase = 'day') {
  const order = SEOLLAL_ORDER[phase] || [];
  return [...order, ...SEOLLAL.map((_, i) => i).filter((i) => !order.includes(i))].map(seollalCard);
}

export function occasionCards(kind) {
  const o = OCCASIONS[kind];
  if (!o) return [];
  return o.texts.map(([plain, polite], i) => {
    const scene = o.scenes[i % o.scenes.length];
    return { id: `o.${kind}.${i}`, kind, when: o.label, day: '', scene, pal: (i * 3) % SCENES[scene].palettes.length, plain, polite };
  });
}

/** 받은 링크의 카드 번호를 다시 카드로. 날짜 카드는 그날 글(entry)이 필요하다. */
export function cardFromId(id, entryFor, cal) {
  const parts = String(id || '').split('.');
  if (parts[0] === 'n') {
    const i = Number(parts[1]);
    return Number.isInteger(i) && SEOLLAL[i] ? seollalCard(i) : null;
  }
  if (parts[0] === 'm') {
    const i = Number(parts[1]);
    return Number.isInteger(i) && MAY[i] ? mayCard(i) : null;
  }
  if (parts[0] === 'o') return occasionCards(parts[1])[Number(parts[2])] || null;
  if (parts[0] === 'd' && /^\d{4}-\d{2}-\d{2}$/.test(parts[1] || '') && addDays(parts[1], 0) === parts[1]) {
    const k = Number(parts[2]);
    return todayCards(parts[1], entryFor(parts[1]), cal)[k] || null;
  }
  return null;
}

/** 설 특별 카드 '준비 중' 칸(#1816, 결제 없음): 1/18 판 ~ 설날(2/7)만. 2/8 판에서 내린다. */
/** 어버이날·스승의 날 칸(#1958): 4/24~5/8 'parents', 5/9~5/15 'teacher', 아니면 ''. 그 날 카드 10장이 먼저. */
export function maySection(key) {
  const md = key.slice(5);
  if (md >= '04-24' && md <= '05-08') return 'parents';
  if (md >= '05-09' && md <= '05-15') return 'teacher';
  return '';
}
export function mayCard(i) {
  const [scene, pal, plain, polite] = MAY[i];
  return { id: `m.${i}`, kind: 'may', when: i < 10 ? '어버이날' : '스승의 날', day: '', scene, pal, plain, polite };
}
export function mayCards(sec = 'parents') {
  const first = sec === 'teacher' ? 10 : 0;
  return [...MAY.keys()].map((k) => (k + first) % MAY.length).map(mayCard);
}

export const PAID_TEASER = { from: '2027-01-18', to: '2027-02-07' };
export function paidTeaserOn(key) { return key >= PAID_TEASER.from && key <= PAID_TEASER.to; }
