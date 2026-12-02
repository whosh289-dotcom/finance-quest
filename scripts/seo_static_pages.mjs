#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { FUNDAMENTALS_META, TOTAL_NCERT_QUESTIONS } from '../src/lib/fundamentals.js';
import { fundamentalForQuestion } from '../functions/_lib/ncert.js';

const ROOT = resolve(import.meta.dirname, '..');
const DIST = resolve(ROOT, 'dist');
const PUBLIC = resolve(ROOT, 'public');
const SEED = JSON.parse(readFileSync(resolve(ROOT, 'db/seed-ncert.json'), 'utf8'));
const BASE_URL = 'https://finance-quest.pages.dev';
const LASTMOD = '2026-12-02';

const esc = (s = '') =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const baseHtml = readFileSync(resolve(DIST, 'index.html'), 'utf8');

function pickSamplesByFundamental(slug, limit = 4) {
  const matched = [];
  const seenTopics = new Set();
  for (const row of SEED.questions || []) {
    if (fundamentalForQuestion(row) !== slug) continue;
    const topicKey = String(row.topic || '').toLowerCase();
    if (matched.length < limit && (!seenTopics.has(topicKey) || matched.length < limit)) {
      if (!row.question || !row.explanation || row.question.length > 260) continue;
      seenTopics.add(topicKey);
      matched.push(row);
    }
    if (matched.length >= limit) break;
  }
  return matched;
}

function replaceTag(html, pattern, replacement) {
  return html.replace(pattern, replacement);
}

function renderStaticRoute({ path, title, description, ldObject, rootInnerHtml }) {
  const canonicalUrl = `${BASE_URL}${path}`;
  let out = baseHtml;
  out = replaceTag(out, /<title>[\s\S]*?<\/title>/i, `<title>${esc(title)}</title>`);
  out = replaceTag(
    out,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${esc(description)}" />`
  );
  out = replaceTag(
    out,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${esc(canonicalUrl)}" />`
  );
  out = replaceTag(
    out,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${esc(canonicalUrl)}" />`
  );
  out = replaceTag(
    out,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${esc(title)}" />`
  );
  out = replaceTag(
    out,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${esc(description)}" />`
  );
  out = replaceTag(
    out,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${esc(title)}" />`
  );
  out = replaceTag(
    out,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${esc(description)}" />`
  );
  const jsonLdStr = JSON.stringify(ldObject, null, 2).replace(/</g, '\\u003c');
  out = replaceTag(
    out,
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json">\n${jsonLdStr}\n    </script>`
  );
  out = out.replace(
    /<div id="root">[\s\S]*?<\/div>\s*(?=<noscript>)/i,
    `<div id="root">\n${rootInnerHtml}\n    </div>\n    `
  );
  return out;
}

const OPTION_KEYS = ['option_a', 'option_b', 'option_c', 'option_d'];

mkdirSync(resolve(DIST, 'fundamentals'), { recursive: true });

