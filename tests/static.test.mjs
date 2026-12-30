// Checks the page files on disk against the rules every page must keep,
// and against the same page where this branch left main.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { baseline, mainBlocks, hrefs, readFile as read } from './baseline.mjs';
import { PAGES, BOOT } from './pages.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// site-1.css became site-2.css on 2026-11-05, and site-3.css with the language
// button (2026-12-29): browsers keep /assets/* for a day,
// so a stylesheet change that must reach every visitor at once gets a new name.
const STYLESHEET = '<link rel="stylesheet" href="/assets/site-3.css">';

// Text the redesign dropped on purpose (see the spec): the homepage's
// self-ticking list card and its "At home in light and dark" section.
// The SEO work of 2026-11-05 rewrote these: the hero says what Mazí is, and
// the pages describe app 1.2.3 (offline Shopping, the 9:00 Your day summary,
// thanks on finished tasks, the Mazi spelling in the stores).
const REMOVED = {
  'index.html': ['At home in light and dark.', 'This week', 'Bread, feta, kitchen roll', 'Take out the recycling',
    'Wednesday: chicken thighs', 'Dentist, Friday 16:00',
    '🏠 for the whole household',
    'One shared space for what to buy, who is doing what, what is for dinner, and what is happening this week. Everyone in the household sees the same lists, updated the moment something changes.',
    'A shared shopping list, organised by category and by shop. Tick items off as you go and watch the cart fill up. When a name is not enough, add a photo of the exact brand your partner actually meant.',
    'Assign a task to someone, or leave it unclaimed for whoever gets there first. Give it a date, add a time to get a reminder right then, or make a chore repeat every day, week or month. Each morning brings one quiet digest of what is due today.'],
  'shopping-list.html': [
    'The list groups itself into Produce, Bakery, Meat & Fish, Dairy, Pantry, Household, Frozen and Other. Mazí learns where your household files things: put oat milk under Dairy once, and next time it goes there by itself, on everyone\'s phone.',
    'No. Adding and ticking items needs an internet connection, which is what keeps everyone\'s list the same.'],
  'chores.html': [
    'Each morning at 9:00, a digest lists the tasks due today that are yours or anyone\'s, and leaves out everyone else\'s. Give a task a time and a reminder arrives right then, with a Done button. When someone gives you a task, you hear about it.'],
  'family-calendar.html': [
    'An event reminds the person it is for, or everyone when it is for everyone: an hour before it starts, or at 9:00 on the day for an all-day event. When someone adds an event, the rest of the household hears about it.'],
  'faq.html': [
    'A morning digest at 9:00 of the tasks due today that are yours or anyone\'s, a reminder at the time you give a task, a reminder an hour before an event that is for you or for everyone (at 9:00 on the day for an all-day event), and a notification when someone assigns you a task or adds an event. One switch in Settings turns them all on or off.',
    'Mazí (μαζί) is Greek for together. The app is in English and Greek: it follows your phone\'s language, and you can switch it in Settings.',
    // The prices went on the site on 2026-11-05, then one US price for both stores,
    // with the yearly plan's price a month.
    'A monthly plan and a yearly plan, after the 30-day free trial. The app shows the price for your country before you subscribe.',
    'A monthly plan and a yearly plan, after the 30-day free trial, and one covers the whole household. In the US they are $3.49 a month or $28.99 a year, on the App Store and Google Play. Prices differ by country, and the app shows yours before you subscribe.'],
  'cozi-alternative.html': [
    'What this page says about Cozi comes from cozi.com, read on 5 November 2026. Prices are the US prices shown there.',
    'No. Mazí has a 30-day free trial with everything unlocked and no card needed, then a monthly or yearly subscription that covers the whole household. There is no free version, and there are no ads.',
    'No. Mazí has a 30-day free trial with everything unlocked and no card needed. After that, one subscription covers the whole household: $3.49 a month or $28.99 a year in the US. There is no free version, and there are no ads.',
    'A year costs less than Cozi Gold: $28.99, against $39.'],
  // Google and Apple sign-in (app 1.2.4, 2026-11-08): a new date, and deletion
  // also revokes Sign in with Apple.
  // Then the Android install source (app 1.2.4, 2026-11-08), with Google Play
  // named beside the App Store as where Mazí advertises.
  'privacy.html': [
    'Last updated: 28 October 2026',
    'Your data is kept for as long as your account exists. You can delete your account at any time from Settings → Delete account inside the app. See the account deletion page for what is removed and what is kept.',
    'No advertising inside the app, and no advertising identifiers. We advertise Mazí on the App Store, but nothing in the app follows you across other apps or websites.',
    // Resend named and the app's own emails described, 2026-11-11.
    'Last updated: 8 November 2026',
    'Mazí relies on four service providers, and no others:',
    // The first-session steps and app errors (app 0063), 2026-11-12.
    'Last updated: 11 November 2026',
    // Secret Santa's names and wishes, 2026-11-16.
    'Last updated: 12 November 2026',
    "Your data is kept for as long as your account exists. You can delete your account at any time from Settings → Delete account inside the app. See the account deletion page for what is removed and what is kept. If you signed in with Apple, deleting your account also revokes Mazí's access to your Apple ID.",
    // Messages written to us from inside the app (app 0081), 2026-12-22.
    'Last updated: 16 November 2026',
    'Resend for the emails we send you: sign-up codes, password resets, the welcome and trial notices. It receives your email address, your name and what each email says.',
    "Your data is kept for as long as your account exists. You can delete your account at any time from Settings → Delete account inside the app. See the account deletion page for what is removed and what is kept. If you signed in with Apple, deleting your account also revokes Mazí's access to your Apple ID. Which screens you opened and the errors the app ran into are kept for 180 days, and deleting your account deletes the ones tied to it.",
    // Assistants left the app and their server was taken down, 2026-12-26.
    'Last updated: 22 December 2026',
    'Assistants you connect',
    "In Settings you can create a key that lets an AI assistant of your choice (for example Meta Muse or Claude) read and change your household's shopping list, tasks and calendar as you. Creating the key is your decision and your instruction; Mazí sends nothing to any assistant on its own. What an assistant does with the data it reads is governed by that assistant's own privacy policy. You can remove a key in Settings at any time, and it stops working immediately."],
  // The same, from the terms.
  'terms.html': [
    // The later first payment came to the App Store too (2026-12-28).
    'Last updated: 26 December 2026',
    "Where the app offers it, you can start a subscription with nothing to pay on the day you start. This is a subscription bought through Google Play, not part of the free trial. The first payment is taken on the date the app and Google Play show before you confirm: a month after you start if you start during your trial, or a week after you start once the trial has ended. From that date the subscription renews at the price shown until you cancel it. To pay nothing, cancel in Google Play before that date. We send a reminder three days before the first payment, but the date Google Play shows is the one that applies, whether or not the reminder reaches you. Google Play decides who is offered this, and offers it once.",
    'Last updated: 23 December 2026',
    'Assistant keys. A key you create for an AI assistant acts with your permissions. Keep it private, remove it in Settings if you no longer use the assistant, and remember that anything the assistant adds is visible to the whole household.'],
  // The code is no longer shown after joining (2026-12-08): the same browser
  // opens the match, and anyone else asks the organizer for a code.
  'santa.html': ['Already joined? Open with your code',
    'If you opened this before, the organizer may have changed your code.',
    'This phone is not recognised. Enter your name and code to see your match.',
    'Lost your code? Ask the organizer for a new one.',
    'Your code',
    'Keep it, a screenshot works. It opens your match from any phone or browser.',
    "You're in. We could not show your code: ask the organizer for a new one before you change phone or browser.",
    'The names are not drawn yet. Open this same link again when the organizer says they are.'],
};

