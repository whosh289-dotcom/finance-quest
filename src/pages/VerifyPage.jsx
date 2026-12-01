import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, AlertCircle, LoaderCircle } from 'lucide-react';
import { CertificateCard } from './CertificatePage';
import { verifyCertificate } from '../lib/storage';
import { SITE_URL } from '../lib/seo';

export default function VerifyPage() {
  const { certId } = useParams();
  const certRef = useRef(null);
  const [cert, setCert] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!certId) {
      setLoaded(true);
      return undefined;
    }

    verifyCertificate(certId).then((found) => {
      if (!alive) return;
      setCert(found);
      setLoaded(true);
    });

    return () => {
      alive = false;
    };
  }, [certId]);

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <LoaderCircle className="h-6 w-6 animate-spin text-black" />
      </div>
    );
  }

  if (!cert) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center lively-bg px-6 text-center text-black">
        <div className="max-w-md">
          <AlertCircle className="mx-auto h-10 w-10 text-black" />
          <h1 className="mt-3 font-heading text-lg font-black uppercase text-black">
            Certificate unverified
          </h1>
          <p className="mt-2 text-xs font-medium text-gray-600">
            No matching record was found in the Finance Quest database for ID: {certId}.
          </p>
          <Link
            to="/"
            className="mt-4 inline-block text-xs font-black uppercase text-black hover:text-[#FF5A00]"
          >
            Take the quiz
          </Link>
          <Link
            to="/recover"
            className="mt-2 block text-[11px] font-black uppercase text-sky-700 underline decoration-sky-700 underline-offset-2 hover:text-sky-900"
          >
            Lost your certificate link? Recover it
          </Link>
        </div>
      </div>
    );
  }

  const verifyUrl = `${SITE_URL}/verify/${cert.cert_id}`;

  return (
    <div className="min-h-screen lively-bg pb-20 text-black">
      <div className="mx-auto max-w-[1200px] px-4 pt-6 sm:px-5 sm:pt-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-black uppercase text-black transition hover:text-[#FF5A00]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Finance Quest
        </Link>

        {/* Database verification banner */}
        <div className="mt-6 flex items-center gap-3 rounded-none border-2 border-black bg-black px-4 py-3.5 shadow-[3px_3px_0px_#FF5A00]">
          <ShieldCheck className="h-5 w-5 shrink-0 text-[#FF5A00]" />
          <div>
            <p className="font-heading text-xs font-black uppercase tracking-wider text-white sm:text-sm">
              VERIFIED THROUGH DATABASE
            </p>
            <p className="mt-0.5 text-[10px] font-semibold text-gray-300">
              This certificate ID matched an issued record in the Finance Quest database.
            </p>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto rounded-none border-2 border-gray-300 bg-white p-3 shadow-[4px_4px_0px_#000000] sm:p-6">
          <CertificateCard cert={cert} nodeRef={certRef} verifyUrl={verifyUrl} />
        </div>
      </div>
    </div>
  );
}
