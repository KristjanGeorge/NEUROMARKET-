const MICROS_PER_NCN = 1_000_000n;

export function microsToNcn(micros: string | bigint): string {
  const m = typeof micros === 'string' ? BigInt(micros) : micros;
  const whole = m / MICROS_PER_NCN;
  const frac = m % MICROS_PER_NCN;
  const fracStr = frac.toString().padStart(6, '0').slice(0, 2);
  return `${whole.toLocaleString('es-CL')}.${fracStr} NCN`;
}

export function microsToUsd(micros: string | bigint, usdRate: number): string {
  const m = typeof micros === 'string' ? BigInt(micros) : micros;
  const ncn = Number(m) / 1_000_000;
  const usd = ncn * usdRate;
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(usd);
}

export function calcCommission(grossMicros: string) {
  const gross = BigInt(grossMicros);
  const lynxnode = (gross * 90n) / 10_000n;
  const escrow = (gross * 50n) / 10_000n;
  const total = lynxnode + escrow;
  const net = gross - total;
  return {
    grossMicros: gross.toString(),
    lynxnodeMicros: lynxnode.toString(),
    escrowMicros: escrow.toString(),
    totalCommissionMicros: total.toString(),
    netMicros: net.toString(),
  };
}

export function shortDid(did: string): string {
  if (did.length <= 20) return did;
  return `${did.slice(0, 14)}...${did.slice(-6)}`;
}

export function availabilityPct(available: number, total: number): number {
  if (total === 0) return 0;
  return Math.round(((total - available) / total) * 100);
}

export const ASSET_TYPE_LABELS: Record<string, string> = {
  REAL_ESTATE: 'Inmobiliario',
  INFRASTRUCTURE: 'Infraestructura',
  EMISSION_RIGHT: 'Bono de Carbono',
  EQUIPMENT: 'Equipamiento',
  FUND_UNIT: 'Fondo',
  OTHER: 'Otro',
};

export const ASSET_TYPE_COLORS: Record<string, string> = {
  REAL_ESTATE: 'bg-blue-900 text-blue-200',
  INFRASTRUCTURE: 'bg-orange-900 text-orange-200',
  EMISSION_RIGHT: 'bg-green-900 text-green-200',
  EQUIPMENT: 'bg-purple-900 text-purple-200',
  FUND_UNIT: 'bg-yellow-900 text-yellow-200',
  OTHER: 'bg-gray-800 text-gray-300',
};
