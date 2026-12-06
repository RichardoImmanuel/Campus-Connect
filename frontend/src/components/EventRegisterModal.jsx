import { useId, useState } from 'react';
import Modal from './Modal.jsx';
import Icon from './Icon.jsx';
import FormInput from './FormInput.jsx';
import useFormValidation from '../hooks/useFormValidation.js';
import { ATURAN_PENDAFTARAN, hanyaAngka } from '../utils/aturanValidasi.js';
import { supabase } from '../lib/supabase.js';
import { useToast } from '../context/toast.js';

const SANITIZE = { nim: hanyaAngka };

function pesanErrorPendaftaran(error) {
  if (error?.code === '23505') return 'NIM ini sudah terdaftar pada event tersebut.';
  if (error?.code === '23514') return 'Data pendaftaran tidak memenuhi ketentuan. Periksa kembali isianmu.';
  if (error?.code === '23503') return 'Event yang dipilih tidak ditemukan.';
  return 'Pendaftaran gagal dikirim. Periksa koneksi lalu coba lagi.';
}

// Form berada di komponen anak: saat modal ditutup ia di-unmount,
// sehingga isian otomatis ter-reset (sama seperti form.reset() versi lama).
function RegisterForm({ events, initialEventId, onSuccess }) {
  const [initial] = useState(() => ({ nama: '', nim: '', email: '', eventId: initialEventId ? String(initialEventId) : '' }));
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const toast = useToast();
  const { field, handleSubmit, hasErrors, submitted } = useFormValidation(initial, ATURAN_PENDAFTARAN, { sanitize: SANITIZE });

  const kirim = async (values) => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError('');

    try {
      const { error } = await supabase.from('pendaftaran').insert({
        nama: values.nama.trim(),
        nim: values.nim.trim(),
        email: values.email.trim(),
        event_id: Number(values.eventId),
      });

      if (error) {
        const pesan = pesanErrorPendaftaran(error);
        setSubmitError(pesan);
        toast(pesan);
        return;
      }

      const acara = events.find((e) => String(e.id) === values.eventId);
      onSuccess(values.nama.trim(), acara?.title ?? '');
    } catch {
      const pesan = 'Tidak dapat terhubung ke server. Periksa koneksi internetmu lalu coba lagi.';
      setSubmitError(pesan);
      toast(pesan);
    } finally {
      setSubmitting(false);
    }
  };

  const pesanUmum = submitError || (submitted && hasErrors ? 'Periksa kembali isian yang ditandai merah.' : '');

  return (
    <form onSubmit={handleSubmit(kirim)} noValidate>
      <p className="error-text" role="alert">{pesanUmum}</p>
      <FormInput label="Nama Lengkap" id="nama" placeholder="Masukkan nama lengkap" maxLength={100} disabled={submitting} data-autofocus {...field('nama')} />
      <FormInput label="NIM" id="nim" inputMode="numeric" placeholder="Masukkan NIM (8-12 digit)" maxLength={12} disabled={submitting} {...field('nim')} />
      <FormInput label="Email" id="email" type="email" placeholder="nama@kampus.ac.id" maxLength={100} disabled={submitting} {...field('email')} />
      <FormInput
        label="Pilih Event"
        id="pilihanEvent"
        as="select"
        placeholderOption="-- Pilih Event --"
        disabled={submitting}
        options={events.map((e) => ({ value: String(e.id), label: e.title }))}
        {...field('eventId')}
      />
      <button type="submit" className="btn-submit" disabled={submitting}>
        {submitting ? 'Mengirim...' : 'Kirim Pendaftaran'}
      </button>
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
