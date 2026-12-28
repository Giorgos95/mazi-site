// The Greek pages in el/: what they may not say (prices, other apps' names,
// English left behind), the app's own words, and the Greek homepage in Chrome.
// The checks every page gets are in static, seo and site.test.mjs.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './serve.mjs';
import { launch } from './browser.mjs';
import { readFile as read } from './baseline.mjs';
import { PAGES } from './pages.mjs';

const GREEK = PAGES.filter((p) => p.lang === 'el');

let server, browser;
before(async () => { server = await startServer(); browser = await launch(); });
after(async () => { await browser?.close(); await server?.close(); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function withPage(url, opts, fn) {
  const page = await browser.newPage(opts);
  try {
    await page.goto(server.origin + url);
    return await fn(page);
  } finally {
    await page.close();
  }
}

// Everything a reader, a screen reader or a search engine gets from a page.
const words = (html) => [
  html.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, ' ').replace(/<[^>]*>/g, ' '),
  ...[...html.matchAll(/\b(?:alt|aria-label|content)="([^"]*)"/g)].map((m) => m[1]),
  ...[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]),
].join('\n');

for (const { path, file } of GREEK) {
  const html = read(file);

  test(`${path}: no price, no other app's name`, () => {
    const text = words(html);
    assert.doesNotMatch(text, /[$€£]|\d+[.,]\d{2}\b|\b(EUR|USD)\b|ευρώ|δολάρι|λεπτά τον μήνα/i);
    assert.doesNotMatch(html, /cozi|familywall|any\.?do|todoist|google calendar|apple calendar|ημερολόγιο (της )?(google|apple)|bring!|ourhome|out ?of ?milk|trello|notion|viber|whatsapp|messenger/i);
  });

  // The English link, the brand, the stores and the platforms are the only
  // Latin words a Greek reader should meet.
  test(`${path}: no English left behind`, () => {
    const body = html.slice(html.indexOf('<body>')).replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->|<svg[\s\S]*?<\/svg>/g, ' ')
      .replace(/<a [^>]*lang="en"[^>]*>English<\/a>/, ' ');
    const text = [body.replace(/<[^>]*>/g, ' '), ...[...body.matchAll(/\b(?:alt|aria-label)="([^"]*)"/g)].map((m) => m[1])].join(' ')
      .replace(/support@meetmazi\.com|&amp;/g, ' ');
    const latin = new Set(text.match(/[A-Za-zí]{2,}/g));
    const known = ['Mazí', 'Mazi', 'iPhone', 'Android', 'App', 'Store', 'Google', 'Play', 'LLC', 'TikTok', 'Instagram', 'YouTube',
      'Facebook', 'chat', 'barcode', 'email'];
    assert.deepEqual([...latin].filter((w) => !known.includes(w)), []);
  });

  // Greek capitals carry no accent, a question ends in ; and quotes are « ».
  test(`${path}: Greek spelling rules`, () => {
    const text = words(html);
    assert.deepEqual(text.match(/[\u0370-\u03ff]\s*\?/g), null, 'a Greek question ends in ;');
    assert.deepEqual(text.match(/[Α-ΩΆΈΉΊΌΎΏ]*[ΆΈΉΊΌΎΏ][Α-Ω]+/g)?.filter((w) => w.length > 2) ?? [], [], 'accented capitals');
    assert.doesNotMatch(text, /[—–]/);
    // A Latin letter inside a Greek word looks right and is not.
    assert.deepEqual(text.match(/[\u0370-\u03ff][A-Za-z]|[A-Za-z][\u0370-\u03ff]/g), null, 'mixed alphabets');
  });
}

