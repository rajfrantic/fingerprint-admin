'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import Shell from '@/components/Shell';
import { api } from '@/lib/api';

export default function ScanDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  const id = params.id;
  const [original, setOriginal] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [origBlob, extBlob] = await Promise.allSettled([
        api.fetchScanBlob(`/v1/scans/${id}/image`),
        api.fetchScanBlob(`/v1/scans/${id}/extracted`),
      ]);
      if (origBlob.status === 'fulfilled') {
        setOriginal(URL.createObjectURL(origBlob.value));
      }
      if (extBlob.status === 'fulfilled') {
        setExtracted(URL.createObjectURL(extBlob.value));
      } else {
        // It's OK if extracted is missing on older scans.
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load scan');
    }
  }, [id]);

  useEffect(() => {
    load();
    return () => {
      if (original) URL.revokeObjectURL(original);
      if (extracted) URL.revokeObjectURL(extracted);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function download(url: string | null, filename: string) {
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
  }

  async function destroy() {
    if (!confirm('Delete this scan permanently?')) return;
    setBusy(true);
    try {
      await api.deleteScan(id);
      router.push('/scans');
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Delete failed');
      setBusy(false);
    }
  }

  return (
    <Shell>
      <div className="p-8 max-w-5xl">
        <div className="mb-6">
          <Link
            href="/scans"
            className="text-sm text-slate-500 hover:text-slate-700"
          >
            ← All scans
          </Link>
          <h1 className="text-2xl font-semibold mt-2">Scan {id}</h1>
        </div>

        {error && (
          <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <ImagePanel
            title="Original capture"
            url={original}
            onDownload={() => download(original, `${id}-original`)}
          />
          <ImagePanel
            title="Extracted fingerprint"
            url={extracted}
            onDownload={() => download(extracted, `${id}-extracted.png`)}
            placeholder="Not stored for this scan"
          />
        </div>

        <div className="flex justify-end">
          <button
            onClick={destroy}
            disabled={busy}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-60"
          >
            {busy ? 'Deleting…' : 'Delete scan'}
          </button>
        </div>
      </div>
    </Shell>
  );
}

function ImagePanel({
  title,
  url,
  onDownload,
  placeholder,
}: {
  title: string;
  url: string | null;
  onDownload: () => void;
  placeholder?: string;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
        <span className="text-sm font-medium">{title}</span>
        {url && (
          <button
            onClick={onDownload}
            className="text-xs bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-md font-medium"
          >
            ⬇ Download
          </button>
        )}
      </div>
      <div className="aspect-[3/4] bg-slate-50 grid place-items-center">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={title}
            className="max-w-full max-h-full object-contain"
          />
        ) : (
          <span className="text-xs text-slate-400">
            {placeholder ?? 'Loading…'}
          </span>
        )}
      </div>
    </div>
  );
}
