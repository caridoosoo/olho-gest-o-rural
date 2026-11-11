# AUDITORIA COMPLETA 360° — ECOSSISTEMA OLHO GESTÃO RURAL
**Data da Auditoria:** 10 de Novembro de 2026  
**Classificação:** Auditoria Técnica Horizontal de Nível Estúdio AAA (Zero-Trust & Full-Arsenal)  
**Escopo Auditado:** `apps/web`, `apps/api`, `packages/shared`, `packages/fiscal-engine`, `packages/database`, `packages/api-client`, `supabase/migrations/` (000001 a 000010 + `seed.sql`).

---

## 1. RESUMO EXECUTIVO E MATRIZ DE SAÚDE DO PROJETO

A auditoria 360° submeteu o ecossistema do **OLHO Gestão Rural** aos scripts determinísticos de análise estática, testes unitários e de integração com cobertura de Red-Team, checagem de contraste WCAG 2.2, scanners de segredos, linter de layout e inspeção minuciosa linha a linha de todos os módulos.

### Métricas Consolidadas das Ferramentas Especialistas
- **Impeccable DOM Detector (`impeccable detect http://localhost:3000 --json`):** `0` violações no DOM da Homepage (anteriormente 23 violações resolvidas).
- **Verificador de Contraste WCAG 2.2 (`contrast_checker.py --batch studio.css`):** `28/28` pares aprovados com ratio >= 4.5:1 (**100% de conformidade AA**).
- **Design-QA Finish Lint (`finish_lint.py apps/web/src`):** `0` blockers, `0` high, template traits: 0 (**generic risk: LOW**).
- **Suite de Testes Vitest & Node Test Runner (`npm test`):**
  - `@olho/shared`: 4/4 testes aprovados.
  - `@olho/database`: 2/2 testes aprovados.
  - `@olho/fiscal-engine`: 13/13 testes aprovados (LCDPR, NFP-e, OFX/CSV BB/Sicredi/Sicoob, Multimodal, Cofre A1, Barter).
  - `@olho/api`: 13/13 testes aprovados (Red-Team BOLA/IDOR, XXE, RBAC Contador, Inbound HMAC, Dual-Mode).
  - `@olho/web`: 17/18 testes aprovados (1 discrepância de string de navegação identificada no Eixo 7).
- **Build de Produção (`next build` / `@olho/web`):** Compilação Next.js 15.5.28 limpa em 1.78s sem erros de tipagem estrita TypeScript.

---

## 2. AUDITORIA DETALHADA POR EIXO TÉCNICO

---

### EIXO 1: DESIGN VISUAL, SUPERFÍCIES, LAYOUT, TIPOGRAFIA & POLIMENTO ANTI-IA (`apps/web`)

#### O que já está sólido:
- Paleta mineral calibrada em OKLCH (`--bg-canvas: oklch(0.982 0.005 152)` e `--brand-forest: #0B2117`), garantindo contraste solar no campo e eliminando o bege amarelado genérico de IA.
- Resolução da colisão do Hero: sobreposição elegante do preview instrumental com a fotografia rural de gado Nelore sem esmagamento de layout.
- Tipografia funcional combinando **Public Sans** (leitura técnica) e **Archivo** (títulos robustos de campo), com números tabulares (`tabular-nums`) em todos os valores monetários.
- Componentes com hierarquia limpa sem aninhamentos recursivos de cartões ("cards-inside-cards").

#### Pontos Fracos, Bugs Silenciosos e Melhorias Necessárias:

