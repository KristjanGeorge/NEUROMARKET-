'use client';

import { useState } from 'react';
import { microsToNcn, calcCommission } from '@/lib/format';
import { api } from '@/lib/api';
import type { TokenListing, SecondaryOffer } from '@/types';

interface Props {
  listing: TokenListing | null;
  offer?: SecondaryOffer;
  onClose: () => void;
}

export function BuyModal({ listing, offer, onClose }: Props) {
  const [units, setUnits] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [txId, setTxId] = useState('');

  const pricePerUnit = offer?.price_per_unit_micros ?? listing?.price_per_unit_micros ?? '0';
  const grossMicros = (BigInt(pricePerUnit) * BigInt(units)).toString();
  const commission = calcCommission(grossMicros);

  async function handleBuy() {
    setLoading(true);
    setError('');
    try {
      let result: unknown;
      if (offer) {
        result = await api.secondaryBuy({ offerId: offer.id, units });
      } else if (listing) {
        result = await api.primaryBuy({ listingId: listing.id, units });
      }
      setTxId((result as { transactionId: string }).transactionId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error en la compra');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-neuro-800 border border-neuro-600 rounded-2xl p-6 w-full max-w-md">
        <button onClick={onClose} className="absolute top-4 right-4 text-subtext hover:text-white text-xl">✕</button>

        {txId ? (
          <div className="text-center py-4">
            <div className="text-4xl mb-4">✅</div>
            <h3 className="text-xl font-bold mb-2">¡Compra exitosa!</h3>
            <p className="text-subtext text-sm mb-4">Tu transacción fue procesada correctamente</p>
            <p className="font-mono text-xs text-accent break-all">{txId}</p>
            <button onClick={onClose} className="btn-primary mt-6 w-full">Cerrar</button>
          </div>
        ) : (
          <>
            <h3 className="text-xl font-bold mb-1">Confirmar compra</h3>
            <p className="text-subtext text-sm mb-5">{listing?.title}</p>

            <div className="mb-5">
              <label className="block text-sm text-subtext mb-1.5">Número de tokens</label>
              <input
                type="number"
                min={1}
                max={offer?.units_offered ?? listing?.available_supply ?? 1}
                value={units}
                onChange={(e) => setUnits(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full bg-neuro-900 border border-neuro-600 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-accent"
              />
            </div>

            <div className="bg-neuro-900 border border-neuro-600 rounded-xl p-4 mb-5 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-subtext">Subtotal</span>
                <span className="font-mono">{microsToNcn(grossMicros)}</span>
              </div>
              <div className="border-t border-neuro-700 pt-2 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-subtext">Comisión LynxNode Trust (0.9%)</span>
                  <span className="font-mono text-warning">{microsToNcn(commission.lynxnodeMicros)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-subtext">Comisión Escrow Bank (0.5%)</span>
                  <span className="font-mono text-warning">{microsToNcn(commission.escrowMicros)}</span>
                </div>
                <div className="flex justify-between text-xs text-subtext/70">
                  <span>Total comisiones (1.4%)</span>
                  <span className="font-mono">{microsToNcn(commission.totalCommissionMicros)}</span>
                </div>
              </div>
              <div className="border-t border-neuro-700 pt-2 flex justify-between font-bold">
                <span>Neto al vendedor</span>
                <span className="font-mono text-success">{microsToNcn(commission.netMicros)}</span>
              </div>
            </div>

            {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

            <button onClick={handleBuy} disabled={loading} className="btn-primary w-full">
              {loading ? 'Procesando...' : `Confirmar compra por ${microsToNcn(grossMicros)}`}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
