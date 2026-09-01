# OLHO — Auditoria de Segurança (Fase 3)

## Revisão profunda de RLS — resultado

Escopo: 15 tabelas públicas, 37 policies originais, 7 funções públicas/trigger/RPC e ausência confirmada de views nas quatro migrations da Fase 2. Threat model cobriu IDOR entre tenants/farms, alteração de escopo, RBAC/membership, profile, soft delete, bootstrap, anon e SECURITY DEFINER.

| Achado | Risco | Correção em `202603210005_phase3_rls_hardening.sql` |
|---|---|---|
| profile de coworker expunha CPF/CNPJ/telefone | alto | SELECT somente próprio profile |
| soft-deleted continuava legível | alto | `deleted_at is null` nas policies de leitura/update |
| update podia trocar PK/tenant/creator/membership identity | crítico | triggers de imutabilidade de escopo/ownership |
| owner podia remover/suspender o último owner | alto | trigger que preserva ao menos um owner ativo |
| RLS sem FORCE | médio | FORCE RLS nas 15 tabelas |
| EXECUTE implícito em helpers | médio | REVOKE explícito; só helpers/RPC necessários concedidos |
| hard delete ambíguo | médio | DELETE revogado em todas as entidades com soft delete |

Matriz: anon sem acesso; viewer somente leitura de dados ativos do farm; manager escreve domínio sem `tenant.manage`; owner administra tenant/RBAC; nenhum papel lê profile alheio. Metadata Auth é apenas bootstrap e não autoriza.

**Evidência:** `node scripts/validate-phase2.mjs` e `node scripts/validate-phase3.mjs` passaram (5 migrations, 15 FORCE-RLS, 59 assertions catalogadas). Docker respondeu com versão 29.6.2. O runner de integração falhou de forma fechada com `BLOCKED: Supabase CLI is not installed or not on PATH`; `psql` também não foi localizado. Não há credencial administrativa remota, e a publishable key não foi usada para DDL.

**Status:** Fase 3 parcialmente bloqueada; policies foram revisadas/corrigidas e a suíte é reproduzível, mas RLS ainda não foi testado de verdade em PostgreSQL. Conclusão exige `scripts/run-phase3-rls.ps1` com reset limpo, 59/59 e lint sem falhas.

---

## Status da Fase 2 — Banco, RLS e RBAC

O schema remoto agora é deny-by-default: todas as 15 tabelas públicas têm RLS, `anon` não recebe privilégios de tabela e `authenticated` recebe operações mínimas sujeitas a policies. Isolamento usa `auth.uid()` + `farm_members.status = active`; metadata do usuário não autoriza. RBAC é normalizado e suas tabelas de catálogo são somente leitura para clientes; vínculos exigem `tenant.manage`.

Funções `security definer` têm `search_path` fixo, execução explicitamente restrita e validação de escopo/autorização. Triggers validam coerência entre membership/role binding e entre fazenda/categoria/item financeiro. A CSP foi limitada ao host exato do projeto Supabase. Nenhuma chave `service_role` ou secret foi usada, e nenhuma migration foi aplicada remotamente.

Risco residual relevante: os CRUDs de domínio ainda persistem em `localStorage`, portanto RLS protege as tabelas preparadas, mas ainda não protege esses dados locais. Permanecem também os achados históricos de XSS, `unsafe-inline`, upload/CSV e supply chain. Antes de migrar CRUDs, devem existir importação transacional, reconciliação de IDs, tratamento offline e testes de autorização.

---

## Status da remediação de autenticação

A Fase 1 removeu a autenticação manual e a persistência própria de senhas/sessão. `SEC-01` foi remediado no código do OLHO: não há cadastro de senha em JSON, comparação manual nem uso das chaves legadas, exceto remoção best-effort. `SEC-02` foi parcialmente remediado para acesso à SPA por sessão Supabase válida; os dados de domínio continuam em `localStorage` e, portanto, ainda não possuem autorização remota/isolamento forte. `SEC-05` permanece para dados de domínio, mas não para credenciais próprias do OLHO.

Controles adicionados: fail-closed sem configuração/sessão; somente URL pública e chave publishable/anon; detecção de `PASSWORD_RECOVERY`; logout em `SIGNED_OUT`; bloqueio em falha de restauração; erros genéricos em português; botões desabilitados durante operações; senha forte; CPF/CNPJ apenas em metadata e chave local; metadata atualizada via `updateUser`.