// The start now offer (app 0082, switched on 2026-12-23): a household made on
// Android has 14 days without a plan and one made on iPhone has 30, so the day
// count left every sentence that cannot be right for both, and the FAQ says
// what a plan started during the trial is.
const TRIAL_WORDS = {
  'index.html': [
    "Free for 30 days. One subscription covers the whole household.",
    "Free for 30 days. After that, one subscription covers everyone you invite."],
  'faq.html': [
    "No. Mazí has a 30-day free trial with every feature unlocked, and after that it needs a subscription. There is no free plan, and there are no ads.",
    "A monthly plan and a yearly plan, after the 30-day free trial, and one covers the whole household. In the US the yearly plan is $28.99, which comes to $2.42 a month, and the monthly plan is $3.49, on the App Store and Google Play. Prices differ by country, and the app shows yours before you subscribe. On Android there is also Lifetime: one payment instead of a subscription, at the price the app shows.",
    "No. The trial starts when you create your account, needs no payment details, and never turns into a paid subscription by itself.",
    "Mazí has no ads and no free version: a 30-day free trial, then one subscription for the household. Everyone has their own account, the shopping list carries photos and works with no signal, and tasks can be left for anyone. Cozi has a free version with ads, a web version and read-only feeds from other calendars. The Mazí and Cozi comparison has the details.",
    "30 days free with everything unlocked, no card needed. After that, one subscription covers everyone you invite."],
  'chores.html': [
    "Free for 30 days. One subscription covers the whole household.",
    "Mazí has a 30-day free trial with everything unlocked, and no card needed. After that, one subscription covers the whole household, up to eight people. The questions page has the details.",
    "30 days free with everything unlocked, no card needed. After that, one subscription covers everyone you invite."],
  'family-calendar.html': [
    "Free for 30 days. One subscription covers the whole household.",
    "Mazí has a 30-day free trial with everything unlocked, and no card needed. After that, one subscription covers the whole household, up to eight people. The questions page has the details.",
    "30 days free with everything unlocked, no card needed. After that, one subscription covers everyone you invite."],
  'meal-planner.html': [
    "Free for 30 days. One subscription covers the whole household.",
    "Mazí has a 30-day free trial with everything unlocked, and no card needed. After that, one subscription covers the whole household, up to eight people. The questions page has the details.",
    "30 days free with everything unlocked, no card needed. After that, one subscription covers everyone you invite."],
  'shopping-list.html': [
    "Free for 30 days. One subscription covers the whole household.",
    "Mazí has a 30-day free trial with everything unlocked, and no card needed. After that, one subscription covers the whole household, up to eight people. The questions page has the details.",
    "30 days free with everything unlocked, no card needed. After that, one subscription covers everyone you invite."],
  'cozi-alternative.html': [
    "No ads at all, and a 30-day free trial with every feature and no card. It never turns into a paid subscription by itself.",
    "No. Mazí has a 30-day free trial with everything unlocked and no card needed. After that, one subscription covers the whole household. In the US it is $28.99 a year, which comes to $2.42 a month, or $3.49 month to month. There is no free version, and there are no ads.",
    "30 days free with everything unlocked, no card needed. After that, one subscription covers everyone you invite."],
  'terms.html': [
    "Last updated: 10 December 2026",
    "New accounts get a 30 day free trial with every feature unlocked. It starts when you create your account, needs no payment details, and does not turn into a paid subscription by itself. The trial belongs to you as a person, so it does not restart by leaving a household and joining another one.",
    "Payment is charged to your App Store or Google Play account when you confirm the purchase."],
};
for (const [file, blocks] of Object.entries(TRIAL_WORDS)) REMOVED[file] = [...(REMOVED[file] ?? []), ...blocks];

