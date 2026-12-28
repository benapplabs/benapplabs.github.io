// 폰 안 저장(localStorage). 받는 사람 이름은 여기에만 있고 밖으로 나가지 않는다(PRD 4장 2, 7장 7).
const KEY = 'anbu.v1';
export const MAX_PEOPLE = 10;

const DEFAULTS = {
  people: [], // [{id, name, mode:'friend'|'title', polite:boolean}]
  current: '', // 고른 사람 id('' = 이름 없이)
  size: 'm',
  foot: true,
  metrics: true, // 사용 횟수 보내기(내용은 안 보냄), 끌 수 있다(ADR 0042)
  guide: 0, // 처음 사용 가이드 단계(0..2), 3 = 끝, -1 = 건너뜀
  installId: '',
  firstDay: '',
  src: '',
  sentFirst: false,
  d7Sent: false,
  lastOpenDay: '',
  paidTapDay: '', // 설 특별 카드 칸을 누른 날(#1816, 하루 한 번만 셈)
  paidInterestDay: '',
};

export function createStore(storage = globalThis.localStorage) {
  let state;
  try { state = { ...DEFAULTS, ...JSON.parse(storage?.getItem(KEY) || '{}') }; } catch { state = { ...DEFAULTS }; }
  const save = () => { try { storage?.setItem(KEY, JSON.stringify(state)); } catch { /* 저장 공간이 없으면 이번만 기억 */ } };
  return {
    get: () => state,
    set(patch) { state = { ...state, ...patch }; save(); return state; },
    addPerson(p) {
      if (state.people.length >= MAX_PEOPLE) return null;
      const name = String(p.name || '').trim().slice(0, 12);
      if (!name) return null;
      const person = { id: Math.random().toString(36).slice(2, 10), name, mode: p.mode === 'title' ? 'title' : 'friend', polite: !!p.polite };
      state = { ...state, people: [...state.people, person], current: person.id };
      save();
      return person;
    },
    updatePerson(id, patch) {
      state = { ...state, people: state.people.map((x) => (x.id === id ? { ...x, ...patch } : x)) };
      save();
    },
    removePerson(id) {
      state = { ...state, people: state.people.filter((x) => x.id !== id), current: state.current === id ? '' : state.current };
      save();
    },
    currentPerson() { return state.people.find((x) => x.id === state.current) || null; },
  };
}

export function randomId(n = 8) {
  const abc = 'abcdefghijkmnpqrstuvwxyz23456789';
  const buf = new Uint8Array(n);
  (globalThis.crypto || { getRandomValues: (b) => b.map(() => Math.floor(Math.random() * 256)) }).getRandomValues(buf);
  return Array.from(buf, (b) => abc[b % abc.length]).join('');
}
