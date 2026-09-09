'use client';

import { useState } from 'react';
import type { AskAnswer, Insight } from '@/types/intelligence.types';

const SUGGESTIONS = [
  'Quanto eu gastei este mês?',
  'Qual foi minha maior despesa?',
  'Quais documentos ainda precisam de revisão?',
  'O que mudou na minha fazenda este mês?',
];

export function AskOlho({ farmId }: { farmId: string }) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AskAnswer | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function ask(q: string) {
    const text = q.trim();
    if (!text || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/olho/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ farmId, question: text }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.message || 'Não consegui responder agora. Tente de novo.');
        setResult(null);
        return;
      }
      setResult(json as AskAnswer);
    } catch {
      setError('Não consegui responder agora. Seus dados continuam disponíveis.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section aria-label="Pergunte ao Olho" className="rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)] p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--olho-pine-900)]">Pergunte ao Olho</h2>
          <p className="mt-0.5 text-sm text-[var(--olho-ink-600)]">Respostas com base nos seus registros.</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="min-h-[44px] rounded-full bg-[var(--olho-pine-900)] px-4 text-sm font-semibold text-white"
        >
          {open ? 'Fechar' : 'Perguntar'}
        </button>
      </div>

      {open && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setQuestion(s);
                  ask(s);
                }}
                className="min-h-[36px] rounded-full border border-[var(--olho-line)] px-3 text-xs text-[var(--olho-ink-900)]"
              >
                {s}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(question);
            }}
            className="flex gap-2"
          >
            <label htmlFor="ask-olho-input" className="sr-only">
              Sua pergunta
            </label>
            <input
              id="ask-olho-input"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ex.: Quanto gastei com combustível este mês?"
              maxLength={500}
              className="min-h-[44px] flex-1 rounded-xl border border-[var(--olho-line)] bg-white px-3 text-sm"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="min-h-[44px] rounded-xl bg-[var(--olho-pine-900)] px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              {loading ? '…' : 'Enviar'}
            </button>
          </form>

          {error && (
            <p role="alert" className="text-sm text-[var(--olho-clay-600)]">
              {error}
            </p>
          )}
          {result && (
            <div className="rounded-xl bg-white p-4">
              <p className="whitespace-pre-line text-sm text-[var(--olho-ink-900)]">{result.answer}</p>
              {result.sources.length > 0 && (
                <p className="mt-2 text-xs text-[var(--olho-ink-600)]">Fontes: {result.sources.join(' · ')}</p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

const SEVERITY_LABEL: Record<Insight['severity'], string> = {
  critico: 'Precisa de atenção imediata',
  importante: 'Merece revisão',
  atencao: 'Fora do padrão',
  informativo: 'Para saber',
};

export function OlhoInsights({ insights }: { insights: Insight[] }) {
  if (insights.length === 0) return null;
  return (
    <section aria-label="Vale atenção" className="space-y-2">
      <h2 className="text-base font-semibold text-[var(--olho-pine-900)]">Vale atenção</h2>
      <ul className="space-y-2">
        {insights.map((i, idx) => (
          <li key={`${i.type}-${idx}`} className="rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)] p-4">
            <p className="text-sm font-semibold text-[var(--olho-ink-900)]">{i.title}</p>
            <p className="mt-0.5 text-sm text-[var(--olho-ink-600)]">{i.summary}</p>
            <p className="mt-1 text-xs text-[var(--olho-ink-600)]">
              {SEVERITY_LABEL[i.severity]}
              {i.sourceRecords.length > 0 ? ` · ${i.sourceRecords.join(' · ')}` : ''}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
