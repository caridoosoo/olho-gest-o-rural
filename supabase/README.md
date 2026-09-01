# Banco de dados OLHO — Fases 2 e 3

## Fase 3 — revisão profunda de RLS

**Status: parcialmente bloqueada.** A revisão estática, a migration corretiva e a suíte reproduzível existem e passaram nas validações estáticas. A integração real não foi executada: Docker 29.6.2 está acessível, porém Supabase CLI e `psql` não estão no `PATH`; há somente chave publishable, inadequada para DDL/administração remota. Portanto, RLS **não é declarado concluído**.

### Ameaças e correções

A revisão das 15 tabelas, 37 policies originais e 7 funções públicas encontrou: profile completo visível a coworker (CPF/CNPJ/telefone); linhas soft-deleted ainda legíveis; possibilidade de trocar PK, `farm_id`, `organization_id`, `created_by` e identidade da membership em updates autorizados; risco de remover/suspender o último owner; ausência de `FORCE ROW LEVEL SECURITY`; e EXECUTE implícito em helpers de trigger. Não existem views nas migrations revisadas; o único RPC cliente é `ensure_my_tenant()`.

A migration `202603210005_phase3_rls_hardening.sql` preserva o histórico e: torna profile visível somente ao próprio usuário; oculta soft-deleted; imobiliza chaves/escopo/creator; protege o último owner; aplica FORCE RLS às 15 tabelas; revoga hard delete de entidades com soft delete; e restringe EXECUTE de helpers/bootstrap. Autorização continua baseada em `auth.uid()`, membership ativa e RBAC normalizado, nunca em metadata editável.

### Matriz de acesso

| Classe | anon | viewer | manager | owner |
|---|---|---|---|---|
| profile | nenhum | próprio R/U | próprio R/U | próprio R/U |
| tenant/farm | nenhum | R | R | R/U |
| membership/RBAC | nenhum | R do farm | R do farm | R/I/U/D conforme `tenant.manage` |
| finanças/animais/documentos | nenhum | R ativo | R/I/U; delete só item financeiro | R/I/U; delete só item financeiro |
| catálogo global | nenhum | R | R | R |
| bootstrap RPC | bloqueado | idempotente autenticado | idempotente autenticado | idempotente autenticado |

`R/I/U/D` = SELECT/INSERT/UPDATE/DELETE. Entidades com `deleted_at` usam soft delete e não concedem DELETE ao cliente.

### Testes e comandos

- Estático: `node scripts/validate-phase3.mjs` — **PASS**: 5 migrations, 15 FORCE-RLS, 59 assertions catalogadas, `search_path` fixo, sem `service_role`/curl.
- Integração local: `powershell -ExecutionPolicy Bypass -File scripts/run-phase3-rls.ps1`.
- O runner executa `supabase db reset`, `supabase/tests/phase3_rls.sql` e `supabase db lint`.
- Suíte pgTAP transacional: dois tenants, owner/manager/viewer, JWT realista via claims e role `authenticated`, anon, SELECT/INSERT/UPDATE/DELETE, movimento de escopo, PK/FK, profile, membership, roles, soft delete e bootstrap. Administração só no arrange; assertions não usam `service_role`.

Critério de conclusão: instalar Supabase CLI, executar o runner contra banco limpo, obter 59/59 e lint sem erro. Até isso ocorrer, a Fase 3 permanece parcialmente bloqueada.

---

## Fase 2

## Escopo e decisões

O schema modela somente o produto atual e controles transversais indispensáveis. `parties` unifica fornecedor e cliente porque a UI usa a mesma contraparte em notas; os flags permitem ambos os papéis sem duplicação. `financial_entries` unifica despesa e receita pelo enum estável `financial_entry_type`; itens ficam em `financial_entry_items`. Categorias base são globais e itens manuais são extensões por fazenda. Animais, documentos e localização/dados cadastrais da fazenda existem.

