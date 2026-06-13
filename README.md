# Fingerprint Admin Panel

Next.js 14 (App Router) admin UI for the Fingerprint backend.

- Sign in with the admin credentials seeded by the backend
  (default `admin` / `admin` — change via `ADMIN_USERNAME` / `ADMIN_PASSWORD` env vars on the backend).
- **Users** page: create, deactivate, delete app users.
- **Scans** page: browse every fingerprint upload across the org;
  open one to view + download the original photo and the extracted ridge image.

## Setup

```bash
cd fingerprint-admin
npm install
```

Point the panel at your backend (defaults to `http://localhost:8000`):

```bash
echo 'NEXT_PUBLIC_API_BASE_URL=http://localhost:8000' > .env.local
```

## Develop

```bash
npm run dev
# open http://localhost:3000
```

## Production build

```bash
npm run build
npm start
```

## Architecture

- `app/login` — sign-in form, drops JWT in `localStorage`.
- `components/Shell.tsx` — sidebar + sign-out, gates every authed route.
- `lib/api.ts` — typed wrapper around the FastAPI routes; auto-redirects to `/login` on 401.
- Tailwind for styling, no other UI dependency.

Only `admin`-role users can sign in here. `user`-role accounts get a 403 from `/v1/admin/users` and are bounced back to the login screen.
