'use client';

import { useState, useEffect } from 'react';
import { Save, Heart } from 'lucide-react';

const STORAGE_KEY = 'phr_emergency_card';

interface EmergencyData {
  bloodType: string;
  allergies: string;
  contactName: string;
  contactPhone: string;
}

const DEFAULT: EmergencyData = {
  bloodType: '',
  allergies: '',
  contactName: '',
  contactPhone: '',
};

function load(): EmergencyData {
  if (typeof window === 'undefined') return DEFAULT;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT;
    const parsed = JSON.parse(raw) as Partial<EmergencyData>;
    return { ...DEFAULT, ...parsed };
  } catch {
    return DEFAULT;
  }
}

function save(data: EmergencyData) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export default function EmergencyCardPage() {
  const [data, setData] = useState<EmergencyData>(DEFAULT);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setData(load());
  }, []);

  function handleChange(field: keyof EmergencyData, value: string) {
    setData((prev) => ({ ...prev, [field]: value }));
    setSaved(false);
  }

  function handleSave() {
    save(data);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  const hasAny = data.bloodType || data.allergies || data.contactName || data.contactPhone;

  return (
    <div className="px-4 py-6">
      <h1 className="text-xl font-bold text-gray-900">Cartão de emergência</h1>
      <p className="mt-2 text-gray-600">
        Informações essenciais guardadas no seu dispositivo. Funcionam offline e não são enviadas ao servidor.
      </p>

      <div className="mt-6 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Tipo sanguíneo</label>
          <select
            value={data.bloodType}
            onChange={(e) => handleChange('bloodType', e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          >
            <option value="">Selecione</option>
            <option value="A+">A+</option>
            <option value="A-">A-</option>
            <option value="B+">B+</option>
            <option value="B-">B-</option>
            <option value="AB+">AB+</option>
            <option value="AB-">AB-</option>
            <option value="O+">O+</option>
            <option value="O-">O-</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Alergias</label>
          <textarea
            value={data.allergies}
            onChange={(e) => handleChange('allergies', e.target.value)}
            placeholder="Ex.: penicilina, dipirona, látex"
            rows={2}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Contato de emergência</label>
          <input
            type="text"
            value={data.contactName}
            onChange={(e) => handleChange('contactName', e.target.value)}
            placeholder="Nome"
            className="mb-2 w-full rounded-lg border border-gray-300 px-3 py-2"
          />
          <input
            type="tel"
            value={data.contactPhone}
            onChange={(e) => handleChange('contactPhone', e.target.value)}
            placeholder="Telefone"
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          />
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 font-medium text-white hover:bg-blue-700"
        >
          <Save className="h-4 w-4" />
          {saved ? 'Salvo!' : 'Salvar no dispositivo'}
        </button>
      </div>

      {hasAny && (
        <div className="mt-8 rounded-xl border-2 border-amber-200 bg-amber-50 p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <Heart className="h-4 w-4" />
            Resumo para emergências
          </h2>
          <dl className="mt-3 space-y-1 text-sm">
            {data.bloodType && (
              <>
                <dt className="text-amber-800">Tipo sanguíneo</dt>
                <dd className="font-medium text-amber-900">{data.bloodType}</dd>
              </>
            )}
            {data.allergies && (
              <>
                <dt className="text-amber-800">Alergias</dt>
                <dd className="font-medium text-amber-900">{data.allergies}</dd>
              </>
            )}
            {(data.contactName || data.contactPhone) && (
              <>
                <dt className="text-amber-800">Contato</dt>
                <dd className="font-medium text-amber-900">
                  {data.contactName}
                  {data.contactName && data.contactPhone && ' — '}
                  {data.contactPhone}
                </dd>
              </>
            )}
          </dl>
        </div>
      )}
    </div>
  );
}
