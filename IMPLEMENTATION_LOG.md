# OLHO — Implementation Log

## Fase 3 — revisão profunda de RLS

**Revisado:** quatro migrations da Fase 2, 15 tabelas, 37 policies originais, funções SECURITY DEFINER/invoker, grants, bootstrap, RBAC, soft delete e ausência de views.

**Criado:** `supabase/migrations/202603210005_phase3_rls_hardening.sql`, `supabase/tests/phase3_rls.sql`, `scripts/run-phase3-rls.ps1` e `scripts/validate-phase3.mjs`. Migrations anteriores não foram reescritas.

**Correções:** profile privado; soft-deleted invisível; PK, FK de tenant, creator e membership identity imutáveis; último owner protegido; FORCE RLS nas 15 tabelas; hard delete revogado nas entidades recuperáveis; EXECUTE mínimo para helpers e bootstrap.

**Testes:** suíte pgTAP transacional com 59 assertions, dois tenants e owner/manager/viewer no mesmo tenant; claims JWT e roles `authenticated`/`anon`; positivos e negativos de SELECT/INSERT/UPDATE/DELETE, mudança de farm/org/PK/FK, profile, suspensão, atribuição de role, soft delete, bootstrap e escalada. Privilégio admin somente no arrange/rollback.

**Resultados reais:** `validate-phase2.mjs` passou com 5 migrations/15 tabelas; `validate-phase3.mjs` passou com 15 FORCE-RLS e 59 assertions. Docker engine respondeu 29.6.2. Supabase CLI e `psql` não foram encontrados. O runner registrou bloqueio objetivo antes de alterar banco. Nenhuma tentativa administrativa remota foi feita com a publishable key.

**Status:** parcialmente bloqueada. A revisão/correção estática e a suíte estão prontas, porém nenhuma assertion pgTAP foi executada em PostgreSQL. Não chamar RLS/Fase 3 de concluída até instalar Supabase CLI e obter reset + 59/59 + lint pelo runner.

---

## Fase 2 — Banco de Dados Supabase/PostgreSQL

**Criados:** quatro migrations em `supabase/migrations/`, `supabase/README.md`, `scripts/validate-phase2.mjs` e `config.js` local ignorado pelo Git.

**Modelo:** profiles, organizations, farms, farm_members, RBAC normalizado, contrapartes unificadas, lançamentos financeiros unificados despesa/receita com itens, categorias e itens customizados, animais e documentos. Soft delete foi limitado a entidades de domínio recuperáveis. Módulos sem UI/regras suficientes foram explicitamente adiados.

**Segurança:** RLS nas 15 tabelas públicas; deny-by-default; grants mínimos; `anon` sem tabelas; policies por sessão, membership ativa e permissão; RBAC protegido; triggers de coerência; funções definer com `search_path` fixo; bootstrap controlado no signup e pós-auth. CSP restringida ao host exato Supabase.

**Integração:** a SPA chama bootstrap pós-auth e preserva login/módulos. CRUDs de domínio continuam no `localStorage`, sem alegação de sincronização ou migração completa. `config.js` contém apenas URL e publishable key públicas; `config.example.js` permanece sem valores reais.

**Validação:** Supabase CLI e `psql` não estavam instalados; não houve aplicação remota. Foi executada validação estática de tabelas/RLS/policies, grants, funções definer, configuração e sintaxe JavaScript. Consulte `supabase/README.md` para validação local adicional e rollback operacional.

---

## Fase 1 — Autenticação Supabase

**Arquivos alterados:** `index.html`, `_headers`, `README.md`, `ARCHITECTURE.md`, `SECURITY_AUDIT.md`, `IMPLEMENTATION_LOG.md`.

**Arquivos criados:** `config.example.js` e `.gitignore`. `config.js` não foi criado porque não há credenciais e está ignorado.

**Implementação:** cliente Supabase Auth público; cadastro por e-mail com metadata (`nome`, `cpf_cnpj`, `fazenda`); login, logout, restauração/observação de sessão; recuperação e alteração de senha; UI de recuperação; loading/duplo envio; erros genéricos; fail-closed; limpeza das chaves legadas; perfil por `updateUser`; CPF/CNPJ readonly e preservado como chave dos dados locais; redirects derivados de origin/path.

