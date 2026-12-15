/**
 * The female body is switched off for visitors: a male body with a swapped
 * pelvis and organs was not convincing enough. Everything for it is still
 * here and tested; adding `?frau` to the address shows it for further work.
 */
export const FEMALE_BODY =
  typeof location !== 'undefined' && new URLSearchParams(location.search).has('frau');
