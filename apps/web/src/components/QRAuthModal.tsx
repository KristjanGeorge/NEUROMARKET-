'use client';

import QRCode from 'react-qr-code';

interface Props {
  nonce: string;
  onClose: () => void;
}

export function QRAuthModal({ nonce, onClose }: Props) {
  const payload = JSON.stringify({ type: 'NEUROMARKET_AUTH', nonce, ts: Date.now() });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-neuro-800 border border-neuro-600 rounded-2xl p-8 max-w-sm w-full text-center">
        <button onClick={onClose} className="absolute top-4 right-4 text-subtext hover:text-white text-xl">✕</button>
        <h3 className="font-bold text-xl mb-2">Escanea con NEURO-ID</h3>
        <p className="text-subtext text-sm mb-6">Abre tu app, ve a QR y escanea este código</p>
        <div className="bg-white p-4 rounded-xl inline-block mb-4">
          <QRCode value={payload} size={200} />
        </div>
        <p className="text-xs text-subtext/60 font-mono break-all">{nonce}</p>
      </div>
    </div>
  );
}
