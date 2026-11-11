import { createHash } from 'node:crypto';
import {
  buildSyntheticDemoPfxBase64,
  verifyInboundWebhookAuth,
} from '@olho/fiscal-engine';
import {
  CapturaMultimodalSchema,
  ConsumoEstoqueCampoSchema,
  SincronizarSefazDfeSchema,
  UploadCertificadoA1Schema,
  VincularTelefoneWhatsappSchema,
  WhatsappWebhookPayloadSchema,
} from '@olho/shared';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { type AuthVerifierPort, requireMembership } from '../auth/auth-context.js';
import { AppError } from '../errors.js';
import type { OlhoRepository } from '../repositories/olho.repository.js';

function resolveVaultMasterKeyHex(storageMode: 'supabase' | 'in_memory_fallback'): string {
  const raw = (process.env.OLHO_VAULT_MASTER_KEY_HEX ?? '').trim();
  const isValid64Hex = /^[0-9a-fA-F]{64}$/.test(raw) && !/^0{64}$/.test(raw);
  if (isValid64Hex) {
    return raw;
  }

  if (storageMode === 'supabase') {
    throw new AppError(
      500,
      'CONFIGURATION_ERROR',
      'Chave mestra do Cofre AES-256-GCM (OLHO_VAULT_MASTER_KEY_HEX) não configurada para produção.',
    );
  }

  return createHash('sha256')
    .update('olho-rural-dev-ephemeral-vault-master-key-v1')
    .digest('hex');
}

