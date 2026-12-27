# PyPasswordManager Web Frontend

A modern, minimalist React + TypeScript web frontend for the existing **PyPasswordManager** FastAPI backend.

- Backend repository: https://github.com/vardhon/PyPasswordManager
- Live API: https://pypasswordmanager.onrender.com
- API Docs: https://pypasswordmanager.onrender.com/docs

## Features

- **JWT authentication in memory** — Sign in (`POST /users/login` with form-encoded `username` and `password`) or register (`POST /users/signup` with JSON) with automatic sign-in on registration. Tokens are never saved to `localStorage`, `sessionStorage`, or `IndexedDB`.
- **Responsive three-panel vault** — Sidebar navigation, searchable credential list, and detail view on desktop; seamless list/detail/generator views on mobile and tablet.
- **Instant client-side search** — Fetches the complete credential metadata list once from `GET /passwords/` and filters titles and website URLs instantaneously in memory on every keystroke with zero search API requests, plus an explicit refresh control that preserves the active query and guards against outdated responses.
- **Master-password protected operations** — Decryption uses `POST /passwords/{id}/decrypt`. Editing decrypts the credential first so unchanged passwords are preserved accurately.
- **Auto-hide & inactivity lock** — Revealed passwords mask automatically after 30 seconds, decrypted state clears when switching items or leaving the vault, and an inactivity timer locks the vault and clears all memory state (configurable from 5 to 30 minutes).
- **Web Crypto password generator** — Generates 8–64 character passwords using `crypto.getRandomValues()` with unbiased rejection sampling, character-class toggles, strength feedback, copy button, and direct insertion into credential forms.
- **Dark and light themes** — Deep charcoal dark mode by default with an optional light theme.
- **Render cold-start handling** — Runs a single startup health check (`GET /`), shows a clear connecting/waking notice during cold starts, uses a 120-second request timeout, and provides manual retry controls without background keep-alive pings or duplicate retries of write operations.

## Security Notes

PyPasswordManager is an **educational password manager**, not an independently audited or zero-knowledge password vault. Encryption and decryption are performed server-side by the FastAPI backend.

Frontend safeguards:
- JWT tokens, master passwords, and decrypted credentials remain in React memory only.
- Sensitive modal inputs are cleared on submit, cancel, close, lock, or logout.
- Passwords are masked by default and automatically re-masked 30 seconds after reveal.
- Website links are strictly validated to allow only `http://` and `https://` URLs.
- No passwords, tokens, or sensitive request payloads are logged to the console.
- No third-party analytics or tracking scripts are included.

## Prerequisites

- Node.js 18 or later
- npm

## Installation & Environment Configuration

1. Install dependencies:

   ```bash
   npm install
   ```

2. Optionally configure the backend URL in a `.env` file (defaults to `https://pypasswordmanager.onrender.com`):

   ```bash
   cp .env.example .env
   ```

   Edit `.env`:

   ```env
   VITE_API_BASE_URL=https://pypasswordmanager.onrender.com
   ```

   > For remote production APIs, HTTPS is enforced automatically. HTTP is allowed only for `localhost` / `127.0.0.1` during local development.

## Local Development

```bash
npm run dev
```

Open the URL printed in your terminal (default `http://localhost:3000`).

## Production Build

```bash
npm run build
```

This creates a static production bundle in the `dist/` directory.

To preview the production build locally:

```bash
npm run preview
```

## Static Deployment

Because this project is a pure client-side Vite SPA (no Node.js server required), you can deploy `dist/` to any static hosting provider:

- **Vercel / Netlify / Cloudflare Pages**: Set build command to `npm run build`, output directory to `dist`, and configure `VITE_API_BASE_URL` if using a custom backend URL.
- **GitHub Pages / S3 / Nginx**: Serve the contents of `dist/` with HTTPS enabled and fallback routing to `index.html`.

Make sure the PyPasswordManager FastAPI backend has CORS configured to allow requests from your deployed frontend origin.
