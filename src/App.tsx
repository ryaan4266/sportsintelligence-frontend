import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoadingState } from './components/status/RequestStates';

const Account = lazy(() =>
  import('./pages/Account').then(({ Account }) => ({ default: Account })),
);
const GameDetail = lazy(() =>
  import('./pages/GameDetail').then(({ GameDetail }) => ({ default: GameDetail })),
);
const Games = lazy(() =>
  import('./pages/Games').then(({ Games }) => ({ default: Games })),
);
const Home = lazy(() =>
  import('./pages/Home').then(({ Home }) => ({ default: Home })),
);
const LiveGamePage = lazy(() =>
  import('./pages/LiveGamePage').then(({ LiveGamePage }) => ({
    default: LiveGamePage,
  })),
);
const ProviderGameDetail = lazy(() =>
  import('./pages/ProviderGameDetail').then(({ ProviderGameDetail }) => ({
    default: ProviderGameDetail,
  })),
);
const Login = lazy(() =>
  import('./pages/Login').then(({ Login }) => ({ default: Login })),
);
const PlayerDetail = lazy(() =>
  import('./pages/PlayerDetail').then(({ PlayerDetail }) => ({
    default: PlayerDetail,
  })),
);
const Players = lazy(() =>
  import('./pages/Players').then(({ Players }) => ({ default: Players })),
);
const Register = lazy(() =>
  import('./pages/Register').then(({ Register }) => ({ default: Register })),
);
const TeamDetail = lazy(() =>
  import('./pages/TeamDetail').then(({ TeamDetail }) => ({
    default: TeamDetail,
  })),
);
const Teams = lazy(() =>
  import('./pages/Teams').then(({ Teams }) => ({ default: Teams })),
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
            <Route path="/" element={<Home />} />
            <Route path="/teams" element={<Teams />} />
            <Route path="/teams/:teamId" element={<TeamDetail />} />
            <Route path="/players" element={<Players />} />
            <Route path="/players/:playerId" element={<PlayerDetail />} />
            <Route path="/games" element={<Games />} />
            <Route path="/games/provider/:providerGameId" element={<ProviderGameDetail />} />
            <Route path="/games/:gameId/live" element={<LiveGamePage />} />
            <Route path="/games/:gameId" element={<GameDetail />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/account" element={<Account />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}
