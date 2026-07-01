'use client';

import { useState } from 'react';
import { microsToNcn, availabilityPct, ASSET_TYPE_LABELS, ASSET_TYPE_COLORS, shortDid } from '@/lib/format';
import { BuyModal } from './BuyModal';
import { SecondaryOrderBook } from './SecondaryOrderBook';
import { IIoTStatusWidget } from './IIoTStatusWidget';
import { KycBadge } from './KycBadge';
import type { TokenListing } from '@/types';

export function TokenDetail({ listing }: { listing: TokenListing }) {
  const [showBuy, setShowBuy] = useState(false);
  const soldPct = availabilityPct(listing.available_supply, listing.total_supply);
  const isSoldOut = listing.status === 'SOLD_OUT' || listing.available_supply === 0;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Left column — info */}
        <div className="lg:col-span-3 space-y-6">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <span className={`text-xs px-3 py-1 rounded-full font-medium ${ASSET_TYPE_COLORS[listing.asset_type]}`}>
                {ASSET_TYPE_LABELS[listing.asset_type]}
              </span>
              <KycBadge level={listing.kyc_level_required} />
              {listing.cmf_registration_number && (
                <span className="text-xs px-3 py-1 rounded-full bg-green-900/50 text-green-300">
                  CMF {listing.cmf_registration_number}
                </span>
              )}
            </div>
            <h1 className="text-3xl font-bold mb-2">{listing.title}</h1>
            {listing.asset_location && (
              <p className="text-subtext flex items-center gap-1.5">📍 {listing.asset_location}</p>
            )}
          </div>

          {listing.description && (
            <div className="bg-neuro-800 border border-neuro-600 rounded-xl p-5">
              <h2 className="font-bold mb-2 text-sm text-subtext uppercase tracking-wider">Descripción</h2>
              <p className="text-sm leading-relaxed">{listing.description}</p>
            </div>
          )}

          <div className="bg-neuro-800 border border-neuro-600 rounded-xl p-5">
            <h2 className="font-bold mb-3 text-sm text-subtext uppercase tracking-wider">Datos del emisor</h2>
            <div className="grid grid-cols-2 gap-y-3 text-sm">
              {[
                ['Token ID', listing.token_id],
                ['Emisor DID', shortDid(listing.issuer_did)],
                ['Referencia', listing.asset_reference ?? '—'],
                ['Valor nominal', microsToNcn(listing.nominal_value_micros)],
                ['Listado', new Date(listing.listed_at).toLocaleDateString('es-CL')],
                ['Estado', listing.status],
              ].map(([k, v]) => (
                <div key={k as string}>
                  <p className="text-subtext text-xs">{k}</p>
                  <p className="font-medium text-xs font-mono mt-0.5">{v}</p>
                </div>
              ))}
            </div>
          </div>

          {listing.iiot_asset_did && (
            <div className="bg-neuro-800 border border-neuro-600 rounded-xl p-5">
              <h2 className="font-bold mb-3 text-sm text-subtext uppercase tracking-wider">Conexión IIoT (IEEE P1451.99)</h2>
              <IIoTStatusWidget assetDid={listing.iiot_asset_did} />
              <p className="font-mono text-xs text-subtext mt-2 break-all">{listing.iiot_asset_did}</p>
            </div>
          )}

          <div className="bg-neuro-800 border border-neuro-600 rounded-xl p-5">
            <h2 className="font-bold mb-3 text-sm text-subtext uppercase tracking-wider">Mercado secundario</h2>
            <SecondaryOrderBook listing={listing} />
          </div>
        </div>

        {/* Right column — buy panel */}
        <div className="lg:col-span-2">
          <div className="sticky top-24 bg-neuro-800 border border-neuro-600 rounded-xl p-6 space-y-5">
            <div>
              <p className="text-subtext text-xs mb-1">Precio por token</p>
              <p className="text-3xl font-bold text-accent font-mono">{microsToNcn(listing.price_per_unit_micros)}</p>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="text-subtext">Disponibilidad</span>
                <span>{listing.available_supply.toLocaleString()} / {listing.total_supply.toLocaleString()}</span>
              </div>
              <div className="h-2 bg-neuro-900 rounded-full overflow-hidden">
                <div className="progress-bar h-full" style={{ width: `${soldPct}%` }} />
              </div>
              <p className="text-subtext text-xs mt-1">{soldPct}% vendido</p>
            </div>

            <div className="border-t border-neuro-600 pt-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-subtext">Comisión total</span>
                <span className="text-warning">1.4% (0.9% + 0.5%)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-subtext">KYC requerido</span>
                <KycBadge level={listing.kyc_level_required} />
              </div>
            </div>

            <button
              onClick={() => setShowBuy(true)}
              disabled={isSoldOut}
              className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${
                isSoldOut
                  ? 'bg-neuro-700 text-subtext cursor-not-allowed'
                  : 'btn-primary'
              }`}
            >
              {isSoldOut ? 'Agotado' : 'Comprar tokens'}
            </button>

            <p className="text-xs text-subtext text-center">
              Los pagos se procesan vía NEUROPAY.<br />
              Smart contract XML generado por SmartLab.
            </p>
          </div>
        </div>
      </div>

      {showBuy && <BuyModal listing={listing} onClose={() => setShowBuy(false)} />}
    </div>
  );
}
