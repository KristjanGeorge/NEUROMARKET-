'use client';

import { useEffect, useState } from 'react';
import { microsToNcn, shortDid, ASSET_TYPE_LABELS } from '@/lib/format';
import { BuyModal } from '@/components/BuyModal';
import type { SecondaryOffer, TokenListing } from '@/types';

interface OfferWithListing extends SecondaryOffer {
  listing?: TokenListing;
}

export default function SecondaryMarketPage() {
  const [offers, setOffers] = useState<OfferWithListing[]>([]);
  const [listings, setListings] = useState<Record<string, TokenListing>>({});
  const [loading, setLoading] = useState(true);
  const [buyOffer, setBuyOffer] = useState<OfferWithListing | null>(null);
  const [filterType, setFilterType] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3003';
        const listRes = await fetch(`${API}/v1/listings?status=ACTIVE&limit=100`);
        const listData = await listRes.json();
        const listMap: Record<string, TokenListing> = {};
        for (const l of listData.listings ?? []) listMap[l.id] = l;
        setListings(listMap);

        const allOffers: OfferWithListing[] = [];
        await Promise.all(
          Object.keys(listMap).map(async (lid) => {
            const ofRes = await fetch(`${API}/v1/secondary/${lid}`);
            const ofData = await ofRes.json();
            for (const o of ofData.offers ?? []) allOffers.push({ ...o, listing: listMap[lid] });
          }),
        );
        allOffers.sort((a, b) => Number(BigInt(a.price_per_unit_micros) - BigInt(b.price_per_unit_micros)));
        setOffers(allOffers);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = filterType ? offers.filter((o) => o.listing?.asset_type === filterType) : offers;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Mercado Secundario</h1>
        <p className="text-subtext">Compra tokens de otros inversores al precio de mercado</p>
      </div>

      <div className="flex gap-2 mb-6 flex-wrap">
        {['', 'REAL_ESTATE', 'INFRASTRUCTURE', 'EMISSION_RIGHT', 'EQUIPMENT', 'FUND_UNIT'].map((t) => (
          <button
            key={t}
            onClick={() => setFilterType(t)}
            className={`px-4 py-1.5 rounded-full text-sm border transition-colors ${
              filterType === t ? 'border-accent text-accent bg-accent/10' : 'border-neuro-600 text-subtext hover:border-accent/50'
            }`}
          >
            {t ? ASSET_TYPE_LABELS[t] : 'Todos'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-20 text-subtext">Cargando ofertas...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-subtext">
          <p className="text-xl mb-2">No hay ofertas activas</p>
          <p className="text-sm">Sé el primero en publicar una oferta de venta.</p>
        </div>
      ) : (
        <div className="bg-neuro-800 border border-neuro-600 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-neuro-600">
              <tr className="text-subtext text-left">
                <th className="px-5 py-3">Token</th>
                <th className="px-5 py-3">Tipo</th>
                <th className="px-5 py-3">Vendedor</th>
                <th className="px-5 py-3 text-right">Unidades</th>
                <th className="px-5 py-3 text-right">Precio / unidad</th>
                <th className="px-5 py-3 text-right">Total</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((offer) => {
                const total = (BigInt(offer.price_per_unit_micros) * BigInt(offer.units_offered)).toString();
                return (
                  <tr key={offer.id} className="border-b border-neuro-700 hover:bg-neuro-700/50 transition-colors">
                    <td className="px-5 py-3 font-medium">{offer.listing?.title ?? offer.listing_id}</td>
                    <td className="px-5 py-3 text-subtext">{offer.listing ? ASSET_TYPE_LABELS[offer.listing.asset_type] : '—'}</td>
                    <td className="px-5 py-3 font-mono text-subtext text-xs">{shortDid(offer.seller_did)}</td>
                    <td className="px-5 py-3 text-right">{offer.units_offered.toLocaleString()}</td>
                    <td className="px-5 py-3 text-right text-accent font-mono">{microsToNcn(offer.price_per_unit_micros)}</td>
                    <td className="px-5 py-3 text-right font-mono">{microsToNcn(total)}</td>
                    <td className="px-5 py-3 text-right">
                      <button onClick={() => setBuyOffer(offer)} className="btn-primary text-xs px-3 py-1.5">
                        Comprar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {buyOffer && (
        <BuyModal
          listing={buyOffer.listing ?? null}
          offer={buyOffer}
          onClose={() => setBuyOffer(null)}
        />
      )}
    </div>
  );
}
