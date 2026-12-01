import React, { useEffect, useMemo, useRef, useState } from 'react';

// One in-memory cache per asset: a round of 15 questions usually touches a few
// assets, and a mixed round must not re-download the same series.
const seriesCache = new Map();

const seriesKey = (ticker) => ticker.replace(/[^A-Za-z0-9]/g, '_').toUpperCase();

function loadSeries(ticker) {
  const key = seriesKey(ticker);
  if (!seriesCache.has(key)) {
    seriesCache.set(
      key,
      fetch(`/price-data/${key}.json`, { headers: { accept: 'application/json' } })
        .then((response) => (response.ok ? response.json() : null))
        .catch(() => null)
    );
  }
  return seriesCache.get(key);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const monthLabel = (code) => `${MONTHS[(code % 100) - 1]} ${Math.floor(code / 100)}`;
const yearEnd = (year) => year * 100 + 12;

const DOWN_WORDS = /\b(fell|fall|falls|drop|dropped|crash|crashed|plunge|plunged|slump|slumped|lost|losing|sell-?off|sold off|tumbled|tumble|decline|declined|bear|correction)\b/i;
const UP_WORDS = /\b(ran up|rally|rallied|surge|surged|soar|soared|gained|gain|climbed|jumped|boom|boomed|rose|rising|bull)\b/i;

function money(currency, value) {
  const digits = value >= 1000 ? 0 : value >= 10 ? 2 : 3;
  const text = value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
  return `${currency ? `${currency} ` : ''}${text}`;
}

/**
 * The months to draw. Generated questions carry the exact window they describe.
 * Hand-written questions only have a year, so the year is drawn and, when the
 * scenario is clearly one-directional, the line stops at that year's extreme —
 * which is the point where the reader is being asked to decide.
 */
function windowFor(question, points) {
  const start = Number(question.chart?.start);
  const end = Number(question.chart?.end);
  if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
    const slice = points.filter(([code]) => code >= start && code <= end);
    const falling = slice.length > 1 && slice[slice.length - 1][1] < slice[0][1];
    return { start, end, falling };
  }

  const year = Number(question.year);
  if (!Number.isFinite(year) || year < 1900) return null;

  const inYear = points.filter(([code]) => code >= year * 100 + 1 && code <= yearEnd(year));
  const text = `${question.period || ''} ${question.situation || ''}`;
  const downWords = DOWN_WORDS.test(text);
  const upWords = UP_WORDS.test(text);

  let last = yearEnd(year);
  if (inYear.length > 2 && downWords !== upWords) {
    last = inYear.reduce(
      (best, point) =>
        downWords ? (point[1] < best[1] ? point : best) : point[1] > best[1] ? point : best,
      inYear[0]
    )[0];
  }

  const first = Math.min((year - 1) * 100 + 1, last);
  return { start: first, end: last, falling: downWords ? true : upWords ? false : null };
}

