'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, getToken, setToken, setCachedUser } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Already logged in? Skip the form.
  useEffect(() => {
    if (getToken()) router.replace('/users');
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const tok = await api.login(username, password);
      setToken(tok.access_token);
      const me = await api.me();
      if (me.role !== 'admin') {
        setError('This panel is for administrators only.');
        setBusy(false);
        return;
      }
      setCachedUser(me);
      router.replace('/users');
    } catch (e: unknown) {
      const msg =
        e instanceof Error
          ? e.message.includes('UNAUTHORIZED')
            ? 'Invalid username or password'
            : e.message
          : 'Login failed';
      setError(msg);
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm bg-white p-8 rounded-2xl shadow-sm border border-slate-200"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-indigo-600 text-white grid place-items-center font-semibold">
            FP
          </div>
          <div>
            <h1 className="text-lg font-semibold">Fingerprint Admin</h1>
            <p className="text-xs text-slate-500">Sign in to continue</p>
          </div>
        </div>

        <label className="block mb-3">
          <span className="text-sm font-medium text-slate-700">Username</span>
          <input
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
            required
          />
        </label>

        <label className="block mb-4">
          <span className="text-sm font-medium text-slate-700">Password</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
            required
          />
        </label>

        {error && (
          <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-md font-medium disabled:opacity-60"
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}
