import Link from 'next/link';
import { microsToNcn, availabilityPct, ASSET_TYPE_LABELS, ASSET_TYPE_COLORS } from '@/lib/format';
import { KycBadge } from './KycBadge';
import type { TokenListing } from '@/types';

export function TokenCard({ listing }: { listing: TokenListing }) {
  const soldPct = availabilityPct(listing.available_supply, listing.total_supply);
  const isSoldOut = listing.status === 'SOLD_OUT' || listing.available_supply === 0;

  return (
    <Link href={`/tokens/${listing.id}`} className="block card-hover">
      <div className="bg-neuro-700 border border-neuro-600 rounded-xl overflow-hidden hover:border-accent/40 transition-colors">
        {/* Header color stripe by asset type */}
        <div className={`h-1 w-full ${listing.asset_type === 'REAL_ESTATE' ? 'bg-blue-500' : listing.asset_type === 'INFRASTRUCTURE' ? 'bg-orange-500' : listing.asset_type === 'EMISSION_RIGHT' ? 'bg-green-500' : listing.asset_type === 'FUND_UNIT' ? 'bg-yellow-500' : 'bg-purple-500'}`} />

        <div className="p-5">
          <div className="flex items-start justify-between mb-3">
            <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${ASSET_TYPE_COLORS[listing.asset_type]}`}>
              {ASSET_TYPE_LABELS[listing.asset_type]}
            </span>
            <KycBadge level={listing.kyc_level_required} />
          </div>

          <h3 className="font-bold text-base mb-1 line-clamp-2">{listing.title}</h3>

          {listing.asset_location && (
            <p className="text-subtext text-xs mb-3 flex items-center gap-1">
              <span>📍</span> {listing.asset_location}
            </p>
          )}

          {listing.description && (
            <p className="text-subtext text-xs mb-4 line-clamp-2">{listing.description}</p>
          )}

          <div className="border-t border-neuro-600 pt-4">
            <div className="flex justify-between items-end mb-3">
              <div>
                <p className="text-subtext text-xs mb-0.5">Precio por token</p>
                <p className="text-accent font-bold font-mono">{microsToNcn(listing.price_per_unit_micros)}</p>
              </div>
              <div className="text-right">
                <p className="text-subtext text-xs mb-0.5">Disponible</p>
                <p className="font-medium text-sm">
                  {isSoldOut
                    ? <span className="text-red-400">Agotado</span>
                    : `${listing.available_supply.toLocaleString()} / ${listing.total_supply.toLocaleString()}`
                  }
                </p>
              </div>
            </div>

            <div className="h-1.5 bg-neuro-900 rounded-full overflow-hidden">
              <div className="progress-bar h-full" style={{ width: `${soldPct}%` }} />
            </div>
            <p className="text-subtext text-xs mt-1">{soldPct}% vendido</p>
          </div>
        </div>
      </div>
    </Link>
  );
}