Foram adiados: tarefas, estoque, equipamentos/manutenção, notificações, fila de sincronização, eventos/saúde/vacinação detalhados, orçamentos e centros de custo. O produto não sustenta ainda regras ou fluxos suficientes; não foram criadas tabelas vazias.

## Diagrama textual

```text
auth.users 1--1 profiles
profiles 1--N farm_members N--1 farms N--1 organizations
farm_members 1--N role_bindings N--1 roles N--N permissions
farms 1--N parties
farms 1--N financial_entries 1--N financial_entry_items
finance_categories 1--N finance_category_items
farms 1--N animals
farms 1--N documents
```

## Migrations e aplicação

Ordem:

1. `202603210001_foundation.sql` — tenant, memberships, RBAC e vocabulário de permissões.
2. `202603210002_domain.sql` — finanças, categorias/itens, animais e documentos.
3. `202603210003_security.sql` — funções, triggers, bootstrap, RLS, policies e grants.
4. `202603210004_seed_categories.sql` — categorias e itens observados na UI.

Com Supabase CLI configurada, use `supabase db reset` localmente e depois `supabase db push` somente após revisão e vínculo explícito ao projeto. Alternativamente, execute os arquivos em ordem no SQL Editor. Este trabalho não aplicou nada remotamente.

Migrations são transacionais e destinadas a execução única pelo histórico do Supabase. Seeds usam conflitos determinísticos. Não edite migrations já aplicadas: crie uma nova migration corretiva.

## Auth e bootstrap

O trigger `handle_new_user` cria profile, organização, fazenda, membership ativa e vínculo `owner`. Para contas preexistentes, `ensure_my_tenant` repete o bootstrap de forma controlada, sob lock transacional por usuário. Metadata (`nome`, `cpf_cnpj`, `fazenda`, `telefone`) é usada apenas como dado inicial; autorização depende de `auth.uid()`, `farm_members` e RBAC. As funções são `security definer`, têm `search_path` fixo, validam autenticação/role e expõem somente o RPC indispensável a `authenticated`.

Configure em **Authentication > URL Configuration** a Site URL e Redirect URLs exatas usadas pela SPA. E-mail/senha deve estar habilitado. O navegador usa apenas a publishable key.

## RLS e privilégios

Todas as tabelas públicas têm RLS. `anon` não recebe acesso a tabelas. `authenticated` recebe apenas operações necessárias, sempre filtradas por policies. RBAC não possui escrita ampla: roles/permissões são somente leitura; vínculos exigem `tenant.manage`. Helpers `security definer` evitam policies recursivas e têm `search_path` fixo.

Não use `service_role` no navegador. Não autorize por `raw_user_meta_data`/`user_metadata`.

## Fronteira de integração

A SPA agora valida após login que profile e membership bootstrap existem e obtém a fazenda ativa. Os CRUDs atuais continuam no `localStorage` por compatibilidade: ainda não há migração/importação completa nem sincronização. Portanto, as tabelas de domínio estão prontas e protegidas, mas não são a fonte de verdade da UI nesta fase.

## Rollback e operação

Em ambiente local descartável, prefira `supabase db reset`. Em ambiente compartilhado, não apague migrations do histórico: produza migration reversa, exporte/retém dados antes de `drop`, e reverta na ordem inversa (policies/triggers, domínio, fundação). Remover o trigger de Auth antes das tabelas de bootstrap. Soft delete é usado onde exclusão acidental impactaria finanças, contrapartes, categorias customizadas, animais e documentos; memberships/RBAC usam status ou remoção explícita.

## Validação

Execute `node scripts/validate-phase2.mjs`. Se Supabase CLI/PostgreSQL estiverem disponíveis, complemente com `supabase db reset`, testes de policies usando usuários distintos e `supabase db lint`. Casos mínimos: anon sem acesso; membro só vê sua fazenda; viewer não escreve; manager escreve domínio mas não RBAC; owner gerencia vínculos; membership suspensa perde acesso.
