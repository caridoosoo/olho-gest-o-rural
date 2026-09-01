'use client';

import React, { useState, useTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createFinancialEntryAction } from '@/app/actions/finance.actions';
import type { FinanceCategory, FinancialEntryType } from '@/types/finance.types';
import type { ParsedNFeData } from '@/lib/utils/validators';
import { sugerirCategoriaPorTexto, CATEGORIAS_SISTEMA } from '@/lib/constants/categories';
import { Sparkles, CheckCircle2, AlertCircle, RefreshCw, Save } from 'lucide-react';

interface InvoiceFormProps {
  farmId: string;
  categories: FinanceCategory[];
  initialParsedData?: ParsedNFeData | null;
}

export function InvoiceForm({ farmId, categories, initialParsedData }: InvoiceFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [entryType, setEntryType] = useState<FinancialEntryType>('expense');
  const [documentNumber, setDocumentNumber] = useState('');
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().substring(0, 10));
  const [partyName, setPartyName] = useState('');
  const [partyTaxId, setPartyTaxId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subitemName, setSubitemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('unid');
  const [totalAmount, setTotalAmount] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');

  const [suggestedCatId, setSuggestedCatId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync when initialParsedData changes from Dropzone
  useEffect(() => {
    if (initialParsedData) {
      if (initialParsedData.numero) setDocumentNumber(initialParsedData.numero);
      if (initialParsedData.data) setIssueDate(initialParsedData.data);
      if (initialParsedData.emitente) setPartyName(initialParsedData.emitente);
      if (initialParsedData.emitenteCnpj) setPartyTaxId(initialParsedData.emitenteCnpj);
      if (initialParsedData.valorTotal) setTotalAmount(String(initialParsedData.valorTotal));
      if (initialParsedData.descricao) {
        setDescription(initialParsedData.descricao);
        // Run category auto-suggestion
        const sugId = sugerirCategoriaPorTexto(initialParsedData.descricao);
        if (sugId) {
          setSuggestedCatId(sugId);
          // Find matching db category
          const matchedDbCat = categories.find((c) => c.code === `${sugId}.0` || c.id === sugId);
          if (matchedDbCat) {
            setCategoryId(matchedDbCat.id);
          }
        }
      }
    }
  }, [initialParsedData, categories]);

  // When description changes, check for suggestions
  const handleDescriptionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setDescription(val);
    const sugId = sugerirCategoriaPorTexto(val);
    if (sugId) {
      setSuggestedCatId(sugId);
    }
  };

  const applySuggestion = (catIdCode: string) => {
    const matchedDbCat = categories.find((c) => c.code === `${catIdCode}.0` || c.id === catIdCode);
    if (matchedDbCat) {
      setCategoryId(matchedDbCat.id);
      const catSys = CATEGORIAS_SISTEMA.find((c) => c.id === catIdCode);
      if (catSys && catSys.itens.length > 0) {
        setSubitemName(catSys.itens[0]);
      }
    }
  };

  // Find active category items
  const activeCategory = categories.find((c) => c.id === categoryId);
  const subitems = activeCategory?.items || [];

  const handleReset = () => {
    setDocumentNumber('');
    setIssueDate(new Date().toISOString().substring(0, 10));
    setPartyName('');
    setPartyTaxId('');
    setCategoryId('');
    setSubitemName('');
    setQuantity('1');
    setUnit('unid');
    setTotalAmount('');
    setDescription('');
    setNotes('');
    setSuggestedCatId(null);
    setSuccessMessage(null);
    setErrorMessage(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!documentNumber.trim()) {
      setErrorMessage('Informe o número do documento fiscal.');
      return;
    }

    if (!issueDate) {
      setErrorMessage('Informe a data de emissão.');
      return;
    }

    const parsedTotal = parseFloat(totalAmount.replace(/\./g, '').replace(',', '.'));
    if (isNaN(parsedTotal) || parsedTotal <= 0) {
      setErrorMessage('Informe um valor total válido e positivo.');
      return;
    }

    if (!categoryId) {
      setErrorMessage('Selecione uma categoria contábil.');
      return;
    }

    startTransition(async () => {
      const res = await createFinancialEntryAction({
        farm_id: farmId,
        entry_type: entryType,
        document_number: documentNumber.trim(),
        issue_date: issueDate,
        party_name: partyName.trim() || undefined,
        party_tax_id: partyTaxId.trim() || undefined,
        description: description.trim() || undefined,
        total_amount: parsedTotal,
        notes: notes.trim() || undefined,
        source: initialParsedData ? 'nfe_xml' : 'manual',
        items: [
          {
            category_id: categoryId,
            description: subitemName.trim() || description.trim() || undefined,
            quantity: parseFloat(quantity) || 1,
            unit: unit.trim() || 'unid',
            unit_amount: parsedTotal,
            total_amount: parsedTotal,
          },
        ],
      });

      if (res.success) {
        setSuccessMessage('Lançamento fiscal gravado com sucesso no livro financeiro!');
        handleReset();
        router.refresh();
      } else {
        setErrorMessage(res.error || 'Falha ao salvar lançamento.');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Type Toggle */}
      <div className="flex rounded-xl bg-stone-200/70 p-1 dark:bg-stone-800">
        <button
          type="button"
          onClick={() => setEntryType('expense')}
          className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
            entryType === 'expense'
              ? 'bg-red-600 text-white shadow-sm'
              : 'text-stone-700 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
          }`}
        >
          Despesa (Saída)
        </button>
        <button
          type="button"
          onClick={() => setEntryType('revenue')}
          className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
            entryType === 'revenue'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-stone-700 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
          }`}
        >
          Receita (Entrada)
        </button>
      </div>

      {/* Suggested Category Banner */}
      {suggestedCatId && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              Sugestão automática:{' '}
              <strong>
                {CATEGORIAS_SISTEMA.find((c) => c.id === suggestedCatId)?.nome || `Categoria ${suggestedCatId}`}
              </strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => applySuggestion(suggestedCatId)}
            className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-amber-700"
          >
            Aplicar
          </button>
        </div>
      )}

      {/* Grid of Inputs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Document Number */}
        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
            Número da NF / Documento *
          </label>
          <input
            type="text"
            required
            value={documentNumber}
            onChange={(e) => setDocumentNumber(e.target.value)}
            placeholder="Ex: 001.245 ou Recibo 42"
            className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
          />
        </div>

        {/* Issue Date */}
        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
            Data de emissão *
          </label>
          <input
            type="date"
            required
            value={issueDate}
            onChange={(e) => setIssueDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
          />
        </div>

        {/* Total Amount */}
        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
            Valor total (R$) *
          </label>
          <input
            type="text"
            required
            value={totalAmount}
            onChange={(e) => setTotalAmount(e.target.value)}
            placeholder="Ex: 1540.50"
            className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
          />
        </div>

        {/* Party Name */}
        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
            {entryType === 'expense' ? 'Fornecedor' : 'Cliente / Comprador'}
          </label>
          <input
            type="text"
            value={partyName}
            onChange={(e) => setPartyName(e.target.value)}
            placeholder="Ex: Agropecuária Centro-Oeste"
            className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
          />
        </div>

        {/* Party CNPJ/CPF */}
        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
            CPF / CNPJ (Opcional)
          </label>
          <input
            type="text"
            value={partyTaxId}
            onChange={(e) => setPartyTaxId(e.target.value)}
            placeholder="Ex: 00.000.000/0001-00"
            className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
          />
        </div>

        {/* Category Select */}
        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
            Categoria contábil *
          </label>
          <select
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
          >
            <option value="">Selecione a categoria...</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.code} - {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Subitem Name */}
        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
            Subitem / Insumo
          </label>
          {subitems.length > 0 ? (
            <select
              value={subitemName}
              onChange={(e) => setSubitemName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            >
              <option value="">Selecione ou digite abaixo...</option>
              {subitems.map((it) => (
                <option key={it.id} value={it.name}>
                  {it.name} {it.default_unit ? `(${it.default_unit})` : ''}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={subitemName}
              onChange={(e) => setSubitemName(e.target.value)}
              placeholder="Ex: Sal mineral 60kg"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
            />
          )}
        </div>

        {/* Quantity */}
        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
            Quantidade
          </label>
          <input
            type="number"
            min="0.01"
            step="any"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
          />
        </div>

        {/* Unit */}
        <div>
          <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
            Unidade
          </label>
          <input
            type="text"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="Ex: sc, kg, L, unid, cab"
            className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
          />
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
          Descrição dos produtos / serviços
        </label>
        <input
          type="text"
          value={description}
          onChange={handleDescriptionChange}
          placeholder="Ex: Aquisição de suplementos minerais para pasto 4"
          className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
        />
      </div>

      {/* Notes */}
      <div>
        <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
          Observações adicionais
        </label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Detalhes operacionais, condição de pagamento, etc."
          className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
        />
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

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={handleReset}
          disabled={isPending}
          className="flex items-center gap-1.5 rounded-xl border border-stone-300 px-4 py-2 text-xs font-bold text-stone-700 transition hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Limpar</span>
        </button>

        <button
          type="submit"
          disabled={isPending}
          className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-6 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{isPending ? 'Salvando...' : 'Gravar lançamento'}</span>
        </button>
      </div>
    </form>
  );
}
