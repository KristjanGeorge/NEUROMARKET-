import { AssetTypeFilter } from '@/components/AssetTypeFilter';
import { TokenGrid } from '@/components/TokenGrid';
import type { TokenListing } from '@/types';

async function fetchListings(assetType?: string, search?: string): Promise<TokenListing[]> {
  const params = new URLSearchParams({ status: 'ACTIVE', limit: '100' });
  if (assetType) params.set('assetType', assetType);
  if (search) params.set('search', search);
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3003'}/v1/listings?${params}`,
      { next: { revalidate: 30 } },
    );
    if (!res.ok) return [];
    const data = await res.json();
    return data.listings ?? [];
  } catch {
    return [];
  }
}

export default async function TokensPage({
  searchParams,
}: {
  searchParams: { assetType?: string; search?: string };
}) {
  const listings = await fetchListings(searchParams.assetType, searchParams.search);

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Tokens disponibles</h1>
        <p className="text-subtext">
          {listings.length} activo{listings.length !== 1 ? 's' : ''} verificado
          {listings.length !== 1 ? 's' : ''} CMF disponible{listings.length !== 1 ? 's' : ''}
        </p>
      </div>

      <div className="mb-6">
        <AssetTypeFilter selected={searchParams.assetType} />
      </div>

      {listings.length === 0 ? (
        <div className="text-center py-20 text-subtext">
          <p className="text-xl mb-2">No hay tokens disponibles</p>
          <p className="text-sm">Intenta cambiar los filtros o vuelve más tarde.</p>
        </div>
      ) : (
        <TokenGrid listings={listings} />
      )}
    </div>
  );
}
