import Link from 'next/link';
import { MarketStats } from '@/components/MarketStats';
import { TokenGrid } from '@/components/TokenGrid';

async function fetchStats() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3003'}/v1/stats`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

async function fetchFeaturedListings() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3003'}/v1/listings?status=ACTIVE&limit=6`, { next: { revalidate: 30 } });
    if (!res.ok) return [];
    const data = await res.json();
    return data.listings ?? [];
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [stats, listings] = await Promise.all([fetchStats(), fetchFeaturedListings()]);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-neuro-900 border-b border-neuro-700">
        <div className="absolute inset-0 bg-gradient-to-br from-accent/5 via-transparent to-transparent pointer-events-none" />
        <div className="max-w-6xl mx-auto px-6 py-20 relative z-10">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-neuro-700 border border-neuro-600 rounded-full px-4 py-1.5 mb-6 text-sm text-subtext">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
              IEEE P1451.99 · Federated DLT · CMF Chile
            </div>
            <h1 className="text-5xl font-bold leading-tight mb-4">
              Tokeniza el{' '}
              <span className="text-accent">mundo real</span>
            </h1>
            <p className="text-lg text-subtext mb-8 leading-relaxed">
              NEUROMARKET es la plataforma de tokenización de activos físicos sobre
              IEEE P1451.99. Invierte en inmuebles, infraestructura y bonos de
              carbono respaldados por activos reales, con compliance KYC/AML
              integrado y smart contracts XML legalmente vinculantes.
            </p>
            <div className="flex gap-4 flex-wrap">
              <Link href="/tokens" className="btn-primary text-sm">
                Ver tokens disponibles
              </Link>
              <Link href="/issuer/submit" className="btn-outline text-sm">
                Tokenizar un activo
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      {stats && (
        <section className="border-b border-neuro-700">
          <div className="max-w-6xl mx-auto px-6 py-8">
            <MarketStats stats={stats} />
          </div>
        </section>
      )}

      {/* Featured tokens */}
      <section className="max-w-6xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold">Tokens destacados</h2>
            <p className="text-subtext text-sm mt-1">Activos verificados CMF disponibles para inversión</p>
          </div>
          <Link href="/tokens" className="btn-outline text-sm">
            Ver todos →
          </Link>
        </div>
        <TokenGrid listings={listings} />
      </section>

      {/* Features */}
      <section className="bg-neuro-900 border-t border-neuro-700">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <h2 className="text-2xl font-bold text-center mb-12">Por qué NEUROMARKET</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: '🔐',
                title: 'KYC/AML nativo',
                desc: 'Verificación de identidad niveles 1-3 y control AML (UF 450) integrado en cada smart contract, cumpliendo Ley 19.913 Chile.',
              },
              {
                icon: '⚡',
                title: 'Sin gas fees',
                desc: 'Federated Byzantine Agreement sobre IEEE P1451.99. Sin minería, sin gas, cero latencia de confirmación.',
              },
              {
                icon: '📄',
                title: 'Contratos legales',
                desc: 'Cada transacción genera un XML smart contract legalmente vinculante (urn:ieee:iot:leg:sc:1.0) con texto humano-legible.',
              },
            ].map((f) => (
              <div key={f.title} className="bg-neuro-800 border border-neuro-600 rounded-xl p-6">
                <div className="text-3xl mb-4">{f.icon}</div>
                <h3 className="font-bold text-lg mb-2">{f.title}</h3>
                <p className="text-subtext text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
