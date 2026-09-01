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
      <div className="mt-2 text-xs text-zinc-400">
        <p className="font-medium text-zinc-300">Requisitos de segurança da senha:</p>
        <ul className="mt-1 space-y-1 text-zinc-400">
          <li className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />
            Mínimo de 12 caracteres
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />
            Letras maiúsculas, minúsculas, números e símbolos
          </li>
        </ul>
      </div>
    );
  }

  return (
    <div className="mt-2 space-y-2.5 rounded-lg border border-zinc-800/80 bg-zinc-900/60 p-3 backdrop-blur-md">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-300">Segurança da senha</span>
        <span
          className={`text-xs font-semibold ${
            strength.score >= 4
              ? 'text-emerald-400'
              : strength.score === 3
                ? 'text-teal-400'
                : strength.score === 2
                  ? 'text-amber-400'
                  : 'text-rose-400'
          }`}
        >
          {strength.label}
        </span>
      </div>

      {/* Progress Bar (5 bars) */}
      <div className="grid grid-cols-5 gap-1.5">
        {[0, 1, 2, 3, 4].map((index) => {
          const isFilled = index < strength.score + 1 && strength.percentage > 0;
          let barBg = 'bg-zinc-800';
          if (isFilled) {
            if (strength.score >= 4) barBg = 'bg-emerald-500';
            else if (strength.score === 3) barBg = 'bg-teal-500';
            else if (strength.score === 2) barBg = 'bg-amber-500';
            else barBg = 'bg-rose-500';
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
              criterion.met ? 'text-emerald-400' : 'text-zinc-500'
            }`}
          >
            {criterion.met ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            ) : (
              <X className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
            )}
            <span>{criterion.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
