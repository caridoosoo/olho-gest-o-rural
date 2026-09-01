import React from 'react';
import Link from 'next/link';
import { Sprout, ShieldCheck, Mail, Phone, Lock } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[var(--color-creme-300)] bg-[var(--surface-card)] text-[var(--color-cinza-700)] dark:border-[var(--color-verde-850)] dark:bg-[var(--color-verde-950)] dark:text-[var(--color-creme-300)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Column 1: Brand & Identity */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--color-verde-700)] text-white flex items-center justify-center shadow-sm">
                <Sprout className="w-6 h-6" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold tracking-tight text-[var(--color-cinza-900)] dark:text-white">
                  OLHO<span className="text-[var(--color-terra-400)]">.</span>
                </span>
                <span className="text-[10px] font-semibold tracking-wider text-[var(--color-cinza-500)] dark:text-[var(--color-creme-400)] -mt-1 uppercase">
                  Gestão rural
                </span>
              </div>
            </Link>

            <p className="text-xs sm:text-sm text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)] max-w-sm leading-relaxed">
              Plataforma inteligente de gestão agropecuária: automação fiscal de NF-e, controle zootécnico de
              rebanho, psicrometria agrícola e Copilot Agro com IA para produtores rurais de alta performance.
            </p>

            <div className="flex items-center gap-3 text-xs text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)] pt-2">
              <Lock className="w-4 h-4 text-[var(--color-verde-600)]" />
              <span>Ambiente seguro com criptografia e RLS</span>
            </div>
          </div>

          {/* Column 2: Recursos */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--color-cinza-900)] dark:text-[var(--color-creme-100)]">
              Recursos
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a href="#recursos" className="hover:text-[var(--color-verde-700)] transition-colors">
                  Leitor de XML SEFAZ
                </a>
              </li>
              <li>
                <a href="#recursos" className="hover:text-[var(--color-verde-700)] transition-colors">
                  Controle de rebanho e UA/ha
                </a>
              </li>
              <li>
                <a href="#recursos" className="hover:text-[var(--color-verde-700)] transition-colors">
                  Agrometeorologia e Delta T
                </a>
              </li>
              <li>
                <a href="#recursos" className="hover:text-[var(--color-verde-700)] transition-colors">
                  Documentos e compliance
                </a>
              </li>
              <li>
                <a href="#recursos" className="hover:text-[var(--color-verde-700)] transition-colors">
                  DRE rural e relatórios
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Inteligência & Planos */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--color-cinza-900)] dark:text-[var(--color-creme-100)]">
              Inteligência e planos
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a href="#inteligencia" className="hover:text-[var(--color-verde-700)] transition-colors">
                  Copilot Agro com IA
                </a>
              </li>
              <li>
                <a href="#demonstracao" className="hover:text-[var(--color-verde-700)] transition-colors">
                  Demonstração interativa
                </a>
              </li>
              <li>
                <a href="#planos" className="hover:text-[var(--color-verde-700)] transition-colors">
                  Plano Gratuito
                </a>
              </li>
              <li>
                <a href="#planos" className="hover:text-[var(--color-verde-700)] transition-colors">
                  Produtor Premium (R$ 97/mês)
                </a>
              </li>
              <li>
                <Link href="/login" className="hover:text-[var(--color-verde-700)] transition-colors">
                  Acessar conta
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Legal & Suporte */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--color-cinza-900)] dark:text-[var(--color-creme-100)]">
              Legal e segurança
            </h4>
            <ul className="space-y-2 text-xs">
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-verde-600)]" />
                <span>Conformidade com LGPD</span>
              </li>
              <li>
                <span className="text-[var(--color-cinza-500)]">Termos de uso e privacidade</span>
              </li>
              <li>
                <span className="text-[var(--color-cinza-500)]">Políticas de segurança</span>
              </li>
              <li>
                <span className="text-[var(--color-cinza-500)]">Suporte: suporte@olhogestao.com.br</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright line */}
        <div className="mt-12 pt-8 border-t border-[var(--color-creme-300)]/60 dark:border-[var(--color-verde-850)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--color-cinza-500)] dark:text-[var(--color-creme-400)]">
          <p>© 2026 OLHO Gestão Rural. Todos os direitos reservados.</p>
          <p className="flex items-center gap-1">
            <span>Desenvolvido para a agricultura e pecuária de precisão no Brasil.</span>
          </p>
        </div>
      </div>
    </footer>
  );
};