A CSP ganhou `https://*.supabase.co` em `connect-src`. O wildcard é necessário enquanto o project ref não existe no repositório e deve ser substituído pelo host exato na implantação. `script-src` não foi ampliado além de jsDelivr já existente. Permanecem os achados de XSS/`unsafe-inline`, storage de domínio, uploads, CSV e supply chain descritos abaixo.

Não foram executadas chamadas reais de Auth porque não há URL/chave no repositório. A validação foi estática e sintática; a segurança efetiva também depende das configurações de Auth, Redirect URLs e futuras políticas RLS.

---

> Os achados abaixo são o baseline histórico da Fase 0. O status de remediação da Fase 1 acima prevalece para autenticação; riscos não remediados continuam válidos.

## 1. Método e limites

Revisão estática baseada nos arquivos locais. Não foram executados navegador, pentest, build, deploy ou chamadas de rede. Criticidade considera o produto como sistema de gestão com dados pessoais, financeiros, rurais e geográficos.

## 2. Resumo executivo

A aplicação não deve ser tratada como autenticada ou multiusuário de forma segura: identidade, senha, sessão e todos os dados vivem no navegador. O risco dominante é a combinação de credenciais em texto claro, ausência de autorização real e múltiplos sinks `innerHTML` com dados controláveis. A CSP e os demais cabeçalhos são uma boa base, mas `'unsafe-inline'` reduz materialmente a proteção contra XSS.

| Criticidade | Quantidade |
|---|---:|
| Crítica | 2 |
| Alta | 4 |
| Média | 7 |
| Baixa | 3 |

## 3. Achados priorizados

### SEC-01 — Credenciais e sessão em texto claro — **Crítica**

- **Evidência:** `fazerCadastro`, `fazerLogin` e `iniciarSessao` (`index.html` ~1616–1643) armazenam `{nome, doc, fazenda, senha}` em `olho_usuarios` e o usuário completo em `olho_sessao`.
- **Impacto:** leitura de senha/CPF/CNPJ e impersonação por XSS, extensão, script da mesma origem, acesso local ou DevTools; reutilização de senha pode ampliar dano.
- **Recomendação:** remover autenticação do cliente; usar backend com hash de senha moderno, sessão `HttpOnly`, `Secure`, `SameSite`, expiração/rotação e proteção contra brute force. Nunca persistir senha no browser.

### SEC-02 — Ausência de autenticação/autorização confiável — **Crítica**

- **Evidência:** o acesso é concedido pela existência de JSON em `olho_sessao`; dados são separados apenas por chaves cujo sufixo é o CPF/CNPJ (`olho_*_${u}`, ~1412–1424 e bootstrap ~2650).
- **Impacto:** qualquer pessoa com controle do cliente altera sessão, documento ou registros; não há autorização por objeto, revogação, trilha ou isolamento real.
- **Recomendação:** servidor deve validar toda requisição e ownership; usar IDs internos não sensíveis, política deny-by-default e testes de IDOR/autorização.

### SEC-03 — XSS armazenado/DOM por interpolação em `innerHTML` — **Alta**

- **Evidência:** 34 atribuições a `innerHTML`, 7 com template literal direto. Dados de usuário/storage/XML aparecem sem encoding na busca (~1535), dashboard (~1828), relatórios (~1910), documentos (~2080), rebanho (~2158), XML (~2383), itens customizados (~2581/2627). Ex.: `doc.obs`, `a.raca`, `n.fornecedor`, `item.nome`, `dados.emitente/descricao`.
- **Impacto:** execução de JavaScript persistente, roubo de senhas/sessão/dados, alteração de registros e chamadas em nome do usuário. Um payload salvo pode disparar ao rerenderizar.
- **Recomendação:** substituir por `textContent`/`createElement`; quando HTML for indispensável, usar templates fixos e sanitização robusta com allowlist. Criar testes com payloads em todos os campos e dados de XML/storage.

### SEC-04 — CSP permite script e estilo inline — **Alta**

