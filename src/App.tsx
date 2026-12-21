import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoadingState } from './components/status/RequestStates';
import { publicAccountsEnabled } from './config';
import { ROUTES } from './routes';

const Account = lazy(() =>
  import('./pages/Account').then(({ Account }) => ({ default: Account })),
);
const Home = lazy(() =>
  import('./pages/Home').then(({ Home }) => ({ default: Home })),
);
const Rankings = lazy(() =>
  import('./pages/Rankings').then(({ Rankings }) => ({ default: Rankings })),
);
const Breakouts = lazy(() =>
  import('./pages/Breakouts').then(({ Breakouts }) => ({ default: Breakouts })),
);
const PlayerExplorer = lazy(() =>
  import('./pages/PlayerExplorer').then(({ PlayerExplorer }) => ({
    default: PlayerExplorer,
  })),
);
const PlayerDetail = lazy(() =>
  import('./pages/PlayerDetail').then(({ PlayerDetail }) => ({
    default: PlayerDetail,
  })),
);
const Compare = lazy(() =>
  import('./pages/Compare').then(({ Compare }) => ({ default: Compare })),
);
const Watchlist = lazy(() =>
  import('./pages/Watchlist').then(({ Watchlist }) => ({ default: Watchlist })),
);
const Methodology = lazy(() =>
  import('./pages/Methodology').then(({ Methodology }) => ({
    default: Methodology,
  })),
);
const Login = lazy(() =>
  import('./pages/Login').then(({ Login }) => ({ default: Login })),
);
const Register = lazy(() =>
  import('./pages/Register').then(({ Register }) => ({ default: Register })),
);

export function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-slate-950 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content">
        <Suspense
          fallback={
            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
              <LoadingState label="Loading page..." />
            </div>
          }
        >
          <Routes>
            <Route path={ROUTES.home} element={<Home />} />
            <Route path={ROUTES.rankings} element={<Rankings />} />
            <Route path={ROUTES.breakouts} element={<Breakouts />} />
            <Route path={ROUTES.players} element={<PlayerExplorer />} />
            <Route path={ROUTES.playerProfile} element={<PlayerDetail />} />
            <Route path={ROUTES.compare} element={<Compare />} />
            <Route path={ROUTES.methodology} element={<Methodology />} />
            {publicAccountsEnabled ? (
              <>
                <Route path={ROUTES.login} element={<Login />} />
                <Route path={ROUTES.register} element={<Register />} />
                <Route element={<ProtectedRoute />}>
                  <Route path={ROUTES.watchlist} element={<Watchlist />} />
                  <Route path={ROUTES.account} element={<Account />} />
                </Route>
              </>
            ) : null}
            <Route path="*" element={<Navigate to={ROUTES.home} replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}
