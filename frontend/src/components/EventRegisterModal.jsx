import { useId, useState } from 'react';
import Modal from './Modal.jsx';
import Icon from './Icon.jsx';
import { validasiPendaftaran } from '../utils/validasiEvent.js';

// Form berada di komponen anak: saat modal ditutup ia di-unmount,
// sehingga isian otomatis ter-reset (sama seperti form.reset() versi lama).
function RegisterForm({ events, initialEventId, onSuccess }) {
  const [values, setValues] = useState({ nama: '', nim: '', email: '', eventId: initialEventId ? String(initialEventId) : '' });
  const [error, setError] = useState('');

  const set = (key) => (ev) => setValues((v) => ({ ...v, [key]: ev.target.value }));

  function handleSubmit(ev) {
    ev.preventDefault();
    const masalah = validasiPendaftaran(values);
    if (masalah) {
      setError(masalah.pesan);
      document.getElementById(masalah.field)?.focus();
      return;
    }
    const acara = events.find((e) => String(e.id) === values.eventId);
    onSuccess(values.nama.trim(), acara?.title ?? '');
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <p className="error-text" role="alert">{error}</p>
      <div className="form-group">
        <label htmlFor="nama">Nama Lengkap</label>
        <input type="text" id="nama" placeholder="Masukkan nama lengkap" value={values.nama} onChange={set('nama')} data-autofocus />
      </div>
      <div className="form-group">
        <label htmlFor="nim">NIM</label>
        <input type="text" id="nim" inputMode="numeric" placeholder="Masukkan NIM" value={values.nim} onChange={set('nim')} />
      </div>
      <div className="form-group">
        <label htmlFor="email">Email</label>
        <input type="email" id="email" placeholder="nama@kampus.ac.id" value={values.email} onChange={set('email')} />
      </div>
      <div className="form-group">
        <label htmlFor="pilihanEvent">Pilih Event</label>
        <select id="pilihanEvent" value={values.eventId} onChange={set('eventId')}>
          <option value="">-- Pilih Event --</option>
          {events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
        </select>
      </div>
      <button type="submit" className="btn-submit">Kirim Pendaftaran</button>
    </form>
  );
}

export default function EventRegisterModal({ open, events, eventId, onClose, onSuccess }) {
  const titleId = useId();
  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId} className="max-w-md p-6 sm:p-8">
      <button type="button" onClick={onClose} className="absolute top-3 right-3 icon-btn" aria-label="Tutup form">
        <Icon name="x" />
      </button>
      <h3 id={titleId} className="modal-title">Form Pendaftaran Event</h3>
      <RegisterForm events={events} initialEventId={eventId} onSuccess={onSuccess} />
    </Modal>
  );
}
