import {
  type NormalizedInboundEmail,
  type RawInboundWebhookPayload,
  normalizeInboundEmailWebhook,
} from '../parsers/inbound-email.parser.js';
import {
  MOCK_NFE_AGROPECUARIA_BOI_FORTE_XML,
  MOCK_NFE_DIESEL_POSTO_XML,
} from './mock-fiscal.adapter.js';

/**
 * Simulador local de recebimento de e-mails fiscais (`*@notas.olho.agro`),
 * gerando payloads idênticos ao Cloudflare Email Workers e Postmark Inbound.
 */
export class MockEmailInboundProvider {
  criarPayloadCompraAgropecuaria(emailInboundSlug: string): RawInboundWebhookPayload {
    return {
      provider: 'cloudflare',
      messageId: `<mock-agro-${Date.now()}@agroboiforte.com.br>`,
      from: 'faturamento@agroboiforte.com.br',
      to: `${emailInboundSlug}@notas.olho.agro`,
      subject: 'NF-e 4821 - Agropecuária Boi Forte (XML + DANFE)',
      attachments: [
        {
          filename: '17261112345678000199550010000048211000482117-nfe.xml',
          contentType: 'application/xml',
          contentBase64: Buffer.from(MOCK_NFE_AGROPECUARIA_BOI_FORTE_XML, 'utf8').toString('base64'),
        },
      ],
    };
  }

  criarPayloadCompraDieselPostmark(emailInboundSlug: string): RawInboundWebhookPayload {
    return {
      MessageID: `pm-diesel-${Date.now()}`,
      From: 'nfe@postoestradadoboi.com.br',
      To: `"Fazenda OLHO" <${emailInboundSlug}@notas.olho.agro>`,
      Subject: 'Nota Fiscal Eletrônica Nº 19200 - Óleo Diesel S10',
      Attachments: [
        {
          Name: 'nfe_19200_diesel.xml',
          ContentType: 'text/xml',
          Content: Buffer.from(MOCK_NFE_DIESEL_POSTO_XML, 'utf8').toString('base64'),
        },
      ],
    };
  }

  simularRecebimento(payload: RawInboundWebhookPayload): NormalizedInboundEmail {
    return normalizeInboundEmailWebhook(payload);
  }
}
