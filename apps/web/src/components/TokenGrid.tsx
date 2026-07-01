import { TokenCard } from './TokenCard';
import type { TokenListing } from '@/types';

interface Props {
  listings: TokenListing[];
  limit?: number;
}

export function TokenGrid({ listings, limit }: Props) {
  const items = limit ? listings.slice(0, limit) : listings;
  if (items.length === 0) {
    return (
      <div className="text-center py-16 text-subtext">
        <p className="text-xl mb-2">No hay tokens disponibles</p>
        <p className="text-sm">Vuelve pronto o cambia los filtros.</p>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {items.map((listing) => (
        <TokenCard key={listing.id} listing={listing} />
      ))}
    </div>
  );
}
