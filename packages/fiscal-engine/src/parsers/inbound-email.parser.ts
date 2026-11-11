import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { PerfilProdutivoFazenda } from '@olho/shared';
import { XmlSecurityError, type ParsedNfeDocument, parseNfeXml } from './nfe-xml.parser.js';

export const MAX_INBOUND_ATTACHMENTS = 10;
export const MAX_INBOUND_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB por anexo

/**
 * Verifica o segredo ou assinatura HMAC-SHA256 do Webhook de Inbound E-mail
 * em tempo constante (`timingSafeEqual`) para mitigar ataques de timing e spoofing.
 */
export function verifyInboundWebhookAuth(params: {
  expectedSecret: string;
  providedSecretHeader?: string | null;
  providedHmacHeader?: string | null;
  rawBody?: string;
}): boolean {
  const expected = params.expectedSecret.trim();
  if (!expected) return false;

  if (params.providedSecretHeader) {
    const a = Buffer.from(params.providedSecretHeader.trim(), 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.byteLength === b.byteLength && timingSafeEqual(a, b)) {
      return true;
    }
  }

  if (params.providedHmacHeader && params.rawBody !== undefined) {
    const cleanSig = params.providedHmacHeader.trim().replace(/^sha256=/i, '');
    const computedHex = createHmac('sha256', expected).update(params.rawBody, 'utf8').digest('hex');
    const a = Buffer.from(cleanSig, 'utf8');
    const b = Buffer.from(computedHex, 'utf8');
    if (a.byteLength === b.byteLength && timingSafeEqual(a, b)) {
      return true;
    }
  }

  return false;
}

export type InboundEmailProvider = 'cloudflare' | 'postmark' | 'mailgun' | 'mock';

export interface InboundAttachmentInput {
  filename: string;
  contentType: string;
  /** Conteúdo em Base64 ou texto UTF-8 direto (para XML em mocks/workers) */
  contentBase64?: string;
  contentText?: string;
}

export interface RawInboundWebhookPayload {
  provider?: InboundEmailProvider;
  /** Postmark MessageID / Mailgun Message-Id / Cloudflare header message-id */
  MessageID?: string;
  messageId?: string;
  'Message-Id'?: string;
  From?: string;
  from?: string;
  To?: string;
  to?: string | string[];
  Subject?: string;
  subject?: string;
  /** Formato Postmark (`Name`, `ContentType`, `Content` Base64) */
  Attachments?: Array<{
    Name: string;
    ContentType: string;
    Content: string;
  }>;
  /** Formato Cloudflare Email Worker / Mock / Normalizado */
  attachments?: InboundAttachmentInput[];
}

export interface NormalizedFiscalAttachment {
  filename: string;
  kind: 'xml' | 'pdf';
  contentType: string;
  sizeBytes: number;
  sha256: string;
  rawBuffer: Buffer;
  parsedNfe?: ParsedNfeDocument;
  parseError?: string;
}

export interface NormalizedInboundEmail {
  provider: InboundEmailProvider;
  messageId: string;
  from: string;
  toAddress: string;
  /** Slug extraído de `<slug>@notas.olho.agro` (suporta subaddressing `<slug>+tag@...`) */
  emailInboundSlug: string | null;
  subject: string | null;
  fiscalAttachments: NormalizedFiscalAttachment[];
}

export function extrairSlugEmailFazenda(destinatarioRaw: string): string | null {
  // Suporta formatos como `"Fazenda Boa Esperança" <fazenda-boa-esperanca+compras@notas.olho.agro>`
  const emailMatch = destinatarioRaw.match(/([a-z0-9._+-]+)@([a-z0-9.-]+\.[a-z]{2,})/i);
  if (!emailMatch?.[1]) return null;
  const localPart = emailMatch[1].toLowerCase().split('+')[0] ?? '';
  const limpo = localPart.replace(/[^a-z0-9-]/g, '');
  return limpo.length >= 3 ? limpo : null;
}

