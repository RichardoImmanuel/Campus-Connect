/** Halaman sementara. Pemilik halaman mengganti seluruh isi file halamannya. */
export default function AdminPlaceholder({ judul, pemilik, keterangan }) {
  return (
    <div>
      <h1 className="font-display font-extrabold text-3xl">{judul}</h1>
      <div className="card mt-6 p-6 text-ink/75">
        <p>Halaman ini belum dikerjakan{pemilik ? ` (${pemilik})` : ''}.</p>
        {keterangan && <p className="mt-2 text-sm">{keterangan}</p>}
      </div>
    </div>
  );
}
