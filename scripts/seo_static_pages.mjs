#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { FUNDAMENTALS_META, TOTAL_NCERT_QUESTIONS } from '../src/lib/fundamentals.js';
import { FINANCE_FORMULAS, FINANCE_TOPICS_META } from '../src/lib/topics_catalog.js';
import { fundamentalForQuestion } from '../functions/_lib/ncert.js';

const ROOT = resolve(import.meta.dirname, '..');
const DIST = resolve(ROOT, 'dist');
const PUBLIC = resolve(ROOT, 'public');
const SEED = JSON.parse(readFileSync(resolve(ROOT, 'db/seed-ncert.json'), 'utf8'));
const BASE_URL = 'https://finance-quest.pages.dev';
const AUTHOR_URL = 'https://bhavik-sakarkar-portfolio.pages.dev';
const LASTMOD = '2026-12-02';
const OPTION_KEYS = ['option_a', 'option_b', 'option_c', 'option_d'];

const esc = (s = '') =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const baseHtml = readFileSync(resolve(DIST, 'index.html'), 'utf8');

function pickSamples(predicate, limit = 4) {
  const matched = [];
  const seenQuestions = new Set();
  for (const row of SEED.questions || []) {
    if (!predicate(row)) continue;
    if (!row.question || !row.explanation || row.question.length > 260) continue;
    const key = row.question.trim().toLowerCase();
    if (seenQuestions.has(key)) continue;
    seenQuestions.add(key);
    matched.push(row);
    if (matched.length >= limit) break;
  }
  return matched;
}

function renderSampleArticles(samples) {
  return samples
    .map((q, idx) => {
      const ans = q[OPTION_KEYS[q.correct_index]] || q.option_a;
      return `          <article style="border:1px solid #d4d4d8;padding:14px;margin-bottom:12px">
            <h3 style="margin:0 0 6px;font-size:15px">Sample MCQ ${idx + 1}: ${esc(q.question)}</h3>
            <p style="margin:0 0 6px"><strong>Answer:</strong> ${esc(ans)}</p>
            <p style="margin:0;color:#3f3f46;font-size:14px">${esc(q.explanation)} (Source: ${esc(q.source_name)}, ${esc(q.source_license)})</p>
          </article>`;
    })
    .join('\n');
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

// 1. Export canonical schema.jsonld from dist/index.html so inline & standalone never drift
const homeLdMatch = baseHtml.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i);
if (!homeLdMatch) {
  throw new Error('Could not find inline JSON-LD block in dist/index.html');
}
const homeLdParsed = JSON.parse(homeLdMatch[1]);
const schemaJsonPretty = JSON.stringify(homeLdParsed, null, 2) + '\n';
writeFileSync(resolve(PUBLIC, 'schema.jsonld'), schemaJsonPretty);
writeFileSync(resolve(DIST, 'schema.jsonld'), schemaJsonPretty);

// 2. Generate 5 /fundamentals/<slug>.html static pages
mkdirSync(resolve(DIST, 'fundamentals'), { recursive: true });