// 2026-12-29: the US yearly price has been $29.99 since 2026-12-10, and the FAQ
// says what the app itself notes down, as the privacy policy does.
const PRICE_AND_PRIVACY = {
  'faq.html': [
    'A monthly plan and a yearly plan, after the free trial, and one covers the whole household. In the US the yearly plan is $28.99, which comes to $2.42 a month, and the monthly plan is $3.49, on the App Store and Google Play. Prices differ by country, and the app shows yours before you subscribe. On Android there is also Lifetime: one payment instead of a subscription, at the price the app shows.',
    'No. There are no ads, no advertising identifiers, no analytics or tracking tools, and no location collection. Your data is never sold or shared, and it is never used to train anything.'],
  'cozi-alternative.html': [
    "Prices are US prices. Cozi's come from cozi.com, read on 5 November 2026. Mazí's are the same on the App Store and Google Play.",
    'Paid yearly, Mazí is $28.99, which comes to $2.42 a month. Cozi Gold is $39, or $3.25 a month.',
    'No. Mazí has a free trial with everything unlocked and no card needed. After that, one subscription covers the whole household. In the US it is $28.99 a year, which comes to $2.42 a month, or $3.49 month to month. There is no free version, and there are no ads.'],
  'el/faq.html': [
    'Όχι. Δεν υπάρχουν διαφημίσεις, αναγνωριστικά διαφήμισης, εργαλεία στατιστικών ή παρακολούθησης, ούτε συλλογή τοποθεσίας. Τα δεδομένα σας δεν πωλούνται και δεν δίνονται ποτέ σε άλλους, και δεν χρησιμοποιούνται ποτέ για εκπαίδευση μοντέλων.'],
};
for (const [file, blocks] of Object.entries(PRICE_AND_PRIVACY)) REMOVED[file] = [...(REMOVED[file] ?? []), ...blocks];

