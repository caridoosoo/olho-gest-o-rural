import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildOlhoApiApp } from './app.js';
import { InMemoryRlsRepository } from './repositories/in-memory-rls.repository.js';

describe('Etapa 6 TDD & Red-Team — NFP-e <1min, Espelho Rebanho ADAPEC, LCDPR RBAC & Login OTP', () => {
  it('1. Login Sem Atrito no Campo: OTP 6 dígitos + bloqueio de código errado + Login com Senha', async () => {
    const repo = new InMemoryRlsRepository();
    const app = await buildOlhoApiApp({ repository: repo, authVerifier: repo });

    // Solicita código OTP de 6 dígitos
    const otpReq = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/solicitar',
      payload: { identificador: 'seu.joao@fazenda.agro' },
    });
    assert.equal(otpReq.statusCode, 200);
    const otpBody = otpReq.json() as { desafioEnviado: boolean; devOtpPreview?: string };
    assert.equal(otpBody.desafioEnviado, true);
    assert.match(otpBody.devOtpPreview ?? '', /^\d{6}$/);

    // Código errado deve ser rejeitado com 401
    const wrongVerify = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verificar',
      payload: { identificador: 'seu.joao@fazenda.agro', codigoOtp: '000000' },
    });
    assert.equal(wrongVerify.statusCode, 401);

    // Código correto retorna JWT/sessão válida
    const okVerify = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verificar',
      payload: {
        identificador: 'seu.joao@fazenda.agro',
        codigoOtp: otpBody.devOtpPreview!,
      },
    });
    assert.equal(okVerify.statusCode, 200);
    const session = okVerify.json() as { accessToken: string };
    assert.ok(session.accessToken.length > 8);

    // Login com senha também funciona e rejeita senha errada no mesmo e-mail
    const regPass = await app.inject({
      method: 'POST',
      url: '/v1/auth/login-senha',
      payload: {
        email: 'dona.maria@fazenda.agro',
        senha: ' BarroForte2026! ',
        nomeProdutor: 'Dona Maria',
      },
    });
    assert.equal(regPass.statusCode, 200);

    const badPass = await app.inject({
      method: 'POST',
      url: '/v1/auth/login-senha',
      payload: {
        email: 'dona.maria@fazenda.agro',
        senha: 'SenhaErrada999',
      },
    });
    assert.equal(badPass.statusCode, 401);

    await app.close();
  });

  it('2. Emissor NFP-e <1min + Espelho de Rebanho (Pasto Real vs. Ficha ADAPEC)', async () => {
    const repo = new InMemoryRlsRepository();
    repo.registerTestToken('tok_produtor', {
      usuarioId: '11111111-1111-4111-8111-111111111111',
      email: 'produtor@olho.agro',
    });
    const app = await buildOlhoApiApp({ repository: repo, authVerifier: repo });

    const onb = await app.inject({
      method: 'POST',
      url: '/v1/onboarding',
      headers: { authorization: 'Bearer tok_produtor' },
      payload: {
        nomeTenant: 'Agropecuária Estrela',
        nomePropriedade: 'Fazenda Estrela do Norte',
        municipio: 'Araguaína',
        uf: 'TO',
        perfilProdutivo: 'pecuaria',
        criarFazendaModelo: true,
      },
    });
    assert.equal(onb.statusCode, 201);
    const propId = (onb.json() as { propriedade: { id: string } }).propriedade.id;

    // Consulta Espelho Inicial da Fazenda Modelo (já deve mostrar divergência de nascimentos não declarados!)
    const espelho1 = await app.inject({
      method: 'GET',
      url: `/v1/propriedades/${propId}/rebanho/espelho`,
      headers: { authorization: 'Bearer tok_produtor' },
    });
    assert.equal(espelho1.statusCode, 200);
    const esp1Body = espelho1.json() as {
      totalPastoReal: number;
      totalFichaAdapec: number;
      divergenciaTotal: number;
      semaforoGeral: 'sincronizado' | 'atencao' | 'divergente';
    };
    assert.ok(esp1Body.totalPastoReal > esp1Body.totalFichaAdapec);
    assert.equal(esp1Body.semaforoGeral, 'divergente');

    // Nasceu +3 bezerros com 1 toque -> aumenta Pasto Real, ADAPEC continua igual
    const nascRes = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propId}/rebanho/movimentar`,
      headers: { authorization: 'Bearer tok_produtor' },
      payload: {
        propriedadeId: propId,
        tipoEvento: 'nascimento',
        categoriaEra: 'bezerro',
        direcaoMovimento: 1,
        quantidadeCabecas: 3,
        afetaSaldoFisico: true,
        afetaSaldoAdapec: false,
        dataEvento: '2026-11-04',
      },
    });
    assert.equal(nascRes.statusCode, 201);

    // Sincroniza Ficha ADAPEC com 1 toque -> iguala Ficha ADAPEC ao Pasto Real -> Semáforo VERDE!
    const syncAdapec = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propId}/rebanho/sincronizar-adapec`,
      headers: { authorization: 'Bearer tok_produtor' },
      payload: { numeroProtocoloAdapec: 'ADAPEC-TO-2026-991' },
    });
    assert.equal(syncAdapec.statusCode, 200);
    const espAfterSync = syncAdapec.json() as {
      totalPastoReal: number;
      totalFichaAdapec: number;
      divergenciaTotal: number;
      semaforoGeral: string;
    };
    assert.equal(espAfterSync.divergenciaTotal, 0);
    assert.equal(espAfterSync.semaforoGeral, 'sincronizado');

    // Emite NFP-e de Venda de 10 Bois Gordos em 3 toques -> gera Receita c/ FUNRURAL + baixa 10 cabeças no Pasto e na ADAPEC!
    const nfpeRes = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propId}/notas/emitir-nfpe`,
      headers: { authorization: 'Bearer tok_produtor' },
      payload: {
        tipoOperacao: 'venda_gado',
        destinatarioNome: 'Frigorífico Boi Forte S/A',
        destinatarioDocumento: '12345678000195',
        destinatarioUf: 'TO',
        quantidade: 10,
        valorUnitario: 4000,
        aliquotaFunruralPct: 1.5,
        descontarFunruralNaNota: true,
        categoriaEraRebanho: 'boi_gordo',
        jaRecebidoNoBanco: true,
        dataEmissao: '2026-11-04',
      },
    });
    assert.equal(nfpeRes.statusCode, 201);
    const nfpeBody = nfpeRes.json() as {
      chaveAcesso: string;
      statusSefaz: string;
      valorBruto: number;
      valorFunruralRetido: number;
      valorLiquido: number;
      cabecasBaixadasRebanho: number;
    };
    assert.equal(nfpeBody.chaveAcesso.length, 44);
    assert.equal(nfpeBody.statusSefaz, 'autorizada');
    assert.equal(nfpeBody.valorBruto, 40000);
    assert.equal(nfpeBody.valorFunruralRetido, 600);
    assert.equal(nfpeBody.valorLiquido, 39400);
    assert.equal(nfpeBody.cabecasBaixadasRebanho, 10);

    await app.close();
  });

  it('3. Exportador Oficial LCDPR (.txt) + Red-Team RBAC do Contador (Lê/Exporta 200, Escrita 403)', async () => {
    const repo = new InMemoryRlsRepository();
    repo.registerTestToken('tok_dono', {
      usuarioId: '22222222-2222-4222-8222-222222222222',
      email: 'dono@fazenda.agro',
    });
    const app = await buildOlhoApiApp({ repository: repo, authVerifier: repo });

    const onb = await app.inject({
      method: 'POST',
      url: '/v1/onboarding',
      headers: { authorization: 'Bearer tok_dono' },
      payload: {
        nomeTenant: 'Fazenda Cerrado Ouro',
        nomePropriedade: 'Fazenda Cerrado Ouro',
        municipio: 'Gurupi',
        uf: 'TO',
        perfilProdutivo: 'misto',
        criarFazendaModelo: true,
        tipoExploracao: 'parceria',
        participacaoTitularPct: 70,
        participantesExploracao: [
          {
            cpfCnpj: '55566677788',
            nomeRazaoSocial: 'PARCEIRO AGRICOLA LTDA',
            tipoVinculo: 'parceiro_outorgante',
            percentual: 30,
          },
        ],
      },
    });
    assert.equal(onb.statusCode, 201);
    const { tenantId, propriedade } = onb.json() as {
      tenantId: string;
      propriedade: { id: string };
    };

    // Emite uma venda paga em 2026 para constar no Q100/Q200
    await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propriedade.id}/notas/emitir-nfpe`,
      headers: { authorization: 'Bearer tok_dono' },
      payload: {
        tipoOperacao: 'venda_graos',
        destinatarioNome: 'Cooperativa Grãos do Norte',
        destinatarioDocumento: '33444555000188',
        destinatarioUf: 'TO',
        quantidade: 500,
        valorUnitario: 130,
        aliquotaFunruralPct: 1.5,
        jaRecebidoNoBanco: true,
        dataEmissao: '2026-11-04',
      },
    });

    // Registra Contador vinculado ao mesmo tenant
    repo.addMemberToTenant({
      token: 'test_token_contador',
      usuarioId: '33333333-3333-4333-8333-333333333333',
      tenantId,
      papel: 'contador',
      propriedadesPermitidasIds: [propriedade.id],
    });

    // Contador CONSEGUE exportar o arquivo oficial LCDPR (.txt) -> 200 OK
    const lcdprRes = await app.inject({
      method: 'GET',
      url: `/v1/propriedades/${propriedade.id}/lcdpr/exportar?ano=2026`,
      headers: { authorization: 'Bearer test_token_contador' },
    });
    assert.equal(lcdprRes.statusCode, 200);
    const lcdprBody = lcdprRes.json() as {
      nomeArquivo: string;
      conteudoTxt: string;
      resumo: { quantidadeQ100: number };
    };
    assert.match(lcdprBody.nomeArquivo, /^LCDPR_2026_/);
    assert.ok(lcdprBody.conteudoTxt.includes('|0000|LCDPR|'));
    assert.ok(lcdprBody.conteudoTxt.includes('|0045|'));
    assert.ok(lcdprBody.conteudoTxt.includes('|Q100|'));
    assert.ok(lcdprBody.conteudoTxt.includes('|Q200|'));
    assert.ok(lcdprBody.conteudoTxt.includes('|9999|'));
    assert.ok(lcdprBody.resumo.quantidadeQ100 >= 1);

    // RED-TEAM RBAC: Contador TENTA emitir NFP-e -> 403 FORBIDDEN!
    const attackNfpe = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propriedade.id}/notas/emitir-nfpe`,
      headers: { authorization: 'Bearer test_token_contador' },
      payload: {
        tipoOperacao: 'venda_graos',
        destinatarioNome: 'Tentativa Indevida',
        destinatarioDocumento: '33444555000188',
        destinatarioUf: 'TO',
        quantidade: 10,
        valorUnitario: 100,
      },
    });
    assert.equal(attackNfpe.statusCode, 403);

    // RED-TEAM RBAC: Contador TENTA movimentar rebanho -> 403 FORBIDDEN!
    const attackRebanho = await app.inject({
      method: 'POST',
      url: `/v1/propriedades/${propriedade.id}/rebanho/movimentar`,
      headers: { authorization: 'Bearer test_token_contador' },
      payload: {
        propriedadeId: propriedade.id,
        tipoEvento: 'nascimento',
        categoriaEra: 'bezerro',
        direcaoMovimento: 1,
        quantidadeCabecas: 5,
        dataEvento: '2026-11-04',
      },
    });
    assert.equal(attackRebanho.statusCode, 403);

    // RED-TEAM BOLA/IDOR: Outro tenant TENTA ler espelho de rebanho ou exportar LCDPR -> 403 FORBIDDEN!
    repo.registerTestToken('tok_invasor', {
      usuarioId: '99999999-9999-4999-8999-999999999999',
      email: 'invasor@outrafazenda.agro',
    });
    const onbInvasor = await app.inject({
      method: 'POST',
      url: '/v1/onboarding',
      headers: { authorization: 'Bearer tok_invasor' },
      payload: {
        nomeTenant: 'Fazenda Invasora',
        nomePropriedade: 'Fazenda Invasora',
        uf: 'GO',
        criarFazendaModelo: false,
      },
    });
    assert.equal(onbInvasor.statusCode, 201);

    const bolaEspelho = await app.inject({
      method: 'GET',
      url: `/v1/propriedades/${propriedade.id}/rebanho/espelho`,
      headers: { authorization: 'Bearer tok_invasor' },
    });
    assert.equal(bolaEspelho.statusCode, 403);

    const bolaLcdpr = await app.inject({
      method: 'GET',
      url: `/v1/propriedades/${propriedade.id}/lcdpr/exportar?ano=2026`,
      headers: { authorization: 'Bearer tok_invasor' },
    });
    assert.equal(bolaLcdpr.statusCode, 403);

    // Fila Offline Idempotente para rebanho.movimentar (mesmo clientMutationId 2x aplica apenas 1x!)
    const mutId = '44444444-4444-4444-8444-444444444444';
    const envelope = {
      clientMutationId: mutId,
      propriedadeId: propriedade.id,
      operacao: 'rebanho.movimentar' as const,
      criadoEmDispositivo: '2026-11-04T15:00:00.000Z',
      payload: {
        tipoEvento: 'nascimento',
        categoriaEra: 'bezerra',
        direcaoMovimento: 1,
        quantidadeCabecas: 4,
        dataEvento: '2026-11-04',
      },
    };

    const sync1 = await app.inject({
      method: 'POST',
      url: '/v1/sync/mutations',
      headers: { authorization: 'Bearer tok_dono' },
      payload: { mutations: [envelope] },
    });
    assert.equal(sync1.statusCode, 200);
    assert.equal((sync1.json() as { processedCount: number }).processedCount, 1);

    const sync2 = await app.inject({
      method: 'POST',
      url: '/v1/sync/mutations',
      headers: { authorization: 'Bearer tok_dono' },
      payload: { mutations: [envelope] },
    });
    assert.equal(sync2.statusCode, 200);
    assert.equal((sync2.json() as { processedCount: number }).processedCount, 0);

    await app.close();
  });

  it('4. Rate Limiting nas rotas de autenticação (/v1/auth/otp/*) bloqueia força bruta com HTTP 429', async () => {
    const repo = new InMemoryRlsRepository();
    const app = await buildOlhoApiApp({
      repository: repo,
      authVerifier: repo,
      authRateLimitOptions: { maxAttempts: 3, windowMs: 60_000 },
    });

    for (let i = 1; i <= 3; i++) {
      const okRes = await app.inject({
        method: 'POST',
        url: '/v1/auth/otp/solicitar',
        payload: { identificador: 'produtor-alvo@fazenda.agro' },
      });
      assert.equal(okRes.statusCode, 200);
    }

    const blockedRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/solicitar',
      payload: { identificador: 'produtor-alvo@fazenda.agro' },
    });
    assert.equal(blockedRes.statusCode, 429);
    assert.equal((blockedRes.json() as { code: string }).code, 'RATE_LIMIT_EXCEEDED');
    assert.ok(blockedRes.headers['retry-after']);

    await app.close();
  });
});
