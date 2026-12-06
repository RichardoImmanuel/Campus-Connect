import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import FormInput from '../components/FormInput.jsx';
import { useAuth } from '../context/auth.js';

function pesanError(error) {
  const teks = (error?.message || '').toLowerCase();
  if (teks.includes('invalid login')) return 'Email atau password salah.';
  if (teks.includes('not confirmed')) return 'Email belum dikonfirmasi. Minta admin mengaktifkan akunmu.';
  if (teks.includes('fetch')) return 'Tidak dapat terhubung ke server. Periksa koneksi internetmu.';
  return 'Gagal masuk. Coba lagi.';
}

export default function LoginPage() {
  const { session, isAdmin, loading, signIn } = useAuth();
  const navigate = useNavigate();
  const lokasi = useLocation();
  const tujuan = lokasi.state?.dari?.startsWith('/admin') ? lokasi.state.dari : '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [mengirim, setMengirim] = useState(false);

  // Sudah login sebagai admin: langsung ke halaman admin
  if (!loading && session && isAdmin) return <Navigate to={tujuan} replace />;

  const kirim = async (ev) => {
    ev.preventDefault();
    if (!email.trim() || !password) {
      setError('Email dan password wajib diisi.');
      return;
    }
    setMengirim(true);
    setError('');
    const { error: gagal } = await signIn(email, password);
    setMengirim(false);
    if (gagal) setError(pesanError(gagal));
    else navigate(tujuan, { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-paper">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <Link to="/" className="font-display font-extrabold text-xl">Campus<span className="text-teal">Connect</span></Link>
        <h1 className="mt-6 font-display font-extrabold text-3xl">Masuk admin</h1>
        <p className="mt-2 text-ink/70">Hanya untuk pengelola konten. Pengunjung tidak perlu login.</p>

        <form onSubmit={kirim} noValidate className="mt-6">
          <p className="error-text" role="alert">{error}</p>
          <FormInput label="Email" id="email" name="email" type="email" autoComplete="email" placeholder="nama@kampus.ac.id" value={email} onChange={(e) => setEmail(e.target.value)} data-autofocus />
          <FormInput label="Password" id="password" name="password" type="password" autoComplete="current-password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="submit" className="btn-submit" disabled={mengirim}>{mengirim ? 'Memeriksa...' : 'Masuk'}</button>
        </form>
      </div>
    </div>
  );
}