export default function PriceChart({ question }) {
  const ticker = question.ticker;
  // undefined = still loading, null = this asset has no series (chart hidden).
  const [series, setSeries] = useState(undefined);
  const [activeIndex, setActiveIndex] = useState(null);
  const plotRef = useRef(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    let active = true;
    setSeries(undefined);
    setActiveIndex(null);
    loadSeries(ticker).then((data) => {
      if (active) setSeries(data ?? null);
    });
    return () => {
      active = false;
    };
  }, [ticker]);

  const chart = useMemo(() => {
    const all = series?.points;
    if (!Array.isArray(all) || all.length < 2) return null;
    const window = windowFor(question, all);
    if (!window) return null;
    const points = all.filter(([code]) => code >= window.start && code <= window.end);
    if (points.length < 3) return null;

    const values = points.map(([, value]) => value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const spread = max - min || max * 0.05 || 1;
    const low = min - spread * 0.12;
    const high = max + spread * 0.12;

    const width = 640;
    const height = 190;
    const left = 8;
    const right = 8;
    const top = 12;
    const bottom = 24;
    const plotW = width - left - right;
    const plotH = height - top - bottom;

    const x = (index) => left + (index / (points.length - 1)) * plotW;
    const y = (value) => top + (1 - (value - low) / (high - low)) * plotH;

    const line = points
      .map(([, value], index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)},${y(value).toFixed(1)}`)
      .join(' ');
    const area = `${line} L${x(points.length - 1).toFixed(1)},${(top + plotH).toFixed(1)} L${left},${(top + plotH).toFixed(1)} Z`;

    // Measure from the extreme the scenario describes (the peak of a selloff,
    // the low of a run-up), so the badge matches the percentage in the text.
    const lastValue = values[values.length - 1];
    const reference =
      window.falling === true
        ? Math.max(...values)
        : window.falling === false
          ? Math.min(...values)
          : values[0];
    const change = lastValue / reference - 1;

    return {
      points,
      x,
      y,
      line,
      area,
      width,
      height,
      baseline: top + plotH,
      midY: top + plotH / 2,
      lastX: x(points.length - 1),
      lastY: y(lastValue),
      change,
      currency: series.currency || '',
      min,
      max,
      startLabel: monthLabel(points[0][0]),
      endLabel: monthLabel(points[points.length - 1][0]),
    };
  }, [series, question]);

  // Only pointer-driven while pressed on touch screens, so a vertical swipe
  // still scrolls the page instead of being captured by the chart.
  const pickPoint = (event) => {
    const box = plotRef.current?.getBoundingClientRect();
    if (!box || !chart) return;
    const ratio = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    setActiveIndex(Math.round(ratio * (chart.points.length - 1)));
  };

  const handlePointerDown = (event) => {
    draggingRef.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pickPoint(event);
  };

  const handlePointerMove = (event) => {
    if (event.pointerType === 'mouse' || draggingRef.current) pickPoint(event);
  };

  const handlePointerEnd = () => {
    draggingRef.current = false;
  };

  const handlePointerLeave = (event) => {
    if (event.pointerType === 'mouse') setActiveIndex(null);
    draggingRef.current = false;
  };

  const handleKeyDown = (event) => {
    if (!chart) return;
    const last = chart.points.length - 1;
    const current = activeIndex ?? last;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const next = event.key === 'ArrowLeft' ? current - 1 : current + 1;
      setActiveIndex(Math.min(last, Math.max(0, next)));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(last);
    } else if (event.key === 'Escape') {
      setActiveIndex(null);
    }
  };

  if (series === undefined) {
    return (
      <div className="mt-3 h-[150px] rounded-none border-2 border-gray-300 bg-white/70 p-3">
        <p className="text-[9px] font-black uppercase tracking-widest text-gray-400">
          Loading price path…
        </p>
      </div>
    );
  }

  if (!chart) return null;

  const up = chart.change >= 0;
  const changeText = `${up ? '+' : ''}${Math.round(chart.change * 100)}%`;

  const active =
    activeIndex === null || !chart.points[activeIndex] ? null : chart.points[activeIndex];
  const activeX = active ? chart.x(activeIndex) : 0;
  const activeY = active ? chart.y(active[1]) : 0;
  const leftPercent = (activeX / chart.width) * 100;
  const topPercent = (activeY / chart.height) * 100;
  const tooltipShift = leftPercent < 22 ? '0%' : leftPercent > 78 ? '-100%' : '-50%';
  const previous =
    active && activeIndex > 0 ? chart.points[activeIndex - 1][1] : null;
  const stepChange = previous ? active[1] / previous - 1 : null;

  return (
    <figure
      className="mt-3 touch-pan-y select-none rounded-none border-2 border-black bg-white shadow-[2px_2px_0px_#000000]"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={`${question.stock_name} price chart from ${chart.startLabel} to ${chart.endLabel}. Use left and right arrow keys to read monthly closes.`}
    >
      <div className="flex items-center justify-between gap-2 border-b-2 border-black bg-gray-50 px-2.5 py-1.5 sm:px-3">
        <span className="text-[9px] font-black uppercase tracking-widest text-black">
          Price path <span className="text-gray-500">· monthly closes</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          <span className="hidden text-[9px] font-bold uppercase tracking-wide text-gray-500 sm:inline">
            Drag to inspect
          </span>
          <span
            className={`border-2 border-black px-1.5 py-0.5 text-[9px] font-black uppercase tabular-nums ${
              up ? 'bg-[#FF5A00] text-white' : 'bg-black text-white'
            }`}
          >
            {changeText}
          </span>
        </span>
      </div>

      <div
        ref={plotRef}
        className="relative touch-pan-y px-1.5 pt-2 sm:px-2"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={handlePointerLeave}
        style={{ cursor: 'crosshair' }}
      >
        <svg
          viewBox={`0 0 ${chart.width} ${chart.height}`}
          className="block h-[150px] w-full sm:h-[180px]"
          preserveAspectRatio="none"
          role="img"
          aria-label={`${question.stock_name} price from ${chart.startLabel} to ${chart.endLabel}: ${changeText} over the period, high ${money(chart.currency, chart.max)}, low ${money(chart.currency, chart.min)}`}
        >
          <line
            x1="0"
            y1={chart.baseline}
            x2={chart.width}
            y2={chart.baseline}
            stroke="#000000"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1="0"
            y1={chart.midY}
            x2={chart.width}
            y2={chart.midY}
            stroke="#d1d5db"
            strokeWidth="1"
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
          <path d={chart.area} fill="#FF5A00" fillOpacity="0.12" />
          <path
            d={chart.line}
            fill="none"
            stroke="#FF5A00"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          {active && (
            <line
              x1={activeX}
              y1={0}
              x2={activeX}
              y2={chart.baseline}
              stroke="#000000"
              strokeWidth="1"
              strokeDasharray="3 3"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>

        {/* Markers sit outside the SVG because the plot is stretched
            horizontally; in SVG they would render as ellipses. */}
        <span
          className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 border-2 border-white bg-black"
          style={{
            left: `calc(${(chart.lastX / chart.width) * 100}% )`,
            top: `${(chart.lastY / chart.height) * 100}%`,
          }}
        />
        {active && (
          <span
            className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 border-2 border-black bg-[#FF5A00]"
            style={{ left: `${leftPercent}%`, top: `${topPercent}%` }}
          />
        )}

        {active && (
          <div
            className="pointer-events-none absolute z-10"
            style={{
              left: `${leftPercent}%`,
              top: `${topPercent}%`,
              transform: `translate(${tooltipShift}, calc(-100% - 12px))`,
            }}
          >
            <div className="whitespace-nowrap border-2 border-black bg-white px-2 py-1 text-center shadow-[2px_2px_0px_#000000]">
              <p className="text-[9px] font-black uppercase tracking-wider text-gray-600">
                {monthLabel(active[0])}
              </p>
              <p className="text-[11px] font-black tabular-nums text-black">
                {money(chart.currency, active[1])}
                {stepChange !== null && (
                  <span className="ml-1 text-[9px] font-bold text-gray-500">
                    {stepChange >= 0 ? '+' : ''}
                    {Math.round(stepChange * 100)}%
                  </span>
                )}
              </p>
            </div>
          </div>
        )}
      </div>

      <figcaption className="flex items-center justify-between gap-2 border-t-2 border-gray-200 px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wide text-gray-600 sm:px-3">
        <span className="shrink-0 whitespace-nowrap">{chart.startLabel}</span>
        <span className="min-w-0 truncate text-center normal-case tracking-normal text-gray-500">
          {active ? (
            <>
              {monthLabel(active[0])} · {money(chart.currency, active[1])}
            </>
          ) : (
            <>
              {money(chart.currency, chart.min).replace(`${chart.currency} `, '')} –{' '}
              {money('', chart.max)}
            </>
          )}
        </span>
        <span className="shrink-0 whitespace-nowrap">{chart.endLabel}</span>
      </figcaption>

      <p className="sr-only" aria-live="polite">
        {active
          ? `${monthLabel(active[0])}: ${money(chart.currency, active[1])}`
          : `${question.stock_name} price chart, ${chart.startLabel} to ${chart.endLabel}, ${changeText}`}
      </p>
    </figure>
  );
}