/**
 * Normaliza payloads de Webhook de Inbound E-mail vindos do Cloudflare Email Workers,
 * Postmark Inbound ou Mailgun, extraindo anexos `.xml` e `.pdf` e já executando o parse
 * estruturado das NF-es em memória.
 */
export function normalizeInboundEmailWebhook(
  payload: RawInboundWebhookPayload,
  options?: { perfilFazenda?: PerfilProdutivoFazenda },
): NormalizedInboundEmail {
  const provider: InboundEmailProvider =
    payload.provider ??
    (Array.isArray(payload.Attachments)
      ? 'postmark'
      : payload['Message-Id']
        ? 'mailgun'
        : 'cloudflare');

  const rawTo = Array.isArray(payload.to)
    ? (payload.to[0] ?? '')
    : (payload.To ?? payload.to ?? '');
  const from = payload.From ?? payload.from ?? 'desconhecido@origem.sem-dominio';
  const subject = payload.Subject ?? payload.subject ?? null;
  const messageId =
    payload.MessageID ??
    payload.messageId ??
    payload['Message-Id'] ??
    `msg-${createHash('sha256').update(`${from}:${rawTo}:${subject ?? ''}:${Date.now()}`).digest('hex').slice(0, 24)}`;

  const unifiedAttachments: InboundAttachmentInput[] = [
    ...(payload.attachments ?? []),
    ...(payload.Attachments ?? []).map((att) => ({
      filename: att.Name,
      contentType: att.ContentType,
      contentBase64: att.Content,
    })),
  ];

  if (unifiedAttachments.length > MAX_INBOUND_ATTACHMENTS) {
    throw new XmlSecurityError(
      `E-mail excede o limite de ${MAX_INBOUND_ATTACHMENTS} anexos permitidos por mensagem.`,
    );
  }

  const fiscalAttachments: NormalizedFiscalAttachment[] = [];

  for (const att of unifiedAttachments) {
    const lowerName = att.filename.toLowerCase();
    const lowerMime = att.contentType.toLowerCase();
    const isXml = lowerName.endsWith('.xml') || lowerMime.includes('xml');
    const isPdf = lowerName.endsWith('.pdf') || lowerMime.includes('pdf');

    if (!isXml && !isPdf) continue;

    const rawBuffer = att.contentText
      ? Buffer.from(att.contentText, 'utf8')
      : Buffer.from(att.contentBase64 ?? '', 'base64');

    if (rawBuffer.byteLength > MAX_INBOUND_ATTACHMENT_BYTES) {
      throw new XmlSecurityError(
        `Anexo "${att.filename}" excede o tamanho máximo de ${MAX_INBOUND_ATTACHMENT_BYTES} bytes.`,
      );
    }

    const sha256 = createHash('sha256').update(rawBuffer).digest('hex');

    if (isXml) {
      try {
        const parsedNfe = parseNfeXml(rawBuffer.toString('utf8'), {
          perfilFazenda: options?.perfilFazenda,
        });
        fiscalAttachments.push({
          filename: att.filename,
          kind: 'xml',
          contentType: att.contentType || 'application/xml',
          sizeBytes: rawBuffer.byteLength,
          sha256,
          rawBuffer,
          parsedNfe,
        });
      } catch (err) {
        if (err instanceof XmlSecurityError) {
          throw err;
        }
        fiscalAttachments.push({
          filename: att.filename,
          kind: 'xml',
          contentType: att.contentType || 'application/xml',
          sizeBytes: rawBuffer.byteLength,
          sha256,
          rawBuffer,
          parseError: err instanceof Error ? err.message : String(err),
        });
      }
    } else {
      fiscalAttachments.push({
        filename: att.filename,
        kind: 'pdf',
        contentType: att.contentType || 'application/pdf',
        sizeBytes: rawBuffer.byteLength,
        sha256,
        rawBuffer,
      });
    }
  }

  return {
    provider,
    messageId,
    from,
    toAddress: rawTo,
    emailInboundSlug: extrairSlugEmailFazenda(rawTo),
    subject,
    fiscalAttachments,
  };
}
