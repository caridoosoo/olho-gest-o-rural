'use client';
import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
export interface FAQItem { question: string; answer: string; }
const faqs: FAQItem[] = [
  { question: 'Que tipo de dado o OLHO organiza?', answer: 'Registros fiscais, financeiros, documentos da propriedade, clima e rebanho. Cada módulo mantém a origem e a data da informação.' },
  { question: 'Como começo um lançamento fiscal?', answer: 'Abra a área Lançar NF, envie o XML da SEFAZ, confira os dados extraídos e confirme a categoria antes de gravar no livro.' },
  { question: 'Posso trabalhar com mais de uma fazenda?', answer: 'O contexto ativo é indicado no seletor de fazenda. A disponibilidade de múltiplas propriedades depende da configuração da sua conta.' },
  { question: 'Como os dados são protegidos?', answer: 'A aplicação usa autenticação, isolamento por propriedade e políticas de acesso no banco. Consulte sua equipe para detalhes do ambiente contratado.' },
  { question: 'O Copilot substitui a evidência original?', answer: 'Não. Ele interpreta os registros disponíveis, mostra as fontes internas e sinaliza quando os dados não são suficientes.' },
];
export const FAQAccordion: React.FC = () => { const [open, setOpen] = useState<number | null>(0); return <div className="mx-auto max-w-3xl space-y-3">{faqs.map((faq, index) => <div key={faq.question} className="overflow-hidden rounded-xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)]"><button type="button" className="flex min-h-14 w-full items-center justify-between gap-4 px-5 text-left text-sm font-semibold text-[var(--olho-ink-900)]" aria-expanded={open === index} onClick={() => setOpen(open === index ? null : index)}>{faq.question}<ChevronDown className={`h-4 w-4 shrink-0 text-[var(--olho-ink-600)] transition-transform ${open === index ? 'rotate-180' : ''}`} /></button>{open === index && <p className="border-t border-[var(--olho-line)] px-5 py-4 text-sm leading-6 text-[var(--olho-ink-600)]">{faq.answer}</p>}</div>)}</div>; };
export const FaqAccordion = FAQAccordion;
