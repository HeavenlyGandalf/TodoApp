import { createContext, useContext } from 'react';
import type { Author } from '@todo/contracts';
export interface Session {
  id: number;
  token: string;
  author: Author;
  signal: AbortSignal;
}
export interface AuthState {
  session: Session | null;
  isAuthenticating: boolean;
  error: string | null;
  login(token: string): Promise<boolean>;
  logout(): void;
  expire(id: number): void;
}
export const AuthContext = createContext<AuthState | null>(null);
export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider is required');
  return value;
}
