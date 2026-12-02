import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, Layers } from 'lucide-react';
import { FINANCE_FORMULAS, FINANCE_TOPICS_META } from '../lib/topics_catalog';
import { TOTAL_NCERT_QUESTIONS } from '../lib/fundamentals';

export default function FormulasPage() {
  return (
    <div className="min-h-screen text-black">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-xs font-bold uppercase text-gray-600">
          <Link to="/" className="text-black underline underline-offset-2 hover:text-[#FF5A00]">
            Finance Quest
          </Link>
          <span>/</span>
          <span>Guides</span>
          <span>/</span>
          <span className="text-black">Finance &amp; Accounting Formulas</span>
        </nav>

        <header className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_#000000]">
          <div className="inline-flex items-center gap-2 border-2 border-black bg-[#FF5A00] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-white">
            <Calculator className="h-3.5 w-3.5" />
            Core Study Reference · {FINANCE_FORMULAS.length} Equations
          </div>
          <h1 className="mt-3 font-heading text-3xl font-black uppercase tracking-tight sm:text-4xl">
            Finance, Accounting &amp; Macroeconomics Formulas Reference
          </h1>
          <p className="mt-3 max-w-3xl text-sm font-medium leading-relaxed text-gray-700 sm:text-base">
            Essential equations used across Finance Quest&apos;s {TOTAL_NCERT_QUESTIONS} sourced MCQs in
            Financial Accounting, Balance Sheets, Working Capital, Money &amp; Banking, Public Finance,
            and Corporate Financial Management.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/quiz?fundamental=MIX&questions=10"
              className="inline-flex items-center gap-2 border-2 border-black bg-[#FF5A00] px-5 py-2.5 text-xs font-black uppercase tracking-wide text-white shadow-[3px_3px_0px_#000000] hover:bg-orange-600"
            >
              <Layers className="h-4 w-4" />
              Test Formulas in Mixed Quiz
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-2 border-2 border-black bg-white px-4 py-2.5 text-xs font-black uppercase text-black shadow-[2px_2px_0px_#000000] hover:bg-gray-50"
            >
              Back to Home
            </Link>
          </div>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          {FINANCE_FORMULAS.map((f) => (
            <article key={f.title} className="border-2 border-black bg-white p-5 shadow-[3px_3px_0px_#000000]">
              <p className="text-[10px] font-black uppercase tracking-wider text-[#FF5A00]">{f.domain}</p>
              <h2 className="mt-1 font-heading text-base font-black text-black">{f.title}</h2>
              <p className="mt-2 border-2 border-gray-200 bg-gray-50 px-3 py-2 font-mono text-xs font-bold text-black">
                {f.formula}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-gray-600">{f.note}</p>
              <Link
                to={`/topics/${f.topicSlug}`}
                className="mt-3 inline-flex items-center gap-1 text-[11px] font-black uppercase text-black underline underline-offset-2 hover:text-[#FF5A00]"
              >
                Practice {f.domain} MCQs <ArrowRight className="h-3 w-3" />
              </Link>
            </article>
          ))}
        </section>

        <section className="mt-8 border-2 border-black bg-white p-5 shadow-[3px_3px_0px_#000000]">
          <h2 className="font-heading text-xs font-black uppercase tracking-widest text-black">
            All 9 Finance &amp; Economics Practice Topics
          </h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {FINANCE_TOPICS_META.map((item) => (
              <Link
                key={item.slug}
                to={`/topics/${item.slug}`}
                className="flex items-center justify-between border-2 border-gray-300 px-3 py-2 text-xs font-bold hover:border-black"
              >
                <span className="truncate font-black text-black">{item.label}</span>
                <span className="ml-2 shrink-0 text-[11px] text-gray-500">{item.questionCount}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
