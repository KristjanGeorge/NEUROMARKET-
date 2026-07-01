'use client';

import { useEffect, useState } from 'react';
import { microsToNcn, shortDid } from '@/lib/format';
import { BuyModal } from './BuyModal';
import type { SecondaryOffer, TokenListing } from '@/types';

export function SecondaryOrderBook({ listing }: { listing: TokenListing }) {
  const [offers, setOffers] = useState<SecondaryOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [buyOffer, setBuyOffer] = useState<SecondaryOffer | null>(null);

  useEffect(() => {
    const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3003';
    fetch(`${API}/v1/secondary/${listing.id}`)
      .then((r) => r.json())
      .then((d) => setOffers(d.offers ?? []))
      .catch(() => setOffers([]))
      .finally(() => setLoading(false));
  }, [listing.id]);

  if (loading) return <p className="text-subtext text-sm">Cargando ofertas...</p>;
  if (offers.length === 0) return <p className="text-subtext text-sm">No hay ofertas de venta activas.</p>;

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-neuro-600">
        <table className="w-full text-sm">
          <thead className="border-b border-neuro-600 bg-neuro-800">
            <tr className="text-subtext text-left">
              <th className="px-4 py-2.5">Vendedor</th>
              <th className="px-4 py-2.5 text-right">Unidades</th>
              <th className="px-4 py-2.5 text-right">Precio/u</th>
              <th className="px-4 py-2.5 text-right">Total</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {offers.map((offer) => {
              const total = (BigInt(offer.price_per_unit_micros) * BigInt(offer.units_offered)).toString();
              return (
                <tr key={offer.id} className="border-b border-neuro-700 bg-neuro-700 hover:bg-neuro-600/50 transition-colors">
                  <td className="px-4 py-2.5 font-mono text-xs text-subtext">{shortDid(offer.seller_did)}</td>
                  <td className="px-4 py-2.5 text-right">{offer.units_offered.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-accent">{microsToNcn(offer.price_per_unit_micros)}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{microsToNcn(total)}</td>
                  <td className="px-4 py-2.5 text-right">
                    <button onClick={() => setBuyOffer(offer)} className="btn-primary text-xs px-3 py-1">
                      Comprar
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {buyOffer && (
        <BuyModal listing={listing} offer={buyOffer} onClose={() => setBuyOffer(null)} />
      )}
    </>
  );
}
