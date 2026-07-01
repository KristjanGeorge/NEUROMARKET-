import { microsToNcn } from '@/lib/format';
import type { MarketStats as MarketStatsType } from '@/types';

export function MarketStats({ stats }: { stats: MarketStatsType }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {[
        { label: 'Tokens activos', value: stats.activeListings.toLocaleString(), suffix: '' },
        { label: 'Total listados', value: stats.totalListings.toLocaleString(), suffix: '' },
        { label: 'Volumen total', value: microsToNcn(stats.totalVolumeMicros), suffix: '' },
        { label: 'Inversores únicos', value: stats.uniqueInvestors.toLocaleString(), suffix: '' },
      ].map((s) => (
        <div key={s.label} className="bg-neuro-800 border border-neuro-600 rounded-xl p-4">
          <p className="text-subtext text-xs mb-1">{s.label}</p>
          <p className="text-xl font-bold text-accent font-mono">{s.value}</p>
        </div>
      ))}
    </div>
  );
}
