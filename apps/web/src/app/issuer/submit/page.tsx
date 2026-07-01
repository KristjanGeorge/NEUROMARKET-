'use client';

import { useState } from 'react';
import { api } from '@/lib/api';

const ASSET_TYPES = [
  { value: 'REAL_ESTATE', label: 'Inmobiliario' },
  { value: 'INFRASTRUCTURE', label: 'Infraestructura' },
  { value: 'EMISSION_RIGHT', label: 'Bono de Carbono' },
  { value: 'EQUIPMENT', label: 'Equipamiento' },
  { value: 'FUND_UNIT', label: 'Fondo de Inversión' },
  { value: 'OTHER', label: 'Otro' },
];

export default function IssuerSubmitPage() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ workflowId: string; step: string; message: string } | null>(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    description: '',
    assetType: 'REAL_ESTATE',
    assetReference: '',
    assetLocation: '',
    nominalValueMicros: '',
    maxSupply: '',
    pricePerUnitMicros: '',
    currency: 'NCN',
  });

  const update = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit() {
    setLoading(true);
    setError('');
    try {
      const res = await api.submitEmission({
        ...form,
        nominalValueMicros: (parseFloat(form.nominalValueMicros) * 1_000_000).toString(),
        pricePerUnitMicros: (parseFloat(form.pricePerUnitMicros) * 1_000_000).toString(),
        maxSupply: parseInt(form.maxSupply),
      }) as { workflowId: string; step: string; message: string };
      setResult(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al enviar');
    } finally {
      setLoading(false);
    }
  }

  const inputClass = 'w-full bg-neuro-900 border border-neuro-600 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-accent transition-colors';
  const labelClass = 'block text-sm text-subtext mb-1.5';

  if (result) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center">
        <div className="text-5xl mb-6">🎉</div>
        <h2 className="text-2xl font-bold mb-4">¡Solicitud enviada!</h2>
        <div className="bg-neuro-800 border border-neuro-600 rounded-xl p-6 text-left mb-6">
          <p className="text-subtext text-sm mb-1">Workflow ID</p>
          <p className="font-mono text-accent text-sm break-all">{result.workflowId}</p>
          <p className="text-subtext text-sm mt-4 mb-1">Estado actual</p>
          <p className="text-white font-medium">{result.step}</p>
        </div>
        <p className="text-subtext text-sm">{result.message}</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Tokenizar un activo</h1>
        <p className="text-subtext">Inicia el proceso de emisión RWA en 3 pasos. Requiere KYC nivel 2.</p>
      </div>

      {/* Step indicator */}
      <div className="flex gap-2 mb-10">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-colors ${
              step >= s ? 'bg-accent border-accent text-neuro-950' : 'border-neuro-600 text-subtext'
            }`}>
              {s}
            </div>
            {s < 3 && <div className={`h-0.5 w-16 transition-colors ${step > s ? 'bg-accent' : 'bg-neuro-600'}`} />}
          </div>
        ))}
        <div className="ml-2 text-sm text-subtext self-center">
          {step === 1 ? 'Datos del activo' : step === 2 ? 'Parámetros financieros' : 'Revisión'}
        </div>
      </div>

      {step === 1 && (
        <div className="space-y-5">
          <div>
            <label className={labelClass}>Nombre del activo *</label>
            <input className={inputClass} placeholder="Ej. Edificio Comercial Santiago Centro" value={form.title} onChange={update('title')} />
          </div>
          <div>
            <label className={labelClass}>Descripción</label>
            <textarea className={inputClass} rows={3} placeholder="Descripción del activo..." value={form.description} onChange={update('description')} />
          </div>
          <div>
            <label className={labelClass}>Tipo de activo *</label>
            <select className={inputClass} value={form.assetType} onChange={update('assetType')}>
              {ASSET_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass}>Referencia legal (ROL, DGA, etc.) *</label>
            <input className={inputClass} placeholder="Ej. ROL-7660021-0" value={form.assetReference} onChange={update('assetReference')} />
          </div>
          <div>
            <label className={labelClass}>Ubicación *</label>
            <input className={inputClass} placeholder="Ej. Las Condes, Santiago, Chile" value={form.assetLocation} onChange={update('assetLocation')} />
          </div>
          <button onClick={() => setStep(2)} disabled={!form.title || !form.assetReference || !form.assetLocation} className="btn-primary w-full">
            Siguiente →
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-5">
          <div>
            <label className={labelClass}>Valor nominal total (NCN) *</label>
            <input className={inputClass} type="number" placeholder="Ej. 1000000" value={form.nominalValueMicros} onChange={update('nominalValueMicros')} />
            <p className="text-xs text-subtext mt-1">Valor total del activo en NEUROCOIN</p>
          </div>
          <div>
            <label className={labelClass}>Número máximo de tokens *</label>
            <input className={inputClass} type="number" placeholder="Ej. 10000" value={form.maxSupply} onChange={update('maxSupply')} />
          </div>
          <div>
            <label className={labelClass}>Precio por token (NCN) *</label>
            <input className={inputClass} type="number" placeholder="Ej. 100" value={form.pricePerUnitMicros} onChange={update('pricePerUnitMicros')} />
          </div>
          <div className="flex gap-3">
            <button onClick={() => setStep(1)} className="btn-outline flex-1">← Atrás</button>
            <button
              onClick={() => setStep(3)}
              disabled={!form.nominalValueMicros || !form.maxSupply || !form.pricePerUnitMicros}
              className="btn-primary flex-1"
            >
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-5">
          <h3 className="font-bold text-lg">Confirma tu solicitud</h3>
          <div className="bg-neuro-800 border border-neuro-600 rounded-xl p-5 space-y-3 text-sm">
            {[
              ['Activo', form.title],
              ['Tipo', ASSET_TYPES.find((t) => t.value === form.assetType)?.label],
              ['Referencia', form.assetReference],
              ['Ubicación', form.assetLocation],
              ['Valor nominal', `${parseFloat(form.nominalValueMicros || '0').toLocaleString()} NCN`],
              ['Supply máximo', parseInt(form.maxSupply || '0').toLocaleString()],
              ['Precio por token', `${parseFloat(form.pricePerUnitMicros || '0').toLocaleString()} NCN`],
            ].map(([k, v]) => (
              <div key={k as string} className="flex justify-between">
                <span className="text-subtext">{k}</span>
                <span className="font-medium text-right max-w-xs">{v}</span>
              </div>
            ))}
          </div>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <div className="flex gap-3">
            <button onClick={() => setStep(2)} className="btn-outline flex-1">← Atrás</button>
            <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1">
              {loading ? 'Enviando...' : 'Iniciar emisión'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
