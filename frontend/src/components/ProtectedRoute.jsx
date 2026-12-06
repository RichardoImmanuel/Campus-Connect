import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/auth.js';

/** Pembungkus rute admin: harus login, dan harus terdaftar di tabel admins. */
export default function ProtectedRoute({ children }) {
  const { session, isAdmin, loading, signOut } = useAuth();
  const lokasi = useLocation();

  if (loading) {
    return <p className="min-h-screen flex items-center justify-center text-ink/70" role="status">Memeriksa sesi...</p>;
  }
  if (!session) {
    return <Navigate to="/login" replace state={{ dari: lokasi.pathname }} />;
  }
  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="card max-w-md p-8 text-center">
          <h1 className="font-display font-extrabold text-2xl">Akses ditolak</h1>
          <p className="mt-3 text-ink/75">Akun ini sudah login tetapi bukan admin, jadi tidak boleh membuka halaman admin.</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/" className="btn btn-outline">Ke beranda</Link>
            <button type="button" className="btn btn-ink" onClick={signOut}>Keluar</button>
          </div>
        </div>
      </div>
    );
  }
  return children;
}
