// The Learn Retro blog (Zack, 2026-11-22: news on big retro sales and retro reprints, plus help articles, mainly
// for search). Each post is a Markdown file in blog/posts/<slug>.md with a header:
//   ---
//   title: What Is Edison Format?
//   date: 2026-11-22
//   description: One sentence for search results and the post list.
//   draft: true          (optional: drafts are skipped unless run with --drafts)
// A post dated after today (Chicago time) is queued: it stays off the site until its day, like a draft, and
// build/blog-release.sh (run each morning by launchd) publishes it then. --drafts shows queued posts too.
//   ---
// node tools/blog.mjs writes blog/<slug>/index.html for every post, blog/index.html (newest first) and sitemap.xml
// for the whole hub. build/publish.sh --site hub runs it before every push. Posts are written in our own words, with
// every fact's source linked in the post (a "Sources" section at the end).
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
// The site footer, shared with the hub, Edison and Goat (written by learn-edison's build/rewind/site-chrome.mjs, 2026-11-30).
// The shared footer and rewind v5 are live since 2026-11-30; LR_CHROME=old rebuilds the pre-2026-11-30 footer.
const NEW_CHROME = process.env.LR_CHROME !== 'old';
const FOOTER = NEW_CHROME ? fs.readFileSync(new URL('./footer.html', import.meta.url), 'utf8').trim() : `<footer><div class="wrap">
  <p class="socfoot"><a class="soc" href="https://www.youtube.com/@LearnRetro" target="_blank" rel="noopener" aria-label="Learn Retro on YouTube" title="YouTube"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="4.5" width="21" height="15" rx="4.5" fill="currentColor"/><path d="M10 8.8v6.4l5.6-3.2z" fill="var(--soc-bg,#fff)"/></svg><span>YouTube</span></a><a class="soc" href="https://www.instagram.com/learnretroygo/" target="_blank" rel="noopener" aria-label="Learn Retro on Instagram" title="Instagram"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg><span>Instagram</span></a></p>
  <p>The literal and graphical information presented on this site about Yu-Gi-Oh!, including Card images, Attribute, Level, Rank, Type Symbols, is copyright 4K Media Inc, a subsidiary of Konami Digital Entertainment (KDE), Inc.</p>
  <p>This website is not produced by, endorsed by, supported by, or affiliated with 4k Media, Studio Dice, or KDE. <a href="/privacy/">Privacy</a></p>
</div></footer>`;
const RW = NEW_CHROME ? 7 : 3;
// The shared header (Zack, 2026-11-30: "the main header needs to stay the same as hub though, same with the blog page"),
// written by learn-edison's build/rewind/site-chrome.mjs; LR_CHROME=old keeps the blog's previous header.
// Until the shared header goes live (it needs rewind.css v7 live), plain builds, including the 7:00 am release job,
// keep the old header; LR_HEADER=new builds the shared one (preview). Flip the default at go-live.
const NEW_HEADER = process.env.LR_HEADER !== 'old'; // live since 2026-11-30
const HEADER = NEW_HEADER ? fs.readFileSync(new URL('./header.html', import.meta.url), 'utf8').trim() : `<header><div class="wrap"><a class="brand" href="/"><img class="blogo" src="/img/icon-t4-512.png" alt="" width="32" height="32">Learn<em>Retro</em></a><nav><a href="/">Formats</a><a href="/blog/">Blog</a><a href="/goat/">Goat</a><a href="/edison/">Edison</a><a class="soc" href="https://www.youtube.com/@LearnRetro" target="_blank" rel="noopener" aria-label="Learn Retro on YouTube" title="YouTube"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="4.5" width="21" height="15" rx="4.5" fill="currentColor"/><path d="M10 8.8v6.4l5.6-3.2z" fill="var(--soc-bg,#fff)"/></svg></a><a class="soc" href="https://www.instagram.com/learnretroygo/" target="_blank" rel="noopener" aria-label="Learn Retro on Instagram" title="Instagram"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg></a></nav></div></header>`;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://learnretro.com';
const drafts = process.argv.includes('--drafts');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Card art for post headers (Zack, 2026-11-23: "use card art so theyre easier to read/more visually appealing"; picked
// the header fan + share image). A post's header may list up to 3 cards, `cards: goat/Scapegoat | edison/Black Rose Dragon`:
// each is looked up by exact name in that format's card data and shown from that format's own art (/edison/img/<id>.webp,
// /goat/img/<id>.webp), fanned under the title, and composed by ImageMagick into blog/<slug>/og.jpg (1200x630) as the
// share image. An unknown name stops the build.
import { execFileSync } from 'child_process';
const ED = path.resolve(ROOT, '..');
const CARDS = {};
for (const [fmt, file, key] of [['edison', path.join(ED, 'data/cards.js'), 'EDISON_CARDS'], ['goat', path.join(ED, 'goat/data/cards.js'), 'GOAT_CARDS']]) {
  const w = {}; new Function('window', fs.readFileSync(file, 'utf8'))(w);
  const list = Array.isArray(w[key]) ? w[key] : Object.values(w[key]);
  CARDS[fmt] = new Map(list.map(c => [c.n, c.id]));
}
function postCards(p) {
  if (!p.cards) return [];
  return p.cards.split('|').map(x => x.trim()).filter(Boolean).slice(0, 3).map(x => {
    const k = x.indexOf('/'); const fmt = x.slice(0, k), name = x.slice(k + 1).trim();
    const id = CARDS[fmt] && CARDS[fmt].get(name);
    if (!id) throw new Error(`${p.slug}: no ${fmt} card named "${name}"`);
    const src = path.join(ED, fmt === 'edison' ? 'img' : 'goat/img', `${id}.webp`);
    if (!fs.existsSync(src)) throw new Error(`${p.slug}: no art for ${name} (${src})`);
    return { fmt, name, id, url: `/${fmt}/img/${id}.webp`, src };
  });
}
const fanHTML = cs => cs.length ? `<div class="pfan n${cs.length}" aria-hidden="true">${cs.map((c, i) => `<img src="${c.url}" alt="" width="421" height="614" style="--i:${i}" loading="eager">`).join('')}</div>` : '';
// The share image: the cards fanned on the dark brand background, rebuilt only when the cards change.
function ogImage(p, cs) {
  const dir = path.join(ROOT, 'blog', p.slug), out = path.join(dir, 'og.jpg'), stamp = path.join(dir, '.og-cards');
  const key = cs.map(c => c.fmt + '/' + c.id).join('|');
  if (!cs.length) return null;
  if (fs.existsSync(out) && fs.existsSync(stamp) && fs.readFileSync(stamp, 'utf8') === key) return `${SITE}/blog/${p.slug}/og.jpg`;
  fs.mkdirSync(dir, { recursive: true });
  const n = cs.length, rot = n === 1 ? [0] : n === 2 ? [-7, 7] : [-10, 0, 10], dx = n === 1 ? [0] : n === 2 ? [-150, 150] : [-270, 0, 270];
  const args = ['-size', '1200x630', 'radial-gradient:#2a1f18-#16110e'];
  cs.forEach((c, i) => {
    const y = n === 3 && i !== 1 ? 30 : 0;
    args.push('(', c.src, '-resize', 'x500', '(', '+clone', '-background', 'black', '-shadow', '60x14+0+10', ')', '+swap', '-background', 'none', '-layers', 'merge', '+repage',
      '-rotate', String(rot[i]), ')', '-gravity', 'center', '-geometry', `${dx[i] >= 0 ? '+' : ''}${dx[i]}+${y + 10}`, '-composite');
  });
  args.push('-strip', '-quality', '86', out);
  execFileSync('magick', args);
  fs.writeFileSync(stamp, key);
  return `${SITE}/blog/${p.slug}/og.jpg`;
}

// A small Markdown reader: headings, paragraphs, lists, quotes, images, links, bold and italic.
function inline(s) {
  return esc(s)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, a, u) => `<img src="${u}" alt="${a}" loading="lazy">`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => /^https?:/.test(u) && !/^https?:\/\/(?:[a-z0-9-]+\.)*learnretro\.com(?:[\/?#]|$)/i.test(u) ? t : `<a href="${u}">${t}</a>`) // no links off the site (Zack, 2026-12-01): sources stay as plain text
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
}
function md(src) {
  const out = []; const lines = src.replace(/\r/g, '').split('\n'); let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{2,4})\s+(.*)/))) { const n = m[1].length; const id = m[2].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); out.push(`<h${n} id="${id}">${inline(m[2])}</h${n}>`); i++; continue; }
    if (/^\s*[-*]\s+/.test(l) || /^\s*\d+\.\s+/.test(l)) {
      const ol = /^\s*\d+\./.test(l); const items = [];
      while (i < lines.length && (ol ? /^\s*\d+\.\s+/ : /^\s*[-*]\s+/).test(lines[i])) { items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, '')); i++; }
      out.push(`<${ol ? 'ol' : 'ul'}>${items.map(x => `<li>${inline(x)}</li>`).join('')}</${ol ? 'ol' : 'ul'}>`); continue;
    }
    if (/^\s*\|/.test(l)) { // a table: header row, a |---| row, then body rows
      const rows = []; while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(lines[i].trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim())); i++; }
      const body = rows.filter((r, k) => !(k === 1 && r.every(c => /^:?-+:?$/.test(c))));
      const [head, ...rest] = body;
      out.push(`<div class="tablewrap"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rest.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); continue;
    }
    if (l.startsWith('>')) { const q = []; while (i < lines.length && lines[i].startsWith('>')) { q.push(lines[i].replace(/^>\s?/, '')); i++; } out.push(`<blockquote><p>${inline(q.join(' '))}</p></blockquote>`); continue; }
    const p = []; while (i < lines.length && lines[i].trim() && !/^(#{2,4}\s|>|\s*[-*]\s|\s*\d+\.\s|\s*\|)/.test(lines[i])) { p.push(lines[i].trim()); i++; }
    out.push(`<p>${inline(p.join(' '))}</p>`);
  }
  return out.join('\n');
}
function readPost(f) {
  const raw = fs.readFileSync(f, 'utf8'); const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${f}: missing the --- header`);
  const meta = Object.fromEntries(m[1].split('\n').filter(x => x.includes(':')).map(x => [x.slice(0, x.indexOf(':')).trim(), x.slice(x.indexOf(':') + 1).trim()]));
  for (const k of ['title', 'date', 'description']) if (!meta[k]) throw new Error(`${f}: no ${k}`);
  if (/—/.test(raw)) throw new Error(`${f}: em dash (use a comma, colon or period)`);
  return { ...meta, draft: meta.draft === 'true', slug: path.basename(f, '.md'), body: m[2] };
}
const fmtDate = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const shell = ({ title, desc, canonical, body, type = 'website', image = null }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}"><link rel="alternate" type="application/rss+xml" title="The Learn Retro blog" href="/blog/feed.xml">
<meta property="og:type" content="${type}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${canonical}">${image ? `\n<meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${image}">` : ''}
<meta name="theme-color" content="#16110e">
<link rel="icon" href="/img/icon-d4-32.png" type="image/png" sizes="32x32"><link rel="apple-touch-icon" href="/img/icon-d4-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap">
<link rel="stylesheet" href="/blog/blog.css?v=3">
<link rel="stylesheet" href="/rewind.css?v=${NEW_CHROME ? 22 : RW}">
<script src="/rewind.js?v=${RW}"></script>
<script src="/consent.js" defer></script>
<script src="/announce.js" defer></script>
</head>
<body>
${HEADER}
<main class="wrap">
${body}
</main>
${FOOTER}
</body>
</html>
`;

const dir = path.join(ROOT, 'blog/posts');
const all = fs.readdirSync(dir).filter(f => f.endsWith('.md')).map(f => readPost(path.join(dir, f)));
// Today in Chicago, as YYYY-MM-DD (Zack, 2026-11-29: one new post a day, written ahead and released on its date).
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
for (const p of all) if (p.date > TODAY) p.queued = true;
const posts = all.filter(p => drafts || (!p.draft && !p.queued)).sort((a, b) => b.date.localeCompare(a.date));
// Remove pages of posts that were deleted, renamed or turned back into drafts.
for (const d of fs.readdirSync(path.join(ROOT, 'blog'), { withFileTypes: true })) {
  if (d.isDirectory() && d.name !== 'posts' && !posts.some(p => p.slug === d.name)) fs.rmSync(path.join(ROOT, 'blog', d.name), { recursive: true });
}
for (const p of posts) {
  const url = `${SITE}/blog/${p.slug}/`;
  const cs = postCards(p), image = ogImage(p, cs);
  const body = `<article class="post">
