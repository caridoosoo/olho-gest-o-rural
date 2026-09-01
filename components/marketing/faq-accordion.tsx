'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface FAQItem {
  question: string;
  answer: string;
}

export const FAQAccordion: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs: FAQItem[] = [
    {
      question: 'Como funciona o teste grátis de 14 dias?',
      answer:
        'Você cria sua conta em menos de 2 minutos sem precisar inserir dados de cartão de crédito. Durante 14 dias, você tem acesso irrestrito a todas as funcionalidades do Produtor Premium, incluindo Copilot Agro com IA, leitor ilimitado de NF-e e telemetria de Delta T.',
    },
    {
      question: 'O que acontece após o término do período de teste?',
      answer:
        'Caso decida não assinar o plano Produtor Premium (R$ 97,00/mês), sua conta será mantida com todos os dados salvos e você poderá continuar utilizando as ferramentas essenciais no Plano Gratuito.',
    },
    {
      question: 'Posso cadastrar mais de uma fazenda ou filial?',
      answer:
        'Sim! No plano Produtor Premium você pode cadastrar fazendas ilimitadas, alternando entre propriedades com um único clique no seletor de fazendas, com isolamento contábil e fiscal completo.',
    },
    {
      question: 'Meus dados e notas fiscais ficam protegidos?',
      answer:
        'Sim. Utilizamos banco de dados Supabase com Row Level Security (RLS) mandatário em todas as tabelas, criptografia TLS 1.3 em trânsito e armazenamento seguro de acordo com a Lei Geral de Proteção de Dados (LGPD).',
    },
    {
      question: 'Como faço para lançar minhas notas fiscais?',
      answer:
        'Basta arrastar o arquivo XML da nota fiscal emitida pela SEFAZ diretamente no leitor inteligente. O sistema extrai todos os itens, valores e fornecedor, sugerindo automaticamente a categoria contábil rural correspondente.',
    },
    {
      question: 'Existe contrato de fidelidade ou multa de cancelamento?',
      answer:
        'Não. Você pode cancelar sua assinatura a qualquer momento com um único clique no painel de faturamento, sem carência, sem contratos longos e sem taxas de rescisão.',
    },
  ];

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {faqs.map((faq, idx) => {
        const isOpen = openIndex === idx;

        return (
          <div
            key={idx}
            className="rounded-2xl border border-[var(--color-creme-400)]/80 bg-[var(--surface-card)] transition-all overflow-hidden dark:bg-[var(--surface-card)] dark:border-[var(--color-verde-750)]"
          >
            <button
              type="button"
              onClick={() => toggle(idx)}
              className="w-full p-5 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-verde-600)]"
              aria-expanded={isOpen}
            >
              <span>{faq.question}</span>
              <ChevronDown
                className={`w-5 h-5 text-[var(--color-cinza-500)] shrink-0 transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-[var(--color-verde-600)]' : ''
                }`}
              />
            </button>

            {isOpen && (
              <div className="px-5 pb-5 text-xs sm:text-sm text-[var(--color-cinza-600)] dark:text-[var(--color-creme-300)] leading-relaxed border-t border-[var(--color-creme-300)]/60 pt-4 animate-fade-in dark:border-[var(--color-verde-850)]">
                {faq.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const FaqAccordion = FAQAccordion;
