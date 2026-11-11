---
name: security-core
description: Auditoria contínua AppSec e Red-Team para o OLHO - Gestão Rural. Valida proteção anti-BOLA/IDOR (primário e secundário), políticas RLS no Supabase, bloqueio anti-XXE em XMLs fiscais, Webhooks HMAC em tempo constante e criptografia AES-256-GCM.
---

# Security Core — Protocolo Contínuo de Blindagem (`OLHO`)

Ative esta skill ao criar ou modificar qualquer endpoint em `apps/api`, migration SQL em `supabase/migrations/`, parser em `packages/fiscal-engine` ou cliente de sincronização em `packages/api-client`.

## Regras Obrigatórias de Verificação
1. **Isolamento Multi-Tenant e Multi-Fazenda (Anti-BOLA / Anti-IDOR):**
   - Toda leitura exige `assertCanReadProperty(member, tenantId, propriedadeId)`.
   - Toda mutação exige `assertCanWriteProperty(member, tenantId, propriedadeId)` (bloqueia `contador` com `403 FORBIDDEN_ROLE`).
   - Operações destrutivas (ex.: `limpar-demonstracao`) exigem `assertIsTenantOwner` + trava explícita de estado (`modelo_demonstracao === true`).
   - Validar todas as FKs secundárias enviadas pelo cliente (`contaCaixaId`, `contaDestinoSuprimentoId`, `centroOperacionalId`, `parceiroId`) contra o mesmo `tenantId` e `propriedadeId`.
2. **Segurança de Ingestão Fiscal (XML & E-mail):**
   - Nunca fazer parse de XML sem antes executar `assertSafeFiscalXml` (rejeita `<!DOCTYPE`, `<!ENTITY` e arquivos `> 2 MB`).
   - Todo Webhook externo deve ser verificado com `crypto.timingSafeEqual` (`verifyInboundWebhookAuth`).
3. **Zero Vazamento & Testes de Invasão:**
   - Adicionar casos de teste Red-Team em `apps/api/src/security-and-domain.test.ts` simulando um `tok-invasor` tentando acessar recursos da `tok-vitima`.