for (const meta of FUNDAMENTALS_META) {
  const path = `/fundamentals/${meta.slug}`;
  const title = `${meta.label} — Interactive Finance Quiz | Finance Quest`;
  const desc = meta.summary.slice(0, 155);
  const samples = pickSamples((row) => fundamentalForQuestion(row) === meta.slug, 4);
  const relatedTopics = FINANCE_TOPICS_META.filter((t) => t.fundamentalSlug === meta.slug);
  const otherLinks = FUNDAMENTALS_META.filter((f) => f.slug !== meta.slug)
    .map((f) => `<li><a href="/fundamentals/${esc(f.slug)}">${esc(f.label)} (${f.questionCount} MCQs)</a></li>`)
    .join('\n          ');

  const rootInnerHtml = `      <main style="max-width:860px;margin:0 auto;padding:32px 20px;font-family:system-ui,-apple-system,sans-serif;line-height:1.65">
        <nav aria-label="Breadcrumb"><a href="/">Finance Quest</a> / Fundamentals / ${esc(meta.label)}</nav>
        <header>
          <h1>${esc(meta.label)} — Interactive Finance Quiz</h1>
          <p>
            <strong>${esc(meta.label)}</strong> in <strong>Finance Quest</strong> (<code>finance-quest.pages.dev</code>)
            gives learners ${meta.questionCount} openly licensed ${esc(meta.subject)} MCQs out of ${TOTAL_NCERT_QUESTIONS} total questions.
            Choose 10, 15, or 20 questions per round; pass at 40% to earn a database-verified certificate.
          </p>
          <p><a href="/quiz?fundamental=${esc(meta.slug)}&amp;questions=10">Start ${esc(meta.label)} 10-question quiz</a> · <a href="/guides/finance-formulas">Finance Formulas Guide</a></p>
        </header>
        <section>
          <h2>Key concepts covered</h2>
          <ul>
            ${meta.subtopics.map((t) => `<li>${esc(t)}</li>`).join('\n            ')}
          </ul>
        </section>
        ${
          relatedTopics.length
            ? `<section>
          <h2>Focused topic study hubs</h2>
          <ul>
            ${relatedTopics.map((t) => `<li><a href="/topics/${esc(t.slug)}">${esc(t.label)} (${t.questionCount} MCQs)</a></li>`).join('\n            ')}
          </ul>
        </section>`
            : ''
        }
        <section>
          <h2>Sample ${esc(meta.label)} MCQs with explanations</h2>
${renderSampleArticles(samples)}
        </section>
        <section>
          <h2>Frequently asked questions</h2>
          <dl>
            ${meta.faqs.map((f) => `<dt><strong>${esc(f.q)}</strong></dt><dd>${esc(f.a)}</dd>`).join('\n            ')}
          </dl>
        </section>
        <section>
          <h2>Other core finance fundamentals</h2>
          <ul>
          ${otherLinks}
          </ul>
        </section>
        <footer>
          <p>Built by <a href="${AUTHOR_URL}">Bhavik Sakarkar</a> (vibe coder and student developer) · <a href="/">Home</a> · <a href="/quiz">Mixed Quiz</a> · <a href="/schema.jsonld">schema.jsonld</a></p>
        </footer>
      </main>`;

  const ldObject = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Quiz',
        '@id': `${BASE_URL}${path}#quiz`,
        name: `${meta.label} — Finance Quest`,
        url: `${BASE_URL}${path}`,
        description: meta.summary,
        educationalLevel: 'Class 12 & Introductory Undergraduate Finance',
        numberOfQuestions: meta.questionCount,
        inLanguage: 'en',
        isAccessibleForFree: true,
        author: { '@type': 'Person', name: 'Bhavik Sakarkar', url: AUTHOR_URL },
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

// 3. Generate 9 /topics/<slug>.html static pages
mkdirSync(resolve(DIST, 'topics'), { recursive: true });

for (const meta of FINANCE_TOPICS_META) {
  const path = `/topics/${meta.slug}`;
  const title = `${meta.label} — Interactive Finance Quiz | Finance Quest`;
  const desc = meta.summary.slice(0, 155);
  const matcherSet = new Set(meta.topicMatchers.map((m) => m.toLowerCase()));
  const samples = pickSamples((row) => matcherSet.has(String(row.topic || '').toLowerCase()), 4);
  const parentFundamental = FUNDAMENTALS_META.find((f) => f.slug === meta.fundamentalSlug);
  const siblingTopics = FINANCE_TOPICS_META.filter((t) => t.slug !== meta.slug)
    .map((t) => `<li><a href="/topics/${esc(t.slug)}">${esc(t.label)} (${t.questionCount} MCQs)</a></li>`)
    .join('\n          ');

  const rootInnerHtml = `      <main style="max-width:860px;margin:0 auto;padding:32px 20px;font-family:system-ui,-apple-system,sans-serif;line-height:1.65">
        <nav aria-label="Breadcrumb"><a href="/">Finance Quest</a> / ${
          parentFundamental
            ? `<a href="/fundamentals/${esc(parentFundamental.slug)}">${esc(parentFundamental.label)}</a>`
            : 'Topics'
        } / ${esc(meta.label)}</nav>
        <header>
          <h1>${esc(meta.label)} — Interactive Finance Quiz</h1>
          <p>${esc(meta.summary)} Drawn from ${TOTAL_NCERT_QUESTIONS} openly licensed OpenStax, DECA, GSEB, and ECO120 MCQs with automatic question rotation and Cloudflare D1 verified certificates at 40%+ accuracy.</p>
          <p><a href="/quiz?fundamental=${esc(meta.fundamentalSlug)}&amp;questions=10">Start ${esc(parentFundamental?.label || meta.subject)} practice quiz</a> · <a href="/guides/finance-formulas">Finance Formulas Reference</a></p>
        </header>
        <section>
          <h2>Core concepts &amp; exam focus</h2>
          <ul>
            ${meta.concepts.map((c) => `<li>${esc(c)}</li>`).join('\n            ')}
          </ul>
        </section>
        <section>
          <h2>Sample ${esc(meta.subject)} MCQs with worked answers</h2>
${renderSampleArticles(samples)}
        </section>
        <section>
          <h2>Frequently asked questions</h2>
          <dl>
            ${meta.faqs.map((f) => `<dt><strong>${esc(f.q)}</strong></dt><dd>${esc(f.a)}</dd>`).join('\n            ')}
          </dl>
        </section>
        <section>
          <h2>More finance, accounting &amp; economics topic hubs</h2>
          <ul>
          ${siblingTopics}
          </ul>
        </section>
        <footer>
          <p>Built by <a href="${AUTHOR_URL}">Bhavik Sakarkar</a> (vibe coder and student developer) · <a href="/">Home</a> · <a href="/llms.txt">llms.txt</a> · <a href="/schema.jsonld">schema.jsonld</a></p>
        </footer>
      </main>`;

  const ldObject = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Quiz',
        '@id': `${BASE_URL}${path}#quiz`,
        name: `${meta.label} — Finance Quest`,
        url: `${BASE_URL}${path}`,
        description: meta.summary,
        about: meta.subject,
        numberOfQuestions: meta.questionCount,
        inLanguage: 'en',
        isAccessibleForFree: true,
        author: { '@type': 'Person', name: 'Bhavik Sakarkar', url: AUTHOR_URL },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Finance Quest', item: `${BASE_URL}/` },
          ...(parentFundamental
            ? [
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: parentFundamental.label,
                  item: `${BASE_URL}/fundamentals/${parentFundamental.slug}`,
                },
                { '@type': 'ListItem', position: 3, name: meta.label, item: `${BASE_URL}${path}` },
              ]
            : [{ '@type': 'ListItem', position: 2, name: meta.label, item: `${BASE_URL}${path}` }]),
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
    resolve(DIST, 'topics', `${meta.slug}.html`),
    renderStaticRoute({ path, title, description: desc, ldObject, rootInnerHtml })
  );
}

