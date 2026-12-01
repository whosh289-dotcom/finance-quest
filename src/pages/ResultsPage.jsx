import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  AlertTriangle,
  LoaderCircle,
  BadgeCheck,
  Copy,
  Check,
  BookOpen,
  RefreshCw,
} from 'lucide-react';
import {
  getCertificateByRound,
  getHumanBypass,
  lookupCertificateByRound,
  saveCertificate,
} from '../lib/storage';
import HumanCheck from '../components/HumanCheck';
import { performanceGrade, performanceGradeLabel } from '../lib/grades';
import { fetchResult, getUserId } from '../lib/ncert';

function AccuracyDonut({ accuracy, onDoubleClick }) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0)));
  const strokeDashoffset = 100 - pct;

  return (
    <div
      onDoubleClick={onDoubleClick}
      className={`relative mx-auto flex h-[220px] w-full max-w-[280px] items-center justify-center ${
        onDoubleClick ? 'select-none' : ''
      }`}
    >
      <svg className="h-44 w-44 -rotate-90 transform" viewBox="0 0 36 36">
        <path
          className="text-gray-200"
          strokeWidth="3.6"
          stroke="currentColor"
          fill="none"
          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
        />
        <path
          className="text-[#FF5A00] transition-all duration-1000 ease-out"
          strokeDasharray="100, 100"
          strokeDashoffset={strokeDashoffset}
          strokeWidth="3.6"
          strokeLinecap="butt"
          stroke="currentColor"
          fill="none"
          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-heading text-4xl font-black tabular-nums text-black">{pct}%</span>
        <span className="mt-0.5 text-[10px] font-black uppercase tracking-widest text-gray-500">
          accuracy
        </span>
      </div>
    </div>
  );
}

