import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { describe, it } from 'node:test';
import {
  MOCK_NFE_AGROPECUARIA_BOI_FORTE_XML,
  MockEmailInboundProvider,
} from '@olho/fiscal-engine';
import { CATEGORIA_IDS } from '@olho/shared';
import { buildOlhoApiApp } from './app.js';
import { InMemoryRlsRepository } from './repositories/in-memory-rls.repository.js';

const WEBHOOK_SECRET = 'whsec_test_redteam_olho_2026_secret';

describe('@olho/api - Módulos 1, 2, 3 & Auditoria Red-Team AppSec (BOLA/IDOR/XXE/RBAC)', () => {
  it('Fluxo 1: Onboarding com Fazenda Modelo, Confirmação 1 Toque -> Estoque Sombra e Limpeza 1-Clique', async () => {
    const repo = new InMemoryRlsRepository();
    repo.registerTestToken('tok-produtor-a', {
      usuarioId: '11111111-1111-4111-8111-111111111111',
      email: 'carlos@fazenda.agro',
      nomeCompleto: 'Carlos Produtor',
    });

    const app = await buildOlhoApiApp({
      repository: repo,
      authVerifier: repo,
      webhookSecret: WEBHOOK_SECRET,
    });

    try {
      // 1. Onboarding com criarFazendaModelo default = true
      const onbRes = await app.inject({
        method: 'POST',
        url: '/v1/onboarding',
        headers: { authorization: 'Bearer tok-produtor-a' },
        payload: {
          nomeTenant: 'Agropecuária Vida Nova',
          nomePropriedade: 'Fazenda Vida Nova',
          municipio: 'Araguaína',
          uf: 'TO',
          perfilProdutivo: 'pecuaria',
          modoInterface: 'essencial',
        },
      });
      assert.equal(onbRes.statusCode, 201);
      const onb = onbRes.json<{
        tenantId: string;
        propriedade: { id: string; modeloDemonstracao: boolean; emailInboundSlug: string };
        contasCaixa: Array<{ id: string; tipo: string; saldoInicial: number }>;
        centrosOperacionaisCriados: Array<{ id: string; nome: string }>;
        notasDemonstracaoPendentes: Array<{ id: string; valorTotal: number }>;
      }>();

      assert.equal(onb.propriedade.modeloDemonstracao, true);
      assert.equal(onb.propriedade.emailInboundSlug, 'fazenda-vida-nova');
      assert.equal(onb.contasCaixa.length, 2);
      assert.equal(onb.centrosOperacionaisCriados.length, 2);
      assert.equal(onb.notasDemonstracaoPendentes.length, 2);

      // 2. Confirma a 1ª Nota Demo (10 sc de Sal Mineral - R$ 1.150,00) em 1 Toque
      const notaSalId = onb.notasDemonstracaoPendentes[0]!.id;
      const confRes = await app.inject({
        method: 'POST',
        url: `/v1/notas/${notaSalId}/confirmar-1-toque`,
        headers: { authorization: 'Bearer tok-produtor-a' },
        payload: {
          marcarPrimeiraParcelaPaga: true,
          contaCaixaId: onb.contasCaixa[0]!.id,
        },
      });
      assert.equal(confRes.statusCode, 200);
      const conf = confRes.json<{
        jaProcessada: boolean;
        itensEstoqueSombra: number;
        parcelasCriadas: number;
      }>();
      assert.equal(conf.jaProcessada, false);
      assert.equal(conf.itensEstoqueSombra, 1);

      // 3. Verifica que o Estoque "Sombra" foi alimentado silenciosamente no Modo Essencial
      const estRes = await app.inject({
        method: 'GET',
        url: `/v1/propriedades/${onb.propriedade.id}/estoque`,
        headers: { authorization: 'Bearer tok-produtor-a' },
      });
      assert.equal(estRes.statusCode, 200);
      const est = estRes.json<{
        estoqueConferenciaInicialPendente: boolean;
        itens: Array<{ nome: string; saldoAtual: number; custoMedioUnitario: number }>;
      }>();
      assert.equal(est.estoqueConferenciaInicialPendente, true);
      assert.equal(est.itens.length, 1);
      assert.equal(est.itens[0]?.saldoAtual, 10);
      assert.equal(est.itens[0]?.custoMedioUnitario, 115);

      // 4. Limpeza em 1 Clique da Fazenda Modelo
      const cleanRes = await app.inject({
        method: 'DELETE',
        url: `/v1/propriedades/${onb.propriedade.id}/limpar-demonstracao`,
        headers: { authorization: 'Bearer tok-produtor-a' },
      });
      assert.equal(cleanRes.statusCode, 200);
      const clean = cleanRes.json<{
        modeloDemonstracaoAtivo: boolean;
        notasRemovidas: number;
        insumosRemovidos: number;
      }>();
      assert.equal(clean.modeloDemonstracaoAtivo, false);
      assert.equal(clean.notasRemovidas, 2);
      assert.equal(clean.insumosRemovidos, 1);

      // 5. Segunda chamada de limpeza deve ser bloqueada (propriedade agora é real!)
      const secondClean = await app.inject({
        method: 'DELETE',
        url: `/v1/propriedades/${onb.propriedade.id}/limpar-demonstracao`,
        headers: { authorization: 'Bearer tok-produtor-a' },
      });
      assert.equal(secondClean.statusCode, 409);
    } finally {
      await app.close();
    }
  });

  it('Fluxo 2: Webhook Inbound Email autenticado via HMAC + Deduplicação Matemática de 44 Dígitos', async () => {
    const repo = new InMemoryRlsRepository();
    repo.registerTestToken('tok-owner', {
      usuarioId: '22222222-2222-4222-8222-222222222222',
    });

    const app = await buildOlhoApiApp({
      repository: repo,
      authVerifier: repo,
      webhookSecret: WEBHOOK_SECRET,
    });

    try {
      const onbRes = await app.inject({
        method: 'POST',
        url: '/v1/onboarding',
        headers: { authorization: 'Bearer tok-owner' },
        payload: {
          nomeTenant: 'Fazenda Santa Fé',
          nomePropriedade: 'Santa Fe',
          uf: 'MT',
          criarFazendaModelo: false,
        },
      });
      const propId = onbRes.json<{ propriedade: { id: string } }>().propriedade.id;

      const emailSim = new MockEmailInboundProvider();
      const emailPayload = emailSim.criarPayloadCompraAgropecuaria('santa-fe');
      const rawJson = JSON.stringify(emailPayload);
      const hmacSig = createHmac('sha256', WEBHOOK_SECRET).update(rawJson, 'utf8').digest('hex');

      // 1. Chegada via Inbound Email assinado com HMAC-SHA256
      const whRes = await app.inject({
        method: 'POST',
        url: '/v1/webhooks/inbound-email',
        headers: {
          'content-type': 'application/json',
          'x-olho-signature-256': `sha256=${hmacSig}`,
        },
        payload: rawJson,
      });
      assert.equal(whRes.statusCode, 200);
      assert.equal(whRes.json<{ notasIngeridas: number }>().notasIngeridas, 1);

      // 2. Upload manual da MESMA NF-e (mesma chave de 44 dígitos) -> deve deduplicar!
      const upRes = await app.inject({
        method: 'POST',
        url: `/v1/propriedades/${propId}/notas/upload-xml`,
        headers: { authorization: 'Bearer tok-owner' },
        payload: { xmlConteudo: MOCK_NFE_AGROPECUARIA_BOI_FORTE_XML },
      });
      assert.equal(upRes.statusCode, 200);
      assert.equal(upRes.json<{ deduplicada: boolean }>().deduplicada, true);

      // 3. Confere que existe exatamente 1 card na fila
      const listRes = await app.inject({
        method: 'GET',
        url: `/v1/propriedades/${propId}/notas`,
        headers: { authorization: 'Bearer tok-owner' },
      });
      assert.equal(listRes.json<{ items: unknown[] }>().items.length, 1);
    } finally {
      await app.close();
    }
  });

  it('Fluxo 3: Venda de Gado c/ Retenção FUNRURAL/SENAR, Suprimento do Vaqueiro e Sync Offline Idempotente', async () => {
    const repo = new InMemoryRlsRepository();
    repo.registerTestToken('tok-fin', {
      usuarioId: '33333333-3333-4333-8333-333333333333',
    });

    const app = await buildOlhoApiApp({
      repository: repo,
      authVerifier: repo,
      webhookSecret: WEBHOOK_SECRET,
    });

    try {
      const onb = (
        await app.inject({
          method: 'POST',
          url: '/v1/onboarding',
          headers: { authorization: 'Bearer tok-fin' },
          payload: {
            nomeTenant: 'Pecuária Tocantins',
            nomePropriedade: 'Fazenda Rio Verde',
            uf: 'TO',
            criarFazendaModelo: false,
          },
        })
      ).json<{
        propriedade: { id: string };
        contasCaixa: Array<{ id: string; tipo: string }>;
      }>();

      const propId = onb.propriedade.id;
      const contaBancoId = onb.contasCaixa.find((c) => c.tipo === 'banco')!.id;
      const contaVaqueiroId = onb.contasCaixa.find((c) => c.tipo === 'suprimento_caixa')!.id;

      // 1. Venda de 20 bois p/ frigorífico: R$ 100.000 bruto
      const vendaRes = await app.inject({
        method: 'POST',
        url: '/v1/lancamentos',
        headers: { authorization: 'Bearer tok-fin' },
        payload: {
          propriedadeId: propId,
          natureza: 'receita',
          categoriaId: CATEGORIA_IDS.VENDA_GADO,
          descricao: 'Venda 20 Bois Gordos - Frigorífico Boi Brasil',
          dataCompetencia: '2026-11-03',
          quantidade: 20,
          unidade: 'cabeça',
          valorUnitario: 5000,
          valorTotal: 100_000,
          parcelas: [
            {
              numeroParcela: 1,
              totalParcelas: 1,
              dataVencimento: '2026-11-10',
              valorParcela: 100_000,
              status: 'pendente',
            },
          ],
        },
      });
      assert.equal(vendaRes.statusCode, 201);
      const parcelaId = vendaRes.json<{ parcelas: Array<{ id: string }> }>().parcelas[0]!.id;

      // 2. Baixa com R$ 1.500 de FUNRURAL/SENAR retido na fonte e R$ 500 de desconto -> líquido R$ 98.000
      const baixaRes = await app.inject({
        method: 'POST',
        url: `/v1/parcelas/${parcelaId}/baixar`,
        headers: { authorization: 'Bearer tok-fin' },
        payload: {
          dataPagamento: '2026-11-10',
          contaCaixaId: contaBancoId,
          formaPagamento: 'transferencia',
          desconto: 500,
          valorRetencaoImposto: 1500,
          detalheRetencaoImposto: { funrural: 1300, senar: 200 },
        },
      });
      assert.equal(baixaRes.statusCode, 200);
      assert.equal(baixaRes.json<{ valorPago: number }>().valorPago, 98_000);

      // 3. Suprimento de Caixa p/ Vaqueiro (R$ 2.000 do Banco -> Caixa Vaqueiro, compoeLcdpr = false)
      const supRes = await app.inject({
        method: 'POST',
        url: '/v1/lancamentos',
        headers: { authorization: 'Bearer tok-fin' },
        payload: {
          propriedadeId: propId,
          natureza: 'transferencia_interna',
          categoriaId: CATEGORIA_IDS.SUPRIMENTO_CAIXA_GERENTE,
          descricao: 'Adiantamento quinzenal vaqueiro Zé',
          dataCompetencia: '2026-11-11',
          valorTotal: 2000,
          parcelas: [
            {
              dataVencimento: '2026-11-11',
              dataPagamento: '2026-11-11',
              valorParcela: 2000,
              status: 'pago',
              contaCaixaId: contaBancoId,
              contaDestinoSuprimentoId: contaVaqueiroId,
            },
          ],
        },
      });
      assert.equal(supRes.statusCode, 201);
      assert.equal(supRes.json<{ compoeLcdpr: boolean }>().compoeLcdpr, false);

      // 4. Sync Offline Idempotente: envia mutação com clientMutationId 2 vezes seguidas
      const mutId = randomUUID();
      const syncPayload = {
        mutations: [
          {
            clientMutationId: mutId,
            propriedadeId: propId,
            operacao: 'lancamento.criar',
            criadoEmDispositivo: new Date().toISOString(),
            payload: {
              natureza: 'despesa',
              categoriaId: CATEGORIA_IDS.FERRAMENTAS_GERAIS_GALPAO,
              descricao: 'Compra dobradiça porteira (offline)',
              dataCompetencia: '2026-11-12',
              valorTotal: 120,
              parcelas: [
                {
                  dataVencimento: '2026-11-12',
                  dataPagamento: '2026-11-12',
                  valorParcela: 120,
                  status: 'pago',
                  contaCaixaId: contaVaqueiroId,
                },
              ],
            },
          },
        ],
      };

      const sync1 = await app.inject({
        method: 'POST',
        url: '/v1/sync/mutations',
        headers: { authorization: 'Bearer tok-fin' },
        payload: syncPayload,
      });
      assert.equal(sync1.json<{ results: Array<{ status: string }> }>().results[0]?.status, 'applied');

      const sync2 = await app.inject({
        method: 'POST',
        url: '/v1/sync/mutations',
        headers: { authorization: 'Bearer tok-fin' },
        payload: syncPayload,
      });
      assert.equal(
        sync2.json<{ results: Array<{ status: string }> }>().results[0]?.status,
        'duplicate_ignored',
      );

      // 5. Confere Resumo Executivo "Lucro no Bolso" + Saldos das Contas
      const resumo = (
        await app.inject({
          method: 'GET',
          url: `/v1/propriedades/${propId}/resumo-caixa`,
          headers: { authorization: 'Bearer tok-fin' },
        })
      ).json<{
        receitaBruta: number;
        impostosRetidosFonte: number;
        entradasLiquidasCaixa: number;
        saidasAtividadeRural: number;
        resultadoLiquidoFazenda: number;
        contas: Array<{ tipo: string; saldoAtualEstimado: number }>;
      }>();

      assert.equal(resumo.receitaBruta, 100_000);
      assert.equal(resumo.impostosRetidosFonte, 1_500);
      assert.equal(resumo.entradasLiquidasCaixa, 98_000);
      assert.equal(resumo.saidasAtividadeRural, 120);
      assert.equal(resumo.resultadoLiquidoFazenda, 97_880);
      assert.equal(
        resumo.contas.find((c) => c.tipo === 'banco')?.saldoAtualEstimado,
        96_000, // 98.000 - 2.000 transferidos ao vaqueiro
      );
      assert.equal(
        resumo.contas.find((c) => c.tipo === 'suprimento_caixa')?.saldoAtualEstimado,
        1_880, // 2.000 recebidos - 120 gastos na dobradiça
      );
    } finally {
      await app.close();
    }
  });

  it('Auditoria Red-Team AppSec: Bloqueia BOLA/IDOR Cross-Tenant, IDOR Secundário, Escopo de Fazenda, Contador Write e XXE', async () => {
    const repo = new InMemoryRlsRepository();
    repo.registerTestToken('tok-vitima', {
      usuarioId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    });
    repo.registerTestToken('tok-invasor', {
      usuarioId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    });

    const app = await buildOlhoApiApp({
      repository: repo,
      authVerifier: repo,
      webhookSecret: WEBHOOK_SECRET,
    });

    try {
      // Vítima cria Tenant A com Fazenda Modelo
      const vitimaOnb = (
        await app.inject({
          method: 'POST',
          url: '/v1/onboarding',
          headers: { authorization: 'Bearer tok-vitima' },
          payload: {
            nomeTenant: 'Fazenda Vítima',
            nomePropriedade: 'Fazenda Ouro Verde',
            uf: 'GO',
            criarFazendaModelo: true,
          },
        })
      ).json<{
        tenantId: string;
        propriedade: { id: string };
        contasCaixa: Array<{ id: string }>;
        notasDemonstracaoPendentes: Array<{ id: string }>;
      }>();

      // Invasor cria Tenant B próprio
      const invasorOnb = (
        await app.inject({
          method: 'POST',
          url: '/v1/onboarding',
          headers: { authorization: 'Bearer tok-invasor' },
          payload: {
            nomeTenant: 'Tenant Invasor',
            nomePropriedade: 'Fazenda Invasor',
            uf: 'SP',
            criarFazendaModelo: false,
          },
        })
      ).json<{ propriedade: { id: string } }>();

      const propVitimaId = vitimaOnb.propriedade.id;
      const contaVitimaId = vitimaOnb.contasCaixa[0]!.id;
      const notaVitimaId = vitimaOnb.notasDemonstracaoPendentes[0]!.id;

      // [Ataque 1] BOLA/IDOR Cross-Tenant: Invasor tenta ler notas, resumo, confirmar nota e apagar demo da Vítima
      const atkReadNotas = await app.inject({
        method: 'GET',
        url: `/v1/propriedades/${propVitimaId}/notas`,
        headers: { authorization: 'Bearer tok-invasor' },
      });
      assert.equal(atkReadNotas.statusCode, 403);
      assert.equal(atkReadNotas.headers['x-content-type-options'], 'nosniff');

      const atkConfirmarNota = await app.inject({
        method: 'POST',
        url: `/v1/notas/${notaVitimaId}/confirmar-1-toque`,
        headers: { authorization: 'Bearer tok-invasor' },
        payload: {},
      });
      assert.equal(atkConfirmarNota.statusCode, 403);

      const atkWipeDemo = await app.inject({
        method: 'DELETE',
        url: `/v1/propriedades/${propVitimaId}/limpar-demonstracao`,
        headers: { authorization: 'Bearer tok-invasor' },
      });
      assert.equal(atkWipeDemo.statusCode, 403);

      // [Ataque 2] IDOR Secundário: Invasor cria lançamento na SUA própria fazenda, mas injeta contaCaixaId da Vítima!
      const atkSecondaryIdor = await app.inject({
        method: 'POST',
        url: '/v1/lancamentos',
        headers: { authorization: 'Bearer tok-invasor' },
        payload: {
          propriedadeId: invasorOnb.propriedade.id,
          natureza: 'despesa',
          categoriaId: CATEGORIA_IDS.FERRAMENTAS_GERAIS_GALPAO,
          descricao: 'Tentativa IDOR Secundário em contaCaixaId alheia',
          dataCompetencia: '2026-11-03',
          valorTotal: 500,
          parcelas: [
            {
              dataVencimento: '2026-11-03',
              valorParcela: 500,
              contaCaixaId: contaVitimaId,
            },
          ],
        },
      });
      assert.equal(atkSecondaryIdor.statusCode, 403);

      // [Ataque 3] Escalação de Papel: Contador da Vítima pode LER, mas é PROIBIDO de escrever/confirmar/limpar
      repo.addMemberToTenant({
        token: 'test_token_contador_vitima',
        usuarioId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
        tenantId: vitimaOnb.tenantId,
        papel: 'contador',
        propriedadesPermitidasIds: [propVitimaId],
      });

      const contadorRead = await app.inject({
        method: 'GET',
        url: `/v1/propriedades/${propVitimaId}/resumo-caixa`,
        headers: { authorization: 'Bearer test_token_contador_vitima' },
      });
      assert.equal(contadorRead.statusCode, 200);

      const contadorWrite = await app.inject({
        method: 'POST',
        url: `/v1/notas/${notaVitimaId}/confirmar-1-toque`,
        headers: { authorization: 'Bearer test_token_contador_vitima' },
        payload: {},
      });
      assert.equal(contadorWrite.statusCode, 403);
      assert.equal(contadorWrite.json<{ code: string }>().code, 'FORBIDDEN_ROLE');

      // [Ataque 4] Operador restrito a outra fazenda do MESMO Tenant tenta acessar propVitimaId
      repo.addMemberToTenant({
        token: 'test_token_peao_outra_fazenda',
        usuarioId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
        tenantId: vitimaOnb.tenantId,
        papel: 'operador_campo',
        propriedadesPermitidasIds: ['99999999-9999-4999-8999-999999999999'],
      });

      const peaoForaEscopo = await app.inject({
        method: 'GET',
        url: `/v1/propriedades/${propVitimaId}/estoque`,
        headers: { authorization: 'Bearer test_token_peao_outra_fazenda' },
      });
      assert.equal(peaoForaEscopo.statusCode, 403);
      assert.equal(peaoForaEscopo.json<{ code: string }>().code, 'FORBIDDEN_PROPERTY_ACCESS');

      // [Ataque 5] Webhook sem assinatura & Payload XML com XXE/Billion Laughs
      const whSemSecret = await app.inject({
        method: 'POST',
        url: '/v1/webhooks/inbound-email',
        payload: { to: 'fazenda-ouro-verde@notas.olho.agro' },
      });
      assert.equal(whSemSecret.statusCode, 401);

      const xxeUpload = await app.inject({
        method: 'POST',
        url: `/v1/propriedades/${invasorOnb.propriedade.id}/notas/upload-xml`,
        headers: { authorization: 'Bearer tok-invasor' },
        payload: {
          xmlConteudo:
            '<?xml version="1.0"?><!DOCTYPE lolz [<!ENTITY lol "lol">]><nfeProc><infNFe/></nfeProc>',
        },
      });
      assert.equal(xxeUpload.statusCode, 400);
      assert.equal(xxeUpload.json<{ code: string }>().code, 'XML_SECURITY_VIOLATION');
    } finally {
      await app.close();
    }
  });
});
