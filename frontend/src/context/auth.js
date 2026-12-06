import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

/** { session, user, isAdmin, loading, signIn(email, password), signOut() } */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>');
  return ctx;
}
