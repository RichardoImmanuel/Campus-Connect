import DetailModal from './DetailModal.jsx';
import { BadgeKategori, BadgeStatus } from './Badges.jsx';
import { eventStatus, formatDate } from '../utils/format.js';

/** Modal detail event. `event` null = tertutup. */
export default function EventModal({ event: e, onClose, onDaftar }) {
  const status = e ? eventStatus(e) : null;

  return (
    <DetailModal
      open={Boolean(e)}
      onClose={onClose}
      image={e?.image}
      title={e?.title}
      badges={e && (
        <>
          <BadgeKategori kategori={e.category} />
          <BadgeStatus status={status} />
        </>
      )}
      facts={e ? [
        ['calendar', 'Tanggal', formatDate(e.date)],
        ['clock', 'Waktu', e.time],
        ['pin', 'Lokasi', e.location],
      ] : []}
      body={e?.detail}
      actions={e && (
        <>
          {status !== 'selesai' && (
            <button type="button" className="btn btn-sun" onClick={() => onDaftar(e)}>Daftar Event</button>
          )}
          <button type="button" className="btn btn-ink" onClick={onClose}>Tutup</button>
        </>
      )}
    />
  );
}