// The words of the app (its src/lib/i18n/el.ts), where the pages name something in it.
test('the pages use the names the app uses', () => {
  const uses = {
    'el/shopping-list.html': ['Μανάβικο', 'Φούρνο', 'Κρέας &amp; ψάρι', 'Γαλακτοκομικά', 'Ντουλάπι', 'Είδη σπιτιού', 'Κατεψυγμένα', 'Άλλα',
      '«Οποιοδήποτε κατάστημα»', '«Όλα»', 'Ολοκληρωμένα', 'κωδικό πρόσκλησης'],
    'el/chores.html': ['«Οποιοσδήποτε»', 'κάθε 2 εβδομάδες', 'Επαναλήψεις', '«Η μέρα σας»', '«Ολοκλήρωση»', 'εκπρόθεσμες', 'Ιστορικό', 'Σήμερα'],
    'el/family-calendar.html': ['«Ολοήμερο»', '«Κάθε χρόνο»', 'συμβάν', 'υπενθύμιση', '1 μέρα πριν'],
    'el/meal-planner.html': ['«Προσθήκη της εβδομάδας στη λίστα»', '«Αυτή την εβδομάδα»', 'Κουζίνα', 'πρωινό, μεσημεριανό και βραδινό', 'μερίδες', 'λεπτά προετοιμασίας'],
    'el/faq.html': ['μόνο για ανάγνωση', 'Τίποτα δεν διαγράφεται', 'Δια βίου', 'Μηνιαία', 'Ετήσια', 'Διαγραφή λογαριασμού', 'Ρυθμίσεις'],
  };
  for (const [file, terms] of Object.entries(uses)) for (const t of terms) assert.ok(read(file).includes(t), `${file}: ${t}`);
});

test('/el goes to /el/', async () => {
  for (const from of ['/el', '/el/index.html', '/el/index']) {
    const res = await fetch(server.origin + from, { redirect: 'manual' });
    assert.equal(res.status, 307, from);
    assert.equal(res.headers.get('location'), '/el/', from);
  }
});

// Every letter and digit is drawn in the site's fonts, Greek and Latin alike;
// only emoji and the arrows may come from the system.
test('nothing on the Greek pages falls back to a system font', async () => {
  for (const { path } of GREEK) {
    await withPage(path, { reducedMotion: true }, async (page) => {
      await page.eval('document.fonts.ready.then(() => new Promise((r) => setTimeout(r, 300)))');
      await page.send('DOM.enable');
      await page.send('CSS.enable');
      // Marks every element that has text of its own, leaving out those with an
      // emoji or arrow in them: Chrome counts what is inside an element too.
      const count = await page.eval(`(() => {
        let n = 0;
        for (const el of document.body.querySelectorAll('*')) {
          if (el.closest('svg, script') || !el.getClientRects().length) continue;
          const own = [...el.childNodes].filter((c) => c.nodeType === 3).map((c) => c.data).join('').trim();
          if (own && !/[^\\u0020-\\u024f\\u0370-\\u03ff\\u2019\\s]/.test(el.textContent)) el.dataset.own = n++;
        }
        return n;
      })()`);
      assert.ok(count > 20, `only ${count} texts found`);
      const { root } = await page.send('DOM.getDocument');
      const { nodeIds } = await page.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-own]' });
      const system = new Set();
      await Promise.all(nodeIds.map(async (nodeId) => {
        const { fonts } = await page.send('CSS.getPlatformFontsForNode', { nodeId });
        for (const f of fonts) if (!f.isCustomFont) system.add(f.familyName);
      }));
      assert.deepEqual([...system], [], path);
    });
  }
});

// The Greek menu is longer than the English one; these are the widths where
// the header is tightest (site.test.mjs has 360 and 1280).
test('the header fits the narrowest phone and an upright tablet', async () => {
  for (const { path } of GREEK) {
    await withPage(path, { width: 320, height: 800, reducedMotion: true }, async (page) => {
      await page.eval('document.fonts.ready.then(() => 1)');
      for (const width of [320, 340, 720, 768, 820]) {
        await page.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
        const [scroll, button] = await page.eval(`[document.documentElement.scrollWidth, document.querySelector('.get-btn').getBoundingClientRect().right]`);
        assert.ok(scroll <= width, `${path} at ${width}px scrolls sideways to ${scroll}px`);
        assert.ok(button <= width - 8, `${path} at ${width}px: the button ends at ${button.toFixed(0)}px`);
      }
    });
  }
});