**CSP:** `connect-src` passou a permitir `https://*.supabase.co`; não foram adicionados outros domínios. A restrição ao project ref exato depende da configuração manual.

**Verificações locais:** JavaScript inline extraído e aceito por `node --check`; busca confirmou que `olho_usuarios`/`olho_sessao` aparecem somente na rotina de remoção; não restou comparação manual de senha. Formulários e IDs de autenticação foram revisados. Não houve teste de rede, cadastro, e-mail ou refresh real por ausência de credenciais Supabase.

**Configuração restante:** copiar `config.example.js` para `config.js`, preencher URL/chave pública, autorizar Site URL e Redirect URLs indicadas no README, habilitar e-mail/senha e validar o fluxo em navegador/hospedagem. Dados de domínio continuam locais e fora do escopo de autorização remota desta fase.

**Status:** Fase 1 implementada no código; integração real aguarda somente configuração pública do projeto e testes de rede pelo operador.

---

## Fase 0 — Auditoria

**Objetivo:** inventariar e documentar a implementação existente, riscos e direção incremental, sem refatorar nem alterar o comportamento do produto.

## Arquivos lidos

- `index.html`
- `_headers`
- `netlify.toml`
- `robots.txt`
- `.postman/resources.yaml`
- `postman/globals/workspace.globals.yaml`
- Estrutura dos diretórios `postman/` e `.postman/`

Não havia coleções, environments, specs, mocks, flows ou documents com conteúdo no diretório `postman/`; globals estão vazios.

## Arquivos criados

- `ARCHITECTURE.md` — arquitetura, telas, estado, dados, integrações, métricas, limitações e evolução incremental.
- `SECURITY_AUDIT.md` — achados priorizados com evidência, impacto e recomendação.
- `IMPLEMENTATION_LOG.md` — registro desta fase.

Nenhum arquivo preexistente foi editado.

## Inventário e baseline

Antes da criação dos documentos, havia 6 arquivos relevantes:

| Arquivo | Bytes | Linhas | SHA-256 |
|---|---:|---:|---|
| `.postman/resources.yaml` | 344 | 10 | `2967c3eabd81a4aa26a9dc50315975323be5b96cfff3df6259cb4834a066dee5` |
| `_headers` | 872 | 11 | `ef3887f5e3d9414ac11d1307abe6a66d5071ce8d6532b05c81a41d29ff28dda7` |
| `index.html` | 146.779 | 2.685 | `28e427bc73288a61e881b5a643caebbc3ebcb0c852b7c5717828be7fadcf377c` |
| `netlify.toml` | 545 | 24 | `8aea1da361d455b9b2a86dfd5247e25c7014302509ab9be5ea1f121a9669428c` |
| `postman/globals/workspace.globals.yaml` | 25 | 3 | `076fce60d017960ae9e3f59416783c958d152801cab4352d18b7498c3c81bb05` |
| `robots.txt` | 86 | 5 | `02f314258836c66426ab330f16889859e3cce36b90b3315f417edf0c219ba607` |

## Comandos/verificações realizados

Foram usados scripts locais somente de leitura para:

- listar arquivos recursivamente;
- obter bytes, linhas e SHA-256;
- contar funções, arrows, `innerHTML`, `textContent`, handlers/estilos inline, listeners, `localStorage`, `fetch`, APIs de arquivo e sinks perigosos;
- localizar funções, integrações, media queries, chaves de storage e trechos relevantes;
- conferir a estrutura e o conteúdo dos arquivos de configuração.

Métricas confirmadas para `index.html`:

- 67 declarações de função;
- 2 arrows atribuídas a variável;
- 34 atribuições a `innerHTML` (7 com template literal direto);
- 57 atribuições a `textContent`;
- 78 atributos de evento inline;
- 109 atributos de estilo inline;
- 11 `addEventListener`;
- 24 referências a `localStorage`;
- 2 `fetch`;
- 2 inputs de senha e 1 de arquivo;
- 2 referências de parse XML (`DOMParser`/`parseFromString`);
- nenhum `eval`, `new Function`, `document.write` ou `outerHTML`.

