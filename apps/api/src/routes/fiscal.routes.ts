import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  type RawInboundWebhookPayload,
  XmlSecurityError,
  normalizeInboundEmailWebhook,
  parseNfeXml,
  verifyInboundWebhookAuth,
} from '@olho/fiscal-engine';
import {
  NotaConfirmar1ToqueSchema,
  StatusTriagemDocumentoEnum,
  UploadXmlManualSchema,
} from '@olho/shared';
import { type AuthVerifierPort, requireMembership } from '../auth/auth-context.js';
import { AppError } from '../errors.js';
import type { OlhoRepository } from '../repositories/olho.repository.js';

const InboundWebhookBodySchema = z.record(z.unknown());

export async function registerFiscalRoutes(
  app: FastifyInstance,
  deps: {
    repository: OlhoRepository;
    authVerifier: AuthVerifierPort;
    webhookSecret: string;
  },
): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.post(
    '/v1/webhooks/inbound-email',
    {
      schema: {
        tags: ['Motor Fiscal & E-mail'],
        summary:
          'Webhook autenticado (Cloudflare / Postmark / Mailgun) que recebe XML/PDF enviados para *@notas.olho.agro.',
        body: InboundWebhookBodySchema,
      },
    },
    async (request, reply) => {
      const secretHeader =
        typeof request.headers['x-olho-webhook-secret'] === 'string'
          ? request.headers['x-olho-webhook-secret']
          : null;
      const hmacHeader =
        typeof request.headers['x-olho-signature-256'] === 'string'
          ? request.headers['x-olho-signature-256']
          : null;

      const isAuthValid = verifyInboundWebhookAuth({
        expectedSecret: deps.webhookSecret,
        providedSecretHeader: secretHeader,
        providedHmacHeader: hmacHeader,
        rawBody: request.rawBody ?? JSON.stringify(request.body),
      });

      if (!isAuthValid) {
        throw new AppError(
          401,
          'WEBHOOK_AUTH_FAILED',
          'Assinatura ou segredo do Webhook de Inbound E-mail inválido.',
        );
      }

      try {
        const normalized = normalizeInboundEmailWebhook(
          request.body as RawInboundWebhookPayload,
        );
        const result = await deps.repository.ingerirEmailInbound(normalized);
        return reply.status(200).send(result);
      } catch (err) {
        if (err instanceof XmlSecurityError) {
          throw new AppError(400, 'XML_SECURITY_VIOLATION', err.message);
        }
        throw err;
      }
    },
  );

  r.post(
    '/v1/propriedades/:id/notas/upload-xml',
    {
      schema: {
        tags: ['Motor Fiscal & E-mail'],
        summary:
          'Upload autenticado de XML de NF-e/NFP-e com bloqueio anti-XXE e deduplicação matemática de 44 dígitos.',
        params: z.object({ id: z.string().uuid() }),
        body: UploadXmlManualSchema,
      },
    },
    async (request, reply) => {
      const session = await deps.authVerifier.verifyBearerHeader(
        request.headers.authorization,
      );
      const member = requireMembership(session);

      let parsed;
      try {
        parsed = parseNfeXml(request.body.xmlConteudo);
      } catch (err) {
        if (err instanceof XmlSecurityError) {
          throw new AppError(400, 'XML_SECURITY_VIOLATION', err.message);
        }
        throw new AppError(
          400,
          'INVALID_XML',
          err instanceof Error ? err.message : 'XML fiscal inválido.',
        );
      }

      const result = await deps.repository.ingerirXmlManualAutenticado(
        member,
        request.params.id,
        parsed,
        'upload_manual',
      );
      return reply.status(result.deduplicada ? 200 : 201).send(result);
    },
  );

  r.get(
    '/v1/propriedades/:id/notas',
    {
      schema: {
        tags: ['Motor Fiscal & E-mail'],
        summary: 'Lista as Notas Fiscais da propriedade (Cards de 1 Toque ou histórico).',
        params: z.object({ id: z.string().uuid() }),
        querystring: z.object({
          statusTriagem: StatusTriagemDocumentoEnum.optional(),
        }),
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(
        request.headers.authorization,
      );
      const member = requireMembership(session);
      const items = await deps.repository.listarNotasPropriedade(
        member,
        request.params.id,
        request.query.statusTriagem,
      );
      return { items };
    },
  );

  r.post(
    '/v1/notas/:id/confirmar-1-toque',
    {
      schema: {
        tags: ['Motor Fiscal & E-mail'],
        summary:
          'Confirma a Nota Fiscal em 1 Toque gerando transacionalmente Lançamento, Parcelas, Estoque Sombra e Regra de Aprendizado.',
        params: z.object({ id: z.string().uuid() }),
        body: NotaConfirmar1ToqueSchema,
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(
        request.headers.authorization,
      );
      const member = requireMembership(session);
      return deps.repository.confirmarNota1Toque(member, request.params.id, request.body);
    },
  );

  r.get(
    '/v1/propriedades/:id/estoque',
    {
      schema: {
        tags: ['Motor Fiscal & E-mail'],
        summary:
          'Consulta os insumos do Galpão (incluindo o Estoque Sombra alimentado silenciosamente no Modo Essencial).',
        params: z.object({ id: z.string().uuid() }),
      },
    },
    async (request) => {
      const session = await deps.authVerifier.verifyBearerHeader(
        request.headers.authorization,
      );
      const member = requireMembership(session);
      return deps.repository.listarEstoquePropriedade(member, request.params.id);
    },
  );

  r.post(
    '/v1/propriedades/:id/notas/simular-chegada-email',
    {
      schema: {
        tags: ['Motor Fiscal & E-mail'],
        summary:
          'Simula a chegada ao vivo de um XML de NF-e no e-mail *@notas.olho.agro da fazenda para testar a triagem de 1 Toque.',
        params: z.object({ id: z.string().uuid() }),
        body: z
          .object({
            tipoExemplo: z
              .enum(['vacina_manejo', 'semente_lavoura', 'herbicida_pasto', 'peca_trator'])
              .default('vacina_manejo'),
          })
          .default({ tipoExemplo: 'vacina_manejo' }),
      },
    },
    async (request, reply) => {
      const session = await deps.authVerifier.verifyBearerHeader(
        request.headers.authorization,
      );
      const member = requireMembership(session);

      const templates = {
        vacina_manejo: {
          emitCnpj: '44556677000188',
          emitNome: 'CASA DO CRIADOR SAUDE ANIMAL LTDA',
          emitFant: 'CASA DO CRIADOR',
          cProd: 'VAC-AFT-50',
          xProd: 'VACINA FEBRE AFTOSA FRASCO 50 DOSES + AGULHAS',
          ncm: '30023090',
          cfop: '5102',
          uCom: 'FR',
          qCom: '8.0000',
          vUnCom: '95.000000',
          vProd: '760.00',
        },
        semente_lavoura: {
          emitCnpj: '55667788000122',
          emitNome: 'SEMENTES CERRADO FORTE S/A',
          emitFant: 'SEMENTES CERRADO',
          cProd: 'SOJA-IPRO',
          xProd: 'SEMENTE DE SOJA CERTIFICADA SAFRA BAG 1000KG',
          ncm: '12011000',
          cfop: '5102',
          uCom: 'BAG',
          qCom: '4.0000',
          vUnCom: '4200.000000',
          vProd: '16800.00',
        },
        herbicida_pasto: {
          emitCnpj: '66778899000133',
          emitNome: 'COOPERATIVA AGRO CENTRAL',
          emitFant: 'COOP CENTRAL',
          cProd: 'HERB-24D',
          xProd: 'HERBICIDA 2,4-D + PICLORAM BOMBONA 20L',
          ncm: '38089329',
          cfop: '5102',
          uCom: 'GL',
          qCom: '5.0000',
          vUnCom: '680.000000',
          vProd: '3400.00',
        },
        peca_trator: {
          emitCnpj: '77889900000144',
          emitNome: 'TRATORPECAS CENTRO NORTE LTDA',
          emitFant: 'TRATORPECAS',
          cProd: 'FIL-MF292',
          xProd: 'KIT FILTROS E CORREIA TRATOR MF 292',
          ncm: '84212300',
          cfop: '5102',
          uCom: 'KIT',
          qCom: '1.0000',
          vUnCom: '890.000000',
          vProd: '890.00',
        },
      } as const;

      const tpl = templates[request.body.tipoExemplo];
      const rand9 = String(Math.floor(100_000_000 + Math.random() * 899_999_999));
      const numNota = Math.floor(3000 + Math.random() * 6000);
      const chave44 = `172611${tpl.emitCnpj}55001${String(numNota).padStart(9, '0')}1${rand9}`.slice(
        0,
        44,
      );
      const hoje = new Date().toISOString().slice(0, 10);
      const venc30 = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);

      const xmlSimulado = `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc versao="4.00" xmlns="http://www.portalfiscal.inf.br/nfe">
  <NFe>
    <infNFe Id="NFe${chave44}" versao="4.00">
      <ide>
        <cUF>17</cUF>
        <natOp>VENDA DE MERCADORIA RURAL</natOp>
        <mod>55</mod>
        <serie>1</serie>
        <nNF>${numNota}</nNF>
        <dhEmi>${hoje}T10:30:00-03:00</dhEmi>
      </ide>
      <emit>
        <CNPJ>${tpl.emitCnpj}</CNPJ>
        <xNome>${tpl.emitNome}</xNome>
        <xFant>${tpl.emitFant}</xFant>
        <enderEmit><xMun>ARAGUAINA</xMun><UF>TO</UF></enderEmit>
        <IE>290777888</IE>
      </emit>
      <dest>
        <CPF>11122233344</CPF>
        <xNome>PRODUTOR RURAL OLHO</xNome>
        <enderDest><xMun>ARAGUAINA</xMun><UF>TO</UF></enderDest>
      </dest>
      <det nItem="1">
        <prod>
          <cProd>${tpl.cProd}</cProd>
          <cEAN>SEM GTIN</cEAN>
          <xProd>${tpl.xProd}</xProd>
          <NCM>${tpl.ncm}</NCM>
          <CFOP>${tpl.cfop}</CFOP>
          <uCom>${tpl.uCom}</uCom>
          <qCom>${tpl.qCom}</qCom>
          <vUnCom>${tpl.vUnCom}</vUnCom>
          <vProd>${tpl.vProd}</vProd>
        </prod>
      </det>
      <total>
        <ICMSTot>
          <vProd>${tpl.vProd}</vProd>
          <vNF>${tpl.vProd}</vNF>
        </ICMSTot>
      </total>
      <cobr>
        <dup>
          <nDup>001</nDup>
          <dVenc>${venc30}</dVenc>
          <vDup>${tpl.vProd}</vDup>
        </dup>
      </cobr>
    </infNFe>
  </NFe>
  <protNFe versao="4.00">
    <infProt>
      <chNFe>${chave44}</chNFe>
      <nProt>11726${rand9}</nProt>
      <cStat>100</cStat>
    </infProt>
  </protNFe>
</nfeProc>`;

      const parsed = parseNfeXml(xmlSimulado);
      const created = await deps.repository.ingerirXmlManualAutenticado(
        member,
        request.params.id,
        parsed,
        'inbound_email',
      );
      return reply.status(201).send(created);
    },
  );
}
