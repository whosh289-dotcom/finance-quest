import React, { useEffect, useRef, useState } from 'react';
import stocksData from '../data/stocks.json';
import logoTrim from '../data/logo-trim.json';

const BY_TICKER = new Map(stocksData.map((stock) => [stock.ticker.toUpperCase(), stock]));

// Assets that have no official brand mark (commodities) get a typographic tile.
const TYPOGRAPHIC_LABELS = {
  XAUUSD: 'GOLD',
  XAGUSD: 'XAG',
  WTI: 'WTI',
  NIFTY50: 'NIFTY',
  'BRK.B': 'BRK',
};

// The upstream logo files are padded, so the mark is centred in a lot of empty
// space. logo-trim.json holds each artwork box; it is scaled up and re-centred
// so the logo fills its tile. Wordmarks also get a wider tile than icon marks,
// capped so a single row never turns into a banner.
const MAX_ZOOM = 3.4;
const MAX_ASPECT = 2.2;

function labelFor(ticker, stock) {
  if (TYPOGRAPHIC_LABELS[ticker]) return TYPOGRAPHIC_LABELS[ticker];
  const symbol = (stock?.symbol || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (symbol) return symbol.slice(0, 4);
  return ticker.split('.')[0].replace(/[^A-Z0-9]/g, '').slice(0, 4) || '--';
}

function fillTransform(trim, naturalWidth, naturalHeight, tileWidth, tileHeight) {
  if (!trim || trim.blank || !naturalWidth || !naturalHeight) return null;
  const contain = Math.min(tileWidth / naturalWidth, tileHeight / naturalHeight);
  const boxW = trim.w * naturalWidth * contain;
  const boxH = trim.h * naturalHeight * contain;
  if (!boxW || !boxH) return null;
  const zoom = Math.min(MAX_ZOOM, Math.min(tileWidth / boxW, tileHeight / boxH));
  if (!Number.isFinite(zoom) || zoom <= 1.02) return null;
  const centerX = (trim.x + trim.w / 2 - 0.5) * naturalWidth * contain;
  const centerY = (trim.y + trim.h / 2 - 0.5) * naturalHeight * contain;
  const dx = (-centerX * zoom * 100) / tileWidth;
  const dy = (-centerY * zoom * 100) / tileHeight;
  return `translate(${dx.toFixed(2)}%, ${dy.toFixed(2)}%) scale(${zoom.toFixed(3)})`;
}

// Assets without artwork get their short label as plain text, not a framed box.
function Monogram({ label, name, height }) {
  return (
    <span
      role="img"
      aria-label={name}
      style={{ fontSize: Math.max(9, Math.round(height * 0.34)) }}
      className="font-heading font-black uppercase leading-none tracking-tight text-black"
    >
      {label}
    </span>
  );
}

/**
 * Brand tile for an asset. The component owns the tile size: it is `height`
 * tall and as wide as the logo's own shape needs (square for icon marks, wider
 * for wordmarks), so each logo is drawn at a readable size instead of being
 * squeezed into one fixed square. While the image loads (or if it has no logo,
 * fails, or is blank) a high-contrast monogram is shown instead.
 *
 * Frame styling (border, shadow) comes from the caller via className.
 */
export default function StockLogo({ ticker = '', name = '', height = 44, className = '' }) {
  const sym = (ticker || '').toUpperCase().trim();
  const stock = BY_TICKER.get(sym);
  const url = stock?.logo_url || '';
  const trim = logoTrim[sym];

  const [status, setStatus] = useState('loading');
  const [size, setSize] = useState(null);
  const imgRef = useRef(null);

  useEffect(() => {
    setStatus(url && !trim?.blank ? 'loading' : 'none');
    setSize(null);
  }, [url, trim]);

  // Cached images may complete before React attaches onLoad, so verify after
  // the element is in the DOM as well.
  useEffect(() => {
    if (!url || status !== 'loading') return;
    const image = imgRef.current;
    if (image && image.complete && image.naturalWidth > 0) {
      setSize({ width: image.naturalWidth, height: image.naturalHeight });
      setStatus('loaded');
    }
  }, [url, status]);

  const label = labelFor(sym, stock);
  const showImage = Boolean(url) && status === 'loaded';
  const aspect = showImage && trim?.ar ? Math.min(MAX_ASPECT, Math.max(1, trim.ar)) : 1;
  const width = Math.round(height * aspect);
  const transform = showImage && size ? fillTransform(trim, size.width, size.height, width, height) : null;

  return (
    <span
      style={{ height, width }}
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-transparent ${className}`}
    >
      {!showImage && <Monogram label={label} name={stock?.name || name || ticker} height={height} />}

      {Boolean(url) && status !== 'none' && (
        <img
          ref={imgRef}
          key={url}
          src={url}
          alt=""
          loading="eager"
          fetchPriority="low"
          draggable={false}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={(event) => {
            const image = event.currentTarget;
            setSize({ width: image.naturalWidth, height: image.naturalHeight });
            setStatus('loaded');
          }}
          onError={() => setStatus('error')}
          style={transform ? { transform } : undefined}
          className={`h-full w-full object-contain ${showImage ? '' : 'invisible'}`}
        />
      )}
    </span>
  );
}
