# Athena Hidden Gems Frontend

React and TypeScript foundation for Athena's NCAA Hidden Gems player-discovery
experience. Phase 0D establishes the product identity, navigation, methodology,
and data-ready page layouts without presenting unverified NCAA information.

## Preserved foundation

- React Router, responsive layout, loading/error/empty states, and `PageHeader`
- Registration, login, account, protected-route, and session-token handling
- Reusable player cards, player profile presentation, search, and pagination
- Reusable statistical cards and `PlayerTrendChart`
- Vite, TypeScript, Tailwind, nginx, Docker, and automated test infrastructure

Current routes include the homepage, rankings, player explorer, comparison,
methodology, protected watchlist, authentication, and protected account pages.
Data-dependent views explicitly remain unavailable until a source and analytical
method have been verified.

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
