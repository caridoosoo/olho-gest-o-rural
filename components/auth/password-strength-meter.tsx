'use client';

import { useMemo } from 'react';
import { Check, X } from 'lucide-react';
import { calculatePasswordStrength } from '@/lib/validators/auth';

interface PasswordStrengthMeterProps {
  password: string;
}

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const strength = useMemo(() => calculatePasswordStrength(password), [password]);

  if (!password) {
    return (
      <div className="mt-2 text-xs text-[var(--olho-ink-600)]">
        <p className="font-medium text-[var(--olho-ink-900)]">Requisitos de segurança da senha:</p>
        <ul className="mt-1 space-y-1 text-[var(--olho-ink-600)]">
          <li className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--olho-line)]" />
            Mínimo de 12 caracteres
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--olho-line)]" />
            Letras maiúsculas, minúsculas, números e símbolos
          </li>
        </ul>
      </div>
    );
  }

  return (
    <div className="mt-2 space-y-2.5 rounded-lg border border-[var(--olho-line)] bg-[var(--olho-paper-50)] p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[var(--olho-ink-900)]">Segurança da senha</span>
        <span
          className={`text-xs font-semibold ${
            strength.score >= 4
              ? 'text-[var(--olho-pine-700)]'
              : strength.score === 3
                ? 'text-[var(--olho-sky-600)]'
                : strength.score === 2
                  ? 'text-[var(--olho-amber-500)]'
                  : 'text-[var(--olho-clay-600)]'
          }`}
        >
          {strength.label}
        </span>
      </div>

      {/* Progress Bar (5 bars) */}
      <div className="grid grid-cols-5 gap-1.5">
        {[0, 1, 2, 3, 4].map((index) => {
          const isFilled = index < strength.score + 1 && strength.percentage > 0;
          let barBg = 'bg-[var(--olho-line)]';
          if (isFilled) {
            if (strength.score >= 4) barBg = 'bg-[var(--olho-pine-700)]';
            else if (strength.score === 3) barBg = 'bg-[var(--olho-sky-600)]';
            else if (strength.score === 2) barBg = 'bg-[var(--olho-amber-500)]';
            else barBg = 'bg-[var(--olho-clay-600)]';
          }
          return (
            <div
              key={index}
              className={`h-1.5 rounded-full transition-all duration-300 ${barBg}`}
            />
          );
        })}
      </div>

      {/* Criteria Checklist */}
      <ul className="space-y-1 pt-1 text-xs">
        {strength.criteria.map((criterion) => (
          <li
            key={criterion.id}
            className={`flex items-center gap-1.5 transition-colors duration-200 ${
              criterion.met ? 'text-[var(--olho-pine-700)]' : 'text-[var(--olho-ink-600)]'
            }`}
          >
            {criterion.met ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-[var(--olho-pine-700)]" />
            ) : (
              <X className="h-3.5 w-3.5 shrink-0 text-[var(--olho-line)]" />
            )}
            <span>{criterion.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
