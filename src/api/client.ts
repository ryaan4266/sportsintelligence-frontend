import axios, { AxiosError } from 'axios';
import { getAccessToken } from '../utils/authToken';

const DEFAULT_API_BASE_URL = import.meta.env.DEV
  ? 'http://localhost:8000'
  : '/api';

const apiBaseUrl = normalizeApiBaseUrl(
  import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL,
);

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: import.meta.env.PROD && apiBaseUrl.startsWith('https://') ? 90_000 : 10_000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function subscribeToAuthenticatedUnauthorized(
  listener: UnauthorizedListener,
): () => void {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

apiClient.interceptors.request.use((config) => {
  const accessToken = getAccessToken();

  if (accessToken && !config.headers.has('Authorization')) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    if (String(response.headers['content-type'] ?? '').toLowerCase().startsWith('text/html')) {
      throw new AxiosError(
        'The API returned HTML instead of data.',
        AxiosError.ERR_BAD_RESPONSE,
        response.config,
        response.request,
        response,
      );
    }
    return response;
  },
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const authorization = error.config?.headers?.get?.('Authorization');
      const accessToken = getAccessToken();
      const path = error.config?.url ?? '';
      const isAuthenticationForm =
        path.endsWith('/auth/login') || path.endsWith('/auth/register');
      if (accessToken && authorization === `Bearer ${accessToken}` && !isAuthenticationForm) {
        unauthorizedListeners.forEach((listener) => listener());
      }
    }
    return Promise.reject(error);
  },
);

export default apiClient;

export function getTemporaryApiErrorMessage(error: unknown): string | null {
  if (!axios.isAxiosError(error)) return null;

  const status = error.response?.status;
  if (
    !status || status === 502 || status === 503 || status === 504 ||
    (status === 200 && error.code === AxiosError.ERR_BAD_RESPONSE)
  ) {
    return 'The service may still be starting or temporarily unreachable. Wait a moment, then try again.';
  }
  return null;
}

export function normalizeApiBaseUrl(baseUrl: string): string {
  const trimmedBaseUrl = baseUrl.trim().replace(/\/+$/, '');

  if (trimmedBaseUrl.startsWith('/')) {
    return trimmedBaseUrl || '/api';
  }

  try {
    const url = new URL(trimmedBaseUrl);
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return url.toString().replace(/\/+$/, '');
    }
  } catch {
    return DEFAULT_API_BASE_URL;
  }

  return DEFAULT_API_BASE_URL;
}
