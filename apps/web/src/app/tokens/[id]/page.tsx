import { notFound } from 'next/navigation';
import { TokenDetail } from '@/components/TokenDetail';
import type { TokenListing } from '@/types';

async function fetchListing(id: string): Promise<TokenListing | null> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3003'}/v1/listings/${id}`,
      { next: { revalidate: 30 } },
    );
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('fetch failed');
    return res.json();
  } catch {
    return null;
  }
}

export default async function TokenPage({ params }: { params: { id: string } }) {
  const listing = await fetchListing(params.id);
  if (!listing) notFound();
  return <TokenDetail listing={listing} />;
}
