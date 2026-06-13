'use client';

import { useCallback, useEffect, useState } from 'react';
import Shell from '@/components/Shell';
import { api, User } from '@/lib/api';

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listUsers();
      setUsers(res.users);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Shell>
      <div className="p-8 max-w-5xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold">Users</h1>
            <p className="text-sm text-slate-500">
              People who can sign in to the mobile app or this panel.
            </p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium"
          >
            + Add user
          </button>
        </div>

        {error && (
          <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
            {error}
          </div>
        )}

        {showForm && (
          <CreateUserForm
            onCreated={async () => {
              setShowForm(false);
              await load();
            }}
            onCancel={() => setShowForm(false)}
          />
        )}

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {loading ? (
            <div className="p-6 text-sm text-slate-500">Loading…</div>
          ) : users.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">No users yet.</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-left text-xs uppercase text-slate-500">
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Active</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Last login</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <UserRow key={u.id} user={u} onChange={load} />
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Shell>
  );
}

// ---------------------------------------------------------------------------

function CreateUserForm({
  onCreated,
  onCancel,
}: {
  onCreated: () => void;
  onCancel: () => void;
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'user'>('user');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await api.createUser({ username, password, role });
      onCreated();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Create failed');
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="bg-white border border-slate-200 rounded-lg p-5 mb-6 grid grid-cols-1 sm:grid-cols-4 gap-3"
    >
      <input
        placeholder="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        className="border border-slate-300 rounded-md px-3 py-2 text-sm"
        required
        minLength={3}
      />
      <input
        type="password"
        placeholder="Password (min 8 chars)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="border border-slate-300 rounded-md px-3 py-2 text-sm"
        required
        minLength={8}
      />
      <select
        value={role}
        onChange={(e) => setRole(e.target.value as 'admin' | 'user')}
        className="border border-slate-300 rounded-md px-3 py-2 text-sm"
      >
        <option value="user">user</option>
        <option value="admin">admin</option>
      </select>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-60"
        >
          {busy ? 'Creating…' : 'Create'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="border border-slate-300 text-slate-700 px-4 py-2 rounded-md text-sm"
        >
          Cancel
        </button>
      </div>
      {err && (
        <div className="sm:col-span-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
          {err}
        </div>
      )}
    </form>
  );
}

function UserRow({ user, onChange }: { user: User; onChange: () => void }) {
  const [busy, setBusy] = useState(false);

  async function toggleActive() {
    setBusy(true);
    try {
      await api.updateUser(user.id, { active: !user.active });
      onChange();
    } finally {
      setBusy(false);
    }
  }

  async function destroy() {
    if (!confirm(`Delete user "${user.username}"? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await api.deleteUser(user.id);
      onChange();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Delete failed');
      setBusy(false);
    }
  }

  return (
    <tr className="border-t border-slate-100">
      <td className="px-4 py-3 font-medium">{user.username}</td>
      <td className="px-4 py-3">
        <span
          className={
            'inline-block px-2 py-0.5 rounded-full text-xs font-medium ' +
            (user.role === 'admin'
              ? 'bg-purple-100 text-purple-700'
              : 'bg-slate-100 text-slate-700')
          }
        >
          {user.role}
        </span>
      </td>
      <td className="px-4 py-3">
        <span
          className={
            'inline-block px-2 py-0.5 rounded-full text-xs font-medium ' +
            (user.active
              ? 'bg-green-100 text-green-700'
              : 'bg-red-100 text-red-700')
          }
        >
          {user.active ? 'yes' : 'no'}
        </span>
      </td>
      <td className="px-4 py-3 text-slate-500 text-xs">
        {fmtDate(user.created_at)}
      </td>
      <td className="px-4 py-3 text-slate-500 text-xs">
        {user.last_login_at ? fmtDate(user.last_login_at) : '—'}
      </td>
      <td className="px-4 py-3 text-right">
        <button
          onClick={toggleActive}
          disabled={busy}
          className="text-xs text-slate-700 hover:text-slate-900 mr-3 disabled:opacity-50"
        >
          {user.active ? 'Deactivate' : 'Activate'}
        </button>
        <button
          onClick={destroy}
          disabled={busy}
          className="text-xs text-red-600 hover:text-red-700 disabled:opacity-50"
        >
          Delete
        </button>
      </td>
    </tr>
  );
}

function fmtDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString();
  } catch {
    return iso;
  }
}
