import {
  useCallback,
  useEffect,
  useState,
  type DependencyList,
} from 'react';
import axios from 'axios';
import { getTemporaryApiErrorMessage } from '../api/client';

interface ApiResourceState<T> {
  data: T | null;
  error: string | null;
  isLoading: boolean;
  retry: () => void;
}

export function useApiResource<T>(
  request: (signal: AbortSignal) => Promise<T>,
  dependencies: DependencyList = [],
): ApiResourceState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [requestVersion, setRequestVersion] = useState(0);
  const retry = useCallback(() => {
    setRequestVersion((version) => version + 1);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    async function loadResource() {
      setIsLoading(true);
      setError(null);

      try {
        const response = await request(controller.signal);
        if (isMounted) {
          setData(response);
        }
      } catch (caughtError) {
        if (isMounted) {
          setError(getRequestErrorMessage(caughtError));
          setData(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadResource();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [...dependencies, requestVersion]);

  return { data, error, isLoading, retry };
}

function getRequestErrorMessage(error: unknown): string {
  const temporaryError = getTemporaryApiErrorMessage(error);
  if (temporaryError) return temporaryError;

  if (axios.isAxiosError(error)) {
    if (error.response?.status === 404) {
      return 'The requested record could not be found.';
    }

    if (error.response?.status) {
      return 'The backend returned an error while loading this data.';
    }
  }

  return 'Something went wrong while loading this data.';
}