<p class="crumbs"><a href="/blog/">Blog</a></p>
<h1>${esc(p.title)}</h1>
<p class="date"><time datetime="${p.date}">${fmtDate(p.date)}</time>${p.draft ? ' · <b>Draft</b>' : p.queued ? ' · <b>Queued</b>' : ''}</p>
${fanHTML(cs)}
${md(p.body)}
</article>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description, datePublished: p.date, url, publisher: { '@type': 'Organization', name: 'Learn Retro Yu-Gi-Oh!' } })}</script>`;
  fs.mkdirSync(path.join(ROOT, 'blog', p.slug), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'blog', p.slug, 'index.html'), shell({ title: `${p.title} | Learn Retro`, desc: p.description, canonical: url, body, type: 'article', image }));
}
const list = posts.length ? `<ul class="posts">${posts.map(p => `<li><a href="/blog/${p.slug}/"><h2>${esc(p.title)}</h2><p>${esc(p.description)}</p><time datetime="${p.date}">${fmtDate(p.date)}</time></a></li>`).join('')}</ul>`
  : '<p class="empty">The first posts are on their way.</p>';
fs.writeFileSync(path.join(ROOT, 'blog/index.html'), shell({ title: 'Blog | Learn Retro Yu-Gi-Oh!', desc: 'News and guides for retro Yu-Gi-Oh! formats: big card sales, retro reprints in new sets, and help for Goat and Edison players.', canonical: `${SITE}/blog/`,
  body: `<section class="bloghead"><h1>The Learn Retro blog</h1><p>News and guides for retro Yu-Gi-Oh!: big sales of classic cards, retro reprints in new sets, and help for Goat and Edison players.</p></section>\n${list}` }));
// The privacy page (2026-11-23, with Google Analytics behind the consent banner in /consent.js; rewritten longer 2026-11-30).
// Change PRIVACY_UPDATED whenever the page's content changes.
const PRIVACY_UPDATED = '2026-12-26';
fs.mkdirSync(path.join(ROOT, 'privacy'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'privacy/index.html'), shell({ title: 'Privacy | Learn Retro Yu-Gi-Oh!', desc: 'What Learn Retro collects and how to change your cookie choice.', canonical: `${SITE}/privacy/`,
  body: `<article class="post">
