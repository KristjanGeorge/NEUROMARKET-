'use client';

import { useState } from 'react';
import { setSession } from '@/lib/auth';
import QRCode from 'react-qr-code';

export default function AuthPage() {
  const [tab, setTab] = useState<'login' | 'qr'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const nonce = `neuromarket-auth-${Date.now()}`;

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const NEURO_ID = process.env.NEXT_PUBLIC_NEURO_ID_URL ?? 'http://localhost:6000';
      const res = await fetch(`${NEURO_ID}/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? 'Credenciales inválidas');
      }
      const data = await res.json();
      setSession(data.token, data.did);
      setSuccess(true);
      setTimeout(() => { window.location.href = '/'; }, 1000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error de autenticación');
    } finally {
      setLoading(false);
    }
  }

  const inputClass = 'w-full bg-neuro-900 border border-neuro-600 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-accent transition-colors';

  return (
    <div className="max-w-md mx-auto px-6 py-16">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">Iniciar sesión</h1>
        <p className="text-subtext text-sm">Accede con tu NEURO-ID</p>
      </div>

      <div className="flex bg-neuro-800 rounded-xl p-1 mb-8">
        {(['login', 'qr'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 text-sm rounded-lg font-medium transition-colors ${
              tab === t ? 'bg-accent text-neuro-950' : 'text-subtext hover:text-white'
            }`}
          >
            {t === 'login' ? '📧 Email + contraseña' : '📱 QR NEURO-ID'}
          </button>
        ))}
      </div>

      {success && (
        <div className="bg-success/10 border border-success/30 rounded-xl p-4 text-center text-success text-sm mb-6">
          ✅ Sesión iniciada. Redirigiendo...
        </div>
      )}

      {tab === 'login' ? (
        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm text-subtext mb-1.5">Email</label>
            <input
              type="email"
              required
              className={inputClass}
              placeholder="tu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm text-subtext mb-1.5">Contraseña</label>
            <input
              type="password"
              required
              className={inputClass}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Verificando...' : 'Ingresar'}
          </button>
        </form>
      ) : (
        <div className="text-center">
          <div className="bg-white p-6 rounded-xl inline-block mb-6">
            <QRCode value={JSON.stringify({ type: 'NEUROMARKET_AUTH', nonce, ts: Date.now() })} size={200} />
          </div>
          <p className="text-subtext text-sm">
            Abre tu app NEURO-ID, ve a QR y escanea este código para autenticarte automáticamente.
          </p>
          <p className="text-xs text-subtext/60 mt-3 font-mono">{nonce}</p>
        </div>
      )}
    </div>
  );
}