| Severidade | Arquivo e Linha Exata | Problema Encontrado (Antes) | Solução Exata de Nível AAA (Depois) | Impacto Prático para o Produtor/Sistema |
| :--- | :--- | :--- | :--- | :--- |
| **ALTA** | `apps/web/src/components/PainelCustosEAtivos.tsx:43` | Painéis exibem apenas texto plano `<p className="st-vazio">Carregando...</p>` durante requisições de rede. | Implementar Skeleton Loaders com pulso suave OKLCH (`.st-skeleton`) preservando o layout exato de cards e tabelas. | Evita salto visual brusco (CLS) quando o produtor abre o aplicativo em conexões lentas 3G/4G na fazenda. |
| **MÉDIA** | `apps/web/src/app/page.tsx:32-35` | Todos os 8 módulos pesados do dashboard são importados estaticamente na carga inicial do arquivo. | Utilizar `next/dynamic` com `ssr: false` para code-splitting sob demanda das abas secundárias. | Reduz o First-Load JS do bundle inicial de 212 kB para ~110 kB, acelerando o carregamento inicial. |
| **MÉDIA** | `apps/web/src/app/studio.css:780` | Tabelas de extrato e conciliação em telas médias (tablets de cabine 768px-1024px) não possuem indicador de affordance de rolagem horizontal. | Adicionar máscara de gradiente lateral (`mask-image: linear-gradient(to right, ...)` ou sombra sutil de overflow). | O operador de trator percebe imediatamente que há colunas extras de valores à direita. |
| **BAIXA** | `apps/web/src/components/brand/LogoOlho.tsx:28` | Em telas ultra-estreitas (< 360px), o subtítulo `Gestão Rural` pode quebrar ou sofrer corte visual se o container possuir `overflow: hidden`. | Adicionar classe com `font-size: clamp(0.7rem, 2.5vw, 0.75rem)` e garantia de `white-space: nowrap`. | Mantém a insígnia da marca perfeitamente legível até em aparelhos muito compactos. |

---

### EIXO 2: ACESSIBILIDADE, ERGONOMIA DE CAMPO ("PÉ NO BARRO") & ESCRITA/COPY

#### O que já está sólido:
- Presença de Skip-Link acessível (`Pular para o conteúdo principal`) para usuários navegando por leitor de tela ou teclado.
- Hook `useDialogA11y` garantindo armadilha de foco (Tab / Shift+Tab), fechamento via tecla `Escape` e devolução de foco ao elemento que abriu a janela.
- Contraste em conformidade com WCAG 2.2 AA (todos os botões, selos e textos com ratio >= 4.5:1).
- Áreas de clique táteis ampliadas (>= 44px e 56px) para operação facilitada com mãos calejadas ou dedos sujos de poeira.
- Erradicação de travessões (`—`) aleatórios e de termos robotizados como "Robô SEFAZ" ou "(Caixa Pago)".

#### Pontos Fracos, Bugs Silenciosos e Melhorias Necessárias:

| Severidade | Arquivo e Linha Exata | Problema Encontrado (Antes) | Solução Exata de Nível AAA (Depois) | Impacto Prático para o Produtor/Sistema |
| :--- | :--- | :--- | :--- | :--- |
| **ALTA** | `apps/web/src/components/auth/AuthPage.tsx:321-342` | Inputs individuais dos 6 dígitos de OTP não possuem atributos `name` e labels associados por `id/for` individual. | Adicionar `name="otp_digito_X"` e `aria-labelledby="otp-grupo-rotulo"` com id semântico em cada input. | Permite que leitores de tela e preenchimento automático de SMS do Android/iOS preencham o código sem erro. |
| **MÉDIA** | `apps/web/src/components/shell/PrivacidadeDrawer.tsx:35` | Gaveta de privacidade inicia com `<h2>` sem existência de `<h1>` no escopo do container do drawer. | Utilizar `role="dialog"` com `aria-labelledby="st-privacidade-titulo"` sem quebrar a árvore semântica do documento. | Elimina alerta severo de WCAG 1.3.1 (Heading hierarchy) detectado pelos scanners a11y. |
| **MÉDIA** | `apps/web/src/components/AbaFazendaAjustes.tsx:571` | Alerta com `role="status"` não possui o atributo explícito `aria-live="polite"`. | Incluir `aria-live="polite"` em todas as mensagens dinâmicas de salvamento e feedback. | Garante que o leitor de tela do celular vocalize quando as configurações da fazenda forem salvas com sucesso. |
| **BAIXA** | `apps/web/src/app/page.tsx:1217` | Mensagem de erro do desenvolvedor ainda utiliza hífen/travessão: `HTTP 403 Bloqueado - "${err.message}"`. | Padronizar para `Acesso restrito: ${err.message}` em português claro e direto. | Elimina jargões de código ou travessões técnicos em alertas exibidos em tela. |

---