// 2026-12-30: iPhone 1.2.7 is live with the start now offer and Lifetime, so
// nothing is on Android alone any more. "At least 14 days" is true on both:
// a household the offer does not apply to still gets 30.
const BOTH_STORES = {
  'faq.html': [
    'No. Mazí has a free trial with every feature unlocked, 14 days on Android and 30 days on iPhone, and after that it needs a subscription. There is no free plan, and there are no ads.',
    'A monthly plan and a yearly plan, after the free trial, and one covers the whole household. In the US the yearly plan is $29.99, which comes to $2.50 a month, and the monthly plan is $3.49, on the App Store and Google Play. Prices differ by country, and the app shows yours before you subscribe. On Android there is also Lifetime: one payment instead of a subscription, at the price the app shows.',
    'One payment through Google Play instead of a subscription. Nothing renews, and there is nothing to cancel. It covers the whole household the way a subscription does, and it covers the family organizer as it is sold: the shopping list, tasks, calendar, kitchen and reminders. It lasts for as long as Mazí is offered. It is on Android for now, and the terms have the details.',
    'No. The trial starts when you create your account, needs no payment details, and never turns into a paid subscription by itself. On Android you can also start a plan during the trial: nothing is paid that day, the first payment is a month later on the date Google Play shows, and the plan renews from then unless you cancel it in Google Play first. We remind you three days before.'],
  'maple-alternative.html': [
    'The trial has every feature and needs no card: 14 days on Android, 30 on iPhone. After that, one subscription covers the whole household, up to eight people, and the people you invite pay nothing. In the US it is $29.99 a year, which comes to $2.50 a month, or $3.49 month to month. Prices differ by country, and the app shows yours before you subscribe. The questions page has the rest.'],
  'el/faq.html': [
    'Όχι. Το Mazí έχει δωρεάν δοκιμή με όλες τις λειτουργίες, 14 ημέρες στο Android και 30 ημέρες στο iPhone, και μετά χρειάζεται συνδρομή. Δεν υπάρχει δωρεάν έκδοση, και δεν υπάρχουν διαφημίσεις.',
    'Μηνιαία και Ετήσια, μετά τη δωρεάν δοκιμή, και μία καλύπτει όλο το νοικοκυριό. Η τιμή διαφέρει ανά χώρα, και η εφαρμογή σας δείχνει τη δική σας πριν γίνετε συνδρομητές. Στο Android υπάρχει και το Δια βίου: μία πληρωμή αντί για συνδρομή, στην τιμή που δείχνει η εφαρμογή.',
    'Μία πληρωμή μέσω του Google Play αντί για συνδρομή. Δεν ανανεώνεται τίποτα, και δεν υπάρχει κάτι να ακυρώσετε. Καλύπτει όλο το νοικοκυριό όπως και μια συνδρομή, και καλύπτει την εφαρμογή όπως πωλείται: τη λίστα για ψώνια, τις εργασίες, το ημερολόγιο, την κουζίνα και τις υπενθυμίσεις. Ισχύει για όσο προσφέρεται το Mazí. Προς το παρόν υπάρχει στο Android, και οι λεπτομέρειες είναι στους όρους χρήσης, στα αγγλικά.',
    'Όχι. Η δοκιμή ξεκινά όταν δημιουργείτε τον λογαριασμό σας, δεν ζητά στοιχεία πληρωμής και δεν γίνεται ποτέ μόνη της συνδρομή επί πληρωμή. Στο Android μπορείτε και να ξεκινήσετε μια συνδρομή μέσα στη δοκιμή: εκείνη τη μέρα δεν πληρώνετε τίποτα, η πρώτη πληρωμή είναι έναν μήνα μετά, την ημερομηνία που δείχνει το Google Play, και από τότε η συνδρομή ανανεώνεται, εκτός αν την ακυρώσετε νωρίτερα στο Google Play. Σας το υπενθυμίζουμε 3 μέρες πριν.'],
};
for (const [file, blocks] of Object.entries(BOTH_STORES)) REMOVED[file] = [...(REMOVED[file] ?? []), ...blocks];