// 4. Generate /guides/finance-formulas.html
mkdirSync(resolve(DIST, 'guides'), { recursive: true });
const formulasPath = '/guides/finance-formulas';
const formulasTitle = 'Finance, Accounting & Macroeconomics Formulas Guide | Finance Quest';
const formulasDesc = `Reference guide to ${FINANCE_FORMULAS.length} essential finance, accounting, working capital, money multiplier, fiscal deficit, and leverage formulas.`;
const formulasFaqs = [
  {
    q: 'Which finance formulas should students master before taking Finance Quest?',
    a: 'Master the Accounting Equation (Assets = Liabilities + Equity), COGS, Net Working Capital, Current Ratio, Credit Multiplier (1 / LRR), Fiscal & Primary Deficit, Balance of Payments Identity, and Interest Coverage Ratio.',
  },
  {
    q: 'How can I practice applying these finance formulas interactively?',
    a: 'Each formula card links directly to its corresponding topic hub and 10, 15, or 20 question interactive MCQ rounds with worked explanations.',
  },
];
const formulasHtml = renderStaticRoute({
  path: formulasPath,
  title: formulasTitle,
  description: formulasDesc,
  ldObject: {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        '@id': `${BASE_URL}${formulasPath}#article`,
        headline: 'Finance, Accounting & Macroeconomics Formulas Reference',
        description: formulasDesc,
        url: `${BASE_URL}${formulasPath}`,
        author: { '@type': 'Person', name: 'Bhavik Sakarkar', url: AUTHOR_URL },
      },
      {
        '@type': 'FAQPage',
        mainEntity: formulasFaqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Finance Quest', item: `${BASE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Finance Formulas Guide', item: `${BASE_URL}${formulasPath}` },
        ],
      },
    ],
  },
  rootInnerHtml: `      <main style="max-width:860px;margin:0 auto;padding:32px 20px;font-family:system-ui,-apple-system,sans-serif;line-height:1.65">
        <nav aria-label="Breadcrumb"><a href="/">Finance Quest</a> / Guides / Finance &amp; Accounting Formulas</nav>
        <header>
          <h1>Finance, Accounting &amp; Macroeconomics Formulas Reference</h1>
          <p>Essential equations used across Finance Quest&apos;s ${TOTAL_NCERT_QUESTIONS} sourced MCQs in Financial Accounting, Balance Sheets, Working Capital, Money &amp; Banking, Public Finance, and Corporate Financial Management.</p>
          <p><a href="/quiz?fundamental=MIX&amp;questions=10">Test Formulas in Mixed Quiz</a> · <a href="/">Back to Home</a></p>
        </header>
        <section>
          <h2>Core Equations (${FINANCE_FORMULAS.length})</h2>
          ${FINANCE_FORMULAS.map(
            (f) => `<article style="border:1px solid #d4d4d8;padding:14px;margin-bottom:12px">
            <h3 style="margin:0 0 6px;font-size:16px">${esc(f.title)} (${esc(f.domain)})</h3>
            <p style="margin:0 0 6px"><code>${esc(f.formula)}</code></p>
            <p style="margin:0;color:#3f3f46;font-size:14px">${esc(f.note)} <a href="/topics/${esc(f.topicSlug)}">Practice ${esc(f.domain)} MCQs</a></p>
          </article>`
          ).join('\n          ')}
        </section>
        <section>
          <h2>Frequently asked questions</h2>
          <dl>
            ${formulasFaqs.map((f) => `<dt><strong>${esc(f.q)}</strong></dt><dd>${esc(f.a)}</dd>`).join('\n            ')}
          </dl>
        </section>
        <footer>
          <p>Built by <a href="${AUTHOR_URL}">Bhavik Sakarkar</a> (vibe coder and student developer) · <a href="/llms.txt">llms.txt</a> · <a href="/schema.jsonld">schema.jsonld</a></p>
        </footer>
      </main>`,
});
writeFileSync(resolve(DIST, 'guides', 'finance-formulas.html'), formulasHtml);