for (const meta of FUNDAMENTALS_META) {
  const path = `/fundamentals/${meta.slug}`;
  const title = `${meta.label} — Class 12 Commerce Quiz | Finance Quest`;
  const desc = `${meta.summary.slice(0, 152)}`;
  const samples = pickSamplesByFundamental(meta.slug, 4);
  const sampleHtml = samples
    .map((q, idx) => {
      const ans = q[OPTION_KEYS[q.correct_index]] || q.option_a;
      return `          <article style="border:1px solid #d4d4d8;padding:14px;margin-bottom:12px">
            <h3 style="margin:0 0 6px;font-size:15px">Sample MCQ ${idx + 1}: ${esc(q.question)}</h3>
            <p style="margin:0 0 6px"><strong>Answer:</strong> ${esc(ans)}</p>
            <p style="margin:0;color:#3f3f46;font-size:14px">${esc(q.explanation)} (Source: ${esc(q.source_name)}, ${esc(q.source_license)})</p>
          </article>`;
    })
    .join('\n');

  const otherLinks = FUNDAMENTALS_META.filter((f) => f.slug !== meta.slug)
    .map((f) => `<li><a href="/fundamentals/${esc(f.slug)}">${esc(f.label)} (${f.questionCount} MCQs)</a></li>`)
    .join('\n          ');

  const rootInnerHtml = `      <main style="max-width:860px;margin:0 auto;padding:32px 20px;font-family:system-ui,-apple-system,sans-serif;line-height:1.65">
        <nav aria-label="Breadcrumb"><a href="/">Finance Quest</a> / Fundamentals / ${esc(meta.label)}</nav>
        <header>
          <h1>${esc(meta.label)} — Class 12 Commerce Quiz</h1>
          <p>
            <strong>${esc(meta.label)}</strong> in <strong>Finance Quest</strong> (<code>finance-quest.pages.dev</code>)
            gives Class 12 ${esc(meta.subject)} students ${meta.questionCount} openly licensed MCQs out of ${TOTAL_NCERT_QUESTIONS} total questions.
            Choose 10, 15, or 20 questions per round; pass at 40% to earn a database-verified certificate.
          </p>
          <p><a href="/quiz?fundamental=${esc(meta.slug)}&amp;questions=10">Start ${esc(meta.label)} 10-question quiz</a></p>
        </header>
        <section>
          <h2>Key Class 12 topics covered</h2>
          <ul>
            ${meta.subtopics.map((t) => `<li>${esc(t)}</li>`).join('\n            ')}
          </ul>
        </section>
        <section>
          <h2>Sample Class 12 ${esc(meta.label)} MCQs with explanations</h2>
${sampleHtml}
        </section>
        <section>
          <h2>Frequently asked questions</h2>
          <dl>
            ${meta.faqs.map((f) => `<dt><strong>${esc(f.q)}</strong></dt><dd>${esc(f.a)}</dd>`).join('\n            ')}
          </dl>
        </section>
        <section>
          <h2>Other Class 12 finance fundamentals</h2>
          <ul>
          ${otherLinks}
          </ul>
        </section>
        <footer>
          <p>Built by <a href="https://bhavik-sakarkar-portfolio.pages.dev">Bhavik Sakarkar</a> · <a href="/">Home</a> · <a href="/quiz">Mixed Quiz</a></p>
        </footer>
      </main>`;

  const ldObject = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Quiz',
        '@id': `${BASE_URL}${path}#quiz`,
        name: `${meta.label} — Class 12 Commerce Quiz`,
        url: `${BASE_URL}${path}`,
        description: meta.summary,
        educationalLevel: 'Class 12',
        numberOfQuestions: meta.questionCount,
        inLanguage: 'en',
        isAccessibleForFree: true,
        author: {
          '@type': 'Person',
          name: 'Bhavik Sakarkar',
          url: 'https://bhavik-sakarkar-portfolio.pages.dev',
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Finance Quest', item: `${BASE_URL}/` },
          { '@type': 'ListItem', position: 2, name: meta.label, item: `${BASE_URL}${path}` },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: meta.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };

  writeFileSync(
    resolve(DIST, 'fundamentals', `${meta.slug}.html`),
    renderStaticRoute({ path, title, description: desc, ldObject, rootInnerHtml })
  );
}

// Static /quiz.html page
const quizHtml = renderStaticRoute({
  path: '/quiz',
  title: 'Start Class 12 Commerce Finance Quiz | Finance Quest',
  description:
    'Play a 10, 15, or 20 question Class 12 commerce finance quiz across 732 sourced MCQs. Score 40% or above for a database-verified certificate.',
  ldObject: {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Quiz',
        name: 'Interactive Class 12 Commerce Finance Quiz',
        url: `${BASE_URL}/quiz`,
        educationalLevel: 'Class 12',
        numberOfQuestions: TOTAL_NCERT_QUESTIONS,
        isAccessibleForFree: true,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Finance Quest', item: `${BASE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Quiz', item: `${BASE_URL}/quiz` },
        ],
      },
    ],
  },
  rootInnerHtml: `      <main style="max-width:860px;margin:0 auto;padding:32px 20px;font-family:system-ui,-apple-system,sans-serif;line-height:1.65">
        <h1>Class 12 Commerce Finance Quiz</h1>
        <p>Answer 10, 15, or 20 openly licensed Class 12 commerce MCQs across Accountancy, Money &amp; Banking, Government Budget &amp; Open Economy, Financial Management, and Financial Markets.</p>
        <ul>
          ${FUNDAMENTALS_META.map((f) => `<li><a href="/fundamentals/${esc(f.slug)}">${esc(f.label)} (${f.questionCount} MCQs)</a></li>`).join('\n          ')}
        </ul>
      </main>`,
});
writeFileSync(resolve(DIST, 'quiz.html'), quizHtml);

const sitemapUrls = [
  { loc: `${BASE_URL}/`, changefreq: 'weekly', priority: '1.0' },
  { loc: `${BASE_URL}/quiz`, changefreq: 'weekly', priority: '0.9' },
  ...FUNDAMENTALS_META.map((f) => ({
    loc: `${BASE_URL}/fundamentals/${f.slug}`,
    changefreq: 'weekly',
    priority: '0.85',
  })),
];

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${LASTMOD}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

writeFileSync(resolve(PUBLIC, 'sitemap.xml'), sitemapXml);
writeFileSync(resolve(DIST, 'sitemap.xml'), sitemapXml);
console.log(`Generated ${FUNDAMENTALS_META.length} fundamental HTML pages + /quiz.html and ${sitemapUrls.length}-URL sitemap.xml.`);
