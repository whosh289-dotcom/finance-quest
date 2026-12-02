import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Layers } from 'lucide-react';
import { findFinanceTopicMeta, FINANCE_TOPICS_META } from '../lib/topics_catalog';
import { FUNDAMENTALS_META, TOTAL_NCERT_QUESTIONS } from '../lib/fundamentals';
import { ROUND_SIZES } from '../lib/grades';
import { cn } from '../lib/utils';

export default function TopicPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const meta = findFinanceTopicMeta(slug);
  const [questionCount, setQuestionCount] = useState(10);

  if (!meta) {
    return (
      <div className="min-h-screen px-4 py-12 text-black sm:px-6">
        <div className="mx-auto max-w-3xl border-2 border-black bg-white p-6 shadow-[4px_4px_0px_#000000]">
          <h1 className="font-heading text-2xl font-black uppercase">Finance Topic Not Found</h1>
          <p className="mt-2 text-sm text-gray-600">
            Browse any finance, accounting, markets, or macroeconomics topic hub below.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {FINANCE_TOPICS_META.map((item) => (
              <Link
                key={item.slug}
                to={`/topics/${item.slug}`}
                className="border-2 border-black bg-white px-3 py-1.5 text-xs font-black uppercase hover:bg-gray-100"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-1.5 border-2 border-black bg-[#FF5A00] px-4 py-2 text-xs font-black uppercase text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Finance Quest Home
          </Link>
        </div>
      </div>
    );
  }

  const parentFundamental = FUNDAMENTALS_META.find((f) => f.slug === meta.fundamentalSlug);
  const otherTopics = FINANCE_TOPICS_META.filter((item) => item.slug !== meta.slug);

  return (
    <div className="min-h-screen text-black">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-xs font-bold uppercase text-gray-600">
          <Link to="/" className="text-black underline underline-offset-2 hover:text-[#FF5A00]">
            Finance Quest
          </Link>
          <span>/</span>
          {parentFundamental ? (
            <Link
              to={`/fundamentals/${parentFundamental.slug}`}
              className="text-black underline underline-offset-2 hover:text-[#FF5A00]"
            >
              {parentFundamental.label}
            </Link>
          ) : (
            <span>Topics</span>
          )}
          <span>/</span>
          <span className="text-black">{meta.label}</span>
        </nav>

        <header className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_#000000]">
          <div className="inline-flex items-center gap-2 border-2 border-black bg-[#FF5A00] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-white">
            <BookOpen className="h-3.5 w-3.5" />
            {meta.subject} · {meta.questionCount} Sourced MCQs
          </div>
          <h1 className="mt-3 font-heading text-3xl font-black uppercase tracking-tight sm:text-4xl">
            {meta.label} — Interactive Finance Quiz
          </h1>
          <p className="mt-3 max-w-3xl text-sm font-medium leading-relaxed text-gray-700 sm:text-base">
            {meta.summary} Drawn from {TOTAL_NCERT_QUESTIONS} openly licensed OpenStax, DECA, GSEB, and
            ECO120 items with automatic personal rotation and database-verified certificates at 40%+.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t-2 border-gray-200 pt-5">
            <span className="text-xs font-black uppercase tracking-wider text-gray-600">
              Round length:
            </span>
            {ROUND_SIZES.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setQuestionCount(size)}
                className={cn(
                  'cursor-pointer border-2 px-3 py-1.5 text-xs font-black uppercase shadow-[2px_2px_0px_#000000]',
                  questionCount === size
                    ? 'border-black bg-black text-white'
                    : 'border-gray-300 bg-white text-black hover:border-black'
                )}
              >
                {size} Qs
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                navigate(
                  `/quiz?fundamental=${encodeURIComponent(meta.fundamentalSlug)}&questions=${questionCount}`
                )
              }
              className="ml-auto inline-flex cursor-pointer items-center gap-2 border-2 border-black bg-[#FF5A00] px-5 py-2.5 text-xs font-black uppercase tracking-wide text-white shadow-[3px_3px_0px_#000000] hover:bg-orange-600"
            >
              Start {parentFundamental?.label || meta.subject} Practice ({questionCount} Qs)
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <section className="border-2 border-black bg-white p-5 shadow-[3px_3px_0px_#000000]">
            <h2 className="font-heading text-xs font-black uppercase tracking-widest text-black">
              Core concepts &amp; exam focus
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-gray-800">
              {meta.concepts.map((concept) => (
                <li key={concept} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5A00]" />
                  <span>{concept}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="border-2 border-black bg-white p-5 shadow-[3px_3px_0px_#000000]">
            <h2 className="font-heading text-xs font-black uppercase tracking-widest text-black">
              Quick answers &amp; FAQ
            </h2>
            <dl className="mt-3 space-y-3 text-xs leading-relaxed text-gray-700">
              {meta.faqs.map((faq) => (
                <div key={faq.q}>
                  <dt className="font-black text-black">{faq.q}</dt>
                  <dd className="mt-1">{faq.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <section className="mt-8 border-2 border-black bg-white p-5 shadow-[3px_3px_0px_#000000]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-gray-200 pb-3">
            <h2 className="font-heading text-xs font-black uppercase tracking-widest text-black">
              More finance, accounting &amp; economics study guides
            </h2>
            <div className="flex items-center gap-4">
              <Link
                to="/guides/finance-formulas"
                className="text-xs font-black uppercase text-black underline underline-offset-2 hover:text-[#FF5A00]"
              >
                Finance Formulas Guide →
              </Link>
              <Link
                to="/quiz?fundamental=MIX&questions=10"
                className="inline-flex items-center gap-1 text-xs font-black uppercase text-[#FF5A00] underline underline-offset-2"
              >
                <Layers className="h-3.5 w-3.5" />
                Mixed Quiz
              </Link>
            </div>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {otherTopics.map((item) => (
              <Link
                key={item.slug}
                to={`/topics/${item.slug}`}
                className="flex items-center justify-between border-2 border-gray-300 px-3 py-2.5 text-xs font-bold hover:border-black"
              >
                <span>
                  <span className="block font-black text-black">{item.label}</span>
                  <span className="text-[11px] text-gray-500">
                    {item.subject} · {item.questionCount} MCQs
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-gray-500" />
              </Link>
            ))}
          </div>
        </section>

        <footer className="mt-8 text-center text-xs text-gray-600">
          Built by{' '}
          <a
            href="https://bhavik-sakarkar-portfolio.pages.dev"
            target="_blank"
            rel="noreferrer"
            className="font-bold text-black underline underline-offset-2"
          >
            Bhavik Sakarkar
          </a>{' '}
          ·{' '}
          <Link to="/" className="underline underline-offset-2">
            Finance Quest Home
          </Link>{' '}
          · <a href="/llms.txt" className="underline underline-offset-2">llms.txt</a> ·{' '}
          <a href="/schema.jsonld" className="underline underline-offset-2">schema.jsonld</a>
        </footer>
      </div>
    </div>
  );
}
