import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CATEGORIA_IDS } from '@olho/shared';
import { buildOlhoApiApp } from './app.js';
import { InMemoryRlsRepository } from './repositories/in-memory-rls.repository.js';

describe('Etapa 8 — Conciliação Bancária Rural (BB / Sicredi / Sicoob), Barter & RBAC/BOLA', () => {
  it('importa extrato OFX Sicredi/BB, deduplica por FITID, pareia parcela líquida de FUNRURAL + tarifa e baixa em 1 toque', async () => {
    const repo = new InMemoryRlsRepository();
    const tokenDono = 'test_token_dono_etapa8';
    repo.registerTestToken(tokenDono, {
      usuarioId: '11111111-1111-4111-8111-111111111181',
      email: 'fazendeiro@cerrado.agro',
      nomeCompleto: 'Seu João do Cerrado',
    });

    const app = await buildOlhoApiApp({ repository: repo, authVerifier: repo });

    const onbRes = await app.inject({
      method: 'POST',
      url: '/v1/onboarding',
      headers: { authorization: `Bearer ${tokenDono}` },
      payload: {
        nomeTenant: 'Fazenda Santa Fé do Araguaia',
        nomePropriedade: 'Fazenda Santa Fé do Araguaia',
        uf: 'TO',
        municipio: 'Paraíso do Tocantins',
        areaTotalHa: 800,
        perfilProdutivo: 'misto',
        modoInterface: 'completo',
        criarFazendaModelo: false,
      },
    });
    assert.equal(onbRes.statusCode, 201);
    const onb = onbRes.json();
    const propriedadeId: string = onb.propriedade.id;
    const contaBancoId: string = onb.contasCaixa[0].id;

    // 1. Cria uma receita pendente de venda de gado com retenção FUNRURAL (Bruto 100.000, Retenção 1.500 -> Líquido 98.500)
    const recRes = await app.inject({
      method: 'POST',
      url: '/v1/lancamentos',
      headers: { authorization: `Bearer ${tokenDono}` },
      payload: {
        propriedadeId,
        natureza: 'receita',
        origem: 'manual',
        categoriaId: CATEGORIA_IDS.VENDA_GADO,
        descricao: 'Lote 25 Bois Frigorífico Boi Verde',
        dataCompetencia: '2026-11-03',
        quantidade: 25,
        unidade: 'cab',
        valorUnitario: 4000,
        valorTotal: 100_000,
        parcelas: [
          {
            numeroParcela: 1,
            totalParcelas: 1,
            dataVencimento: '2026-11-04',
            valorParcela: 100_000,
            valorRetencaoImposto: 1500,
            status: 'pendente',
            formaPagamento: 'transferencia',
            contaCaixaId: contaBancoId,
          },
        ],
      },
    });
    assert.equal(recRes.statusCode, 201);
    const parcelaReceitaId: string = recRes.json().parcelas[0].id;

    // 2. Gera extrato OFX de demonstração (Sicredi 748) alinhado às parcelas pendentes
    const ofxDemoRes = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propriedadeId}/contas/${contaBancoId}/extratos/gerar-exemplo`,
      headers: { authorization: `Bearer ${tokenDono}` },
      payload: { banco: 'sicredi' },
    });
    assert.equal(ofxDemoRes.statusCode, 200);
    const { conteudoOfx } = ofxDemoRes.json();
    assert.ok(conteudoOfx.includes('<BANKID>748'));
    assert.ok(conteudoOfx.includes('98500.00'));

    // 3. Importa o extrato OFX pela 1ª vez -> deve importar 3 itens e parear a parcela líquida de FUNRURAL
    const imp1Res = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propriedadeId}/contas/${contaBancoId}/extratos/importar`,
      headers: { authorization: `Bearer ${tokenDono}` },
      payload: {
        banco: 'sicredi',
        tipoArquivo: 'ofx',
        conteudoArquivo: conteudoOfx,
      },
    });
    assert.equal(imp1Res.statusCode, 200);
    const imp1 = imp1Res.json();
    assert.equal(imp1.itensNovosImportados, 3);
    assert.equal(imp1.itensDuplicadosIgnorados, 0);

    const itemPareado = imp1.pendentesConciliacao.find(
      (i: { sugestaoMatch: { parcelaCorrespondenteId: string | null } }) =>
        i.sugestaoMatch.parcelaCorrespondenteId === parcelaReceitaId,
    );
    assert.ok(itemPareado);
    assert.equal(itemPareado.sugestaoMatch.confianca, 'exata');

    const itemTarifa = imp1.pendentesConciliacao.find((i: { memo: string }) =>
      i.memo.includes('TARIFA'),
    );
    assert.ok(itemTarifa);
    assert.equal(itemTarifa.sugestaoMatch.confianca, 'sugestao_avulsa');

    // 4. Reimporta o MESMO arquivo OFX -> deduplicação idempotente por FITID (0 novos, 3 ignorados)
    const imp2Res = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propriedadeId}/contas/${contaBancoId}/extratos/importar`,
      headers: { authorization: `Bearer ${tokenDono}` },
      payload: {
        banco: 'sicredi',
        tipoArquivo: 'ofx',
        conteudoArquivo: conteudoOfx,
      },
    });
    assert.equal(imp2Res.statusCode, 200);
    assert.equal(imp2Res.json().itensNovosImportados, 0);
    assert.equal(imp2Res.json().itensDuplicadosIgnorados, 3);

    // 5. Confirma em lote (1 Toque): baixa a parcela de R$ 98.500 (mantendo retenção FUNRURAL R$ 1.500) + cria despesa avulsa da tarifa
    const confRes = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propriedadeId}/conciliacao/confirmar-lote`,
      headers: { authorization: `Bearer ${tokenDono}` },
      payload: {
        contaCaixaId: contaBancoId,
        itens: [
          {
            fitId: itemPareado.fitId,
            parcelaId: parcelaReceitaId,
          },
          {
            fitId: itemTarifa.fitId,
            criarLancamentoAvulso: true,
            categoriaId: itemTarifa.sugestaoMatch.categoriaSugeridaId,
            descricao: 'Tarifa Pacote Sicredi Rural',
          },
        ],
      },
    });
    assert.equal(confRes.statusCode, 200);
    const conf = confRes.json();
    assert.equal(conf.processadosCount, 2);
    assert.equal(conf.parcelasBaixadasCount, 1);
    assert.equal(conf.lancamentosAvulsosCriadosCount, 1);

    // 6. Confere resumo de caixa atualizado com FUNRURAL retido preservado
    const caixaRes = await app.inject({
      method: 'GET',
      url: `/v1/propriedades/${propriedadeId}/resumo-caixa`,
      headers: { authorization: `Bearer ${tokenDono}` },
    });
    assert.equal(caixaRes.statusCode, 200);
    const caixa = caixaRes.json();
    assert.equal(caixa.receitaBruta, 100_000);
    assert.equal(caixa.impostosRetidosFonte, 1_500);
    assert.equal(caixa.entradasLiquidasCaixa, 98_500);
    assert.ok(Math.abs(caixa.saidasAtividadeRural - 42.9) < 0.01);

    await app.close();
  });

  it('controla contratos de Barter/venda futura e bloqueia Contador (403) e invasor Cross-Tenant BOLA/IDOR (403)', async () => {
    const repo = new InMemoryRlsRepository();
    const tokenDonoA = 'test_token_dono_fazenda_a_e8';
    const tokenInvasorB = 'test_token_invasor_fazenda_b_e8';

    repo.registerTestToken(tokenDonoA, {
      usuarioId: '22222222-2222-4222-8222-222222222282',
      email: 'donoa@olho.agro',
      nomeCompleto: 'Dono Fazenda A',
    });
    repo.registerTestToken(tokenInvasorB, {
      usuarioId: '33333333-3333-4333-8333-333333333383',
      email: 'invasorb@olho.agro',
      nomeCompleto: 'Invasor Fazenda B',
    });

    const app = await buildOlhoApiApp({ repository: repo, authVerifier: repo });

    const onbA = (
      await app.inject({
        method: 'POST',
        url: '/v1/onboarding',
        headers: { authorization: `Bearer ${tokenDonoA}` },
        payload: {
          nomeTenant: 'Fazenda Alvorada',
          nomePropriedade: 'Fazenda Alvorada',
          uf: 'TO',
          areaTotalHa: 500,
          perfilProdutivo: 'misto',
          modoInterface: 'completo',
          criarFazendaModelo: true,
        },
      })
    ).json();

    const onbB = (
      await app.inject({
        method: 'POST',
        url: '/v1/onboarding',
        headers: { authorization: `Bearer ${tokenInvasorB}` },
        payload: {
          nomeTenant: 'Fazenda Outra Tenant',
          nomePropriedade: 'Fazenda Outra Tenant',
          uf: 'GO',
          perfilProdutivo: 'pecuaria',
          modoInterface: 'essencial',
          criarFazendaModelo: false,
        },
      })
    ).json();

    const propAId: string = onbA.propriedade.id;
    const contaAId: string = onbA.contasCaixa[0].id;
    const propBId: string = onbB.propriedade.id;

    // 1. Dono A cadastra novo contrato futuro de Milho
    const novoContratoRes = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propAId}/contratos-barter`,
      headers: { authorization: `Bearer ${tokenDonoA}` },
      payload: {
        tipo: 'barter_insumo_milho',
        numeroContrato: 'BRT-MILHO-99',
        parceiroNome: 'Cargill Agrícola',
        produtoAgro: 'Milho Safrinha',
        unidadeFisica: 'sc',
        quantidadeComprometida: 1000,
        precoFixadoUnitario: 58,
        dataVencimentoEntrega: '2027-07-15',
      },
    });
    assert.equal(novoContratoRes.statusCode, 201);
    const contratoCriado = novoContratoRes.json();
    assert.equal(contratoCriado.valorTotalEstimado, 58_000);

    // 2. Cria sessão de Contador Read-Only na Fazenda A
    const contSessao = (
      await app.inject({
        method: 'POST',
        url: `/v1/propriedades/${propAId}/contador/sessao-demo`,
        headers: { authorization: `Bearer ${tokenDonoA}` },
        payload: {},
      })
    ).json();
    const tokenContador: string = contSessao.accessToken;

    // Contador PODE ler conciliação e contratos Barter (200)
    const getBarterContador = await app.inject({
      method: 'GET',
      url: `/v1/propriedades/${propAId}/contratos-barter`,
      headers: { authorization: `Bearer ${tokenContador}` },
    });
    assert.equal(getBarterContador.statusCode, 200);
    assert.equal(getBarterContador.json().posicao.contratosAtivosCount, 3);

    // Contador NÃO PODE criar/alterar contratos Barter nem importar extrato (403 FORBIDDEN_ROLE)
    const postBarterContador = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propAId}/contratos-barter`,
      headers: { authorization: `Bearer ${tokenContador}` },
      payload: {
        tipo: 'venda_futura_graos',
        numeroContrato: 'HACK-01',
        parceiroNome: 'Teste',
        produtoAgro: 'Soja',
        unidadeFisica: 'sc',
        quantidadeComprometida: 100,
        dataVencimentoEntrega: '2027-05-01',
      },
    });
    assert.equal(postBarterContador.statusCode, 403);

    const patchBarterContador = await app.inject({
      method: 'PATCH',
      url: `/v1/propriedades/${propAId}/contratos-barter/${contratoCriado.id}/status`,
      headers: { authorization: `Bearer ${tokenContador}` },
      payload: { status: 'liquidado' },
    });
    assert.equal(patchBarterContador.statusCode, 403);

    // 3. Invasor B tenta acessar conciliação da Fazenda A ou injetar contaCaixaId da Fazenda A na rota da Fazenda B (BOLA/IDOR primário e secundário -> 403)
    const bolaPrimario = await app.inject({
      method: 'GET',
      url: `/v1/propriedades/${propAId}/contas/${contaAId}/conciliacao`,
      headers: { authorization: `Bearer ${tokenInvasorB}` },
    });
    assert.equal(bolaPrimario.statusCode, 403);

    const bolaSecundarioConta = await app.inject({
      method: 'GET',
      url: `/v1/propriedades/${propBId}/contas/${contaAId}/conciliacao`,
      headers: { authorization: `Bearer ${tokenInvasorB}` },
    });
    assert.equal(bolaSecundarioConta.statusCode, 403);

    // 4. Dono A liquida o contrato criado com sucesso
    const liqRes = await app.inject({
      method: 'PATCH',
      url: `/v1/propriedades/${propAId}/contratos-barter/${contratoCriado.id}/status`,
      headers: { authorization: `Bearer ${tokenDonoA}` },
      payload: { status: 'liquidado' },
    });
    assert.equal(liqRes.statusCode, 200);
    assert.equal(liqRes.json().status, 'liquidado');

    await app.close();
  });
});
