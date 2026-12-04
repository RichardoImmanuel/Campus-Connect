import { STATUS_LABEL } from '../utils/format.js';

export const BadgeKategori = ({ kategori }) => (
  <span className={`badge badge-${kategori.toLowerCase()}`}>{kategori}</span>
);
export const BadgeStatus = ({ status }) => (
  <span className={`badge status-${status}`}>{STATUS_LABEL[status]}</span>
);
export const BadgeTingkat = ({ tingkat }) => (
  <span className={`badge level-${tingkat.toLowerCase()}`}>{tingkat}</span>
);
