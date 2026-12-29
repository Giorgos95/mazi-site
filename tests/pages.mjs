// Every page of the new site, for the checks that run over all of them.
// Each task appends the pages it builds: { path, file, kind, pose?, prop?, lang? }.
// lang is 'el' for the Greek pages in el/, each the Greek of the page named the
// same at the root; every other page is in English.
export const PAGES = [
  { path: '/privacy', file: 'privacy.html', kind: 'legal' },
  { path: '/terms', file: 'terms.html', kind: 'legal' },
  { path: '/delete-account', file: 'delete-account.html', kind: 'legal' },
  { path: '/shopping-list', file: 'shopping-list.html', kind: 'feature', pose: 'push', prop: 'trolley' },
  { path: '/chores', file: 'chores.html', kind: 'feature', pose: 'strain', prop: 'tower' },
  { path: '/meal-planner', file: 'meal-planner.html', kind: 'feature', pose: 'stir', prop: 'pot' },
  { path: '/family-calendar', file: 'family-calendar.html', kind: 'feature', pose: 'awake', prop: 'thoughts' },
  { path: '/faq', file: 'faq.html', kind: 'faq', pose: 'surprised' },
  { path: '/cozi-alternative', file: 'cozi-alternative.html', kind: 'compare', pose: 'cheeky' },
  { path: '/maple-alternative', file: 'maple-alternative.html', kind: 'feature', pose: 'wave' },
  { path: '/join', file: 'join.html', kind: 'join', pose: 'wave' },
  { path: '/santa', file: 'santa.html', kind: 'join', pose: 'joy' },
  { path: '/nope/deeper', file: '404.html', kind: '404', pose: 'dizzy' },
  { path: '/', file: 'index.html', kind: 'home' },
  { path: '/el/shopping-list', file: 'el/shopping-list.html', kind: 'feature', pose: 'push', prop: 'trolley', lang: 'el' },
  { path: '/el/chores', file: 'el/chores.html', kind: 'feature', pose: 'strain', prop: 'tower', lang: 'el' },
  { path: '/el/meal-planner', file: 'el/meal-planner.html', kind: 'feature', pose: 'stir', prop: 'pot', lang: 'el' },
  { path: '/el/family-calendar', file: 'el/family-calendar.html', kind: 'feature', pose: 'awake', prop: 'thoughts', lang: 'el' },
  { path: '/el/faq', file: 'el/faq.html', kind: 'faq', pose: 'surprised', lang: 'el' },
  { path: '/el/', file: 'el/index.html', kind: 'home', lang: 'el' },
];

// The inline script at the top of every page's <head>. It picks day, or
// night if the visitor chose it with the switch, before anything is drawn,
// so a page never flashes the wrong colours, and marks the page as scripted
// so the switch and the rise-ins can show. The system's dark setting plays
// no part: every page opens in day until the visitor picks night.
export const BOOT = `<script>(function(d){var t;try{t=localStorage.getItem('mazi-theme')}catch(e){}d.dataset.theme=t==='night'?'night':'day';d.classList.add('js')})(document.documentElement)</script>`;

// A visitor who picked night on an earlier visit: the page reads 'night' as
// the stored choice. Only this tab sees it, so nothing needs clearing after.
export const PICKED_NIGHT = `(() => { const get = Storage.prototype.getItem; Storage.prototype.getItem = function (key) { return key === 'mazi-theme' ? 'night' : get.call(this, key); }; })()`;
