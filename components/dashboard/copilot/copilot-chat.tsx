'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Send,
  Bot,
  User,
  Copy,
  Check,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  Clock,
  ExternalLink,
  HelpCircle,
} from 'lucide-react';
import type { Farm } from '@/types/tenant.types';
import type { OrganizationEntitlement } from '@/types/subscription.types';
import type {
  CopilotMessage,
  CopilotQueryResponse,
  CopilotHighlight,
  CopilotAction,
} from '@/types/copilot.types';

interface CopilotChatProps {
  farm: Farm;
  entitlement?: OrganizationEntitlement;
}

const DEFAULT_SUGGESTION_CHIPS = [
  'Qual a previsão de pulverização para hoje?',
  'Como está nosso fluxo de caixa este mês?',
  'Quais documentos vencem nos próximos 30 dias?',
  'Qual a taxa de lotação atual do rebanho (UA/ha)?',
  'Quais são as principais prioridades operacionais hoje?',
];

export function CopilotChat({ farm, entitlement }: CopilotChatProps) {
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      content: `Olá! Sou o **Copilot Agro**, seu consultor de inteligência agropecuária na fazenda **${farm.name}**.\n\nEstou conectado aos dados em tempo real de finanças, rebanho, compliance e telemetria agrometeorológica da sua propriedade. Como posso ajudar nas decisões de hoje?`,
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      confidence: 'high',
      sourcesUsed: ['Base de Conhecimento OLHO', `Propriedade: ${farm.name}`],
      highlights: [
        { label: 'Propriedade', value: farm.name },
        { label: 'Área total', value: `${farm.area_hectares ?? 0} ha` },
        { label: 'Status IA', value: 'Conectado em tempo real' },
      ],
      suggestedActions: [
        {
          id: 'sug-wth',
          title: 'Consultar janela de pulverização',
          actionType: 'navigate',
          targetUrl: '/dashboard/clima',
        },
        {
          id: 'sug-fin',
          title: 'Ver balanço financeiro',
          actionType: 'navigate',
          targetUrl: '/dashboard/financeiro',
        },
        {
          id: 'sug-hrd',
          title: 'Ver rebanho e lotação',
          actionType: 'navigate',
          targetUrl: '/dashboard/rebanho',
        },
      ],
    },
  ]);

  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (promptToSend?: string) => {
    const text = (promptToSend || inputPrompt).trim();
    if (!text || isLoading) return;

    setErrorMsg(null);
    setInputPrompt('');

    const userMessageId = `user-${Date.now()}`;
    const userMsg: CopilotMessage = {
      id: userMessageId,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      // Build conversation history payload
      const history = messages
        .filter((m) => m.id !== 'welcome-msg')
        .slice(-4)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmId: farm.id,
          prompt: text,
          conversationHistory: history,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        if (res.status === 429) {
          throw new Error('Limite de consultas temporariamente atingido. Aguarde alguns instantes.');
        } else if (res.status === 403) {
          throw new Error(errorData.message || 'Acesso restrito ao plano Premium.');
        } else {
          throw new Error(errorData.message || 'Falha ao processar consulta com o Copilot Agro.');
        }
      }

      const data: CopilotQueryResponse = await res.json();

      const assistantMsg: CopilotMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.answer,
        timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        confidence: data.confidence,
        sourcesUsed: data.sourcesUsed,
        highlights: data.highlights,
        suggestedActions: data.suggestedActions,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao obter resposta do Copilot.';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const copyToClipboard = async (messageId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMessageId(messageId);
      setTimeout(() => setCopiedMessageId(null), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col overflow-hidden rounded-3xl border border-border bg-card text-foreground shadow-sm">
      {/* Header Bar */}
      <div className="flex shrink-0 items-center justify-between border-b border-border bg-muted/30 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-foreground">Copilot Agro</h1>
              <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.2 text-[10px] font-bold text-primary">
                Premium
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Conectado a {farm.name} • Decisões agronômicas orientadas a dados
            </p>
          </div>
        </div>

        {entitlement?.isTrial && (
          <div className="hidden items-center gap-1.5 rounded-full border border-[var(--olho-amber-500)]/30 bg-[var(--olho-amber-500)]/10 px-3 py-1 text-xs font-semibold text-[var(--olho-amber-500)] sm:flex">
            <Clock className="h-3.5 w-3.5" />
            <span>Teste: {entitlement.trialDaysLeft} dias restantes</span>
          </div>
        )}
      </div>

      {/* Message Feed */}
      <div
        role="log"
        aria-live="polite"
        aria-label="Histórico de mensagens do Copilot Agro"
        className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-6"
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex items-start gap-3.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {m.role === 'assistant' && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary shadow-sm">
                <Bot className="h-5 w-5" />
              </div>
            )}

            <div
              className={`relative max-w-2xl rounded-2xl p-4 sm:p-5 ${
                m.role === 'user'
                  ? 'border border-primary/20 bg-primary/10 text-foreground shadow-sm'
                  : 'border border-border bg-muted/30 text-foreground shadow-sm'
              }`}
            >
              {/* Header Info for Assistant */}
              {m.role === 'assistant' && (
                <div className="mb-2 flex items-center justify-between border-b border-border pb-2 text-[11px] text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">Copilot Agro</span>
                    {m.confidence && (
                      <span
                        className={`rounded-md px-1.5 py-0.2 font-medium ${
                          m.confidence === 'high'
                            ? 'bg-primary/10 text-primary border border-primary/20'
                            : m.confidence === 'medium'
                            ? 'bg-[var(--olho-amber-500)]/10 text-[var(--olho-amber-500)] border border-[var(--olho-amber-500)]/20'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {m.confidence === 'high' ? 'Alta precisão' : 'Dados parciais'}
                      </span>
                    )}
                  </div>
                  <span>{m.timestamp}</span>
                </div>
              )}

              {/* Message Content */}
              <div className="prose prose-invert max-w-none text-xs leading-relaxed sm:text-sm whitespace-pre-wrap">
                {m.content}
              </div>

              {/* Highlight Cards Grid */}
              {m.highlights && m.highlights.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {m.highlights.map((h, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-border bg-background p-2.5 text-xs"
                    >
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {h.label}
                      </span>
                      <strong className={`mt-0.5 block font-semibold ${h.badgeClass || 'text-foreground'}`}>
                        {h.value}
                      </strong>
                    </div>
                  ))}
                </div>
              )}

              {/* Suggested Actions CTAs */}
              {m.suggestedActions && m.suggestedActions.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                  {m.suggestedActions.map((act) => (
                    <Link
                      key={act.id}
                      href={act.targetUrl}
                      className="flex min-h-9 items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-bold text-primary transition hover:bg-primary/10"
                    >
                      <span>{act.title}</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  ))}
                </div>
              )}

              {/* Footer Tags & Copy Button */}
              {m.role === 'assistant' && (
                <div className="mt-3 flex items-center justify-between pt-2 text-[10px] text-[var(--olho-ink-600)]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {m.sourcesUsed?.map((src, idx) => (
                      <span
                        key={idx}
                        className="rounded-md bg-muted px-1.5 py-0.5 font-medium text-muted-foreground border border-border"
                      >
                        {src}
                      </span>
                    ))}
                  </div>

                  <button
                    onClick={() => copyToClipboard(m.id, m.content)}
                    aria-label="Copiar resposta para a área de transferência"
                    className="flex items-center gap-1 rounded-md p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                  >
                    {copiedMessageId === m.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--olho-pine-700)]" />
                        <span className="text-[10px] text-[var(--olho-pine-700)]">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span className="text-[10px]">Copiar</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {m.role === 'user' && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary shadow-sm">
                <User className="h-5 w-5" />
              </div>
            )}
          </div>
        ))}

        {/* Loading Shimmer Bubble */}
        {isLoading && (
          <div className="flex items-start gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary shadow-sm">
              <Sparkles className="h-5 w-5 animate-spin" />
            </div>
            <div className="rounded-2xl border border-border bg-muted/30 p-4 text-xs text-muted-foreground shadow-sm sm:text-sm">
              <div className="flex items-center gap-2">
                <span className="inline-block h-2 w-2 animate-ping rounded-full bg-[var(--olho-pine-600)]" />
                <span className="font-semibold text-foreground">
                  Analisando telemetria e registros da fazenda...
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Error Notification */}
        {errorMsg && (
          <div className="flex items-center justify-between rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-xs text-destructive">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-[var(--olho-clay-600)] shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              onClick={() => handleSendMessage()}
              className="flex items-center gap-1 font-bold text-[var(--olho-clay-600)] hover:underline"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Tentar novamente</span>
            </button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips */}
      <div className="border-t border-border bg-muted/20 px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          <span className="shrink-0 text-[11px] font-semibold text-muted-foreground">Sugestões:</span>
          {DEFAULT_SUGGESTION_CHIPS.map((chip, idx) => (
            <button
              key={idx}
              disabled={isLoading}
              onClick={() => handleSendMessage(chip)}
              className="min-h-9 shrink-0 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground transition hover:border-primary/40 hover:bg-primary/5 hover:text-foreground disabled:opacity-50"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form Bar */}
      <div className="shrink-0 border-t border-border bg-card p-3 sm:p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-end gap-2"
        >
          <div className="relative flex-1">
            <textarea
              ref={textareaRef}
              rows={1}
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Pergunte ao Copilot Agro sobre ${farm.name}... (Pressione Enter para enviar)`}
              className="w-full resize-none rounded-2xl border border-input bg-background px-4 py-3 text-xs text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring sm:text-sm"
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            disabled={!inputPrompt.trim() || isLoading}
            aria-label="Enviar pergunta ao Copilot Agro"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold shadow-sm transition hover:bg-primary/90 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