// Which store a link goes to, tagged or not.
function storeOf(href) {
  if (href.startsWith('https://play.google.com/store/apps/details?id=com.mazi.family')) return 'play';
  if (/^https:\/\/apps\.apple\.com\/app\/[^/]+\/id6807159485(\?|$)/.test(href)) return 'apple';
  return null;
}

// The campaign each page's store links carry: utm_campaign on Play,
// ct on the App Store. A new page with store buttons gets its own here.
const CAMPAIGNS = {
  'index.html': 'site_home',
  'shopping-list.html': 'site_shopping_list',
  'chores.html': 'site_chores',
  'family-calendar.html': 'site_family_calendar',
  'meal-planner.html': 'site_meal_planner',
  'faq.html': 'site_faq',
  'cozi-alternative.html': 'site_cozi_alternative',
  'maple-alternative.html': 'site_maple_alternative',
  'join.html': 'invite',
  'santa.html': 'site_santa',
  'el/index.html': 'site_el_home',
  'el/shopping-list.html': 'site_el_shopping_list',
  'el/chores.html': 'site_el_chores',
  'el/family-calendar.html': 'site_el_family_calendar',
  'el/meal-planner.html': 'site_el_meal_planner',
  'el/faq.html': 'site_el_faq',
};

// Every attribute value that names a URL; srcset holds several.
function urls(html) {
  const found = [];
  for (const m of html.matchAll(/\b(src|href|srcset)\s*=\s*"([^"]*)"/gi)) {
    if (m[1].toLowerCase() === 'srcset') found.push(...m[2].split(',').map((s) => s.trim().split(/\s+/)[0]));
    else found.push(m[2]);
  }
  return found;
}

// A page added since main has no earlier version to compare with.
const inMain = (file) => { try { baseline(file); return true; } catch { return false; } };

