import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login } = useAuth();
  const navigate   = useNavigate();

  const [email,     setEmail]     = useState('');
  const [password,  setPassword]  = useState('');
  const [showPass,  setShowPass]  = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Email dan password wajib diisi.');
      return;
    }
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Login gagal. Periksa kembali email dan password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-background font-body text-on-surface min-h-screen flex items-center justify-center p-6 selection:bg-primary-container selection:text-on-primary-container">
      {/* Backdrop Decorative Elements */}
      <div className="fixed inset-0 overflow-hidden -z-10">
        <div className="absolute top-[-10%] left-[-5%] w-[40%] h-[40%] rounded-full bg-primary/5 blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-5%] w-[40%] h-[40%] rounded-full bg-secondary/5 blur-[120px]"></div>
      </div>

      <main className="w-full max-w-md">
        {/* Brand Identity */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-surface-container-low mb-6">
            <span className="material-symbols-outlined text-primary text-4xl" style={{ fontVariationSettings: "'FILL' 1" }}>storefront</span>
          </div>
          <h1 className="font-headline text-3xl font-extrabold tracking-tight text-on-surface mb-2">Login Pengguna</h1>
          <p className="font-body text-on-surface-variant text-sm">Selamat datang di Pusat Sembako. Kelola toko Anda dengan mudah.</p>
        </div>

        {/* Login Card */}
        <div className="bg-surface-container-lowest rounded-[2rem] p-8 md:p-10 shadow-[0_8px_24px_rgba(112,73,179,0.04)] border border-outline-variant/10">
          <form className="space-y-6" onSubmit={handleSubmit}>

            {/* Error Alert */}
            {error && (
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-error/10 border border-error/20 text-error">
                <span className="material-symbols-outlined text-xl shrink-0">error</span>
                <p className="text-sm font-medium">{error}</p>
              </div>
            )}

            {/* Email Field */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold tracking-wider uppercase text-on-surface-variant ml-1" htmlFor="email">Email</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-outline text-lg group-focus-within:text-primary transition-colors">person</span>
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Masukkan email"
                  className="block w-full pl-11 pr-4 py-4 bg-surface-variant border-transparent rounded-xl text-on-surface placeholder:text-outline/60 focus:bg-surface-container-lowest focus:ring-0 focus:border-primary/40 transition-all text-sm font-medium"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <label className="block text-xs font-semibold tracking-wider uppercase text-on-surface-variant" htmlFor="password">Password</label>
              </div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-outline text-lg group-focus-within:text-primary transition-colors">lock</span>
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full pl-11 pr-12 py-4 bg-surface-variant border-transparent rounded-xl text-on-surface placeholder:text-outline/60 focus:bg-surface-container-lowest focus:ring-0 focus:border-primary/40 transition-all text-sm font-medium"
                />
                <button
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-outline hover:text-primary transition-colors"
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                >
                  <span className="material-symbols-outlined text-lg">{showPass ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 px-6 bg-gradient-to-br from-primary to-primary-dim text-on-primary font-headline font-bold rounded-full shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-300 transform active:scale-95 flex items-center justify-center gap-2 group disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <span className="material-symbols-outlined text-lg animate-spin">progress_activity</span>
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Dashboard</span>
                  <span className="material-symbols-outlined text-lg transition-transform group-hover:translate-x-1">arrow_forward</span>
                </>
              )}
            </button>

            {/* Demo Credentials Hint */}
            <div className="p-4 rounded-2xl bg-primary/5 border border-primary/10 text-xs text-on-surface-variant space-y-1">
              <p className="font-bold text-primary">💡 Akun Demo:</p>
              <p>Super Admin: <span className="font-mono font-bold">surya.owner@pusatsembako.com</span> / <span className="font-mono">admin123</span></p>
              <p>Kasir: <span className="font-mono font-bold">dewi.kasir1@pusatsembako.com</span> / <span className="font-mono">kasir123</span></p>
            </div>
          </form>

          {/* Footer Links */}
          <div className="mt-10 pt-8 border-t border-outline-variant/10">
            <div className="text-center space-y-4">
              <p className="text-sm text-on-surface-variant">Butuh bantuan akses?</p>
              <div className="flex items-center justify-center gap-6">
                <a className="flex items-center gap-2 text-sm font-semibold text-secondary hover:text-secondary-dim transition-colors" href="#">
                  <span className="material-symbols-outlined text-lg">support_agent</span>
                  <span>Contact Support</span>
                </a>
                <div className="w-1 h-1 rounded-full bg-outline-variant/40"></div>
                <a className="flex items-center gap-2 text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors" href="#">
                  <span className="material-symbols-outlined text-lg">help</span>
                  <span>Panduan</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        <footer className="mt-12 text-center">
          <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-outline/60">
            © 2024 Pusat Sembako • The Ethereal Merchant
          </p>
        </footer>
      </main>
    </div>
  );
};

export default Login;