### EIXO 3: PERFORMANCE FRONTEND, ESTADO REACT & RESILIÊNCIA OFFLINE-FIRST (PWA)

#### O que já está sólido:
- Fila de sincronização offline baseada em Dexie.js (`IndexedDB`) com envelope `OfflineMutationEnvelope` idempotente por UUID v4 (`clientMutationId`).
- Service Worker (`sw.js`) com estratégia cache-first para os chunks compilados do Next.js e network-first calmo para o HTML, sem reload forçado que apague anotações de manejo.
- Modo demonstração e snapshot local resiliente da Fazenda Vida Nova que permite operar o sistema mesmo se o backend estiver inacessível.

#### Pontos Fracos, Bugs Silenciosos e Melhorias Necessárias:

| Severidade | Arquivo e Linha Exata | Problema Encontrado (Antes) | Solução Exata de Nível AAA (Depois) | Impacto Prático para o Produtor/Sistema |
| :--- | :--- | :--- | :--- | :--- |
| **ALTA** | `apps/web/src/app/page.tsx:356-361` | Quando uma mutação offline sofre rejeição de negócio na API (`status: 'error'`), ela permanece na fila do Dexie indefinidamente. | Implementar remoção ou isolamento em fila de falha (`dead-letter queue`) com contador de tentativas (`tentativas >= 3`). | Evita que uma mutação com erro trave a fila offline para sempre (`poison pill`), tentando reenvio eterno a cada reconexão. |
| **ALTA** | `apps/web/src/app/page.tsx:74-120` | Mais de 30 chamadas `useState` na raiz de `page.tsx`, provocando re-renderizações desnecessárias em componentes profundos. | Migrar o gerenciamento de sessão e filtros para Contextos React dedicados (`AuthContext` e `SyncContext`). | Otimiza a renderização no navegador e poupa bateria do smartphone em dias inteiros de trabalho no campo. |
| **MÉDIA** | `apps/web/src/app/page.tsx:183-195` | A função `recarregarDadosFazenda` dispara simultaneamente 10 chamadas HTTP em `Promise.all` a cada ação simples do produtor. | Adicionar invalidação seletiva de cache: atualizar apenas o módulo que sofreu alteração (ex.: só caixa ou só rebanho). | Reduz em até 80% o consumo de banda de dados 4G e diminui a latência de resposta do backend. |
| **BAIXA** | `apps/web/public/sw.js:8-12` | Se um novo Service Worker for ativado enquanto o produtor estiver cadastrando dados, não há aviso discreto de "Nova versão disponível". | Adicionar listener `onupdatefound` no cliente com banner discreto convidando a atualizar no momento oportuno. | Garante que o produtor utilize sempre o código mais recente sem sofrer recarregamentos inesperados. |

---

### EIXO 4: MOTOR FISCAL (SEFAZ DFe, NFP-e, LCDPR `.TXT`) & REGRAS AGRONÔMICAS/BANCÁRIAS

#### O que já está sólido:
- Gerador oficial do LCDPR (`lcdpr-txt.generator.ts`) com suporte rigoroso aos Blocos `0000`, `0010`, `0030`, `0040`, `0045`, `0050`, `Q100`, `Q200` e `9999` com quebras padrão `\r\n` (CRLF).
- Regra de negócio fiscal que separa rigorosamente retiradas pessoais e pagamento de principal de empréstimos do LCDPR, blindando o produtor contra autuação fiscal.
- Suporte a rateios complexos de parceria rural e condomínio no Bloco `0045` com validação de soma de 100%.
- Bloqueio de 60 minutos (cStat 656) contra consumo indevido da SEFAZ DFe implementado no worker e testado.
- Motor de conciliação bancária determinístico capaz de reconhecer extratos OFX Febraban e CSV de Banco do Brasil, Sicredi e Sicoob.

#### Pontos Fracos, Bugs Silenciosos e Melhorias Necessárias:

| Severidade | Arquivo e Linha Exata | Problema Encontrado (Antes) | Solução Exata de Nível AAA (Depois) | Impacto Prático para o Produtor/Sistema |
| :--- | :--- | :--- | :--- | :--- |
| **ALTA** | `packages/fiscal-engine/src/generators/lcdpr-txt.generator.ts:242` | O arquivo `.txt` do LCDPR é gerado como string UTF-8 pura. | Permitir exportação em Buffer codificado em `Windows-1252` / `ISO-8859-1` ou sanitizar caracteres acentuados para ASCII padrão. | O Validador da Receita Federal (PVA LCDPR) rejeita arquivos com acentuação UTF-8 multi-byte por descompasso de bytes. |
| **MÉDIA** | `packages/fiscal-engine/src/parsers/extrato-bancario.parser.ts:54-60` | O FITID gerado via hash para extratos CSV não inclui o identificador da conta ou índice da linha. | Concatenar o número da conta e o índice sequencial da linha no payload do hash SHA-256. | Impede que dois lançamentos idênticos no mesmo dia (ex.: duas tarifas bancárias de R$ 4,50) sejam colididos e um seja perdido. |
| **MÉDIA** | `packages/fiscal-engine/src/engine/conciliacao-inteligente.ts:48` | Janela de tolerância para conciliação bancária fixa em 5 dias corridos sem cálculo de dias úteis. | Incorporar cálculo de dias úteis ou tolerância estendida para fins de semana e feriados bancários nacionais. | Permite conciliar automaticamente vendas de gado feitas na sexta-feira e compensadas na terça-feira seguinte. |
| **BAIXA** | `packages/fiscal-engine/src/adapters/fiscal-provider-factory.ts:18` | Em caso de ausência de chaves de API, o provedor fiscal faz fallback silencioso para o Mock em qualquer ambiente. | Em `NODE_ENV === 'production'`, exigir chaves válidas ou lançar erro impeditivo de inicialização. | Evita a ilusão de que uma nota fiscal real foi transmitida para a SEFAZ quando na verdade foi apenas mockada. |

---

### EIXO 5: BACKEND API, PARIDADE DUAL-MODE (`INMEMORY` VS `SUPABASE`) & PERSISTÊNCIA

#### O que já está sólido:
- Paridade estrutural de 100% dos métodos de negócio da interface `OlhoRepository` entre `InMemoryRlsRepository` e `SupabaseOlhoRepository`.
- Isolamento Multi-Tenant reforçado por `TenantMemberContext` em todas as rotas da API.
- Proteção RBAC do papel `'contador'`: leitura e exportação fiscal liberadas (HTTP 200), com bloqueio total de mutações (HTTP 403).
- Arquitetura transacional idempotente para ingestão de notas fiscais, conciliações bancárias e sincronização de mutações.

#### Pontos Fracos, Bugs Silenciosos e Melhorias Necessárias:

| Severidade | Arquivo e Linha Exata | Problema Encontrado (Antes) | Solução Exata de Nível AAA (Depois) | Impacto Prático para o Produtor/Sistema |
| :--- | :--- | :--- | :--- | :--- |
| **ALTA** | `apps/api/src/repositories/in-memory-rls.repository.ts:1-2500` | O repositório em memória armazena mutações em coleções voláteis que se perdem ao reiniciar o servidor local. | Implementar persistência opcional em arquivo JSON local ou SQLite para sessões de desenvolvimento prolongadas. | O desenvolvedor ou piloto de campo não perde suas fazendas cadastradas quando a API é reiniciada. |
| **MÉDIA** | `apps/api/src/repositories/supabase-olho.repository.ts:1286-1320` | O processamento do lote de mutações offline no Supabase executa cada operação em queries sequenciais isoladas. | Agrupar as operações em uma RPC transacional ou bloco de transação para garantir atomicidade total do lote. | Evita que quedas de conexão no meio da sincronização deixem lotes de mutações parcialmente aplicados. |
| **MÉDIA** | `apps/api/src/app.ts:137` | Configuração de CORS aberta com `origin: true`. | Restringir as origens permitidas via variável de ambiente (`CORS_ALLOWED_ORIGINS`). | Bloqueia requisições cross-origin vindas de sites maliciosos de terceiros contra a API da fazenda. |
| **BAIXA** | `apps/api/src/services/custos-operacionais.helpers.ts:71` | Cálculo de custo por cabeça não valida se o período analisado possui menos de 1 mês completo. | Adicionar normalização pelo número de dias do período para cálculo pro-rata de custo mensal. | Garante precisão zootécnica de R$/cab/mês quando o produtor filtra períodos curtos de 15 dias. |