- **Evidência:** `_headers`, linha 2: `script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net` e `style-src ... 'unsafe-inline'`; existem 78 handlers e 109 estilos inline.
- **Impacto:** `'unsafe-inline'` permite que injeções HTML executem handlers/scripts, reduzindo a CSP como defesa em profundidade.
- **Recomendação:** migrar handlers para listeners e CSS para classes; servir JS/CSS separados; depois remover `'unsafe-inline'` ou usar nonce/hash. Manter `object-src 'none'`, `base-uri`, `frame-ancestors` e `form-action`.

### SEC-05 — Dados sensíveis no `localStorage` — **Alta**

- **Evidência:** 24 referências; guarda usuários, sessão, notas, documentos, animais, localização e itens (`index.html` ~1409–1424).
- **Impacto:** exposição de dados pessoais, financeiros, documentos da fazenda e coordenadas; persistência indefinida; qualquer XSS lê tudo sincronicamente.
- **Recomendação:** migrar dados para backend com controle de acesso e criptografia em trânsito/repouso; minimizar cache local, definir retenção/expiração e mecanismo de exclusão/exportação. Não considerar criptografia client-side com chave junto aos dados como solução de isolamento.

### SEC-06 — Upload XML/PDF validado apenas por extensão — **Alta**

- **Evidência:** `lerArquivoNF` (~2356) usa o sufixo do nome; não limita tamanho/MIME. XML é lido integralmente e parseado por `DOMParser`; PDF só exibe nome.
- **Impacto:** consumo excessivo de memória/CPU com arquivo grande, conteúdo malformado, spoofing de tipo e dados hostis chegando aos sinks HTML. Não há upload a servidor hoje, então risco de malware no servidor não se aplica nesta versão.
- **Recomendação:** limitar tamanho antes de ler, verificar MIME e assinatura quando aplicável, detectar `parsererror`, validar schema/campos/limites e renderizar somente como texto. Se houver backend futuro, analisar em sandbox, bloquear entidades externas e aplicar antimalware/quarentena. Declarar claramente que PDF não é processado.

### SEC-07 — Validações de negócio insuficientes — **Média**

- **Evidência:** cadastro exige apenas campos não vazios; não valida CPF/CNPJ nem força senha mínima (~1626). NF valida número/valor/categoria, mas aceita duplicidade e valores inconsistentes (~1774). Animal exige apenas brinco; documentos aceitam vazios.
- **Impacto:** dados inconsistentes, fraude local, duplicidades, erros em relatórios e abuso futuro de APIs caso as regras sejam copiadas para backend.
- **Recomendação:** schemas por modelo, normalização, limites de comprimento/faixa, unicidade relevante e validação também no servidor. Mensagens devem distinguir formato e regra.

### SEC-08 — Falta de robustez na integração Open-Meteo — **Média**

- **Evidência:** duas chamadas `fetch` (~1945/1950) sem `response.ok`, timeout, cancelamento, limite de frequência ou validação de schema.
- **Impacto:** indisponibilidade, UI incoerente, consumo excessivo e exceções com respostas inesperadas; a cidade é enviada ao terceiro.
- **Recomendação:** timeout com `AbortController`, checar status/content-type/schema, debounce/cache, estado de erro e aviso de privacidade.

### SEC-09 — Dependência CDN sem SRI e política de supply chain — **Média**

- **Evidência:** Chart.js 4.4.4 vem de `cdn.jsdelivr.net` (`index.html`, linha 11), sem `integrity`; Google Fonts também é externo.
- **Impacto:** comprometimento/alteração da cadeia externa pode executar código na origem e acessar todo o storage. A versão está fixada, mas isso não garante integridade do conteúdo entregue.
- **Recomendação:** preferir asset revisado e hospedado localmente; alternativamente usar SRI + `crossorigin`, inventário de dependências e processo de atualização.

### SEC-10 — Privacidade/LGPD sem controles visíveis — **Média**

- **Evidência:** coleta CPF/CNPJ, nome, fazenda, finanças, documentos, rebanho, localização e clima; não há aviso de privacidade, finalidade, retenção, consentimento contextual para terceiros ou fluxo de eliminação.
- **Impacto:** tratamento opaco, retenção indefinida, compartilhamento de cidade/coordenadas com terceiro e dificuldade em atender direitos do titular.
- **Recomendação:** mapear base legal/finalidade, minimizar dados, política de retenção, exportação/exclusão, transparência sobre Open-Meteo/Google Maps e revisão jurídica.

