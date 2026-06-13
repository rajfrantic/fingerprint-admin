'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import Shell from '@/components/Shell';
import { api, ScanMeta } from '@/lib/api';

export default function ScansPage() {
  const [scans, setScans] = useState<ScanMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<'all' | 'sensor' | 'camera'>('all');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listScans(source === 'all' ? undefined : source);
      setScans(res.scans);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load scans');
    } finally {
      setLoading(false);
    }
  }, [source]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = scans.filter((s) =>
    search ? s.user_name.toLowerCase().includes(search.toLowerCase()) : true,
  );

  return (
    <Shell>
      <div className="p-8 max-w-6xl">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold">Scans</h1>
            <p className="text-sm text-slate-500">
              All fingerprints uploaded from the mobile app.
            </p>
          </div>
          <div className="flex gap-2">
            <select
              value={source}
              onChange={(e) =>
                setSource(e.target.value as 'all' | 'sensor' | 'camera')
              }
              className="border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
            >
              <option value="all">All sources</option>
              <option value="sensor">Sensor only</option>
              <option value="camera">Camera only</option>
            </select>
            <input
              placeholder="Search user…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border border-slate-300 rounded-md px-3 py-2 text-sm w-48"
            />
            <button
              onClick={load}
              className="border border-slate-300 text-slate-700 px-3 py-2 rounded-md text-sm hover:bg-slate-50"
            >
              ↻
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
            {error}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {loading ? (
            <div className="p-6 text-sm text-slate-500">Loading…</div>
          ) : filtered.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">No scans match.</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-left text-xs uppercase text-slate-500">
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">NFIQ2</th>
                  <th className="px-4 py-3">Minutiae</th>
                  <th className="px-4 py-3">Captured</th>
                  <th className="px-4 py-3 text-right">Open</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.scan_id} className="border-t border-slate-100">
                    <td className="px-4 py-3 font-medium">{s.user_name}</td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          'inline-block px-2 py-0.5 rounded-full text-xs font-medium ' +
                          (s.source === 'sensor'
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'bg-teal-100 text-teal-700')
                        }
                      >
                        {s.source}
                      </span>
                    </td>
                    <td className="px-4 py-3">{s.nfiq2_score}</td>
                    <td className="px-4 py-3">{s.minutiae_count}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">
                      {new Date(s.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/scans/${s.scan_id}`}
                        className="text-indigo-600 hover:text-indigo-700 text-sm"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Shell>
  );
}