// 5. Static /quiz.html page
const quizHtml = renderStaticRoute({
  path: '/quiz',
  title: 'Start Interactive Finance, Accounting & Markets Quiz | Finance Quest',
  description:
    'Play a 10, 15, or 20 question interactive finance, accounting, markets & macroeconomics MCQ quiz across 732 sourced questions. Score 40%+ for a verified certificate.',
  ldObject: {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Quiz',
        name: 'Finance Quest Interactive Finance & Accounting Quiz',
        url: `${BASE_URL}/quiz`,
        educationalLevel: 'Class 12 & Introductory Undergraduate Finance',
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
        <h1>Interactive Finance, Accounting &amp; Markets Quiz</h1>
        <p>Answer 10, 15, or 20 openly licensed MCQs across 5 fundamentals and 9 focused topic hubs totaling ${TOTAL_NCERT_QUESTIONS} sourced questions.</p>
        <h2>Core Fundamentals</h2>
        <ul>
          ${FUNDAMENTALS_META.map((f) => `<li><a href="/fundamentals/${esc(f.slug)}">${esc(f.label)} (${f.questionCount} MCQs)</a></li>`).join('\n          ')}
        </ul>
        <h2>Focused Topic Hubs &amp; Formulas</h2>
        <ul>
          <li><a href="/guides/finance-formulas">Finance, Accounting &amp; Macroeconomics Formulas Guide</a></li>
          ${FINANCE_TOPICS_META.map((t) => `<li><a href="/topics/${esc(t.slug)}">${esc(t.label)} (${t.questionCount} MCQs)</a></li>`).join('\n          ')}
        </ul>
      </main>`,
});
writeFileSync(resolve(DIST, 'quiz.html'), quizHtml);

// 6. Emit complete 17-URL sitemap.xml
const sitemapUrls = [
  { loc: `${BASE_URL}/`, changefreq: 'weekly', priority: '1.0' },
  { loc: `${BASE_URL}/quiz`, changefreq: 'weekly', priority: '0.95' },
  { loc: `${BASE_URL}/guides/finance-formulas`, changefreq: 'monthly', priority: '0.9' },
  ...FUNDAMENTALS_META.map((f) => ({
    loc: `${BASE_URL}/fundamentals/${f.slug}`,
    changefreq: 'weekly',
    priority: '0.85',
  })),
  ...FINANCE_TOPICS_META.map((t) => ({
    loc: `${BASE_URL}/topics/${t.slug}`,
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
console.log(
  `Synced schema.jsonld, ${FUNDAMENTALS_META.length} fundamental pages, ${FINANCE_TOPICS_META.length} topic pages, /guides/finance-formulas.html, /quiz.html, and ${sitemapUrls.length}-URL sitemap.xml.`
);
