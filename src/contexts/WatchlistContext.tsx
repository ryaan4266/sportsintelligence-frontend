import axios from 'axios';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  getNcaaWatchlist,
  removeNcaaWatchlistPlayer,
  saveNcaaWatchlistPlayer,
} from '../api/watchlist';
import type { NcaaSeason } from '../types/ncaa';
import type { NcaaWatchlistEntry } from '../types/watchlist';
import { useAuth } from './AuthContext';

interface WatchlistContextValue {
  entries: NcaaWatchlistEntry[];
  season: NcaaSeason;
  isLoading: boolean;
  error: string | null;
  breakoutUnavailable: boolean;
  isSaved: (athleteId: number) => boolean;
  isPending: (athleteId: number) => boolean;
  save: (athleteId: number) => Promise<void>;
  remove: (athleteId: number) => Promise<void>;
  refresh: (season?: NcaaSeason) => Promise<void>;
}

interface WatchlistState {
  ownerId: number | null;
  season: NcaaSeason;
  entries: NcaaWatchlistEntry[];
  savedIds: Set<number>;
  isLoading: boolean;
  error: string | null;
  breakoutUnavailable: boolean;
  pendingIds: Set<number>;
}

const WatchlistContext = createContext<WatchlistContextValue | null>(null);
const PAGE_SIZE = 100;

export function WatchlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const ownerId = user?.id ?? null;
  const ownerIdRef = useRef(ownerId);
  ownerIdRef.current = ownerId;
  const requestId = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);
  const [state, setState] = useState<WatchlistState>(() => emptyState(null, 2027));

  const load = useCallback(async (targetOwnerId: number, season: NcaaSeason) => {
    const loadId = ++requestId.current;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setState((current) => ({
      ...(current.ownerId === targetOwnerId
        ? current
        : emptyState(targetOwnerId, season)),
      ownerId: targetOwnerId,
      season,
      isLoading: true,
      error: null,
    }));

    try {
      const entries: NcaaWatchlistEntry[] = [];
      let offset = 0;
      let breakoutUnavailable = false;
      while (true) {
        const page = await getNcaaWatchlist({
          season,
          limit: PAGE_SIZE,
          offset,
          signal: controller.signal,
        });
        entries.push(...page.items);
        breakoutUnavailable ||= page.breakout_status === 'temporarily_unavailable';
        if (!page.pagination.has_more) break;
        offset += page.pagination.limit;
      }
      if (requestId.current !== loadId || ownerIdRef.current !== targetOwnerId) return;
      setState((current) => ({
        ...current,
        ownerId: targetOwnerId,
        season,
        entries,
        savedIds: new Set(entries.map(({ athlete_id }) => athlete_id)),
        isLoading: false,
        error: null,
        breakoutUnavailable,
      }));
    } catch (caughtError) {
      if (
        requestId.current !== loadId ||
        ownerIdRef.current !== targetOwnerId ||
        axios.isCancel(caughtError)
      ) {
        return;
      }
      setState((current) => ({
        ...current,
        ownerId: targetOwnerId,
        season,
        isLoading: false,
        error: watchlistErrorMessage(caughtError),
      }));
    }
  }, []);

  useEffect(() => {
    requestId.current += 1;
    controllerRef.current?.abort();
    if (ownerId === null) {
      setState(emptyState(null, 2027));
      return;
    }
    setState(emptyState(ownerId, 2027));
    void load(ownerId, 2027);
    return () => controllerRef.current?.abort();
  }, [ownerId, load]);

  const refresh = useCallback(
    async (season: NcaaSeason = state.season) => {
      if (ownerId === null) return;
      await load(ownerId, season);
    },
    [load, ownerId, state.season],
  );

  const save = useCallback(
    async (athleteId: number) => {
      if (ownerId === null) throw new Error('Authentication is required.');
      const mutationOwner = ownerId;
      setPending(setState, athleteId, true);
      try {
        await saveNcaaWatchlistPlayer(athleteId);
        if (ownerIdRef.current !== mutationOwner) return;
        setState((current) => ({
          ...current,
          savedIds: new Set(current.savedIds).add(athleteId),
        }));
        await load(mutationOwner, state.season);
      } finally {
        if (ownerIdRef.current === mutationOwner) {
          setPending(setState, athleteId, false);
        }
      }
    },
    [load, ownerId, state.season],
  );

  const remove = useCallback(
    async (athleteId: number) => {
      if (ownerId === null) throw new Error('Authentication is required.');
      const mutationOwner = ownerId;
      setPending(setState, athleteId, true);
      try {
        await removeNcaaWatchlistPlayer(athleteId);
        if (ownerIdRef.current !== mutationOwner) return;
        setState((current) => {
          const savedIds = new Set(current.savedIds);
          savedIds.delete(athleteId);
          return {
            ...current,
            savedIds,
            entries: current.entries.filter(
              ({ athlete_id }) => athlete_id !== athleteId,
            ),
          };
        });
      } finally {
        if (ownerIdRef.current === mutationOwner) {
          setPending(setState, athleteId, false);
        }
      }
    },
    [ownerId],
  );

  const ownerMatches = ownerId !== null && state.ownerId === ownerId;
  const value = useMemo<WatchlistContextValue>(
    () => ({
      entries: ownerMatches ? state.entries : [],
      season: state.season,
      isLoading: ownerId !== null && (!ownerMatches || state.isLoading),
      error: ownerMatches ? state.error : null,
      breakoutUnavailable: ownerMatches && state.breakoutUnavailable,
      isSaved: (athleteId) => ownerMatches && state.savedIds.has(athleteId),
      isPending: (athleteId) => ownerMatches && state.pendingIds.has(athleteId),
      save,
      remove,
      refresh,
    }),
    [ownerId, ownerMatches, refresh, remove, save, state],
  );

  return (
    <WatchlistContext.Provider value={value}>{children}</WatchlistContext.Provider>
  );
}

export function useWatchlist(): WatchlistContextValue {
  const context = useContext(WatchlistContext);
  if (!context) {
    throw new Error('useWatchlist must be used within a WatchlistProvider.');
  }
  return context;
}

function emptyState(ownerId: number | null, season: NcaaSeason): WatchlistState {
  return {
    ownerId,
    season,
    entries: [],
    savedIds: new Set(),
    isLoading: ownerId !== null,
    error: null,
    breakoutUnavailable: false,
    pendingIds: new Set(),
  };
}

function setPending(
  setState: React.Dispatch<React.SetStateAction<WatchlistState>>,
  athleteId: number,
  pending: boolean,
) {
  setState((current) => {
    const pendingIds = new Set(current.pendingIds);
    if (pending) pendingIds.add(athleteId);
    else pendingIds.delete(athleteId);
    return { ...current, pendingIds };
  });
}

function watchlistErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error) && error.response?.status === 401) {
    return 'Your session expired. Sign in again to access your watchlist.';
  }
  if (axios.isAxiosError(error) && error.response?.status) {
    return 'The backend could not load your watchlist. Please try again.';
  }
  return 'The watchlist service could not be reached. Confirm the API is running.';
}