// The heads were compared with main's while the redesign was built; since the
// SEO work of 2026-11-05 they are checked against rules instead, in seo.test.mjs.
for (const { file, lang } of PAGES) {
  const html = read(file);
  const compared = inMain(file) ? test : test.skip;

  test(`${file}: has the boot script once, before the stylesheet`, () => {
    const at = html.indexOf(BOOT);
    assert.ok(at >= 0, 'the boot script is missing');
    assert.equal(html.indexOf(BOOT, at + 1), -1, 'the boot script appears twice');
    const sheet = html.indexOf(STYLESHEET);
    assert.ok(sheet >= 0, 'site-3.css is not linked');
    assert.ok(at < sheet, 'the boot script comes after the stylesheet');
  });

  test(`${file}: uses no old stylesheet`, () => {
    assert.doesNotMatch(html, /article\.css|feature\.css/);
  });

  compared(`${file}: text is preserved`, () => {
    const now = new Set(mainBlocks(html));
    const removed = new Set(REMOVED[file] ?? []);
    const lost = mainBlocks(baseline(file)).filter((block) => !now.has(block) && !removed.has(block));
    assert.deepEqual(lost, []);
  });

  compared(`${file}: links are preserved`, () => {
    const now = new Set(hrefs(html));
    // The header's "Get the app" goes to the homepage's #get on pages without one.
    const ownGet = /\bid="get"/.test(html);
    // A store link that gained its campaign tag (2026-11-08) still goes to the same store.
    const stillInStore = (h) => storeOf(h) !== null && [...now].some((n) => storeOf(n) === storeOf(h));
    const lost = hrefs(baseline(file)).filter((h) => !now.has(h) && !(h === '#get' && !ownGet && now.has('/#get')) && !stillInStore(h));
    assert.deepEqual(lost, []);
  });

  // Every Play link names the page it sits on, so Play's referrer (which the
  // app keeps per account, see the app's docs/install-source.sql) can tell the
  // site's installs from a store search. The App Store links of the pages that
  // sell the app share one campaign, site: App Store Connect lists a campaign
  // only once five people have downloaded through it, and in three months no
  // page reached five under a name of its own (2026-12-04), so the site's
  // iPhone installs could not be seen at all. /santa and /join keep their own.
  // The structured data in the head keeps the plain addresses.
  test(`${file}: store links carry the page's campaign`, () => {
    const links = hrefs(html).filter((h) => storeOf(h) !== null);
    if (links.length === 0) return;
    const campaign = CAMPAIGNS[file];
    assert.ok(campaign, `${file} has store links but no campaign in CAMPAIGNS`);
    for (const h of links) {
      if (storeOf(h) === 'play') {
        assert.equal(h, `https://play.google.com/store/apps/details?id=com.mazi.family&referrer=utm_source%3D${campaign === 'invite' ? 'invite' : 'site'}%26utm_medium%3Dlink%26utm_campaign%3D${campaign}`);
      } else {
        const apple = campaign === 'invite' || campaign === 'site_santa' ? campaign : 'site';
        assert.equal(h, `https://apps.apple.com/app/apple-store/id6807159485?pt=129389033&ct=${apple}&mt=8`);
      }
    }
  });

  // The header menu lists the parts of Mazí in the homepage's order (/join and /santa have no menu).
  test(`${file}: the menu reads Shopping, Tasks, Calendar, Meals, FAQ`, () => {
    const nav = html.match(/<nav class="nav"[^>]*>([\s\S]*?)<\/nav>/);
    if (file === 'join.html' || file === 'santa.html') { assert.equal(nav, null); return; }
    assert.ok(nav, 'no header menu');
    assert.deepEqual([...nav[1].matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].map((m) => `${m[2]} ${m[1]}`),
      lang === 'el'
        ? ['Ψώνια /el/shopping-list', 'Εργασίες /el/chores', 'Ημερολόγιο /el/family-calendar', 'Κουζίνα /el/meal-planner', 'Ερωτήσεις /el/faq']
        : ['Shopping /shopping-list', 'Tasks /chores', 'Calendar /family-calendar', 'Meals /meal-planner', 'FAQ /faq']);
  });

  // The footer lists the parts of Mazí in the same order as the menu.
  test(`${file}: the footer reads shopping, chores, calendar, meals`, () => {
    const footer = html.match(/<footer>[\s\S]*?<\/footer>/)?.[0] ?? '';
    const order = [...footer.matchAll(/href="\/(el\/)?(shopping-list|chores|family-calendar|meal-planner)"(?! lang=)/g)]
      .filter((m) => Boolean(m[1]) === (lang === 'el')).map((m) => m[2]);
    assert.deepEqual(order, ['shopping-list', 'chores', 'family-calendar', 'meal-planner']);
  });

  // /santa is the one page people type on: a first name, wishes and a code,
  // sent to the draw's own functions and shown back only as text.
  test(`${file}: no free text`, () => {
    if (file === 'santa.html') return;
    assert.doesNotMatch(html, /<input|<textarea|contenteditable/i);
  });

  test(`${file}: assets are absolute`, () => {
    // "assets/x" or "./assets/x" breaks on the 404 page, which answers at any depth.
    const relative = urls(html).filter((u) => /^(\.{0,2}\/)*assets\//.test(u) && !u.startsWith('/'));
    assert.deepEqual(relative, []);
  });

  test(`${file}: store links use the official badges`, () => {
    for (const [tag, href, inner] of html.matchAll(/<a\b[^>]*?\bhref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)) {
      if (!/play\.google\.com|apps\.apple\.com/.test(href)) continue;
      // A plain text link inside an answer ("on the App Store") is fine; a button-like one is not.
      if (!/\bclass=/.test(tag) && !/<img/i.test(inner)) continue;
      assert.match(inner, lang === 'el' ? /google-play-badge-el\.png|app-store-badge-el\.svg/ : /google-play-badge\.png|app-store-badge\.svg/, href);
    }
  });

  test(`${file}: nothing loads from another site`, () => {
    assert.doesNotMatch(html, /<script\b[^>]*\bsrc="http/i);
    for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
      const rel = tag.match(/\brel="([^"]*)"/i)?.[1].toLowerCase().split(/\s+/) ?? [];
      const href = tag.match(/\bhref="([^"]*)"/i)?.[1] ?? '';
      if (rel.some((r) => ['stylesheet', 'preload', 'modulepreload'].includes(r))) {
        assert.doesNotMatch(href, /^(https?:)?\/\//i, tag);
      }
    }
  });
}

