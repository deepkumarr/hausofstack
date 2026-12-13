import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';
import { SeoHead } from '../../components/seo/SeoHead';

export function AdminLoginPage() {
  const { adminUser, authChecked, loginAdmin, notify } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (authChecked && adminUser) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginAdmin(email, password);
      notify('Welcome back to Haus of Stack Admin');
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SeoHead title="Admin Sign In — Haus of Stack" noindex />
      <div className="min-h-screen bg-ink text-white flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-ink-2 border border-line-dark rounded-lg p-7 sm:p-9 space-y-6 shadow-2xl">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-sm bg-lime text-ink font-display font-bold text-sm flex items-center justify-center">
                HS
              </span>
              <span className="font-display font-bold text-lg">Haus of Stack</span>
            </div>
            <h1 className="text-2xl font-display font-bold pt-2">Admin Control Centre</h1>
            <p className="text-xs text-white/60">
              Sign in with your administrator credentials. Accounts lock for 15 minutes after 5
              failed attempts.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-sm bg-red-500/15 border border-red-500/40 text-red-200 text-xs"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5 text-xs">
              <span className="font-medium text-white/80">Email address</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@hausofstack.com"
                className="w-full px-3.5 py-2.5 rounded-sm bg-ink border border-line-dark text-sm text-white focus:border-lime focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-medium text-white/80">Password</span>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 rounded-sm bg-ink border border-line-dark text-sm text-white focus:border-lime focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((s) => !s)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            <Button type="submit" block size="md" disabled={loading}>
              <Lock className="w-4 h-4" />
              {loading ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <div className="pt-4 border-t border-line-dark text-center">
            <Link to="/" className="text-xs text-white/60 hover:text-lime">
              ← Back to public website
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
