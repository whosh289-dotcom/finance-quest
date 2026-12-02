import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  TrendingUp,
  Sparkles,
  ChartPie,
  ShieldCheck,
  ArrowUpRight,
  BookOpen,
  Search,
  Shuffle,
  Layers,
  X,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { DEFAULT_ROUND_SIZE, ROUND_SIZES } from '../lib/grades';
import { fetchTopics } from '../lib/ncert';
import { QUESTION_SOURCES } from '../lib/sources';

export default function HomePage() {
  const [questionCount, setQuestionCount] = useState(DEFAULT_ROUND_SIZE);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [cycleInfo, setCycleInfo] = useState(null);
  const [topicSearch, setTopicSearch] = useState('');
  const [showTopicPicker, setShowTopicPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState('one');
  const [selectedTopics, setSelectedTopics] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    fetchTopics()
      .then((data) => {
        if (!active) return;
        setTopics(Array.isArray(data?.topics) ? data.topics : []);
        setCycleInfo(data);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setTopics([]);
        setLoadError(true);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const filteredTopics = useMemo(() => {
    const q = topicSearch.trim().toLowerCase();
    if (!q) return topics;
    return topics.filter(
      (topic) =>
        topic.label.toLowerCase().includes(q) ||
        topic.subject.toLowerCase().includes(q) ||
        topic.slug.includes(q)
    );
  }, [topics, topicSearch]);

  const quizUrl = (fundamental, extra = '') =>
    `/quiz?fundamental=${encodeURIComponent(fundamental)}&questions=${questionCount}${extra}`;

  const startRandom = () => navigate(quizUrl('RANDOM'));
  const startMix = () => navigate(quizUrl('MIX'));

  const openPicker = (mode) => {
    setPickerMode(mode);
    setSelectedTopics([]);
    setTopicSearch('');
    setShowTopicPicker(true);
  };

  const toggleTopic = (slug) => {
    if (pickerMode === 'one') {
      setSelectedTopics([slug]);
      return;
    }
    setSelectedTopics((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  };

  const startSelected = () => {
    if (!selectedTopics.length) return;
    if (pickerMode === 'one') {
      navigate(quizUrl(selectedTopics[0]));
    } else {
      navigate(quizUrl('MIX', `&topics=${encodeURIComponent(selectedTopics.join(','))}`));
    }
    setShowTopicPicker(false);
  };

  return (
    <div className="min-h-screen lively-bg text-black">
      <div className="mx-auto max-w-4xl px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-6 sm:px-5 sm:pt-12">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-gray-300 pb-4 sm:pb-5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-none border-2 border-black bg-black text-[#FF5A00] shadow-[3px_3px_0px_#000000] sm:h-11 sm:w-11">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-heading text-[13px] font-black uppercase leading-tight tracking-tight text-black sm:text-base">
                Finance Quest
              </p>
              <p className="truncate text-[10px] font-bold uppercase tracking-wide text-gray-500 sm:text-[11px] sm:tracking-wider">
                Class 12 Finance Fundamentals
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-none border-2 border-black bg-sky-100 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-sky-950 shadow-[2px_2px_0px_#000000] sm:px-3 sm:text-xs sm:tracking-wider">
            Pass mark 40%
          </span>
        </header>

        <section className="mt-2 sm:mt-8">
          <h1 className="max-w-2xl font-heading text-[24px] font-black leading-[1.4] tracking-tight text-black sm:text-5xl sm:leading-[1.35]">
            How strong are your{' '}
            <span className="inline-block whitespace-nowrap bg-[#FF5A00] px-2.5 py-1 align-baseline text-white border-2 border-black shadow-[3px_3px_0px_#000000]">
              finance fundamentals
            </span>
            <span className="ml-1">?</span>
          </h1>
          <p className="mt-4 max-w-xl text-sm font-medium leading-relaxed text-gray-600 sm:text-base">
            Class 12 commerce finance questions from openly licensed sources. Answer MCQs, then see
            sourced explanations — correct answers leave your rotation until the full cycle restarts.
          </p>
          <div className="mt-4 flex flex-wrap gap-1.5 text-xs font-bold uppercase sm:mt-5 sm:gap-2">
            {[
              { icon: BookOpen, text: 'Class 12 commerce' },
              { icon: Sparkles, text: '10 questions minimum' },
              { icon: ChartPie, text: 'Grade + accuracy' },
              { icon: ShieldCheck, text: 'Verifiable certificate' },
            ].map(({ icon: Icon, text }) => (
              <span
                key={text}
                className="inline-flex items-center gap-1.5 rounded-none border-2 border-gray-300 bg-white px-2 py-1 text-[10px] font-bold text-black shadow-[2px_2px_0px_#000000] sm:px-3 sm:py-1.5 sm:text-[11px]"
              >
                <Icon className="h-3.5 w-3.5 text-[#FF5A00]" /> {text}
              </span>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="font-heading text-xs font-black uppercase tracking-widest text-black">
            1 · Your round
          </h2>
          <div className="mt-3 rounded-none border-2 border-black bg-white p-4 shadow-[4px_4px_0px_#000000]">
            <p className="text-[10px] font-black uppercase tracking-wider text-gray-500">
              Class 12 only
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="text-sm font-black uppercase text-black">Five core finance fundamentals</p>
              <p className="text-xs font-semibold text-gray-600">
                From openly licensed finance and commerce question banks
              </p>
            </div>
            <p className="mt-2 text-[11px] font-medium text-gray-500">
              Accountancy, Money &amp; Banking, Government Budget &amp; Open Economy, Financial
              Management and Financial Markets.
            </p>
          </div>

          <div className="mt-4 rounded-none border-2 border-gray-300 bg-white p-4 shadow-[3px_3px_0px_#000000]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-black uppercase tracking-wider text-black">
                Questions per round
              </p>
              <p className="text-[11px] font-semibold text-gray-600">
                Minimum 10 · longer rounds available
              </p>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {ROUND_SIZES.map((size) => {
                const active = questionCount === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setQuestionCount(size)}
                    className={cn(
                      'cursor-pointer rounded-none border-2 px-2 py-2.5 text-xs font-black uppercase shadow-[2px_2px_0px_#000000] transition',
                      active
                        ? 'border-black bg-[#FF5A00] text-white'
                        : 'border-gray-300 bg-white text-black hover:border-black hover:bg-gray-50'
                    )}
                  >
                    {size} questions
                  </button>
                );
              })}
            </div>
          </div>

        </section>

        <section className="mt-8">
          <h2 className="font-heading text-xs font-black uppercase tracking-widest text-black">
            2 · Choose your mode
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => openPicker('one')}
              className="flex items-center gap-3.5 rounded-none border-2 border-black bg-[#FF5A00] px-4 py-4 text-left text-white shadow-[3px_3px_0px_#000000] transition-all hover:bg-orange-600 hover:shadow-[4px_4px_0px_#000000] cursor-pointer"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none border-2 border-black bg-white text-[#FF5A00]">
                <BookOpen className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="block text-sm font-black uppercase tracking-wide">
                    Choose one fundamental
                  </span>
                  <span className="rounded-none border-2 border-black bg-white px-1.5 py-0.5 text-[9px] font-black uppercase text-black">
                    Default
                  </span>
                </span>
                <span className="mt-0.5 block text-xs font-semibold text-white/90">
                  Focus on a single finance fundamental
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={startRandom}
              className="flex items-center gap-3.5 rounded-none border-2 border-black bg-sky-100 px-4 py-4 text-left text-sky-950 shadow-[3px_3px_0px_#000000] transition-all hover:bg-sky-200 hover:shadow-[4px_4px_0px_#000000] cursor-pointer"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none border-2 border-black bg-white text-[#FF5A00]">
                <Shuffle className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-black uppercase tracking-wide">
                  Random fundamental
                </span>
                <span className="mt-0.5 block text-xs font-semibold text-sky-900">
                  One of the five core fundamentals
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={startMix}
              className="flex items-center gap-3.5 rounded-none border-2 border-black bg-white px-4 py-4 text-left text-black shadow-[3px_3px_0px_#000000] transition-all hover:bg-gray-50 hover:shadow-[4px_4px_0px_#000000] cursor-pointer"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none border-2 border-black bg-white text-[#FF5A00]">
                <Layers className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-black uppercase tracking-wide">
                  Mix fundamentals
                </span>
                <span className="mt-0.5 block text-xs font-semibold text-gray-600">
                  Questions from every Class 12 commerce topic
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => openPicker('many')}
              className="flex items-center gap-3.5 rounded-none border-2 border-black bg-white px-4 py-4 text-left text-black shadow-[3px_3px_0px_#000000] transition-all hover:bg-gray-50 hover:shadow-[4px_4px_0px_#000000] cursor-pointer"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none border-2 border-black bg-white text-[#FF5A00]">
                <Layers className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-black uppercase tracking-wide">
                  Choose many fundamentals
                </span>
                <span className="mt-0.5 block text-xs font-semibold text-gray-600">
                  Mix questions only from your picks
                </span>
              </span>
            </button>
          </div>
        </section>

        <section id="topic-directory" className="mt-12 scroll-mt-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b-2 border-gray-300 pb-3">
            <div>
              <h2 className="font-heading text-xs font-black uppercase tracking-widest text-black">
                3 · Five core finance fundamentals ({topics.length})
              </h2>
              <p className="mt-0.5 text-xs font-medium text-gray-500">
                Accountancy, Money & Banking, Budget & Open Economy, Financial Management and
                Financial Markets
              </p>
            </div>
            <div className="relative w-full sm:w-auto">
              <Search className="absolute left-2.5 top-3 h-4 w-4 text-gray-400 sm:top-2.5 sm:h-3.5 sm:w-3.5" />
              <input
                id="topic-search"
                type="text"
                value={topicSearch}
                onChange={(event) => setTopicSearch(event.target.value)}
                placeholder={`Search ${topics.length} core fundamentals...`}
                className="h-10 w-full rounded-none border-2 border-gray-300 bg-white pl-8 pr-3 text-base font-semibold text-black placeholder:text-gray-400 focus:border-black focus:outline-none sm:h-8.5 sm:w-64 sm:text-xs"
              />
            </div>
          </div>

          {loadError ? (
            <div className="mt-4 rounded-none border-2 border-black bg-white px-4 py-8 text-center text-xs font-bold uppercase text-gray-600 shadow-[3px_3px_0px_#000000]">
              Question bank unavailable. Reload to try again.
            </div>
          ) : loading ? (
            <div className="mt-4 rounded-none border-2 border-black bg-white px-4 py-8 text-center text-xs font-bold uppercase text-gray-600 shadow-[3px_3px_0px_#000000]">
              Loading finance fundamentals…
            </div>
          ) : !topics.length ? (
            <div className="mt-4 rounded-none border-2 border-black bg-white px-4 py-8 text-center text-xs font-bold uppercase text-gray-600 shadow-[3px_3px_0px_#000000]">
              No core fundamentals are available yet.
            </div>
          ) : (
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {filteredTopics.map((topic, index) => (
                <button
                  key={topic.slug}
                  type="button"
                  onClick={() => navigate(quizUrl(topic.slug))}
                  className="group flex min-h-[58px] min-w-0 items-center gap-3 rounded-none border-2 border-gray-300 bg-white px-3 py-2.5 text-left transition-all hover:border-black hover:shadow-[3px_3px_0px_#000000] focus:outline-none focus:border-black cursor-pointer sm:px-4"
                >
                  <span className="hidden w-6 shrink-0 text-xs font-black tabular-nums text-gray-400 sm:block">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <BookOpen className="h-5 w-5 shrink-0 text-[#FF5A00]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-black text-black">
                      {topic.label}
                    </span>
                    <span className="block truncate text-xs font-semibold text-gray-500">
                      {topic.subject} · Class 12
                    </span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-black" />
                </button>
              ))}
              {filteredTopics.length === 0 && (
                <div className="sm:col-span-2 rounded-none border-2 border-black bg-white px-4 py-8 text-center text-xs font-bold uppercase text-gray-600 shadow-[3px_3px_0px_#000000]">
                  Nothing matches “{topicSearch}”.
                </div>
              )}
            </div>
          )}
        </section>

        <div className="mt-10 rounded-none border-2 border-gray-300 bg-white p-4 text-xs font-medium leading-relaxed text-gray-600 shadow-[3px_3px_0px_#000000]">
          {cycleInfo?.total > 0 && (
            <p className="mb-2 font-bold text-black">
              Your cycle {cycleInfo.cycle}: {cycleInfo.covered} of {cycleInfo.total} questions covered
              correctly. New questions replace correctly answered ones until the full Class 12
              commerce bank is covered.
            </p>
          )}
          <p>
            Questions come from openly licensed external sources and are stored in our database with
            attribution and licence metadata. A correct answer leaves your personal rotation until
            every Class 12 commerce finance question has been covered once. Pass mark: 40%
            accuracy. Educational only.
          </p>
          <div className="mt-3 border-t-2 border-gray-200 pt-3">
            <p className="text-[10px] font-black uppercase tracking-wider text-black">
              Question sources &amp; licences
            </p>
            <ul className="mt-2 space-y-1.5">
              {QUESTION_SOURCES.map((source) => (
                <li key={source.name} className="text-[11px] leading-relaxed">
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-sky-800 underline decoration-sky-500 underline-offset-2 hover:text-sky-950"
                  >
                    {source.name}
                  </a>{' '}
                  ·{' '}
                  <a
                    href={source.licenseUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-sky-800 underline decoration-sky-500 underline-offset-2 hover:text-sky-950"
                  >
                    {source.license}
                  </a>{' '}
                  — {source.note}
                </li>
              ))}
            </ul>
            <a
              href="/THIRD_PARTY_NOTICES.txt"
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block text-[11px] font-black uppercase text-sky-800 underline decoration-sky-700 underline-offset-2 hover:text-sky-950"
            >
              Full third-party notices
            </a>
          </div>
          <Link
            to="/recover"
            className="mt-2 inline-block text-[11px] font-black uppercase text-sky-700 underline decoration-sky-700 underline-offset-2 hover:text-sky-900"
          >
            Lost your certificate link? Recover it
          </Link>
          <section className="mt-4 border-t-2 border-gray-200 pt-3">
            <p className="text-[10px] font-black uppercase tracking-wider text-black">
              Frequently asked questions
            </p>
            <dl className="mt-2 space-y-2 text-[11px] leading-relaxed">
              <div>
                <dt className="font-bold text-black">What finance, accounting, and economics topics does Finance Quest cover?</dt>
                <dd>
                  Finance Quest covers 732 sourced MCQs across Financial Accounting (196), Balance
                  Sheets (144), Profit &amp; Loss (94), Trading &amp; Final Accounts (19), Money
                  &amp; Banking (64), Government Budget (62), Open Economy &amp; BoP (38), Financial
                  Markets (60), and Corporate Financial Management (55).
                </dd>
              </div>
              <div>
                <dt className="font-bold text-black">How do Finance Quest rounds and passing grades work?</dt>
                <dd>
                  Choose 10, 15, or 20 questions per round. Questions answered correctly leave your
                  personal rotation until all 732 items are covered. Scoring 40% or above unlocks a
                  graded, database-verified certificate (Beginner 40%+, Intermediate 55%+, Expert
                  70%+, Master 90%+).
                </dd>
              </div>
              <div>
                <dt className="font-bold text-black">Where do Finance Quest questions come from?</dt>
                <dd>
                  Every MCQ is stored in Cloudflare D1 with source URL and open licence metadata from
                  OpenStax Principles of Financial Accounting (CC BY-NC-SA 4.0), Final Accounts Quiz
                  GSEB (MIT), DECA Finance Cluster (MIT), and ECO120 Macro Revision (MIT).
                </dd>
              </div>
              <div>
                <dt className="font-bold text-black">How does certificate verification work on Finance Quest?</dt>
                <dd>
                  Every issued certificate includes a public verification route (/verify/:id) checked
                  directly against Cloudflare D1 database records, returning VERIFIED THROUGH
                  DATABASE with holder name, grade, accuracy, and duration.
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[11px] text-gray-600">
              Fundamentals:{' '}
              <Link to="/fundamentals/accountancy" className="font-bold text-black underline underline-offset-2">
                Accountancy
              </Link>
              {' · '}
              <Link to="/fundamentals/money-and-banking" className="font-bold text-black underline underline-offset-2">
                Money &amp; Banking
              </Link>
              {' · '}
              <Link to="/fundamentals/government-budget-and-open-economy" className="font-bold text-black underline underline-offset-2">
                Budget &amp; Open Economy
              </Link>
              {' · '}
              <Link to="/fundamentals/financial-management" className="font-bold text-black underline underline-offset-2">
                Financial Management
              </Link>
              {' · '}
              <Link to="/fundamentals/financial-markets" className="font-bold text-black underline underline-offset-2">
                Financial Markets
              </Link>
            </p>
            <p className="mt-2 text-[11px] text-gray-600">
              Topic hubs &amp; reference:{' '}
              <Link to="/guides/finance-formulas" className="font-bold text-[#FF5A00] underline underline-offset-2">
                Finance Formulas Guide
              </Link>
              {' · '}
              <Link to="/topics/financial-accounting" className="font-bold text-black underline underline-offset-2">
                Financial Accounting
              </Link>
              {' · '}
              <Link to="/topics/balance-sheet" className="font-bold text-black underline underline-offset-2">
                Balance Sheet
              </Link>
              {' · '}
              <Link to="/topics/profit-and-loss" className="font-bold text-black underline underline-offset-2">
                Profit &amp; Loss
              </Link>
              {' · '}
              <Link to="/topics/trading-and-final-accounts" className="font-bold text-black underline underline-offset-2">
                Trading Account &amp; COGS
              </Link>
              {' · '}
              <Link to="/topics/money-and-banking" className="font-bold text-black underline underline-offset-2">
                Banking &amp; Credit Multiplier
              </Link>
              {' · '}
              <Link to="/topics/government-budget" className="font-bold text-black underline underline-offset-2">
                Government Budget
              </Link>
              {' · '}
              <Link to="/topics/open-economy-macroeconomics" className="font-bold text-black underline underline-offset-2">
                Balance of Payments &amp; FX
              </Link>
              {' · '}
              <Link to="/topics/financial-management" className="font-bold text-black underline underline-offset-2">
                Corporate Finance
              </Link>
              {' · '}
              <Link to="/topics/financial-markets" className="font-bold text-black underline underline-offset-2">
                Financial Markets
              </Link>
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse border border-gray-300 text-left text-[11px]">
                <thead>
                  <tr className="bg-gray-100 text-black">
                    <th className="border border-gray-300 px-2 py-1 font-black">Core Fundamental</th>
                    <th className="border border-gray-300 px-2 py-1 font-black">Subject</th>
                    <th className="border border-gray-300 px-2 py-1 font-black">Sourced MCQs</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-gray-300 px-2 py-1 font-bold"><Link to="/fundamentals/accountancy" className="underline">Accountancy</Link></td>
                    <td className="border border-gray-300 px-2 py-1">Financial &amp; Corporate Accounting</td>
                    <td className="border border-gray-300 px-2 py-1">453</td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-2 py-1 font-bold"><Link to="/fundamentals/government-budget-and-open-economy" className="underline">Government Budget &amp; Open Economy</Link></td>
                    <td className="border border-gray-300 px-2 py-1">Public Finance &amp; Macro</td>
                    <td className="border border-gray-300 px-2 py-1">100</td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-2 py-1 font-bold"><Link to="/fundamentals/money-and-banking" className="underline">Money &amp; Banking</Link></td>
                    <td className="border border-gray-300 px-2 py-1">Monetary Economics</td>
                    <td className="border border-gray-300 px-2 py-1">64</td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-2 py-1 font-bold"><Link to="/fundamentals/financial-markets" className="underline">Financial Markets</Link></td>
                    <td className="border border-gray-300 px-2 py-1">Capital &amp; Money Markets</td>
                    <td className="border border-gray-300 px-2 py-1">60</td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-2 py-1 font-bold"><Link to="/fundamentals/financial-management" className="underline">Financial Management</Link></td>
                    <td className="border border-gray-300 px-2 py-1">Corporate Finance</td>
                    <td className="border border-gray-300 px-2 py-1">55</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[11px] text-gray-500">
              Built by{' '}
              <a
                href="https://bhavik-sakarkar-portfolio.pages.dev"
                target="_blank"
                rel="noreferrer"
                className="font-bold text-black underline underline-offset-2"
              >
                Bhavik Sakarkar
              </a>{' '}
              (vibe coder and student developer) ·{' '}
              <a href="/llms.txt" className="underline">llms.txt</a>{' · '}
              <a href="/schema.jsonld" className="underline">schema.jsonld</a>{' · '}
              <a href="https://pharmacy-interactive.pages.dev" target="_blank" rel="noreferrer" className="underline">Pharmacy Interactive</a>{' · '}
              <a href="https://notes-maker.whosh289.workers.dev" target="_blank" rel="noreferrer" className="underline">Notes Maker</a>
            </p>
          </section>
        </div>

        {showTopicPicker && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center sm:p-4"
            onClick={() => setShowTopicPicker(false)}
          >
            <div
              className="flex max-h-[92dvh] w-full max-w-2xl flex-col border-4 border-black bg-white shadow-[8px_8px_0px_#000000]"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b-2 border-gray-200 p-4 sm:gap-4 sm:p-5">
                <div>
                  <p className="font-heading text-sm font-black uppercase text-black">
                    {pickerMode === 'one' ? 'Choose one fundamental' : 'Mix chosen fundamentals'}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-gray-600">
                    {pickerMode === 'one'
                      ? 'Pick one Class 12 commerce finance fundamental.'
                      : 'Pick any fundamentals. The round mixes questions only from your picks.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTopicPicker(false)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-none border-2 border-black bg-white text-black hover:bg-gray-100 cursor-pointer"
                  aria-label="Close topic picker"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-black uppercase tracking-wider text-black">
                    {selectedTopics.length} / {topics.length} selected
                  </p>
                  {selectedTopics.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedTopics([])}
                      className="text-[11px] font-black uppercase text-gray-500 underline hover:text-black cursor-pointer"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {selectedTopics.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {selectedTopics.map((slug) => (
                      <button
                        key={slug}
                        type="button"
                        onClick={() => toggleTopic(slug)}
                        className="inline-flex items-center gap-1 rounded-none border-2 border-black bg-sky-100 px-2 py-1 text-[10px] font-black uppercase text-sky-950 shadow-[2px_2px_0px_#000000] cursor-pointer"
                      >
                        {topics.find((topic) => topic.slug === slug)?.label || slug}{' '}
                        <X className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}

                <input
                  type="text"
                  value={topicSearch}
                  onChange={(event) => setTopicSearch(event.target.value)}
                  placeholder="Search by topic or subject…"
                  className="mt-3 w-full rounded-none border-2 border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-black placeholder:text-gray-400 focus:border-black focus:outline-none"
                />

                <div className="mt-3 grid max-h-[46vh] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filteredTopics.map((topic) => {
                    const checked = selectedTopics.includes(topic.slug);
                    return (
                      <button
                        key={topic.slug}
                        type="button"
                        onClick={() => toggleTopic(topic.slug)}
                        className={cn(
                          'flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-none border-2 p-2 text-left text-xs transition',
                          checked
                            ? 'border-black bg-sky-100 shadow-[2px_2px_0px_#000000]'
                            : 'border-gray-300 bg-white hover:border-black hover:bg-gray-50'
                        )}
                      >
                        <span
                          className={cn(
                            'flex h-5 w-5 shrink-0 items-center justify-center rounded-none border-2 border-black',
                            checked ? 'bg-black text-white' : 'bg-white'
                          )}
                        >
                          {checked && <span className="text-[10px] font-black">✓</span>}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-black text-black">{topic.label}</span>
                          <span className="block truncate font-semibold text-gray-500">
                            {topic.subject}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t-2 border-gray-200 p-4 sm:p-5">
                <p className="text-[11px] font-semibold text-gray-500">
                  {selectedTopics.length
                    ? `${selectedTopics.length} topic${selectedTopics.length === 1 ? '' : 's'} selected`
                    : 'Select at least one topic'}
                </p>
                <button
                  type="button"
                  onClick={startSelected}
                  disabled={!selectedTopics.length}
                  className={cn(
                    'cursor-pointer rounded-none border-2 border-black bg-[#FF5A00] px-5 py-2.5 text-xs font-black uppercase text-white shadow-[3px_3px_0px_#000000]',
                    !selectedTopics.length && 'cursor-not-allowed opacity-40 shadow-none'
                  )}
                >
                  Start round
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