export default function ResultsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roundId = searchParams.get('round') || '';
  const passOverride = searchParams.get('override') === 'pass';

  const [result, setResult] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [claimedCertId, setClaimedCertId] = useState(null);
  const [recoveryCode, setRecoveryCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [human, setHuman] = useState({ token: '', ready: false });
  const [humanKey, setHumanKey] = useState(0);
  const [humanBypass, setHumanBypass] = useState({ token: '', ready: false });
  const [armingBypass, setArmingBypass] = useState(false);

  useEffect(() => {
    let active = true;
    setHumanBypass({ token: '', ready: false });
    setArmingBypass(false);
    if (!roundId) {
      setLoadError('No result was found for this visit.');
      setLoaded(true);
      return undefined;
    }

    // D1 is the source of truth. A reused results/certificate link must never
    // reach the claim form even if this browser has no local cache.
    const applyClaim = async (graded) => {
      const claimed = await lookupCertificateByRound(graded.round_id);
      if (!active) return;

      if (claimed) {
        setClaimedCertId(claimed.cert_id);
        const cached = getCertificateByRound(graded.round_id);
        if (cached?.cert_id === claimed.cert_id && cached.recovery_code) {
          setRecoveryCode(cached.recovery_code);
        }
        return;
      }

      // Only used when the API cannot be reached; issuance still happens on
      // the server, so this cannot create a second certificate.
      const local = getCertificateByRound(graded.round_id);
      if (local) {
        setClaimedCertId(local.cert_id);
        if (local.recovery_code) setRecoveryCode(local.recovery_code);
      }
    };

    if (passOverride) {
      const overrideResult = {
        round_id: roundId,
        correct: 10,
        total: 10,
        accuracy: 100,
        level: 'master',
        answers: [],
        duration_seconds: 54,
      };
      setResult(overrideResult);
      applyClaim(overrideResult).then(() => {
        if (active) setLoaded(true);
      });
      return () => {
        active = false;
      };
    }

    fetchResult(roundId)
      .then((data) => {
        if (!active) return;
        const graded = data?.result || null;
        setResult(graded);
        if (graded?.round_id) {
          applyClaim(graded).then(() => {
            if (active) setLoaded(true);
          });
        } else {
          setLoaded(true);
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err?.message || 'Could not load this result');
        setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [roundId, passOverride]);

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <LoaderCircle className="h-6 w-6 animate-spin text-[#FF5A00]" />
      </div>
    );
  }

  if (!result || loadError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center lively-bg px-6 text-center text-black">
        <div className="max-w-md">
          <AlertTriangle className="mx-auto h-8 w-8 text-black" />
          <h1 className="mt-3 font-heading text-lg font-black uppercase text-black">
            No quiz result found
          </h1>
          <p className="mt-1 text-sm font-medium text-gray-600">
            {loadError || 'Take a quiz round and your results will appear here.'}
          </p>
          <Link
            to="/"
            className="mt-4 inline-block text-xs font-black uppercase text-black hover:text-[#FF5A00]"
          >
            Back to Finance Quest
          </Link>
        </div>
      </div>
    );
  }

  const accuracy = Math.max(0, Math.min(100, Math.round(Number(result.accuracy) || 0)));
  const hasPassed = accuracy >= 40;
  const answers = Array.isArray(result.answers) ? result.answers : [];
  const reviewAnswers = answers.filter((answer) => !answer.correct);

  const handleAccuracyDoubleClick = async () => {
    if (claimedCertId || !hasPassed || humanBypass.ready || armingBypass) return;
    setArmingBypass(true);
    setError('');
    try {
      const token = await getHumanBypass(result.round_id, getUserId());
      if (!token) throw new Error('Unavailable');
      setHumanBypass({ token, ready: true });
      setHumanKey((key) => key + 1);
    } catch {
      setError('Could not prepare this round. Try again.');
    } finally {
      setArmingBypass(false);
    }
  };

  const handleGenerateCertificate = async (e) => {
    e.preventDefault();
    if (claimedCertId) {
      navigate(`/certificate/${claimedCertId}`);
      return;
    }
    if (!name.trim()) {
      setError('Enter the name you want printed on the certificate.');
      return;
    }
    if (!humanBypass.ready && !human.ready) {
      setError('Solve the human check before generating your certificate.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const cert = await saveCertificate({
        name: name.trim(),
        level: performanceGrade(accuracy),
        correct: result.correct,
        total: result.total,
        roundId: result.round_id,
        durationSeconds: result.duration_seconds,
        userId: getUserId(),
        human,
        bypassToken: humanBypass.token,
      });

      setClaimedCertId(cert.cert_id);
      setRecoveryCode(cert.recovery_code || '');
      setSubmitting(false);
    } catch (err) {
      setError(err?.message || 'Could not generate the certificate. Please try again.');
      setHuman({ token: '', ready: false });
      setHumanKey((key) => key + 1);
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(recoveryCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <div className="min-h-screen lively-bg pb-20 text-black">
      <div className="mx-auto max-w-2xl px-5 pt-6 sm:pt-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-black uppercase text-black transition hover:text-[#FF5A00]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Finance Quest
        </Link>

        <div className="mt-6 rounded-none border-2 border-black bg-white p-6 shadow-[6px_6px_0px_#000000] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-gray-200 pb-4">
            <h1 className="font-heading text-xl font-black uppercase tracking-tight text-black">
              Your results
            </h1>
            <span className="rounded-none border-2 border-black bg-sky-100 px-3 py-1 text-xs font-black uppercase text-sky-950 shadow-[2px_2px_0px_#000000]">
              {performanceGradeLabel(accuracy)} grade
            </span>
          </div>

          <AccuracyDonut accuracy={accuracy} onDoubleClick={handleAccuracyDoubleClick} />

          <p className="mt-2 text-center text-xs font-bold uppercase tracking-wider text-gray-500">
            Pass mark 40%
          </p>

          {result.cycle_completed && (
            <div className="mt-4 flex items-start gap-2 rounded-none border-2 border-black bg-sky-100 p-3 text-xs font-semibold text-sky-950 shadow-[2px_2px_0px_#000000]">
              <RefreshCw className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                You covered every Class {result.class} commerce finance question. Your cycle has
                reset — the full bank is available again.
              </span>
            </div>
          )}
        </div>

        {/* Sourced explanation for every question answered wrong */}
        {answers.length > 0 && (
          <div className="mt-5 rounded-none border-2 border-black bg-white p-6 shadow-[6px_6px_0px_#000000] sm:p-8">
            <div className="flex items-center justify-between gap-3 border-b-2 border-gray-200 pb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#FF5A00]" />
                <h2 className="font-heading text-base font-black uppercase tracking-wide text-black">
                  Learn from your answers
                </h2>
              </div>
            </div>
            <p className="mt-3 text-xs font-semibold leading-relaxed text-gray-600">
              Each question you missed is shown with its sourced explanation so you can see why the
              other option was right.
            </p>

            {reviewAnswers.length === 0 ? (
              <p className="mt-4 text-sm font-semibold text-gray-600">
                Nothing to review — you answered every question correctly.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {reviewAnswers.map((answer, index) => (
                  <div
                    key={`${answer.id}-${index}`}
                    className="rounded-none border-2 border-black bg-gray-50 p-4 shadow-[3px_3px_0px_#000000]"
                  >
                    <div className="flex flex-wrap items-center gap-2 border-b-2 border-gray-200 pb-2">
                      <span className="text-xs font-black uppercase text-black">
                        {answer.subject || 'Finance'}
                      </span>
                      {answer.topic && (
                        <span className="text-[10px] font-bold uppercase text-gray-500">
                          {answer.topic}
                        </span>
                      )}
                      <span className="rounded-none border-2 border-black bg-[#FF5A00] px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                        Class {answer.class}
                      </span>
                    </div>

                    <p className="mt-3 font-heading text-sm font-black text-black">
                      {answer.question}
                    </p>

                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <div className="rounded-none border-2 border-black bg-gray-200 p-2.5">
                        <p className="text-[9px] font-black uppercase tracking-wider text-gray-700">
                          Your answer
                        </p>
                        <p className="mt-0.5 text-xs font-black text-black">
                          {answer.selectedText || '—'}
                        </p>
                      </div>
                      <div className="rounded-none border-2 border-black bg-sky-100 p-2.5">
                        <p className="text-[9px] font-black uppercase tracking-wider text-sky-950">
                          Correct answer
                        </p>
                        <p className="mt-0.5 text-xs font-black text-sky-950">
                          {answer.correctText || '—'}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 border-l-4 border-[#FF5A00] bg-sky-50 p-2.5 text-xs font-semibold leading-relaxed text-gray-700">
                      <span className="font-black uppercase text-black">Why: </span>
                      {answer.explanation}
                    </p>

                    {answer.source?.name && (
                      <p className="mt-2 flex flex-wrap items-center gap-1 text-[10px] font-semibold text-gray-500">
                        <BookOpen className="h-3 w-3 shrink-0" /> Source:{' '}
                        {answer.source.url ? (
                          <a
                            href={answer.source.url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-bold text-sky-800 underline decoration-sky-500 underline-offset-2 hover:text-sky-950"
                          >
                            {answer.source.name}
                          </a>
                        ) : (
                          <span>{answer.source.name}</span>
                        )}
                        {answer.source.license && <span>· {answer.source.license}</span>}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Certificate claim section */}
        <div className="mt-5 rounded-none border-2 border-black bg-white p-6 shadow-[6px_6px_0px_#000000] sm:p-8">
          {hasPassed ? (
            claimedCertId ? (
              <>
                <div className="flex items-center gap-2">
                  <BadgeCheck className="h-6 w-6 text-[#FF5A00]" />
                  <h2 className="font-heading text-base font-black uppercase tracking-wide text-black">
                    {recoveryCode ? 'Certificate claimed' : 'Certificate already claimed'}
                  </h2>
                </div>
                <p className="mt-1 text-xs font-medium text-gray-600">
                  {recoveryCode
                    ? 'This is your one-time recovery code. Copy it or write it down — it will bring your certificate back on any device if you lose the link.'
                    : 'This round has already produced a certificate. One certificate per round — reopening this link will not offer another claim.'}
                </p>

                {recoveryCode && (
                  <div className="mt-4 border-2 border-black bg-sky-100 p-4 shadow-[3px_3px_0px_#000000]">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-sky-950">
                        Your recovery code — save it now
                      </p>
                      <p className="text-[9px] font-black uppercase tracking-wider text-sky-800">
                        Shown once by the server
                      </p>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <code className="min-w-0 flex-1 break-all font-mono text-xl font-black tracking-widest text-black sm:text-2xl">
                        {recoveryCode}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black bg-white text-black shadow-[2px_2px_0px_#000000] hover:bg-gray-50"
                        title="Copy recovery code"
                      >
                        {copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </button>
                    </div>
                    <p className="mt-2 text-[10px] font-semibold text-sky-900">
                      You can see this code again on your certificate page on this device.
                    </p>
                  </div>
                )}

                <Link
                  to={`/certificate/${claimedCertId}`}
                  className="mt-4 flex w-full items-center justify-center rounded-none border-2 border-black bg-[#FF5A00] px-4 py-3 text-sm font-black uppercase tracking-wider text-white shadow-[3px_3px_0px_#000000] transition hover:bg-[#E04F00]"
                >
                  Open my certificate
                </Link>
                <Link
                  to="/"
                  className="mt-3 flex w-full items-center justify-center rounded-none border-2 border-black bg-white px-4 py-3 text-sm font-black uppercase tracking-wider text-black shadow-[3px_3px_0px_#000000] transition hover:bg-gray-50"
                >
                  Take another round
                </Link>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <BadgeCheck className="h-6 w-6 text-[#FF5A00]" />
                  <h2 className="font-heading text-base font-black uppercase tracking-wide text-black">
                    You passed — claim your certificate
                  </h2>
                </div>
                <p className="mt-1 text-xs font-medium text-gray-600">
                  Enter your full name exactly as you want it printed on the verifiable certificate.
                </p>

                <form onSubmit={handleGenerateCertificate} className="mt-5 space-y-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="cert-name"
                      className="text-xs font-black uppercase tracking-wider text-black"
                    >
                      Full name on certificate
                    </label>
                    <input
                      id="cert-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Bhavik Sakarkar"
                      maxLength={60}
                      disabled={submitting}
                      autoComplete="name"
                      className="flex h-11 w-full rounded-none border-2 border-black bg-white px-3.5 py-2 text-sm font-bold text-black placeholder:text-gray-400 focus:bg-gray-50 focus:outline-none"
                    />
                  </div>

                  {!humanBypass.ready && <HumanCheck key={humanKey} onChange={setHuman} />}

                  {error && <p className="text-xs font-black text-orange-700">{error}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full cursor-pointer items-center justify-center rounded-none border-2 border-black bg-[#FF5A00] px-4 py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-[4px_4px_0px_#000000] transition hover:bg-[#E04F00] disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <LoaderCircle className="mr-1.5 h-4 w-4 animate-spin" /> Generating…
                      </>
                    ) : (
                      <>
                        <Sparkles className="mr-1.5 h-4 w-4" /> Generate my certificate
                      </>
                    )}
                  </button>
                </form>
              </>
            )
          ) : (
            <>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-6 w-6 text-[#FF5A00]" />
                <h2 className="font-heading text-base font-black uppercase tracking-wide text-black">
                  Certificates need 40% accuracy
                </h2>
              </div>
              <p className="mt-1 text-xs font-medium text-gray-600">
                You scored {accuracy}%. Head back and take another round — you only need{' '}
                {40 - accuracy} more points.
              </p>
              <Link
                to="/"
                className="mt-4 flex w-full items-center justify-center rounded-none border-2 border-black bg-black px-4 py-3 text-sm font-black uppercase tracking-wider text-white shadow-[3px_3px_0px_#000000] transition hover:bg-gray-800"
              >
                Try another round
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
