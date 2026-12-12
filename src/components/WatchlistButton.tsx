import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { useWatchlist } from '../contexts/WatchlistContext';

interface WatchlistButtonProps {
  athleteId: number;
  returnTo?: string;
  className?: string;
}

export function WatchlistButton({
  athleteId,
  returnTo,
  className,
}: WatchlistButtonProps) {
  const { isAuthenticated } = useAuth();
  const { isSaved, isPending, save, remove } = useWatchlist();
  const location = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const saved = isSaved(athleteId);
  const pending = isPending(athleteId);

  async function toggle() {
    setError(null);
    if (!isAuthenticated) {
      const current = `${location.pathname}${location.search}${location.hash}`;
      const destination = safeInternalPath(returnTo) ?? current;
      navigate('/login', { state: { from: destination } });
      return;
    }
    try {
      if (saved) await remove(athleteId);
      else await save(athleteId);
    } catch {
      setError('Could not update the watchlist. Try again.');
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={pending}
        aria-pressed={saved}
        onClick={() => void toggle()}
        className={
          className ??
          'rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-wait disabled:opacity-60'
        }
      >
        {pending ? 'Updating…' : saved ? 'Remove from watchlist' : 'Save player'}
      </button>
      {error ? (
        <span role="alert" className="text-xs font-medium text-red-700">
          {error}
        </span>
      ) : null}
    </span>
  );
}

function safeInternalPath(value: string | undefined): string | null {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : null;
}