test('the chat sorts itself in Greek, and goes back', async () => {
  await withPage('/el/', { reducedMotion: true }, async (page) => {
    await sleep(300);
    const state = () => page.eval(`[document.getElementById('sort-btn').textContent.trim(), document.querySelectorAll('.row.in').length,
      [...document.querySelectorAll('.mz-sec .n')].map((n) => n.textContent).join(), document.querySelector('#sort-i .say').textContent]`);
    assert.deepEqual((await state()).slice(0, 3), ['Δείτε το στο Mazí →', 0, '0,0,0']);
    assert.match(await page.eval(`getComputedStyle(document.querySelector('.mz-sec.empty .col-list'), '::before').content`), /τίποτα εδώ ακόμα/);
    await page.click('#sort-btn');
    await sleep(200);
    assert.deepEqual(await state(), ['↺ Πίσω στο chat', 9, '3,3,3', 'τώρα μάλιστα 😌']);
    await page.click('#sort-btn');
    await sleep(200);
    assert.deepEqual(await state(), ['Δείτε το στο Mazí →', 0, '0,0,0', 'όχι πάλι…']);
    assert.deepEqual(page.errors, []);
  });
});

test('each message lands in a row about the same thing, from the same person', async () => {
  const html = read('el/index.html');
  const from = new Map([...html.matchAll(/<li class="dmsg" data-i="(\d)"><b class="who (\w+)">/g)].map((m) => [m[1], m[2]]));
  const rows = [...html.matchAll(/<li class="row" data-from="(\d)">[\s\S]*?<span class="av (\w+)"/g)];
  assert.equal(from.size, 9);
  assert.deepEqual(rows.map((m) => m[1]).sort(), [...from.keys()]);
  for (const [, i, who] of rows) assert.equal(who, from.get(i), `message ${i}`);
});

test('picking someone shows their week, in Greek', async () => {
  await withPage('/el/', { reducedMotion: true }, async (page) => {
    await sleep(500);
    const title = () => page.eval(`document.getElementById('week-title').textContent`);
    assert.equal(await title(), 'Αυτή την εβδομάδα, όλοι');
    for (const [who, week] of [['Maria', 'Η εβδομάδα της Μαρίας'], ['George', 'Η εβδομάδα του Γιώργου'], ['Sofia', 'Η εβδομάδα της Σοφίας']]) {
      await page.click(`.who-tabs [data-who="${who}"]`);
      assert.equal(await title(), week);
      assert.ok(await page.eval(`[...document.querySelectorAll('.wk:not(.off)')].every((w) => ['${who}', 'Everyone'].includes(w.dataset.who))`), who);
    }
    await page.click('.who-tabs [data-who="Everyone"]');
    assert.equal(await title(), 'Αυτή την εβδομάδα, όλοι');
    assert.deepEqual(page.errors, []);
  });
});

// The Γ has one stroke to stand on: both shoes under it, and the face on the letter.
test('the family is M, Γ and Σ, and the Γ stands on its stroke', async () => {
  await withPage('/el/', { reducedMotion: true }, async (page) => {
    await sleep(800);
    assert.deepEqual(await page.eval(`[...document.querySelectorAll('#fam .ch text')].map((t) => t.textContent)`), ['M', 'Γ', 'Σ']);
    const g = await page.eval(`(() => {
      const svg = document.querySelector('#fam [data-letter="Γ"] svg');
      const bb = svg.querySelector('text').getBBox();
      const shoes = [...svg.querySelectorAll('.legs ellipse[stroke]')].map((e) => (+e.getAttribute('cx') - bb.x) / bb.width);
      return { middle: (shoes[0] + shoes[1]) / 2, apart: shoes[1] - shoes[0] };
    })()`);
    assert.ok(g.middle > 0.2 && g.middle < 0.36, `the legs' middle is at ${g.middle.toFixed(2)} of the letter`);
    assert.ok(g.apart > 0.25 && g.apart < 0.45, `the shoes are ${g.apart.toFixed(2)} of the letter apart`);
  });
});
