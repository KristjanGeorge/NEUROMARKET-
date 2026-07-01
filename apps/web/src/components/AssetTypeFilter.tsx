import Link from 'next/link';
import { ASSET_TYPE_LABELS } from '@/lib/format';

const TYPES = ['REAL_ESTATE', 'INFRASTRUCTURE', 'EMISSION_RIGHT', 'EQUIPMENT', 'FUND_UNIT', 'OTHER'];

export function AssetTypeFilter({ selected }: { selected?: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Link
        href="/tokens"
        className={`px-4 py-1.5 rounded-full text-sm border transition-colors ${
          !selected ? 'border-accent text-accent bg-accent/10' : 'border-neuro-600 text-subtext hover:border-accent/50'
        }`}
      >
        Todos
      </Link>
      {TYPES.map((t) => (
        <Link
          key={t}
          href={`/tokens?assetType=${t}`}
          className={`px-4 py-1.5 rounded-full text-sm border transition-colors ${
            selected === t ? 'border-accent text-accent bg-accent/10' : 'border-neuro-600 text-subtext hover:border-accent/50'
          }`}
        >
          {ASSET_TYPE_LABELS[t]}
        </Link>
      ))}
    </div>
  );
}
