# Athena Sports Intelligence — Frontend

Athena is a React sports-intelligence interface for provider-backed NBA teams,
a searchable historical player catalog, scheduled and completed games,
score-supported analytics, authenticated accounts, automated game summaries,
and an explicitly simulated WebSocket game lab.

The product is designed to be honest about evidence. A catalog association is
not presented as a current roster assignment, an unverified activity status is
not called retirement, missing box scores are not rendered as zeroes, and
simulation output is never presented as a live NBA feed.

## Product features

- Browse NBA franchises with conference and division context.
- Search and filter thousands of player catalog records using backend pagination.
- Distinguish verified activity, unverified activity, historical team
  associations, and verified-current affiliations.
- Review scheduled and completed games with nullable-score handling.
- View team, player, and game analytics only when their source data is available.
- Run a WebSocket simulation with connection, reconnecting, unavailable, and
  disconnected states clearly labeled.
- Request local deterministic or optional external-provider game analysis; the
  response identifies its source and is limited to submitted game evidence.
- Register, sign in, restore a session, access a protected account page, and log
  out. Access tokens are held in `sessionStorage`, not long-lived browser storage.
- Route-level code splitting keeps chart-heavy game pages out of the initial bundle.

## Architecture

```mermaid
flowchart LR
  DB[(PostgreSQL)] --> ORM[SQLAlchemy models]
  ORM --> SVC[Queries and services]
  SVC --> API[FastAPI routes and Pydantic responses]
  API -->|JSON /api| AX[Axios client]
  AX --> RH[React hooks and state]
  RH --> UI[React components]
  UI --> B[Browser]
  API -->|Simulated updates /ws| WS[WebSocket hook]
  WS --> UI
```

The backend provider abstraction supplies real team, catalog-player, and game
records. React consumes typed contracts through the centralized Axios client.
WebSocket simulation is a separate path: it starts from 0–0, is labeled
`simulation`, and does not overwrite stored game outcomes or statistics.

## Technology

- React 19, TypeScript, React Router, Vite
- Tailwind CSS, Axios, and Recharts
- Node's built-in test runner with Vite SSR for component contract tests
- Unprivileged nginx production container

## Local development

Requirements: Node.js 22+, npm, and the Athena backend running locally.

```bash
npm ci
cp .env.example .env
npm run dev
```

Vite prints the browser URL. The default local environment connects to FastAPI
at `http://localhost:8000`.

### Browser-visible environment variables

| Variable | Purpose | Local default |
| --- | --- | --- |
| `VITE_API_BASE_URL` | HTTP API base; relative values such as `/api` are supported | `http://localhost:8000` |
| `VITE_WS_BASE_URL` | Optional WebSocket base; `/ws` enables the same-origin proxy | Derived from the API URL in development; `/ws` in production |

All `VITE_*` values are public at build time. Never place database credentials,
JWT secrets, NBA provider keys, passwords, or other secrets in them.

## Quality checks

```bash
npm test
npx --no-install tsc -b --pretty false
npm run build
git diff --check
```

`npm run build` includes TypeScript project validation. The repository currently
has no ESLint script; CI runs type checking, tests, and a production build. The
workflow is in `.github/workflows/ci.yml` and requires no paid service or provider
API key.

## Containers and deployment

The production image builds static assets and serves them from an unprivileged
nginx process on port 8080. nginx proxies `/api/*` to FastAPI, upgrades `/ws/*`
for WebSockets, exposes `/healthz`, and falls back to `index.html` for client-side
routing.

```bash
docker build --build-arg VITE_API_BASE_URL=/api -t athena-frontend .
```

Use the canonical Compose project in the sibling backend repository to run the
frontend, FastAPI, and PostgreSQL together. See [docs/CONTAINER.md](docs/CONTAINER.md)
and the backend's `docs/DEPLOYMENT.md`. Database migrations are an explicit
backend release step; the frontend never migrates, seeds, resets, or owns the
database.

Public deployment still requires an operator-controlled host, HTTPS termination,
persistent PostgreSQL storage, environment-managed backend secrets, backups, and
a browser-reachable origin. This repository is deployment-ready; it does not
claim that a public deployment exists.

## Data semantics and known limitations

- The free player catalog contains historical records and does not by itself
  establish current NBA activity or roster membership.
- `unverified` means unknown. It does not mean retired, inactive, or a free agent.
- Team detail renders a current roster only when the backend marks that roster
  verified. Otherwise it explains why the roster is unavailable.
- The verified free integration does not provide the player box-score endpoint
  used for detailed player analytics. Those views display an unavailable state
  instead of invented values or zero-filled charts.
- Team score summaries can still be computed from completed games with valid scores.
- The WebSocket experience is a deterministic simulation, not real-time NBA
  data. Missing verified rosters produce a graceful unavailable state.
- Automated analysis uses only the submitted game snapshot. Local deterministic
  analysis requires no paid AI provider; optional external-provider output is
  explicitly identified by the API response.
- Data freshness depends on the backend synchronization process; the frontend
  does not call the NBA provider directly.

## Authentication and security

The frontend calls `/auth/register`, `/auth/login`, and `/auth/me`. The shared
Axios client attaches the bearer token to API requests, and `AuthContext` verifies
the stored token with `/auth/me` after refresh. Registration does not
automatically sign in. `/account` is protected; browsing routes remain public.

Production deployments should use HTTPS/WSS, a restrictive backend CORS policy,
strong environment-managed JWT secrets, secure database credentials, and an
external reverse proxy with sensible request limits. Frontend validation improves
feedback but never replaces backend authorization or input validation.

## Troubleshooting

- **Backend could not be reached:** confirm FastAPI is running and
  `VITE_API_BASE_URL` is browser-reachable; restart Vite after changing `.env`.
- **WebSocket stays disconnected:** check `VITE_WS_BASE_URL`, reverse-proxy
  upgrade headers, and whether verified simulation rosters are available.
- **Empty directories:** synchronize provider data through the backend. Do not
  run legacy demo seeds against a provider-backed database.
- **Direct URL returns 404 in production:** configure the static host to fall
  back to `index.html`; the included nginx config already does this.
- **Analytics unavailable:** inspect the availability explanation. Missing
  player box scores are an expected free-provider limitation, not a value of zero.

## Portfolio summary

Athena demonstrates a typed React/FastAPI/PostgreSQL architecture that integrates
real provider-backed basketball records, uncertainty-aware data presentation,
secure token authentication, deterministic WebSocket simulation, graceful
degradation, container deployment, and automated quality checks under a
zero-dollar operating constraint.
