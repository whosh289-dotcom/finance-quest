import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';

const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);

  const existing = document.querySelector('script[data-turnstile-loader]');
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener('load', () => resolve(window.turnstile), { once: true });
      existing.addEventListener('error', () => reject(new Error('Turnstile failed to load')), { once: true });
    });
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT;
    script.async = true;
    script.defer = true;
    script.dataset.turnstileLoader = 'true';
    script.onload = () => resolve(window.turnstile);
    script.onerror = () => reject(new Error('Turnstile failed to load'));
    document.head.appendChild(script);
  });
}

export default function HumanCheck({ onChange }) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);

  const [siteKey, setSiteKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    onChangeRef.current?.({ token: '', ready: false });

    (async () => {
      try {
        const res = await fetch('/api/human', {
          headers: { accept: 'application/json' },
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('human config unavailable');
        const data = await res.json();
        if (!data?.siteKey) throw new Error('missing site key');
        if (active) setSiteKey(data.siteKey);
      } catch {
        if (active) setError('Could not load the human check. Refresh the page and try again.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!siteKey || !containerRef.current) return undefined;
    let disposed = false;

    loadTurnstile()
      .then((turnstile) => {
        if (disposed || !containerRef.current || !turnstile) return;
        containerRef.current.replaceChildren();
        widgetIdRef.current = turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme: 'light',
          size: 'normal',
          callback: (token) => {
            onChangeRef.current?.({ token, ready: Boolean(token) });
            setError('');
          },
          'expired-callback': () => {
            onChangeRef.current?.({ token: '', ready: false });
          },
          'error-callback': () => {
            onChangeRef.current?.({ token: '', ready: false });
            setError('The human check could not be completed. Please try again.');
          },
        });
      })
      .catch(() => {
        if (!disposed) setError('Could not load the human check. Refresh the page and try again.');
      });

    return () => {
      disposed = true;
      if (widgetIdRef.current != null && window.turnstile?.remove) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Ignore teardown errors from a widget that already expired.
        }
      }
      widgetIdRef.current = null;
    };
  }, [siteKey]);

  const resetWidget = () => {
    if (widgetIdRef.current != null && window.turnstile?.reset) {
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {
        // A fresh render is not needed; the next callback will supply a token.
      }
    }
    onChangeRef.current?.({ token: '', ready: false });
  };

  return (
    <div className="rounded-none border-2 border-black bg-sky-100 p-3.5 shadow-[3px_3px_0px_#000000]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-black" />
          <span className="text-[11px] font-black uppercase tracking-wider text-black">
            Are you human?
          </span>
        </div>
        <button
          type="button"
          onClick={resetWidget}
          disabled={loading || !siteKey}
          title="Reset human check"
          className="inline-flex h-7 w-7 items-center justify-center border-2 border-black bg-white text-black shadow-[2px_2px_0px_#000000] hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3 min-h-[70px]" ref={containerRef} />

      <p className="mt-2 text-[10px] font-bold uppercase text-sky-900">
        Protected by Cloudflare Turnstile · Free check · No data shared
      </p>

      {error && <p className="mt-2 text-[11px] font-bold text-orange-900">{error}</p>}
    </div>
  );
}
