# ODMS Panel (frontend)

Web admin panel for ODMS. It talks only to the FastAPI backend (`odms-backend`); there is no server code here.

## Stack

- React + TypeScript, built with Vite
- Tailwind CSS v4 + shadcn/ui components (`src/components/ui`)
- React Router for pages, TanStack Query for server data, Zustand for the login session
- axios (`src/lib/api-client.ts`) adds the token and refreshes it on 401
- react-hook-form + zod for forms

## Run locally

```bash
npm install
cp .env.example .env   # adjust VITE_API_PROXY_TARGET if the backend is not on :8000
npm run dev            # http://localhost:5173
```

In dev, the browser calls `/api/...` on the Vite server and Vite forwards it to the backend, so no CORS setup is needed.

## Production

`npm run build` makes static files in `dist/`. `VITE_API_BASE_URL` is baked in at build time.
The web server must:

- serve `dist/` and send unknown paths to `index.html` (client-side routes like `/login`)
- forward `/api/` to the FastAPI backend, so the browser stays on one origin and needs no CORS

Apache example (inside the site's `<VirtualHost *:443>`):

```apache
DocumentRoot /var/www/odms-frontend/dist
<Directory /var/www/odms-frontend/dist>
    Require all granted
    FallbackResource /index.html
</Directory>

ProxyPreserveHost On
ProxyPass        /api/ http://127.0.0.1:6001/api/
ProxyPassReverse /api/ http://127.0.0.1:6001/api/
```

## Scripts

- `npm run dev`: dev server
- `npm run build`: type check + production build into `dist/`
- `npm run lint`: oxlint
- `npm run preview`: serve the built `dist/`

## Folder layout

```
src/
  app/              router
  assets/logo/      logo layers used by the animated logo
  components/ui/    shadcn/ui components (add more with `npx shadcn add <name>`)
  components/brand/ animated logo
  features/<name>/  one folder per feature: api.ts, hooks.ts, schemas.ts, types.ts, components/, pages/
  lib/              api client, query client, helpers
  stores/           Zustand stores (session only; server data stays in React Query)
  index.css         theme colors (ODMS palette) and animations
```
