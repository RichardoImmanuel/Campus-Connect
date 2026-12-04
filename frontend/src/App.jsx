import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import BeritaPage from './pages/BeritaPage.jsx';
import EventPage from './pages/EventPage.jsx';
import PrestasiPage from './pages/PrestasiPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="berita" element={<BeritaPage />} />
        <Route path="event" element={<EventPage />} />
        <Route path="prestasi" element={<PrestasiPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
