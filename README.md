# Athena Hidden Gems Frontend

React and TypeScript foundation for Athena's NCAA Hidden Gems transition. Phase 0C
uses a temporary homepage and preserves authentication while retired NBA game,
simulation, and analysis experiences remain unavailable.

## Preserved foundation

- React Router, responsive layout, loading/error/empty states, and `PageHeader`
- Registration, login, account, protected-route, and session-token handling
- Reusable player cards, player profile presentation, search, and pagination
- Reusable statistical cards and `PlayerTrendChart`
- Vite, TypeScript, Tailwind, nginx, Docker, and automated test infrastructure

Player and team directory source is retained for later NCAA adaptation but is not
registered in public navigation during this cleanup milestone.

## Local setup

```bash
npm ci
cp .env.example .env
npm run dev
```

## Validation

```bash
npm test
npm run build
git diff --check
```

`VITE_API_BASE_URL` selects the browser-visible FastAPI base URL. No provider
credentials belong in the frontend environment or bundle.
