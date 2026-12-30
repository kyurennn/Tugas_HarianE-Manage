import { useState } from 'react';
import { API_BASE_URL } from '../config/api';

const AUTH_URL = `${API_BASE_URL}/auth`;
const AI_URL = `${API_BASE_URL}/ai/parse-student`;

function AiStudentComposer({ onParsed }) {
  const [token, setToken] = useState(() => localStorage.getItem('auth_token') || '');
  const [userEmail, setUserEmail] = useState(() => localStorage.getItem('auth_email') || '');
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [promptText, setPromptText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      const endpoint = authMode === 'register' ? `${AUTH_URL}/register` : `${AUTH_URL}/login`;
      const body =
        authMode === 'register'
          ? authForm
          : { email: authForm.email, password: authForm.password };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await response.json();
      if (!response.ok) {
        const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message;
        throw new Error(msg || 'Autentikasi gagal');
      }

      localStorage.setItem('auth_token', data.access_token);
      localStorage.setItem('auth_email', data.user.email);
      setToken(data.access_token);
      setUserEmail(data.user.email);
      setAuthForm({ name: '', email: '', password: '' });
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_email');
    setToken('');
    setUserEmail('');
    setAiError('');
  };

  const handleParse = async (e) => {
    e.preventDefault();
    if (promptText.trim().length < 3) {
      setAiError('Masukkan minimal 3 karakter teks mahasiswa');
      return;
    }

    setAiLoading(true);
    setAiError('');

    try {
      const response = await fetch(AI_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text: promptText }),
      });

      const data = await response.json();
      if (response.status === 401) {
        handleLogout();
        throw new Error('Sesi login berakhir, silakan login kembali');
      }
      if (!response.ok) {
        const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message;
        throw new Error(msg || 'Layanan AI sedang bermasalah, silakan isi form secara manual');
      }

      onParsed(data);
      setPromptText('');
    } catch (err) {
      setAiError(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  if (!token) {
    return (
      <section className="card-container ai-card">
        <div className="ai-header">
          <h2 className="section-title">Asisten AI (Login Diperlukan)</h2>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setAuthMode((m) => (m === 'login' ? 'register' : 'login'));
              setAuthError('');
            }}
          >
            {authMode === 'login' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Login'}
          </button>
        </div>
        <p className="ai-hint">
          Endpoint AI diproteksi JWT. Login terlebih dahulu untuk membuat draf form mahasiswa dari kalimat bebas.
        </p>
        <form className="auth-form" onSubmit={handleAuthSubmit}>
          {authMode === 'register' && (
            <input
              type="text"
              placeholder="Nama Lengkap"
              value={authForm.name}
              onChange={(e) => setAuthForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          )}
          <input
            type="email"
            placeholder="Email"
            value={authForm.email}
            onChange={(e) => setAuthForm((p) => ({ ...p, email: e.target.value }))}
            required
          />
          <input
            type="password"
            placeholder="Kata Sandi (min. 6 karakter)"
            value={authForm.password}
            onChange={(e) => setAuthForm((p) => ({ ...p, password: e.target.value }))}
            required
          />
          <button type="submit" className="btn-primary" disabled={authLoading}>
            {authLoading ? 'Memproses...' : authMode === 'login' ? 'Login' : 'Daftar'}
          </button>
        </form>
        {authError && <p className="form-error">{authError}</p>}
      </section>
    );
  }

  return (
    <section className="card-container ai-card">
      <div className="ai-header">
        <h2 className="section-title">Buat Draf Mahasiswa dengan AI</h2>
        <div className="ai-user-bar">
          <span className="ai-user-email">{userEmail}</span>
          <button type="button" className="btn-secondary" onClick={handleLogout}>
            Keluar
          </button>
        </div>
      </div>
      <p className="ai-hint">
        Teks akan diproses melalui backend ke layanan AI. Hasil hanya mengisi form sebagai draf dan tidak disimpan otomatis.
      </p>
      <form className="ai-form" onSubmit={handleParse}>
        <textarea
          rows={2}
          placeholder="Contoh: Tambahkan mahasiswa Raka Pratama NIM 103022400088 prodi S1 Rekayasa Perangkat Lunak angkatan 2024 email rakapratama@student.telkomuniversity.ac.id"
          value={promptText}
          onChange={(e) => setPromptText(e.target.value)}
        />
        <button type="submit" className="btn-primary" disabled={aiLoading}>
          {aiLoading ? 'Memproses AI...' : 'Isi Form dengan AI'}
        </button>
      </form>
      {aiError && <p className="form-error" role="alert">{aiError}</p>}
    </section>
  );
}

export default AiStudentComposer;