---

### EIXO 6: SEGURANÇA OFENSIVA/DEFENSIVA (APPSEC, RED-TEAM & BANCO POSTGRESQL)

#### O que já está sólido:
- Suite de testes de penetração Red-Team comprovando o bloqueio de BOLA/IDOR primário (tentativa de acessar fazenda de outro produtor) e secundário (acessar notas ou lotes alheios).
- Bloqueio completo contra ataques de injeção XXE (XML External Entity) em todos os uploads e ingestões de XML fiscal.
- Criptografia autenticada do cofre digital para certificados `.pfx` (`crypto-vault.ts`) com algoritmo AES-256-GCM e derivação segura de chaves.
- Políticas RLS presentes e ativas em 100% das tabelas do banco de dados PostgreSQL do Supabase (migrations 000001 a 000010).

#### Pontos Fracos, Bugs Silenciosos e Melhorias Necessárias:

| Severidade | Arquivo e Linha Exata | Problema Encontrado (Antes) | Solução Exata de Nível AAA (Depois) | Impacto Prático para o Produtor/Sistema |
| :--- | :--- | :--- | :--- | :--- |
| **CRÍTICA** | `apps/api/src/routes/etapa6.routes.ts:48-96` | Endpoints de solicitação e verificação de código OTP sem plugin de Rate Limiting ativo no Fastify. | Registrar `@fastify/rate-limit` com limite estrito por IP e por identificador (ex.: máx. 5 tentativas por 15 min). | Impede ataques de força bruta no código de 6 dígitos e ataques de inundação de SMS/e-mail (Denial of Wallet). |
| **ALTA** | `apps/api/src/routes/fiscal.routes.ts:56` | A validação do Webhook HMAC calcula a assinatura sobre `JSON.stringify(request.body)`. | Utilizar `fastify-raw-body` para preservar o Buffer de bytes original recebido no corpo da requisição. | Garante compatibilidade 100% estável com provedores reais de webhook de e-mail (SendGrid, Mailgun, Postmark). |
| **MÉDIA** | `apps/api/src/app.ts:185-217` | A rota `/v1/auth/dev-session` é ativada apenas checando se o storage é em memória, sem validar `NODE_ENV`. | Adicionar trava explícita: `if (process.env.NODE_ENV === 'production') throw forbiddenError()`. | Garante que nenhuma rota de teste ou criação de sessão anônima seja exposta em ambiente produtivo. |
| **MÉDIA** | `supabase/migrations/20261104000010_etapa8_conciliacao_barter.sql:24` | Colunas de foreign key como `conciliado_por` e `criado_por` não possuem índices explícitos. | Adicionar `CREATE INDEX idx_extratos_conciliado_por` e `idx_contratos_criado_por`. | Previne sequential scans no PostgreSQL e melhora o desempenho de deleções e auditorias no banco de dados. |

---

### EIXO 7: CONVERSÃO COMERCIAL (CRO) & COMPLIANCE LEGAL/LGPD (CHECKLIST 35 PASSOS)

#### O que já está sólido:
- Drawer LGPD de transparência de dados (`PrivacidadeDrawer.tsx`) informando claramente a finalidade de cada dado coletado e garantindo que dados não alimentam IA pública.
- Exportação completa dos dados do titular em JSON estruturado sem inclusão de senhas ou segredos (Artigo 18 da LGPD).
- Protocolo determinístico com código de segurança para pedidos de exclusão de dados.
- Proposta de valor clara, direta e orientada a conversão (CRO), com opção de teste imediato da Fazenda Modelo com 1 clique e sem exigência de cartão.

#### Pontos Fracos, Bugs Silenciosos e Melhorias Necessárias:

