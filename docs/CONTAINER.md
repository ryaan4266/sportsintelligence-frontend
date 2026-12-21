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
VITE_API_BASE_URL=https://<approved-backend-host> \
  VITE_PUBLIC_ACCOUNTS_ENABLED=false npm run build
```

Publish `dist/` only. Cloudflare Pages serves existing assets directly and returns
`index.html` for unmatched BrowserRouter routes through its native SPA fallback.
Keep the build free of a catch-all rewrite and a top-level `404.html` so this
behavior is preserved. `public/_headers` applies the baseline browser security
headers. [Cloudflare Pages SPA rendering](https://developers.cloudflare.com/pages/configuration/serving-pages/#single-page-application-spa-rendering)

Configure the backend's `FRONTEND_URL` to the exact static-site origin. Do not place
provider, PostgreSQL, or JWT secrets in Vite variables because all `VITE_*` values
are public browser configuration.

The public demo build hides account and watchlist routes and controls by default.
The API must also disable these features with `PUBLIC_ACCOUNTS_ENABLED=false`.
Local Vite development enables the account UI by default. For a separately
approved account-enabled container, pass `--build-arg VITE_PUBLIC_ACCOUNTS_ENABLED=true`
and enable the corresponding backend setting.

A production build with a split HTTPS API waits up to 90 seconds for a response,
including backend wake-up. Visitors can retry a temporary error from the affected
page. The frontend makes no background requests to keep the service awake.

The proposed zero-dollar split-host workflow, database isolation policy, quota
limits, and approval sequence are documented in the backend repository's
`docs/DEPLOYMENT.md`.
