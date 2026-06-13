import { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function Auth({ onAuth }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  
  const [showTimeoutNotice] = useState(() => {
    const val = localStorage.getItem('sl_timeout_alert');
    if (val === 'true') {
      localStorage.removeItem('sl_timeout_alert');
      return true;
    }
    return false;
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      // Validate input
      if (!email || !password) {
        throw new Error('Email dan password harus diisi');
      }

      if (password.length < 6) {
        throw new Error('Password minimal 6 karakter');
      }

      // Sign in with Supabase Auth
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });

      if (signInError) {
        // Handle specific error messages
        if (signInError.message.includes('Invalid login credentials')) {
          throw new Error('Email atau password salah');
        } else if (signInError.message.includes('Email not confirmed')) {
          throw new Error('Email belum dikonfirmasi. Silakan cek email Anda');
        } else if (signInError.message.includes('User not found')) {
          throw new Error('Akun tidak ditemukan. Hubungi administrator');
        } else {
          throw new Error(signInError.message);
        }
      }

      if (!data.session || !data.user) {
        throw new Error('Login gagal. Tidak dapat membuat session');
      }

      // Check user status in database
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (userError) {
        throw new Error('Gagal mengambil data user: ' + userError.message);
      }

      if (!userData) {
        throw new Error('Data user tidak ditemukan di database');
      }

      if (userData.status === 'suspended') {
        await supabase.auth.signOut();
        throw new Error('Akun Anda telah di-suspend. Hubungi administrator');
      }

      if (userData.status === 'pending') {
        await supabase.auth.signOut();
        throw new Error('Akun Anda masih menunggu persetujuan administrator');
      }

      // Success - store session info
      setSuccess('Login berhasil! Mengalihkan...');
      
      // Call parent callback
      setTimeout(() => {
        onAuth();
      }, 500);

    } catch (err) {
      console.error('Login error:', err);
      setError(err.message || 'Terjadi kesalahan saat login. Silakan coba lagi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '1rem' }}>
      <div className="auth-card glass-panel" style={{ width: '100%', maxWidth: '420px', padding: '2.5rem', borderRadius: '16px' }}>
        <div className="auth-header" style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <span style={{ fontSize: '3rem' }}>🌾</span>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 700, margin: '0.5rem 0' }}>SorgumLedger</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
            Sistem Informasi Akuntansi UMKM
          </p>
        </div>

        {showTimeoutNotice && (
          <div className="alert alert-warning" style={{ marginBottom: '1.5rem', fontSize: '0.85rem' }}>
            ⏳ Sesi Anda telah berakhir karena tidak ada aktivitas selama 15 menit. Silakan masuk kembali.
          </div>
        )}

        {error && (
          <div className="alert alert-danger" style={{ marginBottom: '1.5rem', fontSize: '0.85rem' }}>
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div className="alert alert-success" style={{ marginBottom: '1.5rem', fontSize: '0.85rem' }}>
            ✅ {success}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="form-group">
            <label>Email Administrator</label>
            <input
              type="email"
              placeholder="admin@sorgumology.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              disabled={loading}
              minLength={6}
            />
            <small style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', marginTop: '0.25rem', display: 'block' }}>
              Minimal 6 karakter
            </small>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-block" 
            disabled={loading} 
            style={{ marginTop: '0.5rem' }}
          >
            {loading ? 'Memproses...' : 'Masuk Sistem'}
          </button>
        </form>

        <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: 0, textAlign: 'center' }}>
            ℹ️ Hanya akun administrator yang terdaftar dapat mengakses sistem ini.<br/>
            Hubungi IT Support jika Anda membutuhkan akses.
          </p>
        </div>
      </div>
    </div>
  );
}
