'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { saveAnimalAction } from '@/app/actions/herd.actions';
import type { Animal, AnimalCategory, AnimalStatus, CreateAnimalDTO, UpdateAnimalDTO } from '@/types/herd.types';
import { Beef, X, AlertCircle } from 'lucide-react';

const ANIMAL_CATEGORIES: AnimalCategory[] = [
  'Vaca',
  'Touro',
  'Bezerra',
  'Bezerro',
  'Novilha',
  'Garrote',
  'Boi',
];

const ANIMAL_STATUSES: AnimalStatus[] = ['Ativo', 'Vendido', 'Morto'];

interface AnimalDialogProps {
  farmId: string;
  isOpen: boolean;
  animalToEdit?: Animal | null;
  onClose: () => void;
}

export function AnimalDialog({ farmId, isOpen, animalToEdit, onClose }: AnimalDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [tagNumber, setTagNumber] = useState(animalToEdit?.tag_number || '');
  const [category, setCategory] = useState<AnimalCategory>(animalToEdit?.category || 'Vaca');
  const [breed, setBreed] = useState(animalToEdit?.breed || 'Nelore');
  const [weightKg, setWeightKg] = useState(
    animalToEdit?.weight_kg != null ? String(animalToEdit.weight_kg) : ''
  );
  const [birthDate, setBirthDate] = useState(animalToEdit?.birth_date || '');
  const [status, setStatus] = useState<AnimalStatus>(animalToEdit?.status || 'Ativo');
  const [notes, setNotes] = useState(animalToEdit?.notes || '');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!tagNumber.trim()) {
      setErrorMessage('Informe o número do brinco / identificação do animal.');
      return;
    }

    startTransition(async () => {
      const dto: CreateAnimalDTO | UpdateAnimalDTO = {
        id: animalToEdit?.id,
        farm_id: farmId,
        tag_number: tagNumber.trim(),
        category,
        breed: breed.trim() || undefined,
        weight_kg: weightKg ? parseFloat(weightKg) : undefined,
        birth_date: birthDate || undefined,
        status,
        notes: notes.trim() || undefined,
      };

      const res = await saveAnimalAction(dto);

      if (res.success) {
        onClose();
        router.refresh();
      } else {
        setErrorMessage(res.error || 'Falha ao salvar registro do animal.');
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xl dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center justify-between border-b border-stone-200/80 pb-4 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Beef className="h-4 w-4" />
            </div>
            <h3 className="text-base font-bold text-stone-900 dark:text-white">
              {animalToEdit ? 'Editar registro bovino' : 'Cadastrar animal no rebanho'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:text-stone-700 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                Brinco / identificação *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: BR-042 ou 849"
                value={tagNumber}
                onChange={(e) => setTagNumber(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                Categoria zootécnica *
              </label>
              <select
                required
                value={category}
                onChange={(e) => setCategory(e.target.value as AnimalCategory)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
              >
                {ANIMAL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                Raça
              </label>
              <input
                type="text"
                placeholder="Ex: Nelore, Angus, Senepol"
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                Peso atual (kg)
              </label>
              <input
                type="number"
                step="any"
                placeholder="Ex: 450"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AnimalStatus)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
              >
                {ANIMAL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Data de nascimento (aproximada)
            </label>
            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Observações / histórico de manejo
            </label>
            <textarea
              rows={3}
              placeholder="Ex: Vacinação em dia, lote 3 pasto piqueteado, progênie de IA."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
            />
          </div>

          {errorMessage && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-bold text-stone-700 transition hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {isPending ? 'Salvando...' : 'Salvar animal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
