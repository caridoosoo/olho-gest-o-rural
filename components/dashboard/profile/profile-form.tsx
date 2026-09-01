'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { resetPasswordAction } from '@/app/actions/auth.actions';
import { formatarDocumento, formatarTelefone } from '@/lib/utils/formatters';
import type { Profile } from '@/types/tenant.types';
import { User, Lock, Save, AlertCircle, CheckCircle2, ShieldCheck, Mail, Phone, FileText } from 'lucide-react';

interface ProfileFormProps {
  userEmail: string;
  profile: Profile | null;
}

export function ProfileForm({ userEmail, profile }: ProfileFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Password Change State
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (password.length < 12) {
      setPasswordError('A nova senha deve ter no mínimo 12 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setPasswordError('A confirmação de senha não coincide com a nova senha digitada.');
      return;
    }

    const formData = new FormData();
    formData.set('password', password);
    formData.set('confirmPassword', confirmPassword);

    startTransition(async () => {
      const res = await resetPasswordAction(null, formData);
      if (res?.error) {
        setPasswordError(res.error);
      } else {
        setPasswordSuccess('Senha de acesso atualizada com sucesso!');
        setPassword('');
        setConfirmPassword('');
      }
    });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* 1. Informações Cadastrais */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <div className="flex items-center gap-2 border-b border-stone-200/80 pb-4 dark:border-stone-800">
          <User className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-sm font-bold text-stone-900 dark:text-white">
            Dados cadastrais do produtor
          </h3>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-500">Nome completo</label>
            <div className="mt-1 flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50/70 p-3 text-xs font-semibold text-stone-900 dark:border-stone-800 dark:bg-stone-800/40 dark:text-white">
              <User className="h-4 w-4 text-stone-400" />
              <span>{profile?.full_name || 'Produtor Rural'}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-500">E-mail de acesso</label>
            <div className="mt-1 flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50/70 p-3 text-xs font-semibold text-stone-900 dark:border-stone-800 dark:bg-stone-800/40 dark:text-white">
              <Mail className="h-4 w-4 text-stone-400" />
              <span>{userEmail}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-500">CPF / CNPJ cadastrado</label>
            <div className="mt-1 flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50/70 p-3 text-xs font-semibold text-stone-900 dark:border-stone-800 dark:bg-stone-800/40 dark:text-white">
              <FileText className="h-4 w-4 text-stone-400" />
              <span>{profile?.cpf_cnpj ? formatarDocumento(profile.cpf_cnpj) : 'Não informado'}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-500">Telefone de contato</label>
            <div className="mt-1 flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50/70 p-3 text-xs font-semibold text-stone-900 dark:border-stone-800 dark:bg-stone-800/40 dark:text-white">
              <Phone className="h-4 w-4 text-stone-400" />
              <span>{profile?.phone ? formatarTelefone(profile.phone) : 'Não informado'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Alteração de Senha & Segurança */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <div className="flex items-center gap-2 border-b border-stone-200/80 pb-4 dark:border-stone-800">
          <Lock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-sm font-bold text-stone-900 dark:text-white">
            Segurança & Alteração de senha
          </h3>
        </div>

        <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Nova senha *
            </label>
            <input
              type="password"
              required
              placeholder="Mínimo 12 caracteres com letras, números e símbolos"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Confirmar nova senha *
            </label>
            <input
              type="password"
              required
              placeholder="Digite novamente a nova senha"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-stone-700 dark:bg-stone-800 dark:text-white"
            />
          </div>

          {passwordSuccess && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-700/50 dark:bg-emerald-950/40 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{passwordSuccess}</span>
            </div>
          )}

          {passwordError && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
              <span>{passwordError}</span>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={isPending}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{isPending ? 'Atualizando...' : 'Atualizar senha'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
