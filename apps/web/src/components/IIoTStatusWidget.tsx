'use client';

import { useEffect, useState } from 'react';

interface IIoTStatus {
  status: 'CONNECTED' | 'DISCONNECTED' | 'ERROR';
  last_seen_at?: string;
  telemetry?: Record<string, unknown>;
}

export function IIoTStatusWidget({ assetDid }: { assetDid: string }) {
  const [status, setStatus] = useState<IIoTStatus | null>(null);

  useEffect(() => {
    const NEURO_ID = process.env.NEXT_PUBLIC_NEURO_ID_URL ?? 'http://localhost:6000';
    fetch(`${NEURO_ID}/v1/iiot/status/${encodeURIComponent(assetDid)}`)
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus({ status: 'DISCONNECTED' }));
  }, [assetDid]);

  if (!status) return null;

  const dot = status.status === 'CONNECTED' ? 'bg-success' : status.status === 'ERROR' ? 'bg-red-500' : 'bg-gray-500';
  const label = status.status === 'CONNECTED' ? 'Conectado' : status.status === 'ERROR' ? 'Error' : 'Desconectado';

  return (
    <div className="flex items-center gap-2">
      <span className={`w-2.5 h-2.5 rounded-full ${dot} ${status.status === 'CONNECTED' ? 'animate-pulse' : ''}`} />
      <span className="text-sm">{label}</span>
      {status.last_seen_at && (
        <span className="text-xs text-subtext">· última señal {new Date(status.last_seen_at).toLocaleTimeString('es-CL')}</span>
      )}
    </div>
  );
}
