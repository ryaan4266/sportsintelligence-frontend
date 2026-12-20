export const ROUTES = {
  home: '/',
  rankings: '/rankings',
  breakouts: '/breakouts',
  players: '/players',
  playerProfile: '/players/:athleteId',
  compare: '/compare',
  watchlist: '/watchlist',
  methodology: '/methodology',
  login: '/login',
  register: '/register',
  account: '/account',
} as const;

export const primaryNavigation = [
  { label: 'Rankings', to: ROUTES.rankings },
  { label: 'Breakouts', to: ROUTES.breakouts },
  { label: 'Players', to: ROUTES.players },
  { label: 'Compare', to: ROUTES.compare },
  { label: 'Watchlist', to: ROUTES.watchlist },
  { label: 'Methodology', to: ROUTES.methodology },
] as const;

export const protectedRoutes = [ROUTES.watchlist, ROUTES.account] as const;
