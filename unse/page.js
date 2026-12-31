// 날짜별 쪽·띠별 쪽: 글은 이미 쪽에 있다. 내 띠 줄 표시와 "오늘" 링크만 얹는다.
import { arrive, S, today } from './metrics.js';
import { zodiac } from './lib.js';

arrive();
if (S.y) document.querySelector(`[data-z="${zodiac(S.y, S.b)}"]`)?.classList.add('mine');
const b = document.body.dataset;
const t = today();
const a = document.getElementById('todayLink');
if (a && t >= b.from && t <= b.to && b.day !== t) { a.href = `../${t}/`; a.hidden = false; }
