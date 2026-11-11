import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildSyntheticDemoPfxBase64 } from '@olho/fiscal-engine';
import { CATEGORIA_IDS } from '@olho/shared';
import { buildOlhoApiApp } from './app.js';
import { InMemoryRlsRepository } from './repositories/in-memory-rls.repository.js';

describe('Etapa 7 TDD & Red-Team — Copiloto Multimodal, Unit Economics, Galpão, Cofre A1 (.pfx) & SEFAZ DFe 656', () => {
  it('1. Bloco 1: Captura Multimodal (Áudio/Foto) + Webhook WhatsApp Anti-Spoofing gerando Card de 1 Toque', async () => {
    const repo = new InMemoryRlsRepository();
    repo.registerTestToken('tok_produtor', {
      usuarioId: '77777777-1111-4111-8111-111111111111',
      email: 'produtor.etapa7@olho.agro',
    });
    const app = await buildOlhoApiApp({
      repository: repo,
      authVerifier: repo,
      webhookSecret: 'segredo-email-test',
      whatsappWebhookSecret: 'segredo-whatsapp-hmac-forte',
    });

    const onb = await app.inject({
      method: 'POST',
      url: '/v1/onboarding',
      headers: { authorization: 'Bearer tok_produtor' },
      payload: {
        nomeTenant: 'Agropecuária Santa Fé',
        nomePropriedade: 'Fazenda Santa Fé',
        municipio: 'Araguaína',
        uf: 'TO',
        areaTotalHa: 500,
        perfilProdutivo: 'pecuaria',
        criarFazendaModelo: true,
      },
    });
    assert.equal(onb.statusCode, 201);
    const onbBody = onb.json() as {
      propriedade: { id: string };
      centrosOperacionaisCriados: Array<{ id: string; nome: string; tipo: string }>;
      contasCaixa: Array<{ id: string; tipo: string }>;
    };
    const propId = onbBody.propriedade.id;
    const pastoMombaca = onbBody.centrosOperacionaisCriados.find((c) =>
      c.nome.includes('Pasto Mombaça'),
    )!;
    const contaBanco = onbBody.contasCaixa.find((c) => c.tipo === 'banco')!;

    // 1A. Captura de Áudio do Vaqueiro/Produtor -> Card de 1 Toque (20 sc milho x R$ 65 = R$ 1.300)
    const capRes = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propId}/captura-multimodal`,
      headers: { authorization: 'Bearer tok_produtor' },
      payload: {
        modalidade: 'audio_transcricao',
        textoTranscritoOuOcr:
          'Comprei 20 sacos de milho na Casa do Fazendeiro por 65 reais cada no Pix para o Pasto Mombaça 01',
      },
    });
    assert.equal(capRes.statusCode, 201);
    const capBody = capRes.json() as {
      nota: {
        id: string;
        valorTotal: number;
        categoriaPrincipalSugeridaId: string;
        statusTriagem: string;
      };
      extracao: {
        quantidade: number;
        valorUnitario: number;
        centroOperacionalSugeridoId: string | null;
      };
    };
    assert.equal(capBody.nota.statusTriagem, 'aguardando_confirmacao');
    assert.equal(capBody.nota.valorTotal, 1300);
    assert.equal(capBody.nota.categoriaPrincipalSugeridaId, CATEGORIA_IDS.NUTRICAO_REBANHO);
    assert.equal(capBody.extracao.quantidade, 20);
    assert.equal(capBody.extracao.valorUnitario, 65);
    assert.equal(capBody.extracao.centroOperacionalSugeridoId, pastoMombaca.id);

    // Confirma o Card Multimodal com 1 Toque -> entra no Caixa e no Estoque Sombra (20 sc)!
    const confirmCap = await app.inject({
      method: 'POST',
      url: `/v1/notas/${capBody.nota.id}/confirmar-1-toque`,
      headers: { authorization: 'Bearer tok_produtor' },
      payload: {
        categoriaId: capBody.nota.categoriaPrincipalSugeridaId,
        centroOperacionalId: pastoMombaca.id,
        contaCaixaId: contaBanco.id,
        marcarPrimeiraParcelaPaga: true,
      },
    });
    assert.equal(confirmCap.statusCode, 200);
    assert.equal((confirmCap.json() as { itensEstoqueSombra: number }).itensEstoqueSombra, 1);

    // 1B. Red-Team Spoofing no Webhook WhatsApp sem segredo válido -> 401!
    const spoofWpp = await app.inject({
      method: 'POST',
      url: '/v1/webhooks/whatsapp-bot',
      headers: { 'x-olho-whatsapp-secret': 'segredo-falso-invasor' },
      payload: {
        messageId: 'wamid.spoof.001',
        telefoneRemetente: '5563999887766',
        tipoMidia: 'audio_transcrito',
        conteudoTexto: 'Paguei 10 diárias de motosserra a 430 reais pro Jandson',
      },
    });
    assert.equal(spoofWpp.statusCode, 401);

    // Vincula o número WhatsApp oficial do produtor
    const vincRes = await app.inject({
      method: 'POST',
      url: '/v1/perfil/vincular-whatsapp',
      headers: { authorization: 'Bearer tok_produtor' },
      payload: { telefoneWhatsapp: '+55 (63) 99988-7766' },
    });
    assert.equal(vincRes.statusCode, 200);

    // Envia mensagem autenticada no Webhook WhatsApp -> gera Card de 1 Toque (R$ 4.300 Equipe/Diárias)!
    const wppOk = await app.inject({
      method: 'POST',
      url: '/v1/webhooks/whatsapp-bot',
      headers: { 'x-olho-whatsapp-secret': 'segredo-whatsapp-hmac-forte' },
      payload: {
        messageId: 'wamid.real.002',
        telefoneRemetente: '5563999887766',
        tipoMidia: 'audio_transcrito',
        conteudoTexto: 'Paguei 10 diárias de motosserra a 430 reais pro Jandson',
      },
    });
    assert.equal(wppOk.statusCode, 201);
    const wppBody = wppOk.json() as {
      statusProcessamento: string;
      nota: { valorTotal: number; categoriaPrincipalSugeridaId: string } | null;
    };
    assert.equal(wppBody.statusProcessamento, 'card_criado');
    assert.equal(wppBody.nota?.valorTotal, 4300);
    assert.equal(wppBody.nota?.categoriaPrincipalSugeridaId, CATEGORIA_IDS.EQUIPE_SALARIOS_DIARIAS);

    // Idempotência de messageId no WhatsApp
    const wppDup = await app.inject({
      method: 'POST',
      url: '/v1/webhooks/whatsapp-bot',
      headers: { 'x-olho-whatsapp-secret': 'segredo-whatsapp-hmac-forte' },
      payload: {
        messageId: 'wamid.real.002',
        telefoneRemetente: '5563999887766',
        tipoMidia: 'audio_transcrito',
        conteudoTexto: 'Paguei 10 diárias de motosserra a 430 reais pro Jandson',
      },
    });
    assert.equal(wppDup.statusCode, 200);
    assert.equal(
      (wppDup.json() as { statusProcessamento: string }).statusProcessamento,
      'duplicado_message_id',
    );

    await app.close();
  });

  it('2. Bloco 2: Unit Economics (R$/cab/mês, R$/@, R$/ha, Raio-X Trator MF 292) + Baixa de Galpão + Fila Offline + RBAC', async () => {
    const repo = new InMemoryRlsRepository();
    repo.registerTestToken('tok_dono', {
      usuarioId: '77777777-2222-4222-8222-222222222222',
      email: 'dono.custos@olho.agro',
    });
    const app = await buildOlhoApiApp({ repository: repo, authVerifier: repo });

    const onb = await app.inject({
      method: 'POST',
      url: '/v1/onboarding',
      headers: { authorization: 'Bearer tok_dono' },
      payload: {
        nomeTenant: 'Fazenda Boi Verde',
        nomePropriedade: 'Fazenda Boi Verde',
        municipio: 'Gurupi',
        uf: 'TO',
        areaTotalHa: 400,
        perfilProdutivo: 'pecuaria',
        criarFazendaModelo: true,
      },
    });
    assert.equal(onb.statusCode, 201);
    const { tenantId, propriedade, centrosOperacionaisCriados, contasCaixa, notasDemonstracaoPendentes } =
      onb.json() as {
        tenantId: string;
        propriedade: { id: string };
        centrosOperacionaisCriados: Array<{ id: string; nome: string; tipo: string }>;
        contasCaixa: Array<{ id: string; tipo: string }>;
        notasDemonstracaoPendentes: Array<{ id: string; valorTotal: number }>;
      };

    const pasto = centrosOperacionaisCriados.find((c) => c.tipo === 'pasto')!;
    const trator = centrosOperacionaisCriados.find((c) => c.tipo === 'maquina_implemento')!;
    const banco = contasCaixa.find((c) => c.tipo === 'banco')!;
    const notaSal = notasDemonstracaoPendentes.find((n) => n.valorTotal === 1150)!;
    const notaDiesel = notasDemonstracaoPendentes.find((n) => n.valorTotal === 3660)!;

    // Confirma Sal Mineral (10 sc) no Pasto Mombaça 01 e Diesel S10 (600 L) no Trator MF 292
    await app.inject({
      method: 'POST',
      url: `/v1/notas/${notaSal.id}/confirmar-1-toque`,
      headers: { authorization: 'Bearer tok_dono' },
      payload: {
        centroOperacionalId: pasto.id,
        contaCaixaId: banco.id,
        marcarPrimeiraParcelaPaga: true,
      },
    });
    await app.inject({
      method: 'POST',
      url: `/v1/notas/${notaDiesel.id}/confirmar-1-toque`,
      headers: { authorization: 'Bearer tok_dono' },
      payload: {
        centroOperacionalId: trator.id,
        contaCaixaId: banco.id,
        marcarPrimeiraParcelaPaga: true,
      },
    });

    // Lança R$ 890,00 de Peças/Oficina no Trator MF 292
    await app.inject({
      method: 'POST',
      url: '/v1/lancamentos',
      headers: { authorization: 'Bearer tok_dono' },
      payload: {
        propriedadeId: propriedade.id,
        natureza: 'despesa',
        categoriaId: CATEGORIA_IDS.MAQUINAS_PECAS_CONSERTO,
        centroOperacionalId: trator.id,
        descricao: 'Troca de filtros e correia Trator MF 292',
        dataCompetencia: '2026-11-04',
        quantidade: 1,
        unidade: 'kit',
        valorUnitario: 890,
        valorTotal: 890,
        parcelas: [
          {
            numeroParcela: 1,
            totalParcelas: 1,
            dataVencimento: '2026-11-04',
            dataPagamento: '2026-11-04',
            valorParcela: 890,
            status: 'pago',
            contaCaixaId: banco.id,
          },
        ],
      },
    });

    // Consulta Painel de Inteligência de Custos Operacionais
    const custosRes = await app.inject({
      method: 'GET',
      url: `/v1/propriedades/${propriedade.id}/custos-operacionais`,
      headers: { authorization: 'Bearer tok_dono' },
    });
    assert.equal(custosRes.statusCode, 200);
    const custosBody = custosRes.json() as {
      pecuaria: {
        cabecasAtivasPasto: number;
        custoPorCabecaMes: number;
        custoEstimadoPorArroba: number;
      };
      terra: {
        areaTotalHa: number;
        custoPorHectare: number;
        centrosArea: Array<{ centroId: string; gastoTotal: number; custoPorHa: number }>;
      };
      raioXMaquinas: Array<{
        centroId: string;
        nome: string;
        gastoCombustivelLubrificante: number;
        gastoPecasOficina: number;
        gastoTotal: number;
      }>;
      alertasGalpao: Array<{
        insumoId: string;
        nome: string;
        saldoAtual: number;
        abaixoDoMinimo: boolean;
      }>;
    };

    assert.equal(custosBody.pecuaria.cabecasAtivasPasto, 124); // 80 vacas + 30 bois + 14 bezerros
    assert.ok(custosBody.pecuaria.custoPorCabecaMes > 0);
    assert.ok(custosBody.pecuaria.custoEstimadoPorArroba > 0);
    assert.equal(custosBody.terra.areaTotalHa, 400);
    assert.ok(custosBody.terra.custoPorHectare > 0);

    const mf292 = custosBody.raioXMaquinas.find((m) => m.centroId === trator.id)!;
    // R$ 2.840 (pré-populado) + R$ 3.660 (nota confirmada) = R$ 6.500
    assert.equal(mf292.gastoCombustivelLubrificante, 6500);
    // R$ 1.100 (pré-populado) + R$ 890 (lançamento avulso) = R$ 1.990
    assert.equal(mf292.gastoPecasOficina, 1990);
    assert.equal(mf292.gastoTotal, 8490);

    // Baixa de uso no campo (1 toque): usa 8 sacos de Sal Mineral (de 10 sc -> sobra 2 sc, abaixo do mínimo 5 sc!)
    const salItem = custosBody.alertasGalpao.find((i) => i.nome.includes('SAL MINERAL'))!;
    assert.equal(salItem.saldoAtual, 10);

    const baixaRes = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propriedade.id}/estoque/consumir`,
      headers: { authorization: 'Bearer tok_dono' },
      payload: {
        insumoId: salItem.insumoId,
        quantidade: 8,
        centroOperacionalId: pasto.id,
        observacoes: 'Trato semanal nos cochos do Pasto Mombaça 01',
      },
    });
    assert.equal(baixaRes.statusCode, 200);
    const baixaBody = baixaRes.json() as { saldoAnterior: number; saldoAtual: number; abaixoDoMinimo: boolean };
    assert.equal(baixaBody.saldoAnterior, 10);
    assert.equal(baixaBody.saldoAtual, 2);
    assert.equal(baixaBody.abaixoDoMinimo, true);

    // Fila Offline Idempotente para estoque.consumir_campo (mesmo clientMutationId 2x abate apenas 1x!)
    const dieselItem = custosBody.alertasGalpao.find((i) => i.nome.includes('DIESEL'))!;
    const mutEstoqueId = '88888888-4444-4444-8444-888888888888';
    const envEstoque = {
      clientMutationId: mutEstoqueId,
      propriedadeId: propriedade.id,
      operacao: 'estoque.consumir_campo' as const,
      criadoEmDispositivo: '2026-11-04T16:00:00.000Z',
      payload: {
        insumoId: dieselItem.insumoId,
        quantidade: 80,
        centroOperacionalId: trator.id,
        observacoes: 'Abastecimento Trator MF 292 sem sinal',
      },
    };

    const sync1 = await app.inject({
      method: 'POST',
      url: '/v1/sync/mutations',
      headers: { authorization: 'Bearer tok_dono' },
      payload: { mutations: [envEstoque] },
    });
    assert.equal(sync1.statusCode, 200);
    assert.equal((sync1.json() as { processedCount: number }).processedCount, 1);

    const sync2 = await app.inject({
      method: 'POST',
      url: '/v1/sync/mutations',
      headers: { authorization: 'Bearer tok_dono' },
      payload: { mutations: [envEstoque] },
    });
    assert.equal(sync2.statusCode, 200);
    assert.equal((sync2.json() as { processedCount: number }).processedCount, 0);

    // Red-Team RBAC: Contador bloqueado (403) ao tentar dar baixa em estoque ou enviar captura multimodal
    repo.addMemberToTenant({
      token: 'test_token_contador_e7',
      usuarioId: '77777777-3333-4333-8333-333333333333',
      tenantId,
      papel: 'contador',
      propriedadesPermitidasIds: [propriedade.id],
    });
    const attackBaixa = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propriedade.id}/estoque/consumir`,
      headers: { authorization: 'Bearer test_token_contador_e7' },
      payload: { insumoId: salItem.insumoId, quantidade: 1 },
    });
    assert.equal(attackBaixa.statusCode, 403);

    await app.close();
  });

  it('3. Bloco 3: Cofre Certificado A1 (.pfx AES-256-GCM sem vazamento) + Worker SEFAZ DFe c/ Trava 60 min (cStat 656)', async () => {
    const repo = new InMemoryRlsRepository();
    repo.registerTestToken('tok_titular', {
      usuarioId: '77777777-5555-4555-8555-555555555555',
      email: 'titular.sefaz@olho.agro',
    });
    const app = await buildOlhoApiApp({ repository: repo, authVerifier: repo });

    const onb = await app.inject({
      method: 'POST',
      url: '/v1/onboarding',
      headers: { authorization: 'Bearer tok_titular' },
      payload: {
        nomeTenant: 'Fazenda Alvorada',
        nomePropriedade: 'Fazenda Alvorada',
        uf: 'TO',
        criarFazendaModelo: false,
      },
    });
    assert.equal(onb.statusCode, 201);
    const propId = (onb.json() as { propriedade: { id: string } }).propriedade.id;

    // 3A. Upload do Certificado Digital A1 (.pfx) cifrado em repouso com AES-256-GCM
    const demoPfx = buildSyntheticDemoPfxBase64({
      documentoTitular: '11122233344',
      nomeRazaoSocial: 'FAZENDA ALVORADA PRODUTOR PF',
    });
    const senhaSecreta = 'SenhaPfxSuperSecreta#2026';

    const certRes = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propId}/fiscal/certificado-a1`,
      headers: { authorization: 'Bearer tok_titular' },
      payload: {
        documentoTitular: '111.222.333-44',
        inscricaoEstadual: '290112233',
        nomeRazaoSocial: 'FAZENDA ALVORADA PRODUTOR PF',
        certificadoPfxBase64: demoPfx,
        senhaCertificado: senhaSecreta,
        ambienteSefaz: 'homologacao',
      },
    });
    assert.equal(certRes.statusCode, 201);
    const certRawText = certRes.body;
    // Segurança Red-Team: JAMAIS expõe a senha em texto puro ou o ciphertext AES na resposta HTTP!
    assert.equal(certRawText.includes(senhaSecreta), false);
    assert.equal(certRawText.includes('v1:'), false);

    const certBody = certRes.json() as {
      certificado: {
        status: string;
        emitidoParaCn: string;
        validoAte: string;
        criptografiaCofre: string;
      };
      gatewayAtivo: string;
      provedorPrimarioPreferido: string;
    };
    assert.equal(certBody.certificado.status, 'ativo');
    assert.equal(certBody.certificado.criptografiaCofre, 'AES-256-GCM');
    assert.equal(certBody.provedorPrimarioPreferido, 'nuvem_fiscal');

    // 3B. Busca Notas na SEFAZ Agora (Distribuição DFe por ultimo_nsu) -> traz 2 NF-es e arma trava de 65 min!
    const dfe1 = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propId}/fiscal/sefaz-dfe/sincronizar`,
      headers: { authorization: 'Bearer tok_titular' },
      payload: {},
    });
    assert.equal(dfe1.statusCode, 200);
    const dfe1Body = dfe1.json() as {
      cStat: string;
      ultimoNsu: string;
      notasNovasIngeridas: number;
      aguardarMinutosJanelaSefaz: number;
      proximaConsultaPermitidaEm: string;
    };
    assert.equal(dfe1Body.cStat, '138');
    assert.equal(dfe1Body.ultimoNsu, '000000000000002');
    assert.equal(dfe1Body.notasNovasIngeridas, 2);
    assert.ok(dfe1Body.aguardarMinutosJanelaSefaz >= 60);

    // 3C. Segunda consulta imediata dentro da janela de 60 minutos deve ser bloqueada com 429 (proteção cStat 656)!
    const dfeBloqueada = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propId}/fiscal/sefaz-dfe/sincronizar`,
      headers: { authorization: 'Bearer tok_titular' },
      payload: {},
    });
    assert.equal(dfeBloqueada.statusCode, 429);
    assert.equal(
      (dfeBloqueada.json() as { code: string }).code,
      'SEFAZ_DFE_COOLDOWN_656',
    );

    await app.close();
  });
});
