import { useState } from 'react';
import { ExternalLink, Eye, EyeOff, ShieldCheck } from 'lucide-react';
export default function AdminLogin({ login, busy, message }) {
  const [showPassword, setShowPassword] = useState(false);
  return (
    <div className="adm-login">
      <aside className="adm-login-brand">
        <div className="adm-brand-lockup">
          <span className="adm-brand-kicker">Aabharana Closet</span>
          <img
            src="/brand/aabharana-closet.png"
            className="adm-login-logo"
            alt="Aabharana Closet"
          />
        </div>
        <div className="adm-login-hero">
          <h1>Jewellery studio</h1>
          <p>Manage your collections, bookings and returns.</p>
        </div>
        <div className="adm-login-foot">
          <ShieldCheck size={15} />
          <span>Protected Admin Access</span>
        </div>
      </aside>

      <main className="adm-login-panel">
        <div className="adm-login-card">
          <a href="/" className="label">
            Aabharana Closet · View shop{' '}
            <ExternalLink size={14} className="inline-block align-middle" />
          </a>
          <h2>Shop management</h2>
          <p>Sign in to manage your jewellery and orders.</p>
          <form onSubmit={login} style={{ display: 'grid', gap: 16 }}>
            <label className="adm-field">
              Email address
              <div className="adm-input-wrap">
                <input
                  name="email"
                  type="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  placeholder="Email address"
                  required
                  maxLength={254}
                />
              </div>
            </label>
            <label className="adm-field">
              Password
              <div className="adm-input-wrap">
                <input
                  required
                  autoComplete="current-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Password"
                />
                <button
                  type="button"
                  className="adm-eye"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <label className="adm-remember">
              <input type="checkbox" name="remember" /> Keep me signed in for 7
              days
            </label>
            {message && (
              <div role="status" className="adm-toast is-error">
                <span>{message}</span>
              </div>
            )}

            <button
              className="adm-btn adm-btn-primary"
              disabled={busy}
              style={{ padding: '13px 18px' }}
            >
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