Tentou-se `node --check index.html`, mas Node recusou a extensão `.html` (`ERR_UNKNOWN_FILE_EXTENSION`). Isso **não** foi registrado como teste de sintaxe bem-sucedido. Não foi extraído/executado o JavaScript para evitar criar artefatos ou inferir uma validação não realizada.

## Decisões

- Não alterar HTML, CSS, JavaScript, headers, hospedagem ou dados.
- Tratar login/cadastro como simulação local, não autenticação segura.
- Classificar XSS com base em fluxos concretos de dados controláveis até `innerHTML`, não apenas na contagem do sink.
- Registrar que PDF não é processado e XML é processado apenas no cliente.
- Distinguir controles de indexação (`robots.txt`) de controle de acesso.
- Propor evolução incremental e compatível, sem iniciar a Fase 1.

## Achados principais

- SPA monolítica de arquivo único, estática e sem backend/build/testes.
- Credenciais, sessão e dados sensíveis em texto claro no `localStorage`.
- Ausência de autorização real e isolamento multiusuário.
- Superfície relevante de XSS por `innerHTML` com dados de formulários, XML e storage.
- CSP ampla e bons cabeçalhos básicos, mas enfraquecida por `'unsafe-inline'`.
- Upload sem limite/MIME robusto; PDF é apenas selecionado.
- Chart.js externo sem SRI; duas integrações Open-Meteo sem robustez HTTP.
- Bugs/incompletudes: edição destrutiva de documento, telefone não persistido, tabs de rebanho sem função específica, ano de gráfico não filtrado, mapa placeholder e dependência de `event` global.
- Responsividade principal em 900 px, com possíveis gaps em grids/tabelas e acessibilidade.

Detalhes e evidências estão em `ARCHITECTURE.md` e `SECURITY_AUDIT.md`.

## Limitações

- Nenhum browser foi aberto.
- Nenhuma viewport, interação, acessibilidade dinâmica ou compatibilidade foi testada.
- Nenhum endpoint externo foi chamado.
- Nenhum deploy/URL publicado foi inspecionado; presença de `_headers` não prova que o servidor os entrega.
- Nenhum build foi executado, pois `netlify.toml` declara site estático sem etapa de build.
- Não há suíte de testes no repositório.
- Contagens são lexicais; podem incluir ocorrências em strings/comentários quando indicado, embora os achados críticos tenham sido conferidos no código.
- A análise não substitui pentest, threat modeling com stakeholders ou revisão jurídica/LGPD.

## Pendências sugeridas para a próxima fase

Sem executá-las nesta fase:

1. Definir nível de produto: protótipo local versus sistema multiusuário real.
2. Criar testes de caracterização e casos de XSS.
3. Corrigir sinks HTML antes de ampliar funcionalidades.
4. Desenhar backend, identidade, autorização e modelo de dados versionado.
5. Definir privacidade, retenção, exportação e exclusão.
6. Planejar retirada de handlers/estilos inline e endurecimento da CSP.
7. Especificar processamento seguro e limites de XML/PDF.
8. Corrigir fluxos incompletos/bugs preservando compatibilidade.
9. Validar responsividade e acessibilidade em navegador.
10. Validar cabeçalhos no ambiente realmente publicado.

## Critério de encerramento da Fase 0

A fase se encerra quando os três documentos existem na raiz, estão consistentes entre si, passam por verificação estrutural e o SHA-256 dos arquivos preexistentes permanece igual ao baseline.

## Verificação final

- Os três documentos existem na raiz.
- Estrutura Markdown conferida: headings presentes, cercas de código balanceadas e nenhum caractere NUL.
- Seções obrigatórias localizadas nos três documentos.
- SHA-256 dos seis arquivos preexistentes recomputado após a documentação e igual ao baseline acima; portanto, nenhuma funcionalidade/configuração existente foi modificada.
- Não foram executados navegador, build, testes inexistentes, deploy ou chamadas externas.

**Status:** Fase 0 concluída; nenhuma atividade da fase seguinte foi iniciada.