export async function registerEtapa7Routes(
  app: FastifyInstance,
  deps: {
    repository: OlhoRepository;
    authVerifier: AuthVerifierPort;
    whatsappWebhookSecret: string;
    storageMode: 'supabase' | 'in_memory_fallback';
  },
): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();

  // =========================================================================
  // BLOCO 1 — COPILOTO MULTIMODAL ("ZERO DIGITAÇÃO": VOZ, FOTO & WHATSAPP)
  // =========================================================================
  r.post(
    '/v1/perfil/vincular-whatsapp',
    {
      schema: {
        tags: ['Copiloto Multimodal & WhatsApp'],
        summary:
          'Vincula o número de WhatsApp oficial do produtor/gerente para envio de áudios e recibos direto do campo.',
        body: VincularTelefoneWhatsappSchema,
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
      return deps.repository.vincularTelefoneWhatsapp(
        session.principal,
        request.body.telefoneWhatsapp,
      );
    },
  );

  r.post(
    '/v1/propriedades/:id/captura-multimodal',
    {
      schema: {
        tags: ['Copiloto Multimodal & WhatsApp'],
        summary:
          'Extrai gasto/manejo por comando de voz ou foto de recibo/cupom e gera um Card de 1 Toque pronto para confirmação.',
        params: z.object({ id: z.string().uuid() }),
        body: CapturaMultimodalSchema,
      },
    },
    async (request, reply) => {
      const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
      const member = requireMembership(session);
      const created = await deps.repository.capturarCardMultimodal(
        member,
        request.params.id,
        request.body,
      );
      return reply.status(201).send(created);
    },
  );

  r.post(
    '/v1/webhooks/whatsapp-bot',
    {
      schema: {
        tags: ['Copiloto Multimodal & WhatsApp'],
        summary:
          'Webhook autenticado (anti-spoofing HMAC / secret constante) para áudios transcritos e fotos do WhatsApp rural.',
        body: z.record(z.unknown()),
      },
    },
    async (request, reply) => {
      const secretHeader =
        typeof request.headers['x-olho-whatsapp-secret'] === 'string'
          ? request.headers['x-olho-whatsapp-secret']
          : null;
      const hmacHeader =
        typeof request.headers['x-olho-signature-256'] === 'string'
          ? request.headers['x-olho-signature-256']
          : null;

      const isAuthValid = verifyInboundWebhookAuth({
        expectedSecret: deps.whatsappWebhookSecret,
        providedSecretHeader: secretHeader,
        providedHmacHeader: hmacHeader,
        rawBody: request.rawBody ?? JSON.stringify(request.body),
      });

      if (!isAuthValid) {
        throw new AppError(
          401,
          'WEBHOOK_AUTH_FAILED',
          'Assinatura ou segredo do Webhook de WhatsApp inválido.',
        );
      }

      const parsedPayload = WhatsappWebhookPayloadSchema.parse(request.body);
      const result = await deps.repository.processarWebhookWhatsappBot(parsedPayload);
      const statusCode = result.statusProcessamento === 'card_criado' ? 201 : 200;
      return reply.status(statusCode).send(result);
    },
  );

  // =========================================================================
  // BLOCO 2 — UNIT ECONOMICS DA FAZENDA & ALERTA DO GALPÃO (ESTOQUE SOMBRA)
  // =========================================================================
  r.get(
    '/v1/propriedades/:id/custos-operacionais',
    {
      schema: {
        tags: ['Inteligência de Custos & Galpão'],
        summary:
          'Retorna Custo/Cabeça/Mês, Custo/@ Produzida, Custo/Hectare, Raio-X de Máquinas (Diesel vs. Peças) e Alertas do Galpão.',
        params: z.object({ id: z.string().uuid() }),
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
      const member = requireMembership(session);
      return deps.repository.obterPainelCustosOperacionais(member, request.params.id);
    },
  );

  r.post(
    '/v1/propriedades/:id/estoque/consumir',
    {
      schema: {
        tags: ['Inteligência de Custos & Galpão'],
        summary:
          'Registra em 1 toque o consumo de insumo no campo (ex.: sacos de sal no pasto ou diesel no trator) atualizando o Galpão.',
        params: z.object({ id: z.string().uuid() }),
        body: ConsumoEstoqueCampoSchema,
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
      const member = requireMembership(session);
      return deps.repository.consumirInsumoEstoqueCampo(
        member,
        request.params.id,
        request.body,
      );
    },
  );

  // =========================================================================
  // BLOCO 3 — COFRE CERTIFICADO DIGITAL A1 (.PFX AES-256-GCM) & SEFAZ DFE 656
  // =========================================================================
  r.get(
    '/v1/propriedades/:id/fiscal/status',
    {
      schema: {
        tags: ['Cofre Certificado A1 & SEFAZ DFe'],
        summary:
          'Retorna metadados seguros do Certificado A1 (sem jamais expor senha/chave), gateway Nuvem Fiscal e janela SEFAZ DFe.',
        params: z.object({ id: z.string().uuid() }),
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
      const member = requireMembership(session);
      return deps.repository.obterStatusFiscalPropriedade(member, request.params.id);
    },
  );

  r.post(
    '/v1/propriedades/:id/fiscal/certificado-a1',
    {
      schema: {
        tags: ['Cofre Certificado A1 & SEFAZ DFe'],
        summary:
          'Valida o arquivo .pfx, cifra a senha em repouso com AES-256-GCM e sincroniza a inscrição no gateway Nuvem Fiscal.',
        params: z.object({ id: z.string().uuid() }),
        body: UploadCertificadoA1Schema,
      },
    },
    async (request, reply) => {
      const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
      const member = requireMembership(session);
      const vaultKey = resolveVaultMasterKeyHex(deps.storageMode);
      const status = await deps.repository.salvarCertificadoDigitalA1(
        member,
        request.params.id,
        request.body,
        vaultKey,
      );
      return reply.status(201).send(status);
    },
  );

  r.post(
    '/v1/propriedades/:id/fiscal/gerar-pfx-demo',
    {
      schema: {
        tags: ['Cofre Certificado A1 & SEFAZ DFe'],
        summary:
          'Gera um pacote .pfx sintético de homologação para testar o Cofre A1 e a busca SEFAZ DFe sem expor certificado real.',
        params: z.object({ id: z.string().uuid() }),
        body: z
          .object({
            documentoTitular: z.string().default('11122233344'),
            nomeRazaoSocial: z.string().default('PRODUTOR RURAL HOMOLOGACAO SEFAZ'),
          })
          .default({
            documentoTitular: '11122233344',
            nomeRazaoSocial: 'PRODUTOR RURAL HOMOLOGACAO SEFAZ',
          }),
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
      requireMembership(session);
      return {
        certificadoPfxBase64: buildSyntheticDemoPfxBase64({
          documentoTitular: request.body.documentoTitular,
          nomeRazaoSocial: request.body.nomeRazaoSocial,
        }),
      };
    },
  );

  r.post(
    '/v1/propriedades/:id/fiscal/sefaz-dfe/sincronizar',
    {
      schema: {
        tags: ['Cofre Certificado A1 & SEFAZ DFe'],
        summary:
          'Consulta Distribuição DFe por ultimo_nsu na SEFAZ aplicando a trava obrigatória de 60 minutos (proteção cStat 656).',
        params: z.object({ id: z.string().uuid() }),
        body: SincronizarSefazDfeSchema.default({}),
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(request.headers.authorization);
      const member = requireMembership(session);
      return deps.repository.sincronizarSefazDfeAgora(
        member,
        request.params.id,
        request.body,
      );
    },
  );
}
