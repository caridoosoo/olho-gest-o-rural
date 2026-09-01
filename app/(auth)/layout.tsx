import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ShieldCheck,
  Sparkles,
  TrendingUp,
  CloudSun,
  Layers,
  Lock,
  CheckCircle,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Autenticação Segura | OLHO Gestão Rural',
  description:
    'Acesse o sistema de gestão agropecuária e inteligência operacional OLHO Gestão Rural.',
};

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="relative min-h-screen w-full bg-[#05070a] text-zinc-100 selection:bg-emerald-500/30 selection:text-emerald-200">
      {/* Dynamic Background Mesh / Ambient Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[550px] w-[550px] rounded-full bg-emerald-900/15 blur-[140px]" />
        <div className="absolute -bottom-40 right-0 h-[600px] w-[600px] rounded-full bg-emerald-950/25 blur-[160px]" />
        <div className="absolute top-1/2 left-1/3 h-[400px] w-[400px] -translate-y-1/2 rounded-full bg-teal-900/10 blur-[130px]" />
        {/* Subtle geometric dot grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)`,
            backgroundSize: '32px 32px',
          }}
        />
      </div>

      {/* Main Split-Screen Shell */}
      <div className="relative flex min-h-screen flex-col lg:grid lg:grid-cols-12">
        {/* Left Column: Form Container */}
        <div className="flex flex-1 flex-col justify-between p-6 sm:p-10 lg:col-span-6 xl:col-span-5 lg:p-12">
          {/* Top Brand Bar */}
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="group inline-flex items-center gap-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 rounded-lg p-1"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-lg shadow-emerald-900/40 transition-transform group-hover:scale-105">
                <span className="font-mono text-xl font-black tracking-tighter text-white">O</span>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="font-sans text-base font-bold tracking-tight text-white">
                    OLHO
                  </span>
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                    AGRO
                  </span>
                </div>
                <span className="text-[11px] font-medium text-zinc-400">
                  Gestão e inteligência rural
                </span>
              </div>
            </Link>

            <div className="hidden sm:flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-950/40 px-3 py-1 text-xs text-emerald-400 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Plataforma operacional</span>
            </div>
          </div>

          {/* Center Form Section */}
          <div className="my-auto py-8 sm:py-10">
            <div className="mx-auto w-full max-w-md">
              <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
                {children}
              </div>
            </div>
          </div>

          {/* Bottom Security / Trust Footer */}
          <div className="mt-auto border-t border-zinc-800/60 pt-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
              <div className="flex items-center gap-2 text-zinc-400">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>Criptografia TLS 1.3 e RLS em camadas</span>
              </div>
              <div>Conformidade LGPD e governança agro</div>
            </div>
          </div>
        </div>

        {/* Right Column: Premium Intelligence Showcase (Desktop Only) */}
        <div className="hidden lg:col-span-6 xl:col-span-7 lg:flex flex-col justify-between border-l border-zinc-800/60 bg-gradient-to-br from-zinc-950/80 via-[#060e0a]/80 to-[#040806]/90 p-12 xl:p-16 backdrop-blur-md">
          {/* Top Status */}
          <div className="flex items-center justify-end gap-3 text-xs text-zinc-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Sistemas online (99.98%)
            </span>
            <span>•</span>
            <span>Região: Brasil (América do Sul)</span>
          </div>

          {/* Center Showcase Content */}
          <div className="max-w-xl space-y-8">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-950/60 px-3.5 py-1 text-xs font-semibold text-emerald-400">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Inteligência operacional de ponta a ponta</span>
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-white xl:text-4xl leading-tight">
                Decisões precisas no campo com tecnologia e rigor financeiro.
              </h2>
              <p className="text-sm text-zinc-300 leading-relaxed xl:text-base">
                O OLHO centraliza todas as dimensões da sua propriedade rural: notas fiscais,
                contabilidade, rebanho, previsão de tempo com Delta T e Copilot de IA dedicado.
              </p>
            </div>

            {/* 4 Feature Telemetry Cards */}
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 backdrop-blur-md transition-all hover:border-emerald-500/40">
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                  <TrendingUp className="h-4 w-4" />
                </div>
                <h4 className="text-sm font-semibold text-zinc-200">Inteligência fiscal</h4>
                <p className="mt-1 text-xs text-zinc-400 leading-relaxed">
                  Leitura automática de NF-e XML com plano contábil rural em 27 categorias.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 backdrop-blur-md transition-all hover:border-emerald-500/40">
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/10 text-teal-400">
                  <Layers className="h-4 w-4" />
                </div>
                <h4 className="text-sm font-semibold text-zinc-200">Rebanho e manejo</h4>
                <p className="mt-1 text-xs text-zinc-400 leading-relaxed">
                  Controle individual de brincos, pesagens e taxa de lotação por piquete (UA/ha).
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 backdrop-blur-md transition-all hover:border-emerald-500/40">
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
                  <CloudSun className="h-4 w-4" />
                </div>
                <h4 className="text-sm font-semibold text-zinc-200">Agrometeorologia</h4>
                <p className="mt-1 text-xs text-zinc-400 leading-relaxed">
                  Janela de pulverização segura com psicrometria Delta T e alerta de deriva.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 backdrop-blur-md transition-all hover:border-emerald-500/40">
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                  <Lock className="h-4 w-4" />
                </div>
                <h4 className="text-sm font-semibold text-zinc-200">Isolamento de dados</h4>
                <p className="mt-1 text-xs text-zinc-400 leading-relaxed">
                  Arquitetura multitenant com Row Level Security e zero vazamento entre fazendas.
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Trust Indicators Bar */}
          <div className="rounded-xl border border-zinc-800/70 bg-zinc-900/30 p-4 backdrop-blur-md">
            <div className="grid grid-cols-3 divide-x divide-zinc-800 text-center">
              <div className="px-3">
                <div className="text-lg font-bold text-emerald-400">100%</div>
                <div className="text-[11px] text-zinc-400">Isolamento de dados</div>
              </div>
              <div className="px-3">
                <div className="text-lg font-bold text-emerald-400">14 dias</div>
                <div className="text-[11px] text-zinc-400">Teste premium gratuito</div>
              </div>
              <div className="px-3">
                <div className="text-lg font-bold text-emerald-400">0 segredos</div>
                <div className="text-[11px] text-zinc-400">Expostos no navegador</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
