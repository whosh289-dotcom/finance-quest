import React, { useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import HomePage from './pages/HomePage';
import QuizPage from './pages/QuizPage';
import ResultsPage from './pages/ResultsPage';
import FundamentalPage from './pages/FundamentalPage';
import TopicPage from './pages/TopicPage';
import FormulasPage from './pages/FormulasPage';
import { findFundamentalMeta } from './lib/fundamentals';
import { findFinanceTopicMeta, FINANCE_FORMULAS } from './lib/topics_catalog';
// These three pull in the canvas/PDF certificate stack (about 380 kB), so
// they are fetched only when the route is actually opened.
const CertificatePage = lazy(() => import('./pages/CertificatePage'));
const VerifyPage = lazy(() => import('./pages/VerifyPage'));
const RecoverPage = lazy(() => import('./pages/RecoverPage'));
import BrandBackdrop from './components/BrandBackdrop';
import { applyRouteSeo, breadcrumbSchema, SITE_NAME, SITE_URL } from './lib/seo';
import { ROUND_SIZES } from './lib/grades';

const HOME_TITLE = `${SITE_NAME} — Interactive Finance, Accounting & Economics Quiz`;
const HOME_DESCRIPTION =
  'Free interactive finance quiz with 732 sourced MCQs across Financial Accounting, Balance Sheets, Profit & Loss, Money & Banking, Government Budget, Corporate Finance & Financial Markets. 40% pass certificate.';

function RouteMetadata() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (pathname === '/quiz') {
      const params = new URLSearchParams(search);
      const fundamental = (params.get('fundamental') || 'MIX').toUpperCase();
      const lengths = ROUND_SIZES.join(', ');
      const topicLabel =
        fundamental === 'MIX'
          ? 'Mixed Finance Fundamentals'
          : fundamental === 'RANDOM'
            ? 'Random Finance Fundamental'
            : fundamental.replace(/-/g, ' ');

      applyRouteSeo({
        path: '/quiz',
        title: `${topicLabel} · Interactive Finance Quiz | ${SITE_NAME}`,
        description: `Play a ${lengths}-question interactive finance, accounting & markets MCQ quiz across 732 openly licensed questions. Pass mark 40%.`,
        jsonLd: breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Quiz', path: '/quiz' },
        ]),
      });
      return;
    }

    if (pathname === '/results') {
      applyRouteSeo({
        path: '/results',
        title: `Your Quiz Results | ${SITE_NAME}`,
        description:
          'Your round summary: grade, accuracy, sourced explanations for each question you missed, and whether you cleared the 40% pass mark.',
        robots: 'noindex, follow',
      });
      return;
    }

    if (pathname.startsWith('/certificate/')) {
      applyRouteSeo({
        path: pathname,
        title: `Your Certificate | ${SITE_NAME}`,
        description: 'Your Finance Quest certificate, issued from the database.',
        robots: 'noindex, nofollow',
      });
      return;
    }

    if (pathname.startsWith('/verify/')) {
      applyRouteSeo({
        path: pathname,
        title: `Verify a Certificate | ${SITE_NAME}`,
        description: 'Database-only certificate verification for a Finance Quest result.',
        robots: 'noindex, nofollow',
      });
      return;
    }

    if (pathname === '/recover') {
      applyRouteSeo({
        path: '/recover',
        title: `Recover a Certificate | ${SITE_NAME}`,
        description: 'Use your name and one-time recovery code to find a lost certificate link.',
        robots: 'noindex, follow',
      });
      return;
    }

    if (pathname.startsWith('/fundamentals/')) {
      const slug = pathname.slice('/fundamentals/'.length).replace(/\/+$/, '');
      const meta = findFundamentalMeta(slug);
      if (meta) {
        applyRouteSeo({
          path: `/fundamentals/${meta.slug}`,
          title: `${meta.label} — Interactive Finance Quiz | ${SITE_NAME}`,
          description: meta.summary,
          jsonLd: breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: meta.label, path: `/fundamentals/${meta.slug}` },
          ]),
        });
        return;
      }
    }

    if (pathname.startsWith('/topics/')) {
      const slug = pathname.slice('/topics/'.length).replace(/\/+$/, '');
      const meta = findFinanceTopicMeta(slug);
      if (meta) {
        const pageUrl = `${SITE_URL}/topics/${meta.slug}`;
        applyRouteSeo({
          path: `/topics/${meta.slug}`,
          title: `${meta.label} — Interactive Finance Quiz | ${SITE_NAME}`,
          description: meta.summary,
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Quiz',
                '@id': `${pageUrl}#quiz`,
                name: `${meta.label} — Finance Quest`,
                url: pageUrl,
                description: meta.summary,
                about: meta.subject,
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
                '@type': 'FAQPage',
                mainEntity: meta.faqs.map((faq) => ({
                  '@type': 'Question',
                  name: faq.q,
                  acceptedAnswer: { '@type': 'Answer', text: faq.a },
                })),
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Finance Quest', item: `${SITE_URL}/` },
                  { '@type': 'ListItem', position: 2, name: meta.label, item: pageUrl },
                ],
              },
            ],
          },
        });
        return;
      }
    }

    if (pathname === '/guides/finance-formulas') {
      applyRouteSeo({
        path: '/guides/finance-formulas',
        title: `Finance, Accounting & Macroeconomics Formulas | ${SITE_NAME}`,
        description: `Reference guide to ${FINANCE_FORMULAS.length} core equations across financial accounting, working capital, current ratio, money multiplier, fiscal deficit, and corporate finance.`,
        jsonLd: breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Finance Formulas Guide', path: '/guides/finance-formulas' },
        ]),
      });
      return;
    }

    applyRouteSeo({ path: '/', title: HOME_TITLE, description: HOME_DESCRIPTION });
  }, [pathname, search]);

  return null;
}

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <LoaderCircle className="h-6 w-6 animate-spin text-black" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <BrandBackdrop />
      <RouteMetadata />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/quiz" element={<QuizPage />} />
          <Route path="/fundamentals/:slug" element={<FundamentalPage />} />
          <Route path="/topics/:slug" element={<TopicPage />} />
          <Route path="/guides/finance-formulas" element={<FormulasPage />} />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/certificate/:certId" element={<CertificatePage />} />
          <Route path="/verify/:certId" element={<VerifyPage />} />
          <Route path="/recover" element={<RecoverPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