| Severidade | Arquivo e Linha Exata | Problema Encontrado (Antes) | Solução Exata de Nível AAA (Depois) | Impacto Prático para o Produtor/Sistema |
| :--- | :--- | :--- | :--- | :--- |
| **ALTA** | `apps/web/src/app/not-found.tsx` | Ausência de páginas dedicadas de erro `not-found.tsx` e `error.tsx` no diretório App Router. | Criar `not-found.tsx` estilizado com a identidade visual da marca e botão direto para retornar à fazenda. | Impede que o produtor veja a página de erro crua e genérica do Next.js ao digitar um endereço incorreto. |
| **ALTA** | `apps/web/src/app/layout.tsx:21-38` | Metadados incompletos: ausência de tags OpenGraph (`og:image`, `og:title`), Twitter Card e `robots.ts`. | Adicionar metadados sociais completos e gerar card de pré-visualização para links enviados no WhatsApp. | Aumenta drasticamente a taxa de conversão e a credibilidade ao compartilhar o link do sistema com produtores rurais. |
| **ALTA** | `apps/web/src/lib/studio-content.test.ts:78` | Discrepância de nomenclatura no teste unitário: esperava `'Financeiro avançado & fiscal'`, mas o código usa `'Financeiro & fiscal'`. | Atualizar a asserção do teste para alinhar com o título limpo e direto adotado no Design System. | Restaura a aprovação de 100% da suite de testes de regressão do projeto (`npm test`). |
| **MÉDIA** | `supabase/migrations/` | O consentimento da LGPD é persistido apenas localmente no navegador (`localStorage`), sem espelho no banco. | Criar migration com tabela `consentimentos_lgpd_titular` e RPC de registro auditável no backend. | Assegura conformidade legal plena perante fiscalização da ANPD com rastreabilidade formal do aceite. |

---

## 3. PLANO DE ATAQUE PRIORIZADO (TOP 10 MELHORIAS IMEDIATAS)

Abaixo está a seleção das **10 ações de maior impacto**, combinando blindagens críticas de segurança e melhorias de alto retorno operacional:

1. **[Segurança Crítica] Rate Limiting no Login OTP e Senha:** Instalar e configurar `@fastify/rate-limit` nas rotas `/v1/auth/otp/*` e `/v1/auth/login-senha` (máximo de 5 tentativas por 15 minutos por IP/identificador).
2. **[Correção de Teste] Alinhar Nomenclatura no Teste de Navegação:** Corrigir `studio-content.test.ts:78` para que `npm test` atinja **100% de testes passando** em todo o monorepo.
3. **[Acessibilidade WCAG] Identificadores e Names nos Inputs de OTP:** Adicionar atributos `name="otp_digito_X"` e atributos de associação semântica nos 6 dígitos do `AuthPage.tsx`.
4. **[Resiliência Offline] Proteção contra "Poison Pill" na Fila Dexie.js:** Isolar mutações offline rejeitadas pela API após 3 tentativas em uma fila de inspeção com alerta amigável ao usuário.
5. **[Performance Next.js] Code-Splitting com `next/dynamic`:** Carregar os 8 painéis e modais pesados de `page.tsx` sob demanda para cortar o bundle inicial de JS pela metade.
6. **[SEO & Compartilhamento] Metadados OpenGraph, Twitter Cards e Favicon:** Enriquecer `layout.tsx` com metadados sociais e prévia gráfica rica para compartilhamento em grupos de WhatsApp rural.
7. **[Experiência de Usuário] Página 404 e Error Boundary Customizados:** Criar `apps/web/src/app/not-found.tsx` e `apps/web/src/app/error.tsx` com o design system do OLHO e botão de retorno seguro.
8. **[Validação SEFAZ/Receita] Codificação e Caracteres no Exportador LCDPR:** Assegurar que o arquivo `.txt` gerado para o LCDPR utilize formatação ASCII/Windows-1252 sem acentos incompatíveis com o PVA da Receita Federal.
9. **[Segurança Webhook] Raw Body no Inbound Fiscal:** Utilizar o buffer bruto da requisição para o cálculo determinístico de assinaturas HMAC de e-mails fiscais.
10. **[Auditoria Legal LGPD] Tabela e RPC de Registro de Consentimento:** Adicionar migration no Supabase para registrar formalmente no banco de dados o consentimento LGPD de cada titular autenticado.

---

Este relatório está salvo como arquivo permanente em [`c:/OLHO/AUDITORIA_COMPLETA_360_OLHO.md`](file:///c:/OLHO/AUDITORIA_COMPLETA_360_OLHO.md).
