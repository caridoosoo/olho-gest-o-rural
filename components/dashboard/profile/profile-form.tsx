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
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-2 border-b border-border pb-4">
          <User className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-bold text-foreground">
            Dados cadastrais do produtor
          </h3>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-muted-foreground">Nome completo</label>
            <div className="mt-1 flex items-center gap-2 rounded-xl border border-border bg-muted/50 p-3 text-xs font-semibold text-foreground">
              <User className="h-4 w-4 text-muted-foreground" />
              <span>{profile?.full_name || 'Produtor Rural'}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-muted-foreground">E-mail de acesso</label>
            <div className="mt-1 flex items-center gap-2 rounded-xl border border-border bg-muted/50 p-3 text-xs font-semibold text-foreground">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span>{userEmail}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-muted-foreground">CPF / CNPJ cadastrado</label>
            <div className="mt-1 flex items-center gap-2 rounded-xl border border-border bg-muted/50 p-3 text-xs font-semibold text-foreground">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span>{profile?.cpf_cnpj ? formatarDocumento(profile.cpf_cnpj) : 'Não informado'}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-muted-foreground">Telefone de contato</label>
            <div className="mt-1 flex items-center gap-2 rounded-xl border border-border bg-muted/50 p-3 text-xs font-semibold text-foreground">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <span>{profile?.phone ? formatarTelefone(profile.phone) : 'Não informado'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Alteração de Senha & Segurança */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-2 border-b border-border pb-4">
          <Lock className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-bold text-foreground">
            Segurança & Alteração de senha
          </h3>
        </div>

        <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-foreground">
              Nova senha *
            </label>
            <input
              type="password"
              required
              placeholder="Mínimo 12 caracteres com letras, números e símbolos"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-foreground">
              Confirmar nova senha *
            </label>
            <input
              type="password"
              required
              placeholder="Digite novamente a nova senha"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          {passwordSuccess && (
            <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 p-3 text-xs text-primary">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
              <span>{passwordSuccess}</span>
            </div>
          )}

          {passwordError && (
            <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0 text-[var(--olho-clay-600)]" />
              <span>{passwordError}</span>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={isPending}
              className="flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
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
