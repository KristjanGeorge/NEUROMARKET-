const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3003';

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('neuromarket_jwt') : null;
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
    next: { revalidate: 30 },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw Object.assign(new Error(err.error ?? 'API error'), { status: res.status, data: err });
  }
  return res.json();
}

export const api = {
  getListings: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return apiFetch<{ listings: unknown[]; count: number }>(`/v1/listings${qs}`);
  },
  getListing: (id: string) => apiFetch<unknown>(`/v1/listings/${id}`),
  getStats: () => apiFetch<unknown>('/v1/stats'),
  getSecondaryOffers: (listingId: string) => apiFetch<{ offers: unknown[] }>(`/v1/secondary/${listingId}`),
  primaryBuy: (body: object) => apiFetch<unknown>('/v1/primary/buy', { method: 'POST', body: JSON.stringify(body) }),
  createOffer: (body: object) => apiFetch<unknown>('/v1/secondary/offer', { method: 'POST', body: JSON.stringify(body) }),
  secondaryBuy: (body: object) => apiFetch<unknown>('/v1/secondary/buy', { method: 'POST', body: JSON.stringify(body) }),
  submitEmission: (body: object) => apiFetch<unknown>('/v1/issuer/submit', { method: 'POST', body: JSON.stringify(body) }),
  getPortfolio: (did: string) => apiFetch<unknown>(`/v1/portfolio/${encodeURIComponent(did)}`),
};
