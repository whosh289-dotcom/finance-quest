import React, { useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import HomePage from './pages/HomePage';
import QuizPage from './pages/QuizPage';
import ResultsPage from './pages/ResultsPage';
import FundamentalPage from './pages/FundamentalPage';
import { findFundamentalMeta } from './lib/fundamentals';
// These three pull in the canvas/PDF certificate stack (about 380 kB), so
// they are fetched only when the route is actually opened.
const CertificatePage = lazy(() => import('./pages/CertificatePage'));
const VerifyPage = lazy(() => import('./pages/VerifyPage'));
const RecoverPage = lazy(() => import('./pages/RecoverPage'));
import BrandBackdrop from './components/BrandBackdrop';
import { applyRouteSeo, breadcrumbSchema, SITE_NAME } from './lib/seo';
import { ROUND_SIZES } from './lib/grades';

const HOME_TITLE = `${SITE_NAME} — Class 12 Commerce Finance Quiz`;
const HOME_DESCRIPTION =
  'Free Class 12 commerce finance quiz on five fundamentals. Openly licensed questions come from a sourced database, and correct answers leave your rotation until the full bank is covered. 10-question minimum, 40% pass mark.';

function RouteMetadata() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (pathname === '/quiz') {
      const params = new URLSearchParams(search);
      const fundamental = (params.get('fundamental') || 'MIX').toUpperCase();
      const lengths = ROUND_SIZES.join(', ');
      const topicLabel =
        fundamental === 'MIX'
          ? 'Mixed fundamentals'
          : fundamental === 'RANDOM'
            ? 'Random fundamental'
            : fundamental.replace(/-/g, ' ');

      applyRouteSeo({
        path: '/quiz',
        title: `${topicLabel} · Class 12 Commerce | ${SITE_NAME}`,
        description: `A ${lengths}-question Class 12 commerce finance round across five fundamentals. Openly licensed questions come from a sourced database and correct answers leave your rotation until the full bank is covered. Pass mark 40%.`,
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
          title: `${meta.label} — Class 12 Commerce Quiz | ${SITE_NAME}`,
          description: meta.summary,
          jsonLd: breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: meta.label, path: `/fundamentals/${meta.slug}` },
          ]),
        });
        return;
      }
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
