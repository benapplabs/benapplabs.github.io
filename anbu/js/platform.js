// 플랫폼 이음매 — 웹판과 Play판(같은 파일, Play는 window.__ANBU_PLAY__로 알아챔).
// 토스판(apps-in-toss/AnbuCard)은 이 파일만 platform-toss.js로 바꿔 끼운다. 모양을 바꾸면 그쪽도 같이 바꾼다.
// 모양: { name, serviceWorker, footText, footLabel, search(), link(cardId, polite), send({blob,text}),
//         afterFirstSend(), reminderMenu, openReminder(), log(event, props)|null, afterSend(count), paidTeaser }
//         afterFirstSend·openReminder가 문장(또는 그 Promise)을 돌려주면 main이 안내로 띄운다.
import { CONFIG } from './config.js';
import { FOOT_TEXT } from './render.js';
import { shareLink, sendCard, nativeBridge } from './share.js';

const IN_PLAY = globalThis.window?.__ANBU_PLAY__ === true;

export const platform = {
  name: IN_PLAY ? 'play' : CONFIG.PLATFORM,
  serviceWorker: !IN_PLAY,
  footText: FOOT_TEXT,
  footLabel: ['카드에 웹 주소 넣기', '그림 아래 작게 "안부한장"과 주소'],

  /** 처음 들어온 주소의 값(?c=&t=&s=&day=&n=). */
  search() { return location.search; },

  async link(cardId, polite) { return shareLink(CONFIG.BASE, cardId, polite); },

  /** 'shared' | 'fallback' | 'cancelled' */
  async send({ blob, text }) { return sendCard({ blob, text, bridge: IN_PLAY ? nativeBridge() : null }); },

  /** 알림은 첫 카드를 보낸 뒤에 묻는다(PRD 4장 6). Play만. */
  afterFirstSend() { if (IN_PLAY) setTimeout(() => nativeBridge()?.call('afterFirstSend'), 1200); },
  reminderMenu: IN_PLAY,
  openReminder() { nativeBridge()?.call('reminderSettings'); },

  /** null이면 익명 횟수는 PostHog(웹·Play). 토스판은 토스 Analytics로. */
  log: null,

  /** 설 특별 카드 '준비 중' 칸(#1816). 웹·Play만, 토스판은 false(토스는 토스 인앱결제만 받음). */
  paidTeaser: true,

  /** 보낸 횟수가 늘 때(토스판: 세 번째에 리뷰 부탁). */
  afterSend() {},
};
