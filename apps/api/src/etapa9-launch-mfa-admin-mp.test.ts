import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { describe, it } from 'node:test';
import { buildOlhoApiApp } from './app.js';
import { InMemoryRlsRepository } from './repositories/in-memory-rls.repository.js';
import { computeTotpCode } from './services/totp-and-billing.helpers.js';

describe('Etapa 9 / Lançamento SaaS — SignUp Zod, 2FA TOTP, Super Admin Impersonation & Mercado Pago', () => {
  it('1. SignUp valida CPF/CNPJ e Senha Forte via Zod e ativa 2FA TOTP (QR Code + 6 dígitos)', async () => {
    const repo = new InMemoryRlsRepository();
    const app = await buildOlhoApiApp({
      repository: repo,
      authVerifier: repo,
    });

    // 1.1 Rejeita CPF inválido ou senha fraca
    const invalidRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/signup',
      payload: {
        nomeProdutor: 'Produtor Teste',
        cpfCnpj: '111.111.111-11', // dígitos repetidos inválidos
        nomePropriedade: 'Fazenda Sol Nascente',
        email: 'produtor@solnascente.agro',
        senha: 'fraca',
        uf: 'TO',
        aceitouTermosLgpd: true,
      },
    });
    assert.equal(invalidRes.statusCode, 400);

    // 1.2 Cadastro válido com CPF oficial (dígitos verificadores válidos) e senha forte
    const validRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/signup',
      payload: {
        nomeProdutor: 'João Batista Ribeiro',
        cpfCnpj: '529.982.247-25',
        nomePropriedade: 'Fazenda Sol Nascente',
        email: 'joao@solnascente.agro',
        senha: 'AgroForte#2026',
        uf: 'TO',
        municipio: 'Araguaína',
        perfilProdutivo: 'pecuaria',
        aceitouTermosLgpd: true,
        allowSupportAccess: true,
      },
    });
    assert.equal(validRes.statusCode, 201);
    const body = validRes.json();
    assert.ok(body.accessToken);
    assert.equal(body.cpfCnpj, '52998224725');
    assert.equal(body.subscription.status, 'trialing');
    assert.equal(body.subscription.daysRemaining, 14);
    assert.equal(body.subscription.isReadOnly, false);

    // 1.3 Ativa 2FA TOTP (Enroll -> QR Code SVG + Secret Base32)
    const enrollRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/mfa/enroll',
      headers: { authorization: `Bearer ${body.accessToken}` },
      payload: { friendlyName: 'Celular Caminhonete' },
    });
    assert.equal(enrollRes.statusCode, 200);
    const enrolled = enrollRes.json();
    assert.ok(enrolled.factorId);
    assert.ok(enrolled.secret.length >= 16);
    assert.ok(enrolled.qrCodeSvgDataUrl.startsWith('data:image/svg+xml'));

    // 1.4 Código TOTP incorreto deve falhar
    const wrongVerify = await app.inject({
      method: 'POST',
      url: '/v1/auth/mfa/verify',
      headers: { authorization: `Bearer ${body.accessToken}` },
      payload: { factorId: enrolled.factorId, codigoTotp: '000000' },
    });
    // A menos que por coincidência 1 em 1.000.000 seja 000000
    const validTotp = computeTotpCode(enrolled.secret);
    if (validTotp !== '000000') {
      assert.equal(wrongVerify.statusCode, 400);
    }

    // 1.5 Código TOTP correto ativa o 2FA (aal2)
    const okVerify = await app.inject({
      method: 'POST',
      url: '/v1/auth/mfa/verify',
      headers: { authorization: `Bearer ${body.accessToken}` },
      payload: { factorId: enrolled.factorId, codigoTotp: validTotp },
    });
    assert.equal(okVerify.statusCode, 200);
    assert.equal(okVerify.json().verified, true);
    assert.equal(okVerify.json().assuranceLevel, 'aal2');

    // 1.6 Novo login com senha exige 2FA TOTP quando não enviado o código
    const loginStep1 = await app.inject({
      method: 'POST',
      url: '/v1/auth/login-mfa',
      payload: {
        email: 'joao@solnascente.agro',
        senha: 'AgroForte#2026',
      },
    });
    assert.equal(loginStep1.statusCode, 200);
    assert.equal(loginStep1.json().mfaRequired, true);

    // 1.7 Login com senha + código TOTP de 6 dígitos conclui autenticação aal2
    const loginStep2 = await app.inject({
      method: 'POST',
      url: '/v1/auth/login-mfa',
      payload: {
        email: 'joao@solnascente.agro',
        senha: 'AgroForte#2026',
        codigoTotp: computeTotpCode(enrolled.secret),
      },
    });
    assert.equal(loginStep2.statusCode, 200);
    assert.equal(loginStep2.json().mfaRequired, false);
    assert.equal(loginStep2.json().assuranceLevel, 'aal2');
    assert.ok(loginStep2.json().accessToken);

    await app.close();
  });

  it('2. Conta Mestre (/api/admin) bloqueia usuário comum, grava admin_audit_logs no Impersonation e respeita bloqueio LGPD', async () => {
    const repo = new InMemoryRlsRepository();
    const app = await buildOlhoApiApp({
      repository: repo,
      authVerifier: repo,
    });

    // Cria fazenda de um cliente comum
    const signupCliente = await app.inject({
      method: 'POST',
      url: '/v1/auth/signup',
      payload: {
        nomeProdutor: 'Cliente Fazenda Cerrado',
        cpfCnpj: '52998224725',
        nomePropriedade: 'Fazenda Cerrado Dourado',
        email: 'cliente@cerradodourado.agro',
        senha: 'Cliente#2026',
        uf: 'GO',
        aceitouTermosLgpd: true,
        allowSupportAccess: true,
      },
    });
    assert.equal(signupCliente.statusCode, 201);
    const clienteData = signupCliente.json();

    // 2.1 Cliente comum tentando acessar /api/admin/accounts recebe 403 SUPER_ADMIN_REQUIRED
    const forbiddenAdminRes = await app.inject({
      method: 'GET',
      url: '/api/admin/accounts',
      headers: { authorization: `Bearer ${clienteData.accessToken}` },
    });
    assert.equal(forbiddenAdminRes.statusCode, 403);
    assert.equal(forbiddenAdminRes.json().code, 'SUPER_ADMIN_REQUIRED');

    // 2.2 Registra sessão da Conta Mestre (caduribeiro2002@gmail.com)
    const masterToken = 'tok_super_admin_cadu';
    repo.registerTestToken(masterToken, {
      usuarioId: '00000000-0000-4000-8000-000000000001',
      email: 'caduribeiro2002@gmail.com',
      nomeCompleto: 'Cadu Ribeiro (Super Admin)',
      role: 'super_admin',
    });

    const accountsRes = await app.inject({
      method: 'GET',
      url: '/api/admin/accounts',
      headers: { authorization: `Bearer ${masterToken}` },
    });
    assert.equal(accountsRes.statusCode, 200);
    const accounts = accountsRes.json().items;
    assert.equal(accounts.length, 1);
    assert.equal(accounts[0].nomeFazenda, 'Fazenda Cerrado Dourado');
    assert.equal(accounts[0].allowSupportAccess, true);

    // 2.3 Impersonation exige motivo com pelo menos 5 caracteres
    const shortReasonRes = await app.inject({
      method: 'POST',
      url: '/api/admin/impersonate',
      headers: { authorization: `Bearer ${masterToken}` },
      payload: {
        targetTenantId: clienteData.tenantId,
        reason: 'oi',
      },
    });
    assert.equal(shortReasonRes.statusCode, 400);

    // 2.4 Impersonation válido grava log em admin_audit_logs e permite acessar dashboard da fazenda
    const impRes = await app.inject({
      method: 'POST',
      url: '/api/admin/impersonate',
      headers: { authorization: `Bearer ${masterToken}` },
      payload: {
        targetTenantId: clienteData.tenantId,
        reason: 'Suporte técnico na conciliação bancária solicitado pelo produtor',
      },
    });
    assert.equal(impRes.statusCode, 201);
    const impBody = impRes.json();
    assert.ok(impBody.auditLogId);
    assert.ok(impBody.impersonatedAccessToken);

    const logsRes = await app.inject({
      method: 'GET',
      url: '/api/admin/audit-logs',
      headers: { authorization: `Bearer ${masterToken}` },
    });
    assert.equal(logsRes.statusCode, 200);
    assert.equal(logsRes.json().items.length, 1);
    assert.equal(
      logsRes.json().items[0].reason,
      'Suporte técnico na conciliação bancária solicitado pelo produtor',
    );

    // Super Admin consegue ler o resumo de caixa da fazenda do cliente usando o token de impersonation
    const resumoImpRes = await app.inject({
      method: 'GET',
      url: `/v1/propriedades/${clienteData.propriedade.id}/resumo-caixa`,
      headers: { authorization: `Bearer ${impBody.impersonatedAccessToken}` },
    });
    assert.equal(resumoImpRes.statusCode, 200);

    // 2.5 Cliente desativa allow_support_access na gaveta LGPD -> bloqueia Super Admin imediatamente!
    const revokeRes = await app.inject({
      method: 'PATCH',
      url: `/v1/propriedades/${clienteData.propriedade.id}/lgpd-suporte`,
      headers: { authorization: `Bearer ${clienteData.accessToken}` },
      payload: { allowSupportAccess: false },
    });
    assert.equal(revokeRes.statusCode, 200);
    assert.equal(revokeRes.json().allowSupportAccess, false);

    // Nova tentativa de leitura pelo Super Admin em modo suporte é bloqueada com 403 LGPD_SUPPORT_ACCESS_REVOKED
    const blockedReadRes = await app.inject({
      method: 'GET',
      url: `/v1/propriedades/${clienteData.propriedade.id}/resumo-caixa`,
      headers: { authorization: `Bearer ${impBody.impersonatedAccessToken}` },
    });
    assert.equal(blockedReadRes.statusCode, 403);
    assert.equal(blockedReadRes.json().code, 'LGPD_SUPPORT_ACCESS_REVOKED');

    // Nova tentativa de iniciar impersonation também é bloqueada
    const blockedImpRes = await app.inject({
      method: 'POST',
      url: '/api/admin/impersonate',
      headers: { authorization: `Bearer ${masterToken}` },
      payload: {
        targetTenantId: clienteData.tenantId,
        reason: 'Tentativa após revogação LGPD',
      },
    });
    assert.equal(blockedImpRes.statusCode, 403);
    assert.equal(blockedImpRes.json().code, 'LGPD_SUPPORT_ACCESS_REVOKED');

    await app.close();
  });

  it('3. Mercado Pago Preapproval (14 dias), Webhook x-signature e Modo Somente Leitura quando Trial expira', async () => {
    const repo = new InMemoryRlsRepository();
    const mpWebhookSecret = 'whsec_test_mp_signature_secret_2026';
    const app = await buildOlhoApiApp({
      repository: repo,
      authVerifier: repo,
      mpWebhookSecret,
    });

    const signup = await app.inject({
      method: 'POST',
      url: '/v1/auth/signup',
      payload: {
        nomeProdutor: 'Produtor Assinatura MP',
        cpfCnpj: '52998224725',
        nomePropriedade: 'Fazenda Boi Forte',
        email: 'boiforte@fazenda.agro',
        senha: 'BoiForte#2026',
        uf: 'MT',
        aceitouTermosLgpd: true,
      },
    });
    assert.equal(signup.statusCode, 201);
    const { accessToken, tenantId, propriedade } = signup.json();

    // 3.1 Cria assinatura Preapproval com Trial de 14 dias
    const createSubRes = await app.inject({
      method: 'POST',
      url: '/api/billing/create-subscription',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        planName: 'gestao',
        propriedadeId: propriedade.id,
        payerEmail: 'boiforte@fazenda.agro',
      },
    });
    assert.equal(createSubRes.statusCode, 201);
    const subCreated = createSubRes.json();
    assert.ok(subCreated.mpPreapprovalId);
    assert.ok(subCreated.checkoutUrl.includes('mercadopago.com'));

    // 3.2 Webhook sem assinatura x-signature válida é rejeitado com 401
    const forgedWebhook = await app.inject({
      method: 'POST',
      url: '/api/webhooks/mercadopago?data.id=' + encodeURIComponent(subCreated.mpPreapprovalId),
      headers: {
        'x-signature': 'ts=1700000000,v1=0000000000000000000000000000000000000000000000000000000000000000',
        'x-request-id': 'req-mp-001',
      },
      payload: {
        type: 'subscription_preapproval',
        data: { id: subCreated.mpPreapprovalId },
        status: 'authorized',
      },
    });
    assert.equal(forgedWebhook.statusCode, 401);

    // 3.3 Webhook com assinatura oficial x-signature (manifesto id;request-id;ts) ativa a assinatura
    const ts = '1794420000';
    const reqId = 'req-mp-official-123';
    const dataId = String(subCreated.mpPreapprovalId).toLowerCase();
    const manifest = `id:${dataId};request-id:${reqId};ts:${ts};`;
    const v1 = createHmac('sha256', mpWebhookSecret).update(manifest, 'utf8').digest('hex');

    const validWebhook = await app.inject({
      method: 'POST',
      url: `/api/webhooks/mercadopago?data.id=${encodeURIComponent(subCreated.mpPreapprovalId)}`,
      headers: {
        'x-signature': `ts=${ts},v1=${v1}`,
        'x-request-id': reqId,
      },
      payload: {
        type: 'subscription_preapproval',
        data: { id: subCreated.mpPreapprovalId },
        external_reference: tenantId,
        status: 'authorized',
      },
    });
    assert.equal(validWebhook.statusCode, 200);
    assert.equal(validWebhook.json().updated, true);
    assert.equal(validWebhook.json().subscription.status, 'active');

    // 3.4 Simula expiração do Trial -> bloqueia escrita (402 SUBSCRIPTION_READ_ONLY) mantendo leitura liberada
    repo.setTenantSubscriptionForTest(tenantId, {
      status: 'expired',
      trialEndsAt: new Date(Date.now() - 86_400_000).toISOString(),
      currentPeriodEnd: new Date(Date.now() - 86_400_000).toISOString(),
    });

    const readRes = await app.inject({
      method: 'GET',
      url: `/v1/propriedades/${propriedade.id}/resumo-caixa`,
      headers: { authorization: `Bearer ${accessToken}` },
    });
    assert.equal(readRes.statusCode, 200);

    const writeBlockedRes = await app.inject({
      method: 'POST',
      url: '/v1/lancamentos',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        propriedadeId: propriedade.id,
        natureza: 'despesa',
        categoriaId: '11111111-1111-4111-8111-111111111101',
        descricao: 'Compra bloqueada em modo somente leitura',
        dataCompetencia: '2026-11-18',
        quantidade: 1,
        valorTotal: 500,
        parcelas: [
          {
            numeroParcela: 1,
            totalParcelas: 1,
            dataVencimento: '2026-11-18',
            valorParcela: 500,
            status: 'pendente',
          },
        ],
      },
    });
    assert.equal(writeBlockedRes.statusCode, 402);
    assert.equal(writeBlockedRes.json().code, 'SUBSCRIPTION_READ_ONLY');

    await app.close();
  });
});