const css = () => read('assets/site-3.css').replace(/\/\*[\s\S]*?\*\//g, '');
const declarations = (block) => block.split(';').map((d) => d.trim().replace(/\s*:\s*/, ': ')).filter(Boolean);

// Every page opens in day, whatever the visitor's system is set to; night
// comes only from the switch (his choice, 2026-11-05). So nothing on the
// site may look at the system's dark setting, and the browser's bar is cream.
test('nothing follows the system dark setting', () => {
  const files = [...fs.readdirSync(ROOT).filter((n) => n.endsWith('.html')),
    ...fs.readdirSync(path.join(ROOT, 'assets')).filter((n) => /\.(css|js)$/.test(n)).map((n) => `assets/${n}`)];
  for (const f of files) assert.doesNotMatch(read(f), /prefers-color-scheme/, f);
  for (const { file } of PAGES) {
    assert.deepEqual([...read(file).matchAll(/<meta name="theme-color"[^>]*>/g)].map((m) => m[0]),
      ['<meta name="theme-color" content="#FFF7EC">'], file);
  }
  assert.equal([...css().matchAll(/:root\[data-theme="night"\]\s*\{([^}]*)\}/g)].length, 1, 'one :root[data-theme="night"] block');
});

test('site-3.css: the colours are the agreed ones', () => {
  const tokens = (block) => Object.fromEntries(declarations(block)
    .filter((d) => d.startsWith('--')).map((d) => d.split(': ')).map(([k, v]) => [k, v.toLowerCase()]));
  const day = tokens(css().match(/(?:^|\})\s*:root\s*\{([^}]*)\}/)[1]);
  const night = tokens(css().match(/:root\[data-theme="night"\]\s*\{([^}]*)\}/)[1]);
  const agreed = {
    day: { '--bg': '#fff7ec', '--fg': '#1f2d3a', '--muted': '#56636f', '--card': '#fff', '--blob': '#12b3a6',
      '--line': '#1f2d3a', '--soft': '#eef8f6', '--hi': '#ffe9a8', '--accent': '#0d8478', '--tint1': '#e3f5f1',
      '--tint2': '#fff1c9', '--tint3': '#fde2e4', '--tint4': '#e9e4fb' },
    night: { '--bg': '#141e33', '--fg': '#f3eedf', '--muted': '#aeb8c8', '--card': '#1f2b45', '--blob': '#0b7b72',
      '--line': '#070c18', '--soft': '#26375a', '--hi': '#2e2a55', '--accent': '#3fd3c3', '--tint1': '#17364a',
      '--tint2': '#3a3350', '--tint3': '#3e2c45', '--tint4': '#2b2f57', '--accent-text': '#3fd3c3' },
  };
  for (const [k, v] of Object.entries(agreed.day)) assert.equal(day[k], v, `day ${k}`);
  for (const [k, v] of Object.entries(agreed.night)) assert.equal(night[k], v, `night ${k}`);
  assert.ok(day['--accent-text'] && day['--accent-text'] !== '#0d8478', 'a darker day --accent-text');
  assert.ok(day['--shadow'], 'a --shadow token');
});

test('old stylesheets are gone', () => {
  for (const f of ['assets/article.css', 'assets/feature.css', 'assets/site-1.css']) assert.equal(fs.existsSync(path.join(ROOT, f)), false, f);
  for (const f of fs.readdirSync(ROOT).filter((n) => n.endsWith('.html'))) {
    const html = read(f);
    assert.ok(!/article\.css|feature\.css|site-1\.css/.test(html), `${f} still mentions an old stylesheet`);
  }
});

// The pages at the root, and the Greek ones in el/.
const published = () => ['', 'el/'].flatMap((dir) => fs.readdirSync(path.join(ROOT, dir))
  .filter((n) => n.endsWith('.html')).map((n) => dir + n));

test('every published page is tested', () => {
  const onDisk = published().sort();
  assert.deepEqual(onDisk, PAGES.map((p) => p.file).sort());
});

test('page titles are unique and under 70 characters', () => {
  const seen = new Map();
  for (const f of published()) {
    const m = read(f).match(/<title>([^<]*)<\/title>/);
    assert.ok(m, `${f} has no title`);
    const title = m[1].trim();
    assert.ok(title.length < 70, `${f} title is ${title.length} characters`);
    assert.ok(!seen.has(title), `${f} repeats the title of ${seen.get(title)}`);
    seen.set(title, f);
  }
});
