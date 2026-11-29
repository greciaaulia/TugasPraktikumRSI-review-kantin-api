import { useEffect, useState, type FormEvent } from 'react';
import AdminOnly from '../../components/AdminOnly';
import ErrorState from '../../components/ErrorState';
import { RowsSkeleton } from '../../components/Skeleton';
import { useFetch } from '../../hooks/useFetch';
import type { AuditItem, AuditListResponse, AuditMetadata } from '../../types';
import { formatTanggal } from '../../utils';

const LABEL_AKSI: Record<string, string> = {
  LOGIN: 'Login',
  LOGOUT: 'Logout',
  CREATE_STALL: 'Menambah warung',
  UPDATE_STALL: 'Mengubah warung',
  DELETE_STALL: 'Menghapus warung',
  REGISTER: 'Mendaftar akun',
};

const LABEL_TABEL: Record<string, string> = {
  STALLS: 'Warung',
  USERS: 'Pengguna',
  REVIEWS: 'Ulasan',
  FLAGS: 'Laporan',
  MENU_ITEMS: 'Menu',
};

function jenisAksi(action: string): string {
  if (action.startsWith('CREATE') || action === 'REGISTER') return 'buat';
  if (action.startsWith('UPDATE')) return 'ubah';
  if (action.startsWith('DELETE')) return 'hapus';
  return 'lain';
}

const PAGE_SIZE = 10;
const angkaPositif = (v: string) => /^[1-9]\d*$/.test(v);

// Jendela detail: memanggil GET /audit-logs/:id
function AuditDetailModal({ id, onClose }: { id: number; onClose: () => void }) {
  const detail = useFetch<AuditItem>(`/audit-logs/${id}`);

  // Tekan Esc untuk menutup
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const d = detail.data;
  const meta: AuditMetadata | null =
    d && typeof d.metadata === 'object' && d.metadata !== null ? d.metadata : null;
  const keterangan = d && typeof d.metadata === 'string' ? d.metadata : null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="Detail catatan audit"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h3>Detail catatan #{id}</h3>
          <button className="btn btn-sm btn-ghost" onClick={onClose} aria-label="Tutup">
            ✕
          </button>
        </div>

        {detail.loading && <RowsSkeleton count={3} />}
        {!detail.loading && detail.error && (
          <ErrorState message={detail.error} onRetry={detail.reload} />
        )}

        {!detail.loading && !detail.error && d && (
          <>
            <dl className="detail-grid">
              <dt>Pelaku</dt>
              <dd>
                {d.userName} ({d.userEmail}) · ID {d.userId}
              </dd>
              <dt>Aksi</dt>
              <dd>
                {LABEL_AKSI[d.action] ?? d.action} <small>({d.action})</small>
              </dd>
              <dt>Target</dt>
              <dd>
                {LABEL_TABEL[d.targetTable] ?? d.targetTable} #{d.targetId}
              </dd>
              <dt>Waktu</dt>
              <dd>{formatTanggal(d.createdAt)}</dd>
              {meta && (
                <>
                  <dt>Role</dt>
                  <dd>{meta.role ?? '-'}</dd>
                  <dt>IP address</dt>
                  <dd>{meta.ip_address ?? '-'}</dd>
                  <dt>User agent</dt>
                  <dd>{meta.user_agent ?? '-'}</dd>
                  <dt>Hasil</dt>
                  <dd>{meta.result ?? '-'}</dd>
                </>
              )}
              {keterangan && (
                <>
                  <dt>Keterangan</dt>
                  <dd>{keterangan}</dd>
                </>
              )}
            </dl>
            <pre className="detail-raw">{JSON.stringify(d.metadata, null, 2)}</pre>
          </>
        )}
      </div>
    </div>
  );
}

export default function KelolaAudit() {
  const [page, setPage] = useState(1);
  // filter yang sedang dipakai, dan isi kotak input (baru berlaku setelah klik Terapkan)
  const [filter, setFilter] = useState({ userId: '', targetId: '' });
  const [inputUser, setInputUser] = useState('');
  const [inputTarget, setInputTarget] = useState('');
  const [galat, setGalat] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(PAGE_SIZE),
  });
  if (filter.userId) params.set('userId', filter.userId);
  if (filter.targetId) params.set('targetId', filter.targetId);

  const { data, loading, error, reload } = useFetch<AuditListResponse>(
    `/audit-logs?${params.toString()}`,
  );
  const items = data?.items ?? [];
  const pagination = data?.pagination;

  function terapkan(e: FormEvent) {
    e.preventDefault();
    const u = inputUser.trim();
    const t = inputTarget.trim();
    if ((u && !angkaPositif(u)) || (t && !angkaPositif(t))) {
      setGalat('User ID dan Target ID harus bilangan bulat positif');
      return;
    }
    setGalat('');
    setFilter({ userId: u, targetId: t });
    setPage(1);
  }

  function reset() {
    setInputUser('');
    setInputTarget('');
    setGalat('');
    setFilter({ userId: '', targetId: '' });
    setPage(1);
  }

  return (
    <AdminOnly>
      <p className="kelola-eyebrow">Mode admin</p>
      <h2 className="kelola-title">Riwayat aktivitas</h2>
      <p className="muted">Catatan siapa melakukan apa, dari yang paling baru.</p>

      <form className="audit-filter" onSubmit={terapkan}>
        <input
          className="kelola-search"
          type="text"
          inputMode="numeric"
          aria-label="Filter User ID"
          placeholder="User ID"
          value={inputUser}
          onChange={(e) => setInputUser(e.target.value)}
        />
        <input
          className="kelola-search"
          type="text"
          inputMode="numeric"
          aria-label="Filter Target ID"
          placeholder="Target ID"
          value={inputTarget}
          onChange={(e) => setInputTarget(e.target.value)}
        />
        <button className="btn btn-matcha" type="submit">
          Terapkan
        </button>
        <button className="btn btn-ghost" type="button" onClick={reset}>
          Reset
        </button>
      </form>
      {galat && <div className="alert error">{galat}</div>}

      {loading && <RowsSkeleton />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}

      {!loading && !error && items.length === 0 && (
        <div className="state-box">
          <span className="emoji">📜</span>
          <p>
            {filter.userId || filter.targetId
              ? 'Tidak ada catatan yang cocok dengan filter ini.'
              : 'Belum ada aktivitas yang tercatat.'}
          </p>
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <ul className="manage-list">
            {items.map((l) => (
              <li className={`log-row log-${jenisAksi(l.action)}`} key={l.id}>
                <div className="log-main">
                  <b>{l.userName}</b>
                  <span className="log-action">{LABEL_AKSI[l.action] ?? l.action}</span>
                </div>
                <p className="meta">
                  <span>
                    {LABEL_TABEL[l.targetTable] ?? l.targetTable} #{l.targetId}
                  </span>
                  <span>{formatTanggal(l.createdAt)}</span>
                </p>
                <button
                  className="btn btn-sm btn-ghost log-detail"
                  onClick={() => setSelectedId(l.id)}
                >
                  Lihat detail
                </button>
              </li>
            ))}
          </ul>

          {pagination && (
            <div className="audit-pager">
              <button
                className="btn btn-sm btn-ghost"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                ← Sebelumnya
              </button>
              <span>
                Halaman {pagination.page} dari {Math.max(pagination.totalPages, 1)} ·{' '}
                {pagination.total} catatan
              </span>
              <button
                className="btn btn-sm btn-ghost"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Berikutnya →
              </button>
            </div>
          )}
        </>
      )}

      {selectedId !== null && (
        <AuditDetailModal
          key={selectedId}
          id={selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </AdminOnly>
  );
}