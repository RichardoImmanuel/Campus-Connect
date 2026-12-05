import { useId, useState } from 'react';
import Modal from './Modal.jsx';
import Icon from './Icon.jsx';
import FormInput from './FormInput.jsx';
import useFormValidation from '../hooks/useFormValidation.js';
import { ATURAN_PENDAFTARAN, hanyaAngka } from '../utils/aturanValidasi.js';

const SANITIZE = { nim: hanyaAngka };

// Form berada di komponen anak: saat modal ditutup ia di-unmount,
// sehingga isian otomatis ter-reset (sama seperti form.reset() versi lama).
function RegisterForm({ events, initialEventId, onSuccess }) {
  const [initial] = useState(() => ({ nama: '', nim: '', email: '', eventId: initialEventId ? String(initialEventId) : '' }));
  const { field, handleSubmit, hasErrors, submitted } = useFormValidation(initial, ATURAN_PENDAFTARAN, { sanitize: SANITIZE });

  const kirim = (values) => {
    const acara = events.find((e) => String(e.id) === values.eventId);
    onSuccess(values.nama.trim(), acara?.title ?? '');
  };

  return (
    <form onSubmit={handleSubmit(kirim)} noValidate>
      <p className="error-text" role="alert">{submitted && hasErrors ? 'Periksa kembali isian yang ditandai merah.' : ''}</p>
      <FormInput label="Nama Lengkap" id="nama" placeholder="Masukkan nama lengkap" maxLength={100} data-autofocus {...field('nama')} />
      <FormInput label="NIM" id="nim" inputMode="numeric" placeholder="Masukkan NIM (8-12 digit)" maxLength={12} {...field('nim')} />
      <FormInput label="Email" id="email" type="email" placeholder="nama@kampus.ac.id" maxLength={100} {...field('email')} />
      <FormInput
        label="Pilih Event"
        id="pilihanEvent"
        as="select"
        placeholderOption="-- Pilih Event --"
        options={events.map((e) => ({ value: String(e.id), label: e.title }))}
        {...field('eventId')}
      />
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
