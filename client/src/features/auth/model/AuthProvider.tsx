import { useCallback, useEffect, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { getAuthor } from '../api/authorApi';
import { errorMessage, isAbort } from '../../../shared/api/ApiError';
import { AuthContext } from './AuthContext';
import type { Session } from './AuthContext';

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [isAuthenticating, setAuthenticating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const generation = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const logout = useCallback(() => {
    ++generation.current;
    controller.current?.abort();
    controller.current = null;
    setSession(null);
    setAuthenticating(false);
    setError(null);
  }, []);
  const expire = useCallback(
    (id: number) => {
      if (id === generation.current) logout();
    },
    [logout]
  );
  const login = useCallback(async (token: string) => {
    const id = ++generation.current;
    controller.current?.abort();
    const active = new AbortController();
    controller.current = active;
    setSession(null);
    setAuthenticating(true);
    setError(null);
    try {
      const author = await getAuthor(token, active.signal);
      if (id !== generation.current || active.signal.aborted) return false;
      setSession({ id, token, author, signal: active.signal });
      return true;
    } catch (failure) {
      if (id === generation.current && !isAbort(failure)) setError(errorMessage(failure));
      return false;
    } finally {
      if (id === generation.current) setAuthenticating(false);
    }
  }, []);
  useEffect(
    () => () => {
      ++generation.current;
      controller.current?.abort();
    },
    []
  );
  return (
    <AuthContext.Provider value={{ session, isAuthenticating, error, login, logout, expire }}>
      {children}
    </AuthContext.Provider>
  );
}
