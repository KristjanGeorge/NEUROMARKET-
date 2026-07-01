'use client';

import { useEffect, useState } from 'react';
import { microsToNcn, ASSET_TYPE_LABELS } from '@/lib/format';
import { getDid } from '@/lib/auth';
import type { UserPortfolio } from '@/types';

export default function PortfolioPage() {
  const [portfolio, setPortfolio] = useState<UserPortfolio | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const did = getDid();
    if (!did) { setError('Inicia sesión para ver tu portfolio'); setLoading(false); return; }

    const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3003';
    fetch(`${API}/v1/portfolio/${encodeURIComponent(did)}`)
      .then((r) => r.json())
      .then(setPortfolio)
      .catch(() => setError('Error al cargar portfolio'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-20 text-subtext">Cargando portfolio...</div>;
  if (error) return <div className="text-center py-20 text-red-400">{error}</div>;
  if (!portfolio) return null;

  const totalInvested = portfolio.holdings.reduce(
    (acc, h) => acc + BigInt(h.total_invested_micros ?? '0'), 0n,
  );

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Mi Portfolio</h1>
        <p className="font-mono text-subtext text-sm">{portfolio.did}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
        <div className="bg-neuro-800 border border-neuro-600 rounded-xl p-5">
          <p className="text-subtext text-xs mb-1">Total invertido</p>
          <p className="text-2xl font-bold text-accent">{microsToNcn(totalInvested.toString())}</p>
        </div>
        <div className="bg-neuro-800 border border-neuro-600 rounded-xl p-5">
          <p className="text-subtext text-xs mb-1">Tokens distintos</p>
          <p className="text-2xl font-bold">{portfolio.holdings.length}</p>
        </div>
        <div className="bg-neuro-800 border border-neuro-600 rounded-xl p-5">
          <p className="text-subtext text-xs mb-1">Transacciones</p>
          <p className="text-2xl font-bold">{portfolio.transactions.length}</p>
        </div>
      </div>

      {portfolio.holdings.length > 0 && (
        <div className="mb-10">
          <h2 className="text-xl font-bold mb-4">Tenencias</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {portfolio.holdings.map((h) => (
              <div key={h.id} className="bg-neuro-800 border border-neuro-600 rounded-xl p-5">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-bold">{h.title}</p>
                    <p className="text-subtext text-xs">{ASSET_TYPE_LABELS[h.asset_type]}</p>
                  </div>
                  <span className="text-accent font-bold">{microsToNcn(h.price_per_unit_micros)}</span>
                </div>
                <div className="flex justify-between text-sm text-subtext">
                  <span>{parseInt(h.units_held).toLocaleString()} unidades</span>
                  <span>Invertido: {microsToNcn(h.total_invested_micros)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-xl font-bold mb-4">Historial de transacciones</h2>
        {portfolio.transactions.length === 0 ? (
          <p className="text-subtext text-sm">No hay transacciones aún.</p>
        ) : (
          <div className="bg-neuro-800 border border-neuro-600 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-neuro-600">
                <tr className="text-subtext text-left">
                  <th className="px-5 py-3">Fecha</th>
                  <th className="px-5 py-3">Token</th>
                  <th className="px-5 py-3">Tipo</th>
                  <th className="px-5 py-3 text-right">Unidades</th>
                  <th className="px-5 py-3 text-right">Monto</th>
                </tr>
              </thead>
              <tbody>
                {portfolio.transactions.map((tx) => (
                  <tr key={tx.id} className="border-b border-neuro-700 hover:bg-neuro-700/40">
                    <td className="px-5 py-3 text-subtext text-xs">{new Date(tx.created_at).toLocaleDateString('es-CL')}</td>
                    <td className="px-5 py-3 font-medium">{tx.title ?? tx.token_id ?? '—'}</td>
                    <td className="px-5 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${tx.type === 'PRIMARY' ? 'bg-accent/20 text-accent' : 'bg-success/20 text-success'}`}>
                        {tx.type === 'PRIMARY' ? 'Primario' : 'Secundario'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">{tx.units.toLocaleString()}</td>
                    <td className="px-5 py-3 text-right font-mono">{microsToNcn(tx.gross_amount_micros)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