<h1>Privacy</h1>
<p>Learn Retro is a free, fan-made site for learning retro Yu-Gi-Oh! formats, with courses at <a href="https://learnretro.com/">learnretro.com</a> and a duel game at <a href="https://play.learnretro.com/">play.learnretro.com</a>. This page explains, in plain words, what is collected when you use them, why, and how to change it.</p>
<h2>The short version</h2>
<ul>
<li>The site doesn't sell or share your data for advertising.</li>
<li>You don't need to give your name or other personal details to use the site. An email is needed only if you make a Play profile, and our sign-in provider holds it, not us.</li>
<li>We use Google Analytics to count visits. You can turn it off at any time in <a href="#cookie-settings">Cookie settings</a>, and in the EU, the UK and Switzerland it stays off until you say yes.</li>
<li>The duel game saves finished duels and the problem reports you send, so we can fix bugs and make the computer opponent better. None of it includes your name or your IP address.</li>
<li>If you send the <a href="/contact/">contact form</a> or add a shop to the <a href="/locals/">locals directory</a>, we keep what you type so we can answer or list the shop.</li>
<li>Your theme, lesson progress, decks and game settings are saved in your own browser. If you make a Play profile, your decks, stats and settings are also saved to it so they follow you between devices.</li>
<li>You can delete your Play profile and everything saved to it at any time.</li>
</ul>
<h2>Google Analytics</h2>
<p>We use Google Analytics to count visits: which pages are read, roughly where visitors come from, and what kind of device they use. It sets cookies in your browser so it can tell a new visit from a returning one. We use it only to see which lessons and tools people use, so we know what to build next.</p>
<p>The site tells Google Analytics not to use anything for advertising: ad cookies, ad personalization and sharing ad data are all switched off. Google processes the data under its own <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">privacy policy</a>, and explains how it handles IP addresses on its <a href="https://support.google.com/analytics/answer/12017362" target="_blank" rel="noopener">IP address page</a>.</p>
<h2>When analytics are on</h2>
<p>In most countries, analytics are on by default. In the European Union and EEA, the UK and Switzerland, a banner asks first, and nothing is counted until you click Accept.</p>
<p>To work out which applies, the site asks our own server which country your connection comes from. Only the two-letter country code comes back, and it is not saved. If the check fails, you see the banner.</p>
<p>If your browser sends Global Privacy Control or Do Not Track, we ask before turning analytics on, wherever you are.</p>
<h2>The duel game</h2>
<p>The duel game at <a href="https://play.learnretro.com/">play.learnretro.com</a> follows the same analytics setting as the rest of the site. When analytics are on, it also tells Google Analytics when a duel starts and when it ends, with only the format, the computer level, the result and the number of turns: no player ID and nothing personal.</p>
<h3>Saved duels</h3>
<p>When you finish a duel, the game sends us that duel: the format, the decks, every move, the computer level, the result, the game version and the type of device (computer, tablet or phone). We use it only to improve how the computer makes its decisions, and for nothing else. It does not include your name or your IP address.</p>
<p>With "Link my duels" on in the game's Settings (the default), each duel also carries a random ID your browser makes up the first time, so we can tell which duels came from the same browser. The ID is not tied to you in any way. Turn it off and your duels are sent with no ID, and your browser forgets the one it made.</p>
<p>Your saved duels can be watched as replays from your own devices; share links don't expire.</p>
<h3>Problem reports</h3>
<p>If you send a report with "Report a problem", we receive what you typed, the card you picked, the game version, the type of device, and that duel (the decks used and every move), so we can replay it and fix the bug. Please don't type personal details into a report.</p>
<h3>How our server handles these</h3>
<p>Saved duels and problem reports go to a small server we run on Cloudflare. We store only what is listed above. Your IP address is never saved: like any website, the server needs your connection to send its answer back, and to stop spam it keeps a running count of requests from the same connection for ten minutes, in short-term memory only, never in our database.</p>
<h2>Play profiles (accounts)</h2>
<p>A profile in the duel game is optional. You can play without one. Making one lets your decks, stats and settings follow you to any device you sign in on. You must be 13 or older to make one.</p>
<h3>Signing in</h3>
<p>Sign-in is handled by Firebase Authentication, a Google service, with an email and password or a Google account. Firebase holds your email address (and your password, if you use one) under Google's <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">privacy policy</a>. If you sign up with an email and password, Firebase sends you emails to confirm your address or reset your password, and nothing else.</p>
<h3>What we store</h3>
<p>On our server we store your profile under the account ID Firebase gives us: the username you choose, your saved decks, your stats and settings, and a link to the duels you saved before you signed in (if you choose to bring them in). We never store your email address, your real name or your IP address.</p>
<h3>Deleting your profile</h3>
<p>In the game, open Profile, then Account, then Delete my account. That removes your profile, your username and everything saved to it from our server, and deletes your sign-in from Firebase. Duels you saved earlier stay as anonymous duels with no link to you.</p>
<h2>Saved in your browser</h2>
<p>Some things are saved in your own browser only, so they're there next time you visit: your theme and lesson progress on the course sites, and your decks, settings and match history in the duel game. They never leave your device, and clearing your browser's site data removes them.</p>
<h2 id="forms">Contact form and locals directory</h2>
<p>The contact form saves your name, your email address, your message and, if you fill it in, your company or channel. We use them only to read and answer your message.</p>
<p>When you add a shop, we save the details you enter. If we approve it, the shop's name, address, website, city, formats and times are shown to everyone in the directory. Your own name and contact details, if you give them, are never shown there.</p>
<p>Submissions are stored on Cloudflare and sent to a private channel on our Discord, where we read them. We don't save your IP address with them. When you search for a shop to add, what you type in the search box, and your rough area so nearby shops come first, go straight from your browser to Photon (photon.komoot.io), a free search of OpenStreetMap, which also sees your connection like any website you visit. If you would rather not, type the shop in by hand. The directory's "Near me" button uses the rough location of your connection to sort shops, and we don't save it. To have something you sent deleted, use the <a href="/contact/">contact form</a>.</p>
<h2>Cookies</h2>
<ul>
<li><strong>lr_consent</strong> (ours): remembers your analytics choice for all of learnretro.com, the duel game included. It lasts a year.</li>
<li><strong>_ga and _ga_*</strong> (Google Analytics): count visits. They are only set when analytics are on, and deleted when you turn them off.</li>
</ul>
<h2>Hosting and fonts</h2>
<p>The sites are hosted on GitHub Pages. GitHub <a href="https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages#data-collection" target="_blank" rel="noopener">logs visitors' IP addresses for security</a>, under the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">GitHub privacy statement</a>. We don't get those logs.</p>
<p>The fonts come from Google Fonts, so your browser downloads them from Google's servers, under Google's <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">privacy policy</a>.</p>
<p>Links to YouTube, Instagram and other sites are plain links: nothing from them loads until you click one.</p>
<h2 id="cookie-settings">Cookie settings</h2>
<div id="lr-cookie-settings"><noscript><p>Turn on JavaScript to change your cookie setting. With JavaScript off, Google Analytics can't load.</p></noscript></div>
<p>Turning analytics off saves that choice in one small cookie (lr_consent) for all of learnretro.com, the duel game included, for a year, and deletes the Google Analytics cookies.</p>
<h2>Changes to this page</h2>
<p>If we add something new that collects data, this page will be updated before it goes live, and the date below will change.</p>
<p>Last updated: ${fmtDate(PRIVACY_UPDATED)}.</p>
<h2>Contact</h2>
<p>Questions about this page: use the <a href="/contact/">contact form</a>.</p>
</article>` }));
// The terms of service (Zack, 2026-12-03: "write the terms in a standard terms of service, plain words"). Play profiles agree to them
// at sign-up, in the same box as the age rule (only then: Zack, 2026-12-03); the game saves its TERMS date on the profile, so keep
// TERMS in play/js/account.js the same as TERMS_UPDATED here.
const TERMS_UPDATED = '2026-12-03';
fs.mkdirSync(path.join(ROOT, 'terms'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'terms/index.html'), shell({ title: 'Terms of Service | Learn Retro Yu-Gi-Oh!', desc: 'The rules for using Learn Retro, in plain words.', canonical: `${SITE}/terms/`,
  body: `<article class="post">
