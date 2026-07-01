import { TokenGrid } from '@/components/TokenGrid';
import type { TokenListing } from '@/types';

async function fetchListings(): Promise<TokenListing[]> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3003'}/v1/listings?status=ACTIVE&limit=100`,
      { next: { revalidate: 30 } },
    );
    if (!res.ok) return [];
    const data = await res.json();
    return data.listings ?? [];
  } catch {
    return [];
  }
}

export default async function PrimaryMarketPage() {
  const listings = await fetchListings();

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Mercado Primario</h1>
        <p className="text-subtext">
          Nuevas emisiones de tokens RWA verificadas por CMF. Requiere KYC nivel 2.
        </p>
      </div>

      <div className="bg-neuro-800 border border-warning/30 rounded-xl p-4 mb-8 text-sm text-warning/90">
        ⚠️ Las inversiones en el mercado primario requieren verificación KYC nivel 2.
        Completa tu NEURO-ID antes de invertir.
      </div>

      <TokenGrid listings={listings} />
    </div>
  );
}
