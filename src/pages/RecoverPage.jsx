import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, LoaderCircle, Search, ShieldCheck } from 'lucide-react';
import { recoverCertificate } from '../lib/storage';
import HumanCheck from '../components/HumanCheck';

export default function RecoverPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [human, setHuman] = useState({ token: '', ready: false });
  const [humanKey, setHumanKey] = useState(0);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!name.trim() || !code.trim()) {
      setError('Enter the name on the certificate and your recovery code.');
      return;
    }
    if (!human.ready) {
      setError('Solve the human check before searching.');
      return;
    }

    setError('');
    setSubmitting(true);
    const cert = await recoverCertificate(name, code, human);
    if (!cert) {
      setError('No certificate matched that name and code. Check both and try again.');
      setHuman({ token: '', ready: false });
      setHumanKey((key) => key + 1);
      setSubmitting(false);
      return;
    }
    navigate(`/certificate/${cert.cert_id}`);
  };

  return (
    <div className="min-h-screen lively-bg pb-20 text-black">
      <div className="mx-auto max-w-xl px-5 pt-6 sm:pt-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-black uppercase text-black transition hover:text-[#FF5A00]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Finance Quest
        </Link>

        <div className="mt-6 border-2 border-black bg-white p-6 shadow-[6px_6px_0px_#000000] sm:p-8">
          <div className="flex items-center gap-3 border-b-2 border-gray-200 pb-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-black bg-black text-[#FF5A00] shadow-[2px_2px_0px_#FF5A00]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-heading text-xl font-black uppercase tracking-tight text-black">
                Recover certificate
              </h1>
              <p className="mt-0.5 text-[11px] font-semibold text-gray-500">
                Lost the link? Use the code you saved when you claimed it.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="recover-name"
                className="text-xs font-black uppercase tracking-wider text-black"
              >
                Name on certificate
              </label>
              <input
                id="recover-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Bhavik Sakarkar"
                maxLength={60}
                autoComplete="name"
                className="h-11 w-full rounded-none border-2 border-black bg-white px-3.5 text-sm font-bold text-black placeholder:text-gray-400 focus:bg-gray-50 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="recover-code"
                className="text-xs font-black uppercase tracking-wider text-black"
              >
                Recovery code
              </label>
              <input
                id="recover-code"
                type="text"
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                placeholder="NV-XXXX-XXXX"
                maxLength={16}
                autoComplete="off"
                spellCheck="false"
                className="h-11 w-full rounded-none border-2 border-black bg-white px-3.5 font-mono text-sm font-bold uppercase tracking-widest text-black placeholder:tracking-normal placeholder:text-gray-400 focus:bg-gray-50 focus:outline-none"
              />
              <p className="text-[11px] font-medium text-gray-500">
                The code is shown once on the results page when a certificate is issued.
              </p>
            </div>

            <HumanCheck key={humanKey} onChange={setHuman} />

            {error && (
              <p className="rounded-none border-2 border-black bg-orange-100 px-3 py-2 text-xs font-bold text-orange-950">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center rounded-none border-2 border-black bg-[#FF5A00] px-4 py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-[4px_4px_0px_#000000] transition hover:bg-orange-600 disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> Checking…
                </>
              ) : (
                <>
                  <Search className="mr-2 h-4 w-4" /> Find my certificate
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
