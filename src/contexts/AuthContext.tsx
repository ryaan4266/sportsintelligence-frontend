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
  getCurrentUser,
  login as loginRequest,
  register as registerRequest,
} from '../api/auth';
import type {
  LoginRequest,
  RegisterRequest,
  TokenResponse,
  User,
} from '../types/auth';
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from '../utils/authToken';
import { subscribeToAuthenticatedUnauthorized } from '../api/client';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  sessionError: string | null;
  login: (credentials: LoginRequest) => Promise<void>;
  register: (details: RegisterRequest) => Promise<User>;
  logout: () => void;
  retrySession: () => Promise<void>;
}

interface AuthProviderProps {
  children: ReactNode;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface LoginSessionDependencies {
  requestToken: (credentials: LoginRequest) => Promise<TokenResponse>;
  requestUser: () => Promise<User>;
  isCurrent: () => boolean;
  storeToken: (token: string) => void;
  clearToken: () => void;
  commitUser: (user: User | null) => void;
  clearSessionError: () => void;
}

export async function completeLoginSession(
  credentials: LoginRequest,
  dependencies: LoginSessionDependencies,
): Promise<boolean> {
  const tokenResponse = await dependencies.requestToken(credentials);
  if (!dependencies.isCurrent()) return false;

  dependencies.storeToken(tokenResponse.access_token);

  try {
    const currentUser = await dependencies.requestUser();
    if (!dependencies.isCurrent()) return false;

    dependencies.commitUser(currentUser);
    dependencies.clearSessionError();
    return true;
  } catch (error) {
    if (!dependencies.isCurrent()) return false;

    dependencies.clearToken();
    dependencies.commitUser(null);
    throw error;
  }
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const sessionRequestId = useRef(0);

  useEffect(
    () =>
      subscribeToAuthenticatedUnauthorized(() => {
        sessionRequestId.current += 1;
        clearAccessToken();
        setUser(null);
        setSessionError(null);
        setIsLoading(false);
      }),
    [],
  );

  const restoreSession = useCallback(async () => {
    const requestId = ++sessionRequestId.current;
    const accessToken = getAccessToken();

    if (!accessToken) {
      setUser(null);
      setSessionError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setSessionError(null);

    try {
      const currentUser = await getCurrentUser();
      if (sessionRequestId.current === requestId) {
        setUser(currentUser);
      }
    } catch (error) {
      if (sessionRequestId.current !== requestId) return;

      setUser(null);

      if (axios.isAxiosError(error) && error.response?.status === 401) {
        clearAccessToken();
      } else {
        setSessionError(
          'We could not verify your session. Check your connection and try again.',
        );
      }
    } finally {
      if (sessionRequestId.current === requestId) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  const login = useCallback(async (credentials: LoginRequest) => {
    const requestId = ++sessionRequestId.current;
    const completed = await completeLoginSession(credentials, {
      requestToken: loginRequest,
      requestUser: getCurrentUser,
      isCurrent: () => sessionRequestId.current === requestId,
      storeToken: setAccessToken,
      clearToken: clearAccessToken,
      commitUser: setUser,
      clearSessionError: () => setSessionError(null),
    });
    if (!completed) {
      throw new Error('Authentication request was superseded.');
    }
  }, []);

  const register = useCallback((details: RegisterRequest) => {
    return registerRequest(details);
  }, []);

  const logout = useCallback(() => {
    sessionRequestId.current += 1;
    clearAccessToken();
    setUser(null);
    setSessionError(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      sessionError,
      login,
      register,
      logout,
      retrySession: restoreSession,
    }),
    [user, isLoading, sessionError, login, register, logout, restoreSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }

  return context;
}
