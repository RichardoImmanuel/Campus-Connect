import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { AuthContext } from './auth.js';

/**
 * Menyimpan sesi login Supabase dan status admin.
 * Status admin ditanyakan ke database lewat fungsi is_admin() (RPC), bukan dihitung di browser,
 * jadi hasilnya sama dengan yang dipakai policy RLS.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const urutan = useRef(0); // hanya hasil pengecekan terbaru yang dipakai

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, sesi) => {
      const nomor = ++urutan.current;
      setSession(sesi);
      if (!sesi) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }
      setLoading(true);
      // Jangan memanggil Supabase langsung di dalam callback ini (bisa buntu), tunda dulu.
      setTimeout(async () => {
        const { data: hasil, error } = await supabase.rpc('is_admin');
        if (nomor !== urutan.current) return;
        setIsAdmin(!error && hasil === true);
        setLoading(false);
      }, 0);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const signIn = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return { error };
  }, []);

  const signOut = useCallback(() => supabase.auth.signOut(), []);

  const value = useMemo(
    () => ({ session, user: session?.user ?? null, isAdmin, loading, signIn, signOut }),
    [session, isAdmin, loading, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
