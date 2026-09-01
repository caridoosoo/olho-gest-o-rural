'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateFarmAction } from '@/app/actions/tenant.actions';
import { validarCoordenadasBR } from '@/lib/utils/validators';
import type { Farm } from '@/types/tenant.types';
import { MapPin, Navigation, Save, AlertCircle, CheckCircle2, Globe } from 'lucide-react';

interface PropertyMetadataFormProps {
  farm: Farm;
}

export function PropertyMetadataForm({ farm }: PropertyMetadataFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState(farm.name || '');
  const [legalName, setLegalName] = useState(farm.legal_name || '');
  const [taxId, setTaxId] = useState(farm.tax_id || '');
  const [registrationNumber, setRegistrationNumber] = useState(farm.registration_number || '');
  const [areaHectares, setAreaHectares] = useState(farm.area_hectares != null ? String(farm.area_hectares) : '');
  const [pastureHectares, setPastureHectares] = useState(farm.pasture_hectares != null ? String(farm.pasture_hectares) : '');
  const [productiveAreaHectares, setProductiveAreaHectares] = useState(
    farm.productive_area_hectares != null ? String(farm.productive_area_hectares) : ''
  );
  const [mainActivity, setMainActivity] = useState(farm.main_activity || 'Pecuária de Corte');
  const [postalCode, setPostalCode] = useState(farm.postal_code || '');
  const [addressLine, setAddressLine] = useState(farm.address_line || '');
  const [municipality, setMunicipality] = useState(farm.municipality || '');
  const [stateCode, setStateCode] = useState(farm.state_code || '');
  const [latitude, setLatitude] = useState(farm.latitude != null ? String(farm.latitude) : '');
  const [longitude, setLongitude] = useState(farm.longitude != null ? String(farm.longitude) : '');

  const [isCapturingGps, setIsCapturingGps] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleCaptureGPS = () => {
    setErrorMessage(null);
    if (!navigator.geolocation) {
      setErrorMessage('Geolocalização não suportada pelo navegador.');
      return;
    }

    setIsCapturingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const validation = validarCoordenadasBR(lat, lng);
        if (!validation.valid) {
          setErrorMessage(validation.error || 'Coordenadas capturadas fora do território brasileiro.');
        } else {
          setLatitude(lat.toFixed(6));
          setLongitude(lng.toFixed(6));
          setSuccessMessage('Coordenadas GPS da sede capturadas com sucesso!');
        }
        setIsCapturingGps(false);
      },
      (err) => {
        setErrorMessage(`Falha na captura de GPS: ${err.message}`);
        setIsCapturingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!name.trim()) {
      setErrorMessage('Informe o nome da fazenda.');
      return;
    }

    // Validate coordinates if provided
    if (latitude || longitude) {
      const coordValidation = validarCoordenadasBR(latitude, longitude);
      if (!coordValidation.valid) {
        setErrorMessage(coordValidation.error || 'Coordenadas geográficas inválidas.');
        return;
      }
    }

    startTransition(async () => {
      const res = await updateFarmAction({
        id: farm.id,
        name: name.trim(),
        legalName: legalName.trim() || undefined,
        taxId: taxId.trim() || undefined,
        registrationNumber: registrationNumber.trim() || undefined,
        areaHectares: areaHectares ? parseFloat(areaHectares) : undefined,
        pastureHectares: pastureHectares ? parseFloat(pastureHectares) : undefined,
        productiveAreaHectares: productiveAreaHectares ? parseFloat(productiveAreaHectares) : undefined,
        mainActivity: mainActivity.trim() || undefined,
        postalCode: postalCode.trim() || undefined,
        addressLine: addressLine.trim() || undefined,
        municipality: municipality.trim() || undefined,
        stateCode: stateCode.trim().toUpperCase() || undefined,
        latitude: latitude ? parseFloat(latitude) : undefined,
        longitude: longitude ? parseFloat(longitude) : undefined,
      });

      if (res.success) {
        setSuccessMessage('Dados cadastrais e georreferenciamento da propriedade atualizados com sucesso!');
        router.refresh();
      } else {
        setErrorMessage(res.error || 'Falha ao atualizar dados da propriedade.');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 1. Informações Cadastrais */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-4">
          1. Dados cadastrais e registrais
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Nome da Fazenda / Propriedade *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Razão social / nome do titular
            </label>
            <input
              type="text"
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              placeholder="Ex: Agropecuária Silva LTDA"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              CNPJ / CPF do produtor
            </label>
            <input
              type="text"
              value={taxId}
              onChange={(e) => setTaxId(e.target.value)}
              placeholder="Ex: 00.000.000/0001-00"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Inscrição estadual / matrícula / CAR
            </label>
            <input
              type="text"
              value={registrationNumber}
              onChange={(e) => setRegistrationNumber(e.target.value)}
              placeholder="Ex: CAR-TO-123456"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Atividade principal
            </label>
            <select
              value={mainActivity}
              onChange={(e) => setMainActivity(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            >
              <option value="Pecuária de Corte">Pecuária de corte (Cria/recria/engorda)</option>
              <option value="Pecuária de Leite">Pecuária de leite</option>
              <option value="Agricultura de Grãos">Agricultura de grãos (Soja/milho)</option>
              <option value="Integração Lavoura-Pecuária">Integração lavoura-pecuária (ILP)</option>
              <option value="Mista / Outras">Mista / outras</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. Dimensões e Áreas */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-4">
          2. Dimensões fundiárias (Hectares)
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Área total da propriedade (ha)
            </label>
            <input
              type="number"
              step="any"
              value={areaHectares}
              onChange={(e) => setAreaHectares(e.target.value)}
              placeholder="Ex: 1250"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Área de pastagens formadas (ha)
            </label>
            <input
              type="number"
              step="any"
              value={pastureHectares}
              onChange={(e) => setPastureHectares(e.target.value)}
              placeholder="Ex: 850"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Área produtiva agrícola (ha)
            </label>
            <input
              type="number"
              step="any"
              value={productiveAreaHectares}
              onChange={(e) => setProductiveAreaHectares(e.target.value)}
              placeholder="Ex: 300"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* 3. Georreferenciamento & Coordenadas */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <div className="flex items-center justify-between border-b border-stone-200/80 pb-3 dark:border-stone-800">
          <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            3. Localização geográfica & Georreferenciamento
          </h3>

          <button
            type="button"
            onClick={handleCaptureGPS}
            disabled={isCapturingGps}
            className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            <Navigation className={`h-3.5 w-3.5 ${isCapturingGps ? 'animate-spin' : ''}`} />
            <span>{isCapturingGps ? 'Capturando GPS...' : 'Capturar GPS da sede'}</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Município
            </label>
            <input
              type="text"
              value={municipality}
              onChange={(e) => setMunicipality(e.target.value)}
              placeholder="Ex: Gurupi"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              UF / estado
            </label>
            <input
              type="text"
              maxLength={2}
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value.toUpperCase())}
              placeholder="Ex: TO"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Latitude (graus decimais)
            </label>
            <input
              type="text"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              placeholder="Ex: -11.7297"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Longitude (graus decimais)
            </label>
            <input
              type="text"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              placeholder="Ex: -49.0689"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            />
          </div>
        </div>

        {latitude && longitude && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 text-xs text-stone-700 dark:border-stone-800 dark:bg-stone-800/40 dark:text-stone-300">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>
                Coordenadas fixadas: <strong>{latitude}, {longitude}</strong>
              </span>
            </div>
            <a
              href={`https://www.google.com/maps?q=${latitude},${longitude}`}
              target="_blank"
              rel="noreferrer"
              className="font-bold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Abrir no Google Maps ↗
            </a>
          </div>
        )}
      </div>

      {/* Feedback Messages */}
      {successMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-700/50 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Save Button */}
      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{isPending ? 'Salvando...' : 'Salvar dados da propriedade'}</span>
        </button>
      </div>
    </form>
  );
}
