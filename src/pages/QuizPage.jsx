import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  ChevronLeft,
  ArrowRight,
  ChartPie,
  LoaderCircle,
  BookOpen,
  Shuffle,
  Layers,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { fetchRound, getUserId, QUIZ_CLASS, submitAnswers } from '../lib/ncert';
import { normalizeRoundSize } from '../lib/grades';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

function roundLabel(fundamental, topics) {
  const mode = String(fundamental || 'MIX').toUpperCase();
  if (mode === 'RANDOM') return 'Random fundamental';
  if (mode === 'MIX') {
    return topics.length ? `Mix · ${topics.length} fundamentals` : 'Mix fundamentals';
  }
  return mode.replace(/-/g, ' ');
}

function formatTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function QuestionCard({
  question,
  questionNumber,
  roundSize,
  answeredCount,
  elapsedSeconds,
  selected,
  canGoPrev,
  onSelect,
  onPrev,
  onNext,
  nextLabel,
}) {
  const progressPercent = ((questionNumber / roundSize) * 100).toFixed(1);

  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-[9px] font-black uppercase text-gray-600 sm:gap-3 sm:text-xs">
        <span className="min-w-0 whitespace-nowrap rounded-none border-2 border-black bg-white px-1.5 py-1 text-black shadow-[2px_2px_0px_#000000] tracking-tight sm:px-3 sm:tracking-wider">
          Question {questionNumber}/{roundSize}
        </span>
        <span className="shrink-0 whitespace-nowrap rounded-none border-2 border-black bg-sky-100 px-1.5 py-1 text-sky-950 shadow-[2px_2px_0px_#000000] tabular-nums sm:px-3">
          {answeredCount} answered
        </span>
        <span
          title="Time taken on your certificate"
          className="shrink-0 whitespace-nowrap rounded-none border-2 border-black bg-white px-2 py-1 text-black shadow-[2px_2px_0px_#000000] tabular-nums"
        >
          {formatTime(elapsedSeconds)}
        </span>
      </div>

      <div className="mt-3 h-3 overflow-hidden rounded-none border-2 border-black bg-gray-200 shadow-[2px_2px_0px_#000000]">
        <div
          className="h-full rounded-none bg-[#FF5A00] transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="mt-4 rounded-none border-2 border-black bg-white p-3.5 shadow-[5px_5px_0px_#000000] sm:mt-5 sm:p-7 sm:shadow-[6px_6px_0px_#000000]">
        <div className="flex flex-wrap items-center gap-2 border-b-2 border-gray-200 pb-4">
          <span className="rounded-none border-2 border-black bg-[#FF5A00] px-2 py-0.5 text-[10px] font-black uppercase text-white shadow-[1px_1px_0px_#000000]">
            {question.subject || 'Finance'}
          </span>
          <span className="rounded-none border-2 border-black bg-sky-100 px-2 py-0.5 text-[10px] font-bold uppercase text-sky-950 shadow-[1px_1px_0px_#000000]">
            Class {question.class}
          </span>
          {question.topic && (
            <span className="text-[11px] font-bold uppercase tracking-wide text-gray-500">
              {question.topic}
            </span>
          )}
        </div>

        <div className="mt-4">
          <p className="font-heading text-base font-black leading-snug text-black sm:text-lg">
            {question.question}
          </p>
          {question.source?.name && (
            <p className="mt-2 flex flex-wrap items-center gap-1 text-[10px] font-semibold text-gray-500">
              <BookOpen className="h-3 w-3 shrink-0" /> Source:{' '}
              {question.source.url ? (
                <a
                  href={question.source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-sky-800 underline decoration-sky-500 underline-offset-2 hover:text-sky-950"
                >
                  {question.source.name}
                </a>
              ) : (
                <span>{question.source.name}</span>
              )}
              {question.source.license && <span>· {question.source.license}</span>}
            </p>
          )}
        </div>

        <div className="mt-4 space-y-2.5">
          {(question.options || []).map((option, index) => {
            const isChosen = selected === index;
            return (
              <button
                key={`${index}-${option}`}
                type="button"
                onClick={() => onSelect(index)}
                aria-pressed={isChosen}
                className={cn(
                  'flex min-h-[52px] w-full cursor-pointer items-center gap-3 rounded-none border-2 px-3 py-3 text-left text-sm transition-all sm:gap-3.5 sm:px-4 sm:py-3.5',
                  isChosen
                    ? 'border-black bg-sky-100 text-sky-950 shadow-[4px_4px_0px_#000000]'
                    : 'border-gray-300 bg-white hover:border-black hover:bg-gray-50 hover:shadow-[3px_3px_0px_#000000]'
                )}
              >
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-none border-2 border-black bg-black text-xs font-black text-white transition',
                    isChosen && 'shadow-[1px_1px_0px_#000000]'
                  )}
                >
                  {OPTION_LETTERS[index]}
                </span>
                <span className="flex-1 text-[13.5px] font-semibold leading-snug text-black">
                  {option}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 space-y-3 pt-2">
          <div className="flex items-center gap-2 rounded-none border-2 border-black bg-gray-100 p-3 text-xs font-bold text-gray-700 shadow-[2px_2px_0px_#000000]">
            <span className="font-black uppercase tracking-wide text-black">
              {selected === null ? 'Choose one option' : 'Choice saved'}
            </span>
            <span>· you can change it any time before results</span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-[auto_1fr]">
            <button
              type="button"
              onClick={onPrev}
              disabled={!canGoPrev}
              className={cn(
                'flex min-h-[52px] cursor-pointer items-center justify-center rounded-none border-2 border-black bg-white px-4 py-3 text-sm font-black uppercase tracking-wider text-black shadow-[3px_3px_0px_#000000] transition hover:bg-gray-50',
                !canGoPrev && 'cursor-not-allowed opacity-40 shadow-none'
              )}
            >
              <ChevronLeft className="mr-1 h-4 w-4" /> Back
            </button>
            <button
              type="button"
              onClick={onNext}
              className="flex min-h-[52px] cursor-pointer items-center justify-center rounded-none border-2 border-black bg-[#FF5A00] px-4 py-3 text-sm font-black uppercase tracking-wider text-white shadow-[4px_4px_0px_#000000] transition hover:bg-[#E04F00]"
            >
              {nextLabel} <ArrowRight className="ml-1.5 h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReviewPromptModal({ onReview, onFinish, onBack, missing, onJumpToMissing }) {
  const missingCount = missing.length;
  return (
    <div className="rounded-none border-2 border-black bg-white p-6 text-center shadow-[8px_8px_0px_#000000] sm:p-8">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-none border-2 border-black bg-sky-100 text-sky-950 shadow-[3px_3px_0px_#000000]">
        <ChartPie className="h-7 w-7 text-black" />
      </div>
      <h2 className="mt-4 font-heading text-xl font-black uppercase tracking-tight text-black">
        Before you get your results
      </h2>
      <p className="mt-2 text-sm font-semibold leading-relaxed text-gray-800">
        Do you want to go through all the fundamentals again to see any problems?
      </p>
      <p className="mt-1.5 text-xs font-medium leading-relaxed text-gray-600">
        Review time is counted in your total time. You can change any option before you click “No,
        I don&apos;t want to check.”
      </p>

      {missingCount > 0 && (
        <div className="mt-4 rounded-none border-2 border-[#FF5A00] bg-orange-50 p-3 text-left shadow-[3px_3px_0px_#FF5A00]">
          <p className="text-xs font-black uppercase text-orange-900">
            Answer {missingCount} unanswered {missingCount === 1 ? 'question' : 'questions'} first
          </p>
          <p className="mt-1 text-[11px] font-semibold text-orange-900">
            Results are locked until every question has an option selected.
          </p>
          <button
            type="button"
            onClick={onJumpToMissing}
            className="mt-2 cursor-pointer border-2 border-black bg-[#FF5A00] px-3 py-1.5 text-[10px] font-black uppercase text-white shadow-[2px_2px_0px_#000000]"
          >
            Go to first unanswered
          </button>
        </div>
      )}

      <div className="mt-6 space-y-2.5">
        <button
          type="button"
          onClick={onReview}
          className="flex w-full cursor-pointer items-center justify-center rounded-none border-2 border-black bg-[#FF5A00] px-4 py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-[4px_4px_0px_#000000] transition hover:bg-[#E04F00]"
        >
          Yes, review answers <ArrowRight className="ml-1.5 h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onFinish}
          disabled={missingCount > 0}
          className={cn(
            'flex w-full items-center justify-center rounded-none border-2 border-black bg-black px-4 py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-[4px_4px_0px_#000000] transition',
            missingCount > 0
              ? 'cursor-not-allowed opacity-40 shadow-none'
              : 'cursor-pointer hover:bg-gray-800'
          )}
        >
          No, I don&apos;t want to check
        </button>
        <button
          type="button"
          onClick={onBack}
          className="w-full cursor-pointer py-1 text-xs font-black uppercase text-gray-500 hover:text-black hover:underline"
        >
          Back to keep choosing
        </button>
      </div>
    </div>
  );
}

function ReviewMode({
  questions,
  answersByIndex,
  elapsedSeconds,
  onChangeAnswer,
  onFinish,
  onBackToQuiz,
  missing,
  onJumpToMissing,
}) {
  const answeredCount = questions.filter((_, index) => answersByIndex[index] !== undefined).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-gray-300 pb-3">
        <button
          type="button"
          onClick={onBackToQuiz}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-black uppercase text-black transition hover:text-[#FF5A00]"
        >
          <ChevronLeft className="h-4 w-4" /> Back to quiz
        </button>
        <span className="rounded-none border-2 border-black bg-white px-2.5 py-1 text-xs font-black uppercase text-black shadow-[2px_2px_0px_#000000] tabular-nums">
          {answeredCount} answered · {formatTime(elapsedSeconds)}
        </span>
      </div>

      <div className="rounded-none border-2 border-black bg-white p-4 shadow-[6px_6px_0px_#000000] sm:p-6">
        <div className="border-b-2 border-gray-200 pb-4">
          <h2 className="font-heading text-xl font-black uppercase tracking-tight text-black">
            Review your answers
          </h2>
          <p className="mt-1.5 text-xs font-medium leading-relaxed text-gray-600">
            Go through every question and change any option you want. Marks stay hidden until
            results. This review time is included in your total time.
          </p>
        </div>

        {missing.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-none border-2 border-[#FF5A00] bg-orange-50 p-3 shadow-[3px_3px_0px_#FF5A00]">
            <p className="text-xs font-black uppercase text-orange-900">
              {missing.length} unanswered — results stay locked
            </p>
            <button
              type="button"
              onClick={onJumpToMissing}
              className="cursor-pointer border-2 border-black bg-[#FF5A00] px-3 py-1.5 text-[10px] font-black uppercase text-white shadow-[2px_2px_0px_#000000]"
            >
              Go to first unanswered
            </button>
          </div>
        )}

        <div className="mt-5 space-y-5">
          {questions.map((question, index) => {
            const selectedIndex = answersByIndex[index];
            const isMissing = missing.includes(index);
            return (
              <div
                key={`${question.id}-${index}`}
                className={cn(
                  'rounded-none border-2 bg-gray-50 p-3.5 shadow-[3px_3px_0px_#000000] sm:p-4',
                  isMissing ? 'border-[#FF5A00]' : 'border-black'
                )}
              >
                <div className="flex flex-wrap items-center gap-2 border-b-2 border-gray-200 pb-2">
                  <span className="rounded-none border-2 border-black bg-[#FF5A00] px-2 py-0.5 text-[10px] font-black uppercase text-white">
                    Q{index + 1}
                  </span>
                  {isMissing && (
                    <span className="rounded-none border-2 border-[#FF5A00] bg-orange-50 px-2 py-0.5 text-[9px] font-black uppercase text-orange-900">
                      Unanswered
                    </span>
                  )}
                  <span className="text-xs font-black uppercase text-black">
                    {question.subject}
                  </span>
                  <span className="text-[10px] font-bold uppercase text-gray-500">
                    {question.topic}
                  </span>
                </div>

                <p className="mt-3 text-sm font-black leading-snug text-black">
                  {question.question}
                </p>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {(question.options || []).map((option, optionIndex) => {
                    const isChosen = selectedIndex === optionIndex;
                    return (
                      <button
                        key={`${optionIndex}-${option}`}
                        type="button"
                        onClick={() => onChangeAnswer(index, optionIndex)}
                        aria-pressed={isChosen}
                        className={cn(
                          'flex min-h-[44px] cursor-pointer items-center gap-2 rounded-none border-2 px-2.5 py-2 text-left text-xs transition',
                          isChosen
                            ? 'border-black bg-sky-100 text-sky-950 shadow-[3px_3px_0px_#000000]'
                            : 'border-gray-300 bg-white text-black hover:border-black hover:bg-gray-50'
                        )}
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-none border-2 border-black bg-black text-[10px] font-black text-white">
                          {OPTION_LETTERS[optionIndex]}
                        </span>
                        <span className="font-semibold leading-snug">{option}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onFinish}
          disabled={missing.length > 0}
          className={cn(
            'mt-6 flex w-full items-center justify-center rounded-none border-2 border-black bg-black px-4 py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-[4px_4px_0px_#000000] transition',
            missing.length > 0
              ? 'cursor-not-allowed opacity-40 shadow-none'
              : 'cursor-pointer hover:bg-gray-800'
          )}
        >
          No, I don&apos;t want to check — get my results
        </button>
      </div>
    </div>
  );
}

export default function QuizPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const cls = QUIZ_CLASS;
  const roundSize = normalizeRoundSize(searchParams.get('questions'));
  const fundamental = (searchParams.get('fundamental') || 'MIX').toUpperCase();
  const topicsParam = searchParams.get('topics') || '';
  const selectedTopics = useMemo(
    () => topicsParam.split(',').map((t) => t.trim()).filter(Boolean),
    [topicsParam]
  );

  const [round, setRound] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [answersByIndex, setAnswersByIndex] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [reviewMode, setReviewMode] = useState(false);
  const [showReviewPrompt, setShowReviewPrompt] = useState(false);
  const [blankWarning, setBlankWarning] = useState('');

  const [nowTick, setNowTick] = useState(() => Date.now());

  // Hidden demo override: double-tap the pass-mark badge to skip straight to
  // the certificate name-entry form with a passing result already in place.
  const lastPassTapRef = useRef(0);
  const handlePassBadgeTap = () => {
    const now = Date.now();
    if (now - lastPassTapRef.current < 700) {
      lastPassTapRef.current = 0;
      const demoRoundId = `PASS-${(crypto.randomUUID?.() || String(now)).slice(0, 8)}`;
      navigate(`/results?round=${encodeURIComponent(demoRoundId)}&override=pass`);
      return;
    }
    lastPassTapRef.current = now;
  };

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const questions = useMemo(() => round?.questions || [], [round]);
  const roundIdRef = useRef(round?.round_id || '');

  const sessionKey = `fq_round_${round?.round_id || 'pending'}`;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    setBlankWarning('');
    fetchRound({ questionCount: roundSize, fundamental, topics: selectedTopics })
      .then((data) => {
        if (!active) return;
        setRound(data);
        roundIdRef.current = data.round_id;

        // Restore any in-progress choices for this exact round after a refresh.
        try {
          const saved = JSON.parse(sessionStorage.getItem(`fq_session_${data.round_id}`) || '{}');
          if (saved.answersByIndex && typeof saved.answersByIndex === 'object') {
            setAnswersByIndex(saved.answersByIndex);
          }
          if (typeof saved.currentIndex === 'number') setCurrentIndex(saved.currentIndex);
          if (typeof saved.startedAt === 'number') setStartedAt(saved.startedAt);
          else setStartedAt(Date.now());
          if (saved.reviewMode === true) setReviewMode(true);
        } catch {
          setStartedAt(Date.now());
        }
        setLoading(false);
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(error?.message || 'Could not load this round');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [roundSize, fundamental, topicsParam]);

  // Persist choices so a refresh never loses progress.
  useEffect(() => {
    if (!round?.round_id) return;
    try {
      sessionStorage.setItem(
        `fq_session_${round.round_id}`,
        JSON.stringify({ answersByIndex, currentIndex, startedAt, reviewMode })
      );
    } catch {}
  }, [round?.round_id, answersByIndex, currentIndex, startedAt, reviewMode]);

  const elapsedSeconds = Math.max(0, Math.floor((nowTick - startedAt) / 1000));
  const answeredIndices = Object.keys(answersByIndex)
    .map(Number)
    .filter((index) => index >= 0 && index < questions.length)
    .sort((a, b) => a - b);
  const unansweredIndices = questions
    .map((_, index) => index)
    .filter((index) => answersByIndex[index] === undefined || answersByIndex[index] === null);
  const answeredCount = answeredIndices.length;

  const handleSelectOption = (index) => {
    setAnswersByIndex((prev) => ({ ...prev, [currentIndex]: index }));
    setBlankWarning('');
  };

  const advance = () => {
    setCurrentIndex((prev) => prev + 1);
    setShowReviewPrompt(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextQuestion = () => {
    if (answersByIndex[currentIndex] === undefined || answersByIndex[currentIndex] === null) {
      setBlankWarning(
        `Question ${currentIndex + 1} is still blank. Every question must be answered before results.`
      );
    } else {
      setBlankWarning('');
    }
    if (currentIndex + 1 >= questions.length) {
      setShowReviewPrompt(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      advance();
    }
  };

  const handlePrevQuestion = () => {
    if (currentIndex <= 0) return;
    setCurrentIndex((prev) => prev - 1);
    setShowReviewPrompt(false);
    setBlankWarning('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const jumpToFirstUnanswered = () => {
    const first = unansweredIndices[0];
    if (first === undefined) return;
    setReviewMode(false);
    setShowReviewPrompt(false);
    setCurrentIndex(first);
    setBlankWarning(
      `Question ${first + 1} is still blank. Choose an option before viewing results.`
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoToResults = async () => {
    if (!round?.round_id || submitting) return;
    if (unansweredIndices.length) {
      setReviewMode(false);
      setShowReviewPrompt(false);
      setCurrentIndex(unansweredIndices[0]);
      setBlankWarning(
        `Question ${unansweredIndices[0] + 1} is still blank. Answer every question before results.`
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setBlankWarning('');
    setSubmitting(true);
    const durationSeconds = Math.max(1, Math.min(86400, Math.round((Date.now() - startedAt) / 1000)));
    const answers = answeredIndices.map((index) => {
      const question = questions[index];
      const selectedIndex = answersByIndex[index];
      return {
        id: question.id,
        selected_text: selectedIndex == null ? '' : question.options[selectedIndex],
      };
    });

    try {
      await submitAnswers({
        user_id: getUserId(),
        round_id: round.round_id,
        class: cls,
        answers,
        duration_seconds: durationSeconds,
      });
      try {
        sessionStorage.removeItem(`fq_session_${round.round_id}`);
      } catch {}
      navigate(`/results?round=${encodeURIComponent(round.round_id)}`, { replace: true });
    } catch (error) {
      setLoadError(error?.message || 'Could not submit your answers');
      setSubmitting(false);
      setShowReviewPrompt(false);
    }
  };

  const currentQuestion = questions[Math.min(Math.max(currentIndex, 0), questions.length - 1)];

  if (loading) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center bg-white px-6 text-center">
        <LoaderCircle className="h-6 w-6 animate-spin text-[#FF5A00]" />
        <p className="mt-3 text-sm font-bold text-gray-600">Loading your Class 12 round…</p>
        <Link to="/" className="mt-4 text-sm font-black uppercase text-black hover:underline">
          Back to Finance Quest
        </Link>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center bg-white px-6 text-center">
        <BookOpen className="h-8 w-8 text-[#FF5A00]" />
        <p className="mt-3 text-sm font-black uppercase text-black">Round unavailable</p>
        <p className="mt-2 text-sm font-medium text-gray-600">{loadError}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 cursor-pointer rounded-none border-2 border-black bg-[#FF5A00] px-5 py-2.5 text-sm font-black uppercase text-white shadow-[3px_3px_0px_#000000]"
        >
          Try again
        </button>
        <Link to="/" className="mt-4 text-sm font-black uppercase text-black hover:underline">
          Back to Finance Quest
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen lively-bg pb-[calc(5rem+env(safe-area-inset-bottom))] text-black">
      <div className="mx-auto max-w-2xl px-4 pt-5 sm:px-5 sm:pt-8">
        <h1 className="sr-only">Finance Quest — Class 12 commerce finance fundamentals</h1>

        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2 border-b-2 border-gray-300 pb-3 sm:pb-4">
          <Link
            to="/"
            className="order-1 inline-flex shrink-0 items-center gap-1.5 text-xs font-black uppercase text-black transition hover:text-[#FF5A00]"
          >
            <ChevronLeft className="h-4 w-4" /> Exit
          </Link>

          <div className="order-2 flex min-w-0 items-center gap-2">
            <span className="inline-flex min-h-[38px] min-w-0 items-center gap-2 rounded-none border-2 border-black bg-sky-100 px-3 py-1.5 text-xs font-black uppercase text-sky-950 shadow-[2px_2px_0px_#000000]">
              {fundamental === 'RANDOM' ? (
                <Shuffle className="h-4 w-4 text-[#FF5A00]" />
              ) : fundamental === 'MIX' ? (
                <Layers className="h-4 w-4 text-[#FF5A00]" />
              ) : (
                <BookOpen className="h-4 w-4 text-[#FF5A00]" />
              )}
              <span className="truncate">{roundLabel(fundamental, round?.topics || [])}</span>
            </span>

            <button
              type="button"
              onClick={handlePassBadgeTap}
              title="Double-tap to jump to certificate creation"
              className="inline-flex min-h-[38px] shrink-0 cursor-pointer select-none items-center whitespace-nowrap rounded-none border-2 border-black bg-[#FF5A00] px-2 py-1.5 text-[11px] font-black uppercase text-white shadow-[2px_2px_0px_#000000] transition hover:bg-orange-600 hover:shadow-[4px_4px_0px_#000000] focus:outline-none focus:shadow-[4px_4px_0px_#000000] sm:px-2.5 sm:text-xs"
            >
              Class 12 · pass 40%
            </button>
          </div>
        </div>

        <div className="mt-5">
          {reviewMode ? (
            <ReviewMode
              questions={questions}
              answersByIndex={answersByIndex}
              elapsedSeconds={elapsedSeconds}
              onChangeAnswer={(questionIndex, optionIndex) => {
                setAnswersByIndex((prev) => ({ ...prev, [questionIndex]: optionIndex }));
                setBlankWarning('');
              }}
              onFinish={handleGoToResults}
              onBackToQuiz={() => {
                setReviewMode(false);
                setBlankWarning('');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              missing={unansweredIndices}
              onJumpToMissing={jumpToFirstUnanswered}
            />
          ) : showReviewPrompt ? (
            <ReviewPromptModal
              onReview={() => {
                setShowReviewPrompt(false);
                setReviewMode(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onFinish={handleGoToResults}
              onBack={() => setShowReviewPrompt(false)}
              missing={unansweredIndices}
              onJumpToMissing={jumpToFirstUnanswered}
            />
          ) : (
            <>
              {blankWarning && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-none border-2 border-[#FF5A00] bg-orange-50 p-3 shadow-[3px_3px_0px_#FF5A00]">
                  <p className="text-xs font-black uppercase text-orange-900">{blankWarning}</p>
                  {unansweredIndices.length > 0 && (
                    <button
                      type="button"
                      onClick={jumpToFirstUnanswered}
                      className="cursor-pointer border-2 border-black bg-[#FF5A00] px-3 py-1.5 text-[10px] font-black uppercase text-white shadow-[2px_2px_0px_#000000]"
                    >
                      Go to blank question
                    </button>
                  )}
                </div>
              )}
              <QuestionCard
                key={`${currentIndex}-${currentQuestion?.id}`}
                question={currentQuestion}
                questionNumber={currentIndex + 1}
                roundSize={questions.length}
                answeredCount={answeredCount}
                elapsedSeconds={elapsedSeconds}
                selected={answersByIndex[currentIndex] ?? null}
                canGoPrev={currentIndex > 0}
                onSelect={handleSelectOption}
                onPrev={handlePrevQuestion}
                onNext={handleNextQuestion}
                nextLabel={currentIndex + 1 >= questions.length ? 'Continue' : 'Next question'}
              />
            </>
          )}
        </div>

        {submitting && (
          <div className="mt-4 flex items-center justify-center gap-2 text-xs font-black uppercase text-black">
            <LoaderCircle className="h-4 w-4 animate-spin text-[#FF5A00]" /> Saving your results…
          </div>
        )}
      </div>
    </div>
  );
}