<h1>Terms of Service</h1>
<p>These terms cover learnretro.com and the duel game at <a href="https://play.learnretro.com/">play.learnretro.com</a> (together, "Learn Retro"). By using Learn Retro or making a Play profile, you agree to them. If you don't agree, please don't use the site or make a profile.</p>
<h2>The short version</h2>
<ul>
<li>Learn Retro is free and fan-made. It isn't connected to Konami.</li>
<li>You need to be 13 or older to make a Play profile.</li>
<li>Be decent: no offensive usernames, no cheating, no attacking or overloading the site.</li>
<li>Replays you share can be watched by anyone with the link.</li>
<li>The site comes as is. We work hard to keep it running and your saves safe, but we can't promise it.</li>
<li>You can delete your profile at any time.</li>
</ul>
<h2>Who can use Learn Retro</h2>
<p>Anyone can read the courses and play the duel game without an account. To make a Play profile you must be 13 or older. If you're under 18, check with a parent or guardian before you make one.</p>
<h2>Your Play profile</h2>
<ul>
<li>Use your own email or Google account, and keep your password to yourself. You're responsible for what happens on your profile.</li>
<li>One person per profile. Don't sell, share or hand over your profile.</li>
<li>Your username is shown to other players. It can't pretend to be someone else, or be hateful, sexual, threatening or rude. We may change or remove a username that breaks these rules.</li>
</ul>
<h2>Rules for using Learn Retro</h2>
<p>Don't:</p>
<ul>
<li>cheat, or use bots or scripts to play, save duels or vote for you;</li>
<li>try to break into, overload or get around the limits of the site, the game or our servers;</li>
<li>copy the site's data in bulk with automated tools;</li>
<li>send spam, harmful files or anything illegal through problem reports, feature ideas or any other form;</li>
<li>harass, threaten or bully other players.</li>
</ul>
<p>If you break these rules, we may remove what you posted, limit what you can do, or suspend or delete your profile.</p>
<h2>What you send us</h2>
<p>Finished duels, problem reports and feature ideas you send help us fix bugs and improve the game. By sending them, you let us use them for that, for free, including to teach the computer opponent how players play. Our <a href="/privacy/">Privacy Policy</a> says exactly what is collected and how it is used.</p>
<h2>Shared replays</h2>
<p>When you press Share on a replay, we save a copy of that duel under a link. Anyone with the link can watch it, without signing in. Links don't expire. Only share a replay if you're happy for others to see it. To have a shared replay taken down, message us (see Contact) with its link.</p>
<h2>Konami and our content</h2>
<p>Learn Retro is a free fan project. It is not produced by, endorsed by, supported by or affiliated with Konami, 4K Media, Studio Dice or Shueisha. Yu-Gi-Oh! card names, card text and card art belong to their owners and are used to teach and play the game.</p>
<p>Learn Retro's own lessons, writing and design belong to Learn Retro. You can link to any page and quote short parts with credit, but don't copy whole lessons or pages to republish them.</p>
<h2>No guarantees</h2>
<p>Learn Retro is free and provided "as is" and "as available". We don't promise that it will always be online, free of mistakes or bugs, or that the rules, card scripts or the computer opponent will always be exactly right. Saves, decks, stats and replays can be lost; download replays you want to keep. We may change, pause or end any part of Learn Retro at any time.</p>
<h2>Limits on our responsibility</h2>
<p>As far as the law allows, Learn Retro and the people who run it aren't responsible for any indirect loss or damage from using, or not being able to use, the site or the game, including lost saves or data. Because the site is free, as far as the law allows, our total responsibility to you for anything is limited to zero dollars. Some places don't allow these limits, so some of them may not apply to you.</p>
<h2>Links to other places</h2>
<p>A few buttons send you to other sites, like TCGplayer to buy cards or our social media pages. Those sites have their own terms, and we're not responsible for them.</p>
<h2>Ending your profile</h2>
<p>You can delete your Play profile at any time: open Profile, then Account, then Delete my account. We may suspend or delete a profile that breaks these terms. These terms keep applying to anything that happened before the profile ended.</p>
<h2>Changes to these terms</h2>
<p>We may update these terms as Learn Retro grows, for example when online play arrives. When we do, the date below changes. If you keep using Learn Retro after a change, the new version applies.</p>
<p>Last updated: ${fmtDate(TERMS_UPDATED)}.</p>
<h2>Contact</h2>
<p>Questions about these terms: message <a href="https://www.instagram.com/learnretroygo/" target="_blank" rel="noopener">Learn Retro on Instagram</a>.</p>
</article>` }));
// Sitemap with lastmod (a post's date; the blog list takes the newest post's date) so Google sees new posts
// as soon as the daily release publishes them (Zack, 2026-11-29: "make sure these pages can get indexed").
const live = posts.filter(p => !p.draft && !p.queued);
const newest = live.length ? live[0].date : TODAY;
// The game roadmap (learnretro.com/roadmap/, built by play/tools/build_roadmap.mjs) joins the sitemap only once its page
// is committed in this repo, so the daily blog release never lists it before it is published.
let roadmapLive = false;
try { execFileSync('git', ['ls-files', '--error-unmatch', 'roadmap/index.html'], { cwd: ROOT, stdio: 'ignore' }); roadmapLive = true; } catch {}
// Build & buy (/buy/, /buy/cards/, live since 2026-12-11) joins the same way, once buy/index.html is in this repo.
let buyLive = false;
try { execFileSync('git', ['ls-files', '--error-unmatch', 'buy/index.html'], { cwd: ROOT, stdio: 'ignore' }); buyLive = true; } catch {}
// The per-deck buy pages (/buy/<fmt>/ and /buy/<fmt>/<deck>/, 2026-12-21) join once they are committed here too.
let buyDecks = [];
try { buyDecks = execFileSync('git', ['ls-files', 'buy/goat/*index.html', 'buy/edison/*index.html'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean).map(f => `${SITE}/${f.replace(/index\.html$/, '')}`); } catch {}
const entries = [[`${SITE}/`, null], [`${SITE}/blog/`, newest], [`${SITE}/privacy/`, null], [`${SITE}/terms/`, null], [`${SITE}/locals/`, null], [`${SITE}/locals/add/`, null], [`${SITE}/contact/`, null], [`${SITE}/basics/`, null], [`${SITE}/basics/a-practice-turn/`, null], [`${SITE}/basics/battle/`, null], [`${SITE}/basics/reading-a-card/`, null], [`${SITE}/basics/spells-traps-and-chains/`, null], [`${SITE}/basics/summoning-monsters/`, null], [`${SITE}/basics/the-extra-deck/`, null], [`${SITE}/basics/the-field-and-the-turn/`, null], [`${SITE}/basics/the-goal-of-the-game/`, null], ...(roadmapLive ? [[`${SITE}/roadmap/`, null]] : []), ...(buyLive ? [[`${SITE}/buy/`, null], [`${SITE}/buy/cards/`, null], ...buyDecks.map(u => [u, null])] : []), ...live.map(p => [`${SITE}/blog/${p.slug}/`, p.date])];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.map(([u, d]) => `<url><loc>${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
const urls = entries;
// RSS feed of the newest 30 posts, linked from every blog page, for readers and search engines.
const rfc = d => new Date(d + 'T12:00:00Z').toUTCString();
fs.writeFileSync(path.join(ROOT, 'blog', 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>\n<title>The Learn Retro blog</title><link>${SITE}/blog/</link><description>Guides and news for retro Yu-Gi-Oh! formats: Goat and Edison.</description><language>en</language>\n<atom:link href="${SITE}/blog/feed.xml" rel="self" type="application/rss+xml"/>\n${live.slice(0, 30).map(p => `<item><title>${esc(p.title)}</title><link>${SITE}/blog/${p.slug}/</link><guid>${SITE}/blog/${p.slug}/</guid><pubDate>${rfc(p.date)}</pubDate><description>${esc(p.description)}</description></item>`).join('\n')}\n</channel></rss>\n`);
console.log(`Blog: ${posts.length} post(s)${drafts ? ' (drafts included)' : ''}, ${all.filter(p => p.draft).length} draft(s) and ${all.filter(p => p.queued && !p.draft).length} queued in all, sitemap.xml with ${urls.length} addresses.`);
