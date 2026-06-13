'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, clearToken, CurrentUser, getCachedUser, getToken } from '@/lib/api';

export default function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [me, setMe] = useState<CurrentUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    // Use cached identity first so the header doesn't flicker, then refresh.
    const cached = getCachedUser();
    if (cached) setMe(cached);
    api
      .me()
      .then((u) => {
        setMe(u);
        if (u.role !== 'admin') {
          clearToken();
          router.replace('/login');
        }
        setReady(true);
      })
      .catch(() => {
        clearToken();
        router.replace('/login');
      });
  }, [router]);

  function logout() {
    clearToken();
    router.replace('/login');
  }

  if (!ready && !me) {
    return (
      <div className="min-h-screen grid place-items-center text-slate-500">
        Loading…
      </div>
    );
  }

  const nav = [
    { href: '/users', label: 'Users' },
    { href: '/scans', label: 'Scans' },
  ];

  return (
    <div className="min-h-screen flex">
      <aside className="w-60 bg-white border-r border-slate-200 flex flex-col">
        <div className="px-5 py-5 border-b border-slate-200 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white grid place-items-center font-semibold">
            FP
          </div>
          <div>
            <div className="text-sm font-semibold">Fingerprint</div>
            <div className="text-xs text-slate-500">Admin</div>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {nav.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={
                  'block px-3 py-2 rounded-md text-sm font-medium ' +
                  (active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-700 hover:bg-slate-100')
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-slate-200">
          <div className="px-3 py-2">
            <div className="text-sm font-medium">{me?.username ?? '—'}</div>
            <div className="text-xs text-slate-500">{me?.role ?? ''}</div>
          </div>
          <button
            onClick={logout}
            className="w-full text-left px-3 py-2 rounded-md text-sm text-slate-700 hover:bg-slate-100"
          >
            Sign out
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
