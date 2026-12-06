import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import AdminLayout from './components/AdminLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import BeritaPage from './pages/BeritaPage.jsx';
import EventPage from './pages/EventPage.jsx';
import PrestasiPage from './pages/PrestasiPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import AdminBerita from './pages/admin/AdminBerita.jsx';
import AdminEvent from './pages/admin/AdminEvent.jsx';
import AdminPrestasi from './pages/admin/AdminPrestasi.jsx';
import AdminPengumuman from './pages/admin/AdminPengumuman.jsx';
import AdminPendaftaran from './pages/admin/AdminPendaftaran.jsx';

export default function App() {
  return (
    <Routes>
      {/* Halaman publik */}
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="berita" element={<BeritaPage />} />
        <Route path="event" element={<EventPage />} />
        <Route path="prestasi" element={<PrestasiPage />} />
      </Route>

      <Route path="login" element={<LoginPage />} />

      {/* Halaman admin: wajib login dan terdaftar di tabel admins */}
      <Route path="admin" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="berita" element={<AdminBerita />} />
        <Route path="event" element={<AdminEvent />} />
        <Route path="prestasi" element={<AdminPrestasi />} />
        <Route path="pengumuman" element={<AdminPengumuman />} />
        <Route path="pendaftaran" element={<AdminPendaftaran />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