### SEC-11 — `robots.txt` contradiz a natureza privada — **Média**

- **Evidência:** `robots.txt` contém `Disallow:` vazio e comentário “Sistema privado”.
- **Impacto:** páginas públicas podem ser indexadas. `robots.txt` nunca substitui autenticação.
- **Recomendação:** proteger por autenticação no edge/backend e, se não houver conteúdo público, usar `Disallow: /` e/ou `X-Robots-Tag: noindex`; tratar isso apenas como controle de indexação.

### SEC-12 — Link externo sem política explícita de opener/referrer — **Média**

- **Evidência:** link dinâmico para Google Maps usa `target="_blank"` (~2012) sem `rel="noopener noreferrer"`; `Referrer-Policy` global é `strict-origin-when-cross-origin`.
- **Impacto:** compartilhamento da origem no Referer e, em ambientes antigos, acesso a `window.opener`.
- **Recomendação:** adicionar `rel="noopener noreferrer"` e informar ao usuário que abrirá serviço externo com coordenadas na URL.

### SEC-13 — Cabeçalhos dependem da plataforma de publicação — **Baixa**

- **Evidência:** segurança está em `_headers`; `netlify.toml` define apenas cache. A auditoria não verificou resposta HTTP publicada.
- **Impacto:** em host incompatível ou configuração divergente, CSP/HSTS e demais cabeçalhos podem não ser enviados.
- **Recomendação:** teste automatizado contra o ambiente publicado e configuração equivalente no provedor; verificar que HSTS só seja aplicado em HTTPS estável.

### SEC-14 — Ausência de proteção contra tentativas de login — **Baixa**

- **Evidência:** `fazerLogin` compara localmente sem atraso, bloqueio ou telemetria.
- **Impacto:** enumeração/tentativas ilimitadas no cliente; atualmente o problema maior é a leitura direta do storage.
- **Recomendação:** ao migrar para backend, rate limit por conta/IP com cuidado contra DoS, respostas genéricas, alertas e MFA opcional.

### SEC-15 — CSV pode gerar fórmula em planilhas — **Baixa**

- **Evidência:** `escapeCsv` (~2260) escapa aspas/ponto e vírgula/quebra de linha, mas não neutraliza valores iniciados por `=`, `+`, `-` ou `@`.
- **Impacto:** campos controláveis podem virar fórmulas quando o CSV for aberto em aplicativo de planilha, permitindo exfiltração/ações conforme o ambiente.
- **Recomendação:** prefixar valores perigosos com apóstrofo ou política equivalente e documentar compatibilidade.

## 4. Cabeçalhos: pontos positivos e lacunas

`_headers` define CSP, HSTS, `DENY`, `nosniff`, política de referrer/permissões, COOP/CORP e bloqueio cross-domain. São controles positivos. Lacunas prioritárias:

- remover `'unsafe-inline'` após migração técnica;
- avaliar `connect-src` mínimo e telemetria futura;
- validar cabeçalhos na resposta publicada;
- considerar `X-Robots-Tag` para conteúdo privado;
- documentar impacto de COOP/CORP ao adicionar integrações.

## 5. Cenários de ataque plausíveis

1. Atacante cadastra texto com HTML/handler em fornecedor, observação, raça ou item; ao renderizar, o payload lê `olho_usuarios`/`olho_sessao` e demais chaves.
2. Usuário com acesso ao navegador abre DevTools, altera `olho_sessao` e chaves por CPF/CNPJ para assumir/forjar dados.
3. XML de NF-e contém texto malicioso em `xNome`/`xProd`, que é interpolado no resultado e depois pode persistir na nota.
4. Arquivo XML muito grande congela a página por leitura e parse integral.
5. Valor começando com fórmula é exportado para CSV e executado ao ser aberto em planilha.
6. Comprometimento do CDN entrega JavaScript com acesso total aos dados locais.

## 6. Ordem recomendada

1. Tratar o produto atual como protótipo local, sem alegação de segurança multiusuário.
2. Eliminar `innerHTML` com dados variáveis e cobrir XSS.
3. Implementar autenticação/autorização e persistência em backend.
4. Migrar credenciais/dados para fora do `localStorage`.
5. Endurecer CSP e cadeia de dependências.
6. Validar uploads, schemas e CSV.
7. Formalizar privacidade, retenção e testes de headers/deploy.