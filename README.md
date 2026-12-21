# Athena Hidden Gems

Athena Hidden Gems is a responsive NCAA men's basketball scouting interface for
finding, understanding, comparing, and saving players. It pairs conventional season
production with transparent Athena Impact and Breakout evidence while keeping model
limitations and source-data freshness visible.

Athena is a completed, locally runnable portfolio application. The source
repositories are public, and the application runs against a private local database.
Public cloud hosting is deferred.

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
    V -->|REST + JWT| A[FastAPI]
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

Use Node.js 22 or newer and npm. Start FastAPI and PostgreSQL first. In a second
terminal, run these commands from the frontend repository. [Backend setup](https://github.com/ryaan4266/sportsintelligence-backend#local-development)

```bash
npm ci
test -f .env || cp .env.example .env
npm run dev -- --host localhost --port 5173 --strictPort
```

Open [http://localhost:5173](http://localhost:5173). Stop Vite with `Ctrl+C` in its
terminal and stop FastAPI with `Ctrl+C` in the backend terminal.

The example sets `VITE_API_BASE_URL=http://localhost:8000`. Set the backend's
`FRONTEND_URL` to the exact browser origin, including the port. Use
`VITE_PUBLIC_ACCOUNTS_ENABLED=true` in the frontend and
`PUBLIC_ACCOUNTS_ENABLED=true` in the backend for the full local experience.
Local development enables these features by default. Production builds require
explicit opt-in. All `VITE_*` settings are visible to the browser. Keep PostgreSQL
credentials, the JWT signing key, and any provider key on the backend.

The UI uses existing authorized NCAA records from the local database. Migrations
create an empty schema on a fresh database. Analytics pages need populated records,
and normal startup makes no provider requests. The optional historical Breakout
demo uses verified local data and `BREAKOUT_DEMO_SNAPSHOT=true` on the backend.
The UI shows the December 13, 2026 UTC evaluation cutoff and the latest stored
game separately. [Local snapshot setup](https://github.com/ryaan4266/sportsintelligence-backend/blob/main/docs/DEPLOYMENT.md#local-demonstration-database-and-breakout-smoke-test)

## Verification

```bash
npm test
npm run build
git diff --check
```

GitHub Actions runs TypeScript validation, the frontend tests, and the production
build on pull requests and pushes to `main`.

## Optional container and hosting paths

The [backend Compose stack](https://github.com/ryaan4266/sportsintelligence-backend/blob/main/docs/DEPLOYMENT.md#existing-single-host-local-demonstration)
is an alternative local setup with its own PostgreSQL volume. The frontend Docker
image uses non-root nginx, SPA fallback, same-origin `/api` proxying, and `/healthz`.

For future cloud hosting, see the preserved [frontend container notes](docs/CONTAINER.md)
and [deployment guide](https://github.com/ryaan4266/sportsintelligence-backend/blob/main/docs/DEPLOYMENT.md).

## Data and licensing

Athena is independent and unofficial. Source code, provider data, and third-party
branding have separate rights. No raw provider dataset, API key, database export, or
user information is included. Read [the data notice](DATA_NOTICE.md).

No open-source license has been granted at this checkpoint; all rights are reserved
until the owner approves a code license.

## Limitations

- The dataset is not live; each analytical response discloses its actual coverage.
- Breakout v0.1 is exploratory research, not a guaranteed forecast.
- The project is not affiliated with the NCAA, teams, conferences, or data provider.
