# Frontend container

The multi-stage image builds the Vite application and serves it with unprivileged
nginx on port 8080. Set `VITE_API_BASE_URL` at build time; the sibling backend
repository's Compose stack uses `/api` and provides the deployment procedure.

```bash
docker build --build-arg VITE_API_BASE_URL=/api -t athena-hidden-gems-frontend .
```

nginx serves the SPA, proxies `/api/*` to FastAPI, and exposes `/healthz` for
container liveness. The image contains no database or provider credentials.

## Split static hosting

The same application can be built for a separate static host:

```bash
VITE_API_BASE_URL=https://<approved-backend-host> npm run build
```

Publish `dist/` only. `public/_redirects` is copied into the build to preserve
BrowserRouter deep links, while `public/_headers` applies the baseline headers used
by Cloudflare Pages. Configure the backend's `FRONTEND_URL` to the exact static-site
origin. Do not place provider, PostgreSQL, or JWT secrets in Vite variables because
all `VITE_*` values are public browser configuration.

The proposed zero-dollar split-host workflow, database isolation policy, quota
limits, and approval sequence are documented in the backend repository's
`docs/DEPLOYMENT.md`.
