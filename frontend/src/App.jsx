import { useState, useEffect, useMemo, useCallback } from 'react';
import StudentTable from './components/StudentTable';
import AiStudentComposer from './components/AiStudentComposer';
import { useDebounce } from './hooks/useDebounce';
import {
  validateStudentForm,
  buildStudentsQuery,
  paginateStudents,
} from './utils/studentUtils';
import './App.css';

const API_URL = 'http://localhost:3001/students';
const PAGE_SIZE = 5;

const EMPTY_FORM = {
  nim: '',
  name: '',
  studyProgram: 'S1 Rekayasa Perangkat Lunak',
  entryYear: '2024',
  email: '',
};

function App() {
  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState('');
  const [aiDraftNotice, setAiDraftNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState('');
  const [entryYearFilter, setEntryYearFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const debouncedSearch = useDebounce(search, 300);

  const fetchStats = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/stats`);
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch {
      return;
    }
  }, []);

  const fetchStudents = useCallback(async (activeSearch, activeYear, signal) => {
    try {
      setLoading(true);
      setError(null);

      const query = buildStudentsQuery(activeSearch, activeYear);
      const response = await fetch(query ? `${API_URL}?${query}` : API_URL, {
        signal,
      });

      if (!response.ok) {
        throw new Error(`Gagal mengambil data (HTTP ${response.status})`);
      }

      const data = await response.json();
      setStudents(data);
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.error('Fetch error:', err);
      setError(
        'Tidak dapat terhubung ke server backend atau database. Pastikan backend aktif di port 3001 dan PostgreSQL berjalan.'
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    const controller = new AbortController();
    setCurrentPage(1);
    fetchStudents(debouncedSearch, entryYearFilter, controller.signal);

    return () => controller.abort();
  }, [debouncedSearch, entryYearFilter, fetchStudents]);

  const paginated = useMemo(
    () => paginateStudents(students, currentPage, PAGE_SIZE),
    [students, currentPage]
  );

  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const validation = validateStudentForm(formData);
    if (!validation.valid) {
      setFormError(validation.error);
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        ...formData,
        entryYear: Number(formData.entryYear),
      };

      const url = editingId ? `${API_URL}/${editingId}` : API_URL;
      const method = editingId ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || 'Gagal menyimpan data mahasiswa');
      }

      setFormData(EMPTY_FORM);
      setEditingId(null);
      setAiDraftNotice('');
      await fetchStudents(debouncedSearch, entryYearFilter);
      await fetchStats();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = useCallback((student) => {
    setEditingId(student.id);
    setFormError('');
    setFormData({
      nim: student.nim,
      name: student.name,
      studyProgram: student.studyProgram,
      entryYear: String(student.entryYear),
      email: student.email,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setFormError('');
    setAiDraftNotice('');
  }, []);

  const handleAiDraft = useCallback((draft) => {
    setEditingId(null);
    setFormError('');
    setFormData({
      nim: draft.nim || '',
      name: draft.name || '',
      studyProgram: draft.studyProgram || 'S1 Rekayasa Perangkat Lunak',
      entryYear: String(draft.entryYear || new Date().getFullYear()),
      email: draft.email || '',
    });
    setAiDraftNotice(
      'Draf dari AI telah diisikan ke form. Periksa kembali setiap field lalu klik Tambah Mahasiswa untuk menyimpan.'
    );
  }, []);

  const handleDelete = useCallback(
    async (student) => {
      if (!window.confirm(`Hapus mahasiswa ${student.name} (${student.nim})?`)) {
        return;
      }

      try {
        const response = await fetch(`${API_URL}/${student.id}`, {
          method: 'DELETE',
        });

        if (!response.ok) {
          const result = await response.json();
          throw new Error(result.message || 'Gagal menghapus data');
        }

        if (editingId === student.id) {
          handleCancelEdit();
        }
        await fetchStudents(debouncedSearch, entryYearFilter);
        await fetchStats();
      } catch (err) {
        alert(err.message);
      }
    },
    [debouncedSearch, editingId, entryYearFilter, fetchStats, fetchStudents, handleCancelEdit]
  );

  const handleResetFilter = useCallback(() => {
    setSearch('');
    setEntryYearFilter('');
    setCurrentPage(1);
  }, []);

  return (
    <div className="app-layout">
      <header className="navbar">
        <div className="navbar-container">
          <div className="navbar-brand">
            <span className="brand-title">Student Directory</span>
          </div>
          <span className="brand-tag">S1 Rekayasa Perangkat Lunak</span>
        </div>
      </header>

      <main className="main-content">
        <div className="content-container">
          <div className="page-header">
            <div className="page-header-text">
              <h1 className="page-title">Daftar Mahasiswa</h1>
              <p className="page-description">
                Aplikasi manajemen direktori mahasiswa berbasis React, NestJS, Prisma ORM, dan PostgreSQL.
              </p>
            </div>

            <div className="stats-box">
              <span className="stats-label">Total Database</span>
              <span className="stats-value">
                {stats ? `${stats.totalStudents} Mahasiswa` : `${students.length} Mahasiswa`}
              </span>
              <button
                type="button"
                className="btn-refresh"
                onClick={() => {
                  fetchStudents(debouncedSearch, entryYearFilter);
                  fetchStats();
                }}
              >
                Refresh
              </button>
            </div>
          </div>

          <AiStudentComposer onParsed={handleAiDraft} />

          <section className="card-container form-card">
            <h2 className="section-title">
              {editingId ? 'Edit Data Mahasiswa' : 'Tambah Mahasiswa Baru'}
            </h2>
            {aiDraftNotice && <p className="ai-draft-notice">{aiDraftNotice}</p>}
            <form className="student-form" onSubmit={handleSubmit}>
              <input
                type="text"
                name="nim"
                placeholder="NIM (misal: 103022400099)"
                value={formData.nim}
                onChange={handleInputChange}
                required
              />
              <input
                type="text"
                name="name"
                placeholder="Nama Lengkap"
                value={formData.name}
                onChange={handleInputChange}
                required
              />
              <input
                type="text"
                name="studyProgram"
                placeholder="Program Studi"
                value={formData.studyProgram}
                onChange={handleInputChange}
                required
              />
              <input
                type="number"
                name="entryYear"
                placeholder="Angkatan (misal: 2024)"
                value={formData.entryYear}
                onChange={handleInputChange}
                required
              />
              <input
                type="email"
                name="email"
                placeholder="Email Mahasiswa"
                value={formData.email}
                onChange={handleInputChange}
                required
              />
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting
                    ? 'Menyimpan...'
                    : editingId
                    ? 'Simpan Perubahan'
                    : 'Tambah Mahasiswa'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleCancelEdit}
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>
            {formError && <p className="form-error">{formError}</p>}
          </section>

          <section className="card-container filter-card">
            <div className="filter-bar">
              <input
                type="text"
                placeholder="Cari nama, NIM, atau prodi (debounce 300ms)..."
                aria-label="Cari mahasiswa"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                aria-label="Filter angkatan"
                value={entryYearFilter}
                onChange={(e) => setEntryYearFilter(e.target.value)}
              >
                <option value="">Semua Angkatan</option>
                {stats?.byEntryYear?.map((item) => (
                  <option key={item.entryYear} value={item.entryYear}>
                    Angkatan {item.entryYear} ({item.count})
                  </option>
                ))}
              </select>
              {(search || entryYearFilter) && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleResetFilter}
                >
                  Reset
                </button>
              )}
            </div>
          </section>

          <section className="card-container table-section">
            {loading && (
              <div className="status-box loading-box">
                <div className="spinner"></div>
                <p className="status-title">Memuat Data...</p>
                <p className="status-desc">Mengambil data mahasiswa dari backend API.</p>
              </div>
            )}

            {!loading && error && (
              <div className="status-box error-box">
                <p className="status-title error-text">Gagal Memuat Data</p>
                <p className="status-desc">{error}</p>
                <button
                  className="btn-retry"
                  onClick={() => fetchStudents(debouncedSearch, entryYearFilter)}
                >
                  Coba Lagi
                </button>
              </div>
            )}

            {!loading && !error && students.length === 0 && (
              <div className="status-box empty-box">
                <p className="status-title">Belum Ada Data Mahasiswa</p>
                <p className="status-desc">
                  Data tidak ditemukan atau tabel belum memiliki isi.
                </p>
              </div>
            )}

            {!loading && !error && students.length > 0 && (
              <div className="table-wrapper">
                <div className="table-header-info">
                  <span className="table-info-text">
                    Menampilkan <strong>{paginated.startIndex + 1}–{paginated.endIndex}</strong> dari{' '}
                    <strong>{paginated.totalItems}</strong> data mahasiswa
                  </span>
                </div>
                <StudentTable
                  students={paginated.items}
                  startIndex={paginated.startIndex}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
                <div className="pagination-bar">
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={paginated.currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  >
                    Sebelumnya
                  </button>
                  <span className="pagination-info">
                    Halaman {paginated.currentPage} dari {paginated.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={paginated.currentPage >= paginated.totalPages}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(paginated.totalPages, p + 1))
                    }
                  >
                    Berikutnya
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      <footer className="footer">
        <p>&copy; {new Date().getFullYear()} Student Directory</p>
      </footer>
    </div>
  );
}

export default App;
