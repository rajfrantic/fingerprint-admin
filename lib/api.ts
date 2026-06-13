/**
 * Tiny typed client for the Fingerprint backend.
 *
 * Token lives in localStorage; every request attaches the Bearer header
 * automatically. A 401 response triggers a logout + redirect to /login.
 */

const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

const TOKEN_KEY = 'fp_admin_token';
const USER_KEY = 'fp_admin_user';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Role = 'admin' | 'user';

export interface User {
  id: string;
  username: string;
  role: Role;
  active: boolean;
  created_at: string;
  created_by: string;
  last_login_at: string | null;
}

export interface CurrentUser {
  id: string;
  username: string;
  role: Role;
}

export interface ScanMeta {
  scan_id: string;
  user_name: string;
  source: 'sensor' | 'camera';
  image_format: string;
  nfiq2_score: number;
  minutiae_count: number;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
    public details?: unknown,
  ) {
    super(message);
  }
}

// ---------------------------------------------------------------------------
// Token storage
// ---------------------------------------------------------------------------

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getCachedUser(): CurrentUser | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_KEY);
  return raw ? (JSON.parse(raw) as CurrentUser) : null;
}

export function setCachedUser(u: CurrentUser) {
  localStorage.setItem(USER_KEY, JSON.stringify(u));
}

// ---------------------------------------------------------------------------
// HTTP
// ---------------------------------------------------------------------------

async function request<T>(
  path: string,
  init: RequestInit = {},
  options: { raw?: boolean } = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const tok = getToken();
  if (tok) headers.set('Authorization', `Bearer ${tok}`);

  const res = await fetch(`${BASE_URL}${path}`, { ...init, headers });
  if (res.status === 401) {
    clearToken();
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      window.location.href = '/login';
    }
    throw new ApiError('UNAUTHORIZED', 'Session expired', 401);
  }
  if (options.raw) return res as unknown as T;
  if (res.status === 204) return undefined as unknown as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const err = body?.error;
    throw new ApiError(
      err?.code ?? 'UNKNOWN',
      err?.message ?? res.statusText,
      res.status,
      err?.details,
    );
  }
  return body as T;
}

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

export const api = {
  login: (username: string, password: string) =>
    request<TokenResponse>('/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  me: () => request<CurrentUser>('/v1/auth/me'),

  listUsers: () => request<{ users: User[] }>('/v1/admin/users'),

  createUser: (data: { username: string; password: string; role: Role }) =>
    request<User>('/v1/admin/users', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateUser: (
    id: string,
    data: { role?: Role; active?: boolean; password?: string },
  ) =>
    request<User>(`/v1/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteUser: (id: string) =>
    request<void>(`/v1/admin/users/${id}`, { method: 'DELETE' }),

  listScans: (source?: 'sensor' | 'camera') => {
    const q = source ? `?source=${source}&limit=500` : '?limit=500';
    return request<{ scans: ScanMeta[] }>(`/v1/scans${q}`);
  },

  scanImageUrl: (id: string) =>
    `${BASE_URL}/v1/scans/${id}/image`,

  extractedImageUrl: (id: string) =>
    `${BASE_URL}/v1/scans/${id}/extracted`,

  deleteScan: (id: string) =>
    request<void>(`/v1/scans/${id}`, { method: 'DELETE' }),

  /** Fetch a scan image as a blob — needed because the <img> tag can't
   *  attach Authorization headers. */
  fetchScanBlob: async (path: string): Promise<Blob> => {
    const res = await fetch(`${BASE_URL}${path}`, {
      headers: { Authorization: `Bearer ${getToken() ?? ''}` },
    });
    if (!res.ok) throw new ApiError('FETCH', 'Image fetch failed', res.status);
    return res.blob();
  },
};
