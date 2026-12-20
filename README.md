# Athena Hidden Gems

Athena Hidden Gems is a responsive NCAA men's basketball scouting interface for
finding, understanding, comparing, and saving players. It pairs conventional season
production with transparent Athena Impact and Breakout evidence while keeping model
limitations and source-data freshness visible.

The FastAPI/PostgreSQL service lives in
[`ryaan4266/sportsintelligence-backend`](https://github.com/ryaan4266/sportsintelligence-backend).

## Product tour

| Breakout Discovery | Player profile |
| --- | --- |
| ![Breakout Discovery](docs/screenshots/breakout-discovery.jpg) | ![Player profile](docs/screenshots/player-profile.jpg) |

| Player comparison | Private watchlist |
| --- | --- |
| ![Player comparison](docs/screenshots/player-comparison.jpg) | ![Private watchlist](docs/screenshots/watchlist.jpg) |

| Impact methodology | Breakout evidence |
| --- | --- |
| ![Impact Score evidence](docs/screenshots/impact-evidence.jpg) | ![Breakout evidence](docs/screenshots/breakout-evidence.jpg) |

Screenshots are captured from the actual local application using stored NCAA data.
They contain no private user information and do not imply live coverage.

## Features

- Player rankings with Athena Impact Score components and confidence
- Breakout Discovery with filters, pagination, evidence, and model-version labels
- Searchable NCAA player directory and detailed profiles
- Batched two- and three-player comparison with responsive charts
- JWT registration/login, protected routes, and refresh restoration
- Owner-isolated PostgreSQL watchlists with save/remove persistence
- Explicit loading, empty, error, retry, unavailable-data, and provisional states
- Separate latest-stored-game and evaluation-cutoff dates
- Desktop/mobile layouts with accessible, athlete-specific control labels

## Technology

React 19, TypeScript, Vite, React Router, Axios, Tailwind CSS, Recharts, Node's test
runner, nginx, Docker, and GitHub Actions.

```mermaid
flowchart LR
    B[Browser] --> V[React + TypeScript]
    V -->|HTTPS REST + JWT| A[FastAPI]
    A --> S[Analytics and auth services]
    S --> P[(PostgreSQL)]
```

The full ingestion, identity, statistical, and deployment architecture is documented
in the [backend architecture guide](https://github.com/ryaan4266/sportsintelligence-backend/blob/main/docs/ARCHITECTURE.md).

## Statistical communication

Impact is a deterministic seven-component season snapshot. Breakout v0.1 combines
recent improvement, role, efficiency, quality, sample confidence, and supporting
evidence. Neither score is a probability. The historical breakout evaluation is
exploratory and did not establish independent superiority over recent scoring.
Unavailable statistics remain unavailable rather than being shown as zero.

## Local setup

Requirements: Node 22+ and the running Athena backend.

```bash
npm ci
cp .env.example .env
npm run dev
```

`VITE_API_BASE_URL` accepts either the local backend origin, a public HTTPS API
origin for split hosting, or `/api` behind the supplied nginx proxy. No provider,
database, or JWT secrets belong in any Vite environment value.

## Verification

```bash
npm test
npm run build
npm audit --offline --omit=dev
git diff --check
```

The Phase 7 baseline passed 59 frontend tests and the production build. CI also runs
strict TypeScript validation on every pull request.

## Deployment preparation

The production build is static. Cloudflare Pages serves existing assets directly and
uses its native SPA fallback for BrowserRouter deep links. `public/_headers` applies
baseline browser security headers.
The Docker image provides an alternative non-root nginx deployment with SPA fallback,
same-origin `/api` proxying, and `/healthz`.

See [the frontend deployment notes](docs/CONTAINER.md) and the
[complete deployment guide](https://github.com/ryaan4266/sportsintelligence-backend/blob/main/docs/DEPLOYMENT.md).
No public deployment has been performed.

## Data and licensing

Athena is independent and unofficial. Source code, provider data, and third-party
branding have separate rights. No raw provider dataset, API key, database export, or
user information is included. Read [the data notice](DATA_NOTICE.md).

No open-source license has been granted at this checkpoint; all rights are reserved
until the owner approves a code license.

## Limitations

- The dataset is not live; each analytical response discloses its actual coverage.
- Breakout v0.1 is exploratory research, not a guaranteed forecast.
- Free hosting will sleep, cold-start, and enforce quotas.
- The project is not affiliated with the NCAA, teams, conferences, or data provider.
