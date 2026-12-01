import React, { useRef, useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Image as ImageIcon,
  Copy,
  Check,
  LoaderCircle,
  TrendingUp,
} from 'lucide-react';
import html2canvas from 'html2canvas-pro';
import { cn } from '../lib/utils';
import { jsPDF } from 'jspdf';
import { getCertificate } from '../lib/storage';
import { SITE_URL } from '../lib/seo';
import { performanceGradeLabel } from '../lib/grades';

// The printed grade is always derived from stored accuracy, not a fixed level.

function formatDuration(seconds) {
  const total = Number(seconds);
  if (!Number.isFinite(total) || total <= 0) return 'N/A';
  const rounded = Math.round(total);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${secs}s`;
  return `${secs}s`;
}

const CERTIFICATE_STYLES = `
.certificate-paper {
  container-type: inline-size;
  padding: 3cqw;
  border-width: max(2px, 0.45cqw);
}
.certificate-paper .cert-frame { inset: 1.8cqw; border-width: max(1px, 0.25cqw); }
.certificate-paper .cert-logo { width: 6.2cqw; height: 6.2cqw; border-width: max(1px, 0.25cqw); }
.certificate-paper .cert-logo svg { width: 3.2cqw; height: 3.2cqw; }
.certificate-paper .cert-brand { font-size: clamp(7px, 1.7cqw, 17px); }
.certificate-paper .cert-subbrand { font-size: clamp(5px, 1.15cqw, 11px); }
.certificate-paper .cert-right { font-size: clamp(5px, 1.2cqw, 12px); }
.certificate-paper .cert-right strong { font-size: clamp(6px, 1.5cqw, 15px); }
.certificate-paper .cert-eyebrow { font-size: clamp(6px, 1.45cqw, 14px); }
.certificate-paper .cert-this { font-size: clamp(5px, 1.2cqw, 12px); }
.certificate-paper .cert-name { font-size: clamp(10px, 4.2cqw, 42px); }
.certificate-paper .cert-rule { height: max(2px, 0.3cqw); width: 14cqw; }
.certificate-paper .cert-narrative { font-size: clamp(5px, 1.35cqw, 13px); }
.certificate-paper .cert-donut { width: 15cqw; height: 15cqw; border-width: max(1px, 0.25cqw); }
.certificate-paper .cert-donut-label { font-size: clamp(4px, 0.95cqw, 9px); }
.certificate-paper .cert-donut-value { font-size: clamp(7px, 2cqw, 20px); }
.certificate-paper .cert-stats { gap: 1.2cqw; }
.certificate-paper .cert-stat { border-width: max(1px, 0.25cqw); padding: 1.4cqw 0.8cqw; }
.certificate-paper .cert-stat-value { font-size: clamp(7px, 2.1cqw, 21px); }
.certificate-paper .cert-stat-label { font-size: clamp(4px, 1cqw, 10px); }
.certificate-paper .cert-note { font-size: clamp(4px, 1.05cqw, 10px); }
.certificate-paper .cert-foot { font-size: clamp(4px, 1cqw, 10px); }
.certificate-paper .cert-verify { font-size: clamp(4px, 1cqw, 10px); }
@media (max-width: 380px) {
  .certificate-paper { aspect-ratio: 1.28 / 1; }
}
@media (max-width: 640px) {
  .certificate-paper .cert-verify-full { display: none; }
  .certificate-paper .cert-verify-short { display: inline; }
}
@media (min-width: 641px) {
  .certificate-paper .cert-verify-full { display: inline; }
  .certificate-paper .cert-verify-short { display: none; }
}
`;

function AccuracyDonut({ accuracy }) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0)));
  const ring = 'M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831';

  return (
    <div className="cert-donut shrink-0 rounded-none border-2 border-black bg-white text-center shadow-[3px_3px_0px_#000000]">
      <p className="cert-donut-label font-black uppercase tracking-[0.18em] text-gray-500">
        Your accuracy
      </p>
      <div className="relative mx-auto h-[70%] w-[70%]">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
          <path className="text-gray-200" strokeWidth="4.2" stroke="currentColor" fill="none" d={ring} />
          <path
            className="text-[#FF5A00]"
            strokeWidth="4.2"
            stroke="currentColor"
            fill="none"
            strokeDasharray="100"
            strokeDashoffset={100 - pct}
            d={ring}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="cert-donut-value font-heading font-black leading-none text-black">{pct}%</span>
        </div>
      </div>
    </div>
  );
}

export function CertificateCard({ cert, nodeRef, verifyUrl }) {
  const isPassed = cert.accuracy >= 40;
  const formattedDate = cert.created_date
    ? new Date(cert.created_date).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '—';

  return (
    <div
      ref={nodeRef}
      className="certificate-paper relative mx-auto flex aspect-[1.414/1] w-full min-w-0 max-w-[1123px] flex-col overflow-hidden rounded-none border-4 border-black bg-white text-gray-900 shadow-[8px_8px_0px_#000000]"
    >
      <style>{CERTIFICATE_STYLES}</style>
      <div className="cert-frame pointer-events-none absolute border-2 border-gray-200" aria-hidden="true" />

      {/* Header */}
      <div className="relative z-10 flex items-start justify-between gap-1 border-b-2 border-gray-200 pb-1">
        <div className="flex min-w-0 items-center gap-1">
          <div className="cert-logo flex shrink-0 items-center justify-center rounded-none border-2 border-black bg-black text-white shadow-[2px_2px_0px_#000000]">
            <TrendingUp className="text-[#FF5A00]" />
          </div>
          <div className="min-w-0">
            <p className="cert-brand font-heading truncate font-black uppercase tracking-tight text-gray-950">
              FINANCE QUEST
            </p>
            <p className="cert-subbrand truncate font-bold uppercase tracking-[0.2em] text-gray-500">
              Finance Fundamentals
            </p>
          </div>
        </div>
        <div className="cert-right shrink-0 text-right text-gray-400">
          <p className="font-black uppercase tracking-[0.25em]">Certificate</p>
          <p className="font-heading font-black uppercase tracking-wider text-gray-900">
            of achievement
          </p>
        </div>
      </div>

      {/* Body */}
      <div className="relative z-10 flex flex-1 items-center justify-center gap-1">
        <div className="min-w-0 flex-1 text-center">
          <p className="cert-eyebrow font-black uppercase tracking-[0.3em] text-[#FF5A00]">
            Certificate of achievement
          </p>
          <p className="cert-this mt-1 font-black uppercase tracking-[0.25em] text-gray-400">
            This certifies that
          </p>
          <p className="cert-name mt-0.5 break-words font-heading font-black uppercase tracking-wide text-gray-950">
            {cert.holder_name}
          </p>
          <div className="cert-rule mx-auto bg-[#FF5A00]" />
          <p className="cert-narrative mx-auto mt-1 max-w-[72%] font-semibold leading-snug text-gray-700">
            has earned grade{' '}
            <span className="font-black uppercase text-[#FF5A00]">{performanceGradeLabel(cert.accuracy)}</span>{' '}
            in the Class 12 finance fundamentals assessment of Finance Quest with an accuracy of{' '}
            <span className="font-black text-black">{cert.accuracy}%</span>.
          </p>
        </div>
        <AccuracyDonut accuracy={cert.accuracy} />
      </div>

      {/* Stats cards */}
      <div className="cert-stats relative z-10 grid grid-cols-4 text-center">
        {[
          {
            label: 'Grade',
            value: performanceGradeLabel(cert.accuracy),
            bg: 'bg-[#FF5A00] text-white',
          },
          { label: 'Accuracy', value: `${cert.accuracy}%`, bg: 'bg-sky-100 text-sky-950' },
          { label: 'Time taken', value: formatDuration(cert.duration_seconds), bg: 'bg-white text-black' },
          { label: 'Result', value: isPassed ? 'PASSED' : 'NOT PASSED', bg: 'bg-orange-100 text-orange-950' },
        ].map((item) => (
          <div
            key={item.label}
            className={cn('cert-stat rounded-none border-2 border-black shadow-[2px_2px_0px_#000000]', item.bg)}
          >
            <p className="cert-stat-value truncate font-heading font-black">{item.value}</p>
            <p className="cert-stat-label truncate font-black uppercase tracking-wider opacity-80">
              {item.label}
            </p>
          </div>
        ))}
      </div>

      {/* Standards note */}
      <p className="cert-note relative z-10 mx-auto mt-1 max-w-[82%] text-center font-medium leading-snug text-gray-500">
        Assessed against openly licensed Class 12 commerce finance questions stored in our
        database. Pass mark <span className="font-black text-black">40%</span> at Class 12.
      </p>

      {/* Certificate ID / verification */}
      <div className="cert-foot relative z-10 mt-1 flex items-end justify-between gap-1 border-t-2 border-gray-200 pt-1 text-gray-600">
        <div className="min-w-0">
          <p className="truncate">
            Certificate ID:{' '}
            <span className="font-mono font-black text-gray-950">
              {cert.cert_id.slice(0, 8).toUpperCase()}
            </span>
          </p>
          <p className="truncate">
            Issued: <span className="font-bold text-gray-950">{formattedDate}</span>
          </p>
        </div>
        <div className="min-w-0 text-right">
          <a
            href={verifyUrl}
            target="_blank"
            rel="noreferrer"
            className="cert-verify block break-all font-bold text-sky-700 underline decoration-sky-700 underline-offset-2 hover:text-sky-900"
          >
            <span className="cert-verify-full">{verifyUrl}</span>
            <span className="cert-verify-short">finance-quest.pages.dev</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export default function CertificatePage() {
  const { certId } = useParams();
  const certRef = useRef(null);
  const [cert, setCert] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [downloading, setDownloading] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!certId) {
      setLoaded(true);
      return undefined;
    }
    getCertificate(certId).then((found) => {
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
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center bg-white px-6 text-center">
        <h1 className="font-heading text-lg font-black uppercase text-black">
          Certificate not found
        </h1>
        <p className="mt-2 text-xs font-medium text-gray-500">
          This certificate may have expired or was created on another device.
        </p>
        <Link to="/" className="mt-4 text-xs font-black uppercase text-black hover:underline">
          Take the quiz
        </Link>
      </div>
    );
  }

  const verifyUrl = `${SITE_URL}/verify/${cert.cert_id}`;
  const fileName = `finance-quest-certificate-${cert.cert_id.slice(0, 8)}`;

  const handleDownload = async (format) => {
    if (!certRef.current) return;
    setDownloading(format);
    try {
      const canvas = await html2canvas(certRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false,
      });

      if (format === 'png') {
        const link = document.createElement('a');
        link.download = `${fileName}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      } else {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({
          orientation: 'landscape',
          unit: 'pt',
          format: 'a4',
        });
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const scale = Math.min(pageWidth / canvas.width, pageHeight / canvas.height);
        const w = canvas.width * scale;
        const h = canvas.height * scale;
        pdf.addImage(imgData, 'PNG', (pageWidth - w) / 2, (pageHeight - h) / 2, w, h);
        const link = document.createElement('a');
        link.download = `${fileName}.pdf`;
        link.href = pdf.output('datauristring');
        link.click();
      }
    } catch (err) {
      console.error('Export error:', err);
    } finally {
      setDownloading('');
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleCopyRecovery = async () => {
    try {
      await navigator.clipboard.writeText(cert?.recovery_code || '');
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <div className="min-h-screen lively-bg pb-20 text-black">
      <div className="mx-auto max-w-[1200px] px-4 pt-6 sm:px-5 sm:pt-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-black uppercase text-black transition hover:text-[#FF5A00]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Finance Quest
        </Link>

        <div className="mt-6 overflow-x-auto rounded-none border-2 border-gray-300 bg-white p-3 shadow-[4px_4px_0px_#000000] sm:p-6">
          <CertificateCard cert={cert} nodeRef={certRef} verifyUrl={verifyUrl} />
        </div>

        {/* Action buttons */}
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleDownload('pdf')}
            disabled={Boolean(downloading)}
            className="flex w-full cursor-pointer items-center justify-center rounded-none border-2 border-black bg-[#FF5A00] px-4 py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-[4px_4px_0px_#000000] transition hover:bg-[#E04F00] disabled:opacity-50"
          >
            {downloading === 'pdf' ? (
              <LoaderCircle className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-1.5 h-4 w-4" />
            )}
            Download PDF
          </button>
          <button
            type="button"
            onClick={() => handleDownload('png')}
            disabled={Boolean(downloading)}
            className="flex w-full cursor-pointer items-center justify-center rounded-none border-2 border-black bg-sky-100 px-4 py-3.5 text-sm font-black uppercase tracking-wider text-sky-950 shadow-[4px_4px_0px_#000000] transition hover:bg-sky-200 disabled:opacity-50"
          >
            {downloading === 'png' ? (
              <LoaderCircle className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <ImageIcon className="mr-1.5 h-4 w-4" />
            )}
            Download image
          </button>
        </div>

        {/* Verification link */}
        <div className="mt-3.5 rounded-none border-2 border-black bg-white p-4 shadow-[3px_3px_0px_#000000]">
          <p className="text-[10px] font-black uppercase tracking-wider text-gray-500">
            Public verification link
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <a
              href={verifyUrl}
              className="min-w-0 flex-1 break-all font-mono text-[11px] font-bold leading-snug text-sky-700 underline decoration-sky-700 underline-offset-2 hover:text-sky-900 sm:text-xs"
            >
              {verifyUrl}
            </a>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex cursor-pointer items-center justify-center rounded-none border-2 border-black bg-gray-100 p-2 text-black shadow-[2px_2px_0px_#000000] transition hover:bg-black hover:text-white"
              title="Copy link"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {cert.recovery_code && (
          <div className="mt-3.5 rounded-none border-2 border-black bg-sky-100 p-4 shadow-[3px_3px_0px_#000000]">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <p className="text-[10px] font-black uppercase tracking-wider text-sky-950">
                Your recovery code · save it somewhere safe
              </p>
              <p className="text-[9px] font-black uppercase tracking-wider text-sky-800">
                Saved on this device
              </p>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <code className="min-w-0 flex-1 break-all font-mono text-xl font-black tracking-widest text-black">
                {cert.recovery_code}
              </code>
              <button
                type="button"
                onClick={handleCopyRecovery}
                className="inline-flex cursor-pointer items-center justify-center rounded-none border-2 border-black bg-white p-2 text-black shadow-[2px_2px_0px_#000000] transition hover:bg-gray-50"
                title="Copy recovery code"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
            <p className="mt-1 text-[10px] font-medium text-sky-900">
              Use it with the name on this certificate at the recovery page, from any device.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
