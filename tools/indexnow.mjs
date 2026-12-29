// Tells Bing and the other IndexNow search engines (indexnow.org) which pages
// changed, so they fetch them again without waiting. Run it after a push has
// gone live:
//
//   node tools/indexnow.mjs                 what it would send: every page in the sitemap
//   node tools/indexnow.mjs <commit>        only the pages changed since that commit
//   node tools/indexnow.mjs <commit> --send send them
//
// The key is the name and the content of the 32-character .txt file at the
// root of the site. It is not a secret: the engines read it there to see that
// whoever sends these addresses also runs the site.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://meetmazi.com';
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });

export const key = () => fs.readdirSync(ROOT).find((n) => /^[0-9a-f]{32}\.txt$/.test(n))?.slice(0, 32);

// The file behind an address: / is index.html, /el/ is el/index.html, /faq is faq.html.
export const fileOf = (url) => {
  const p = url.slice(SITE.length + 1);
  return p === '' || p.endsWith('/') ? `${p}index.html` : `${p}.html`;
};

// The sitemap's addresses, or only those whose file is in the list.
export function addresses(files) {
  const all = [...fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  return files ? all.filter((url) => files.includes(fileOf(url))) : all;
}

async function main() {
  const send = process.argv.includes('--send');
  const since = process.argv.slice(2).find((a) => !a.startsWith('--'));
  const urls = addresses(since && git('diff', '--name-only', since, 'HEAD').split('\n'));
  if (!urls.length) return console.log('No page changed.');

  // An engine that comes before the new version is up would read the old one.
  const live = async (url) => { const r = await fetch(url, { cache: 'no-store' }); return r.ok ? r.text() : null; };
  const k = key();
  const old = (await Promise.all(urls.map(async (url) => (await live(url)) === git('show', `HEAD:${fileOf(url)}`) ? null : url))).filter(Boolean);
  if ((await live(`${SITE}/${k}.txt`))?.trim() !== k) old.push(`${SITE}/${k}.txt`);

  console.log(urls.join('\n'));
  if (old.length) { console.log(`\nNot sent: the site does not have the latest commit yet at\n${old.join('\n')}`); process.exitCode = 1; return; }
  if (!send) return console.log(`\n${urls.length} pages, all live. Add --send to send them.`);

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(SITE).host, key: k, keyLocation: `${SITE}/${k}.txt`, urlList: urls }),
  });
  // 200: received. 202: received, and the key is still to be checked.
  console.log(`\nIndexNow answered ${res.status} for ${urls.length} pages. ${(await res.text()).slice(0, 300)}`);
  if (res.status !== 200 && res.status !== 202) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
