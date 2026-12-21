// 배포 때 tool/deploy.mjs가 POSTHOG_KEY를 채운다(저장소에는 빈 값, ADR 0042). 비어 있으면 횟수를 보내지 않는다.
export const CONFIG = {
  BASE: 'https://benapplabs.github.io/anbu/',
  POSTHOG_KEY: 'phc_znztyTmyKfJWuXwYY44XW868Kw6UTtrB6qbr9ZyBRD6S',
  VERSION: '1.0.0',
  PLATFORM: 'web', // Play 껍데기는 'play', 토스는 'toss'(triple-release 스킬)
};
