# OLHO — Arquitetura atual (Fase 3)

## Atualização da Fase 3 — fronteira de autorização

A fronteira multi-tenant foi threat-modeled em todas as 15 tabelas e funções públicas; não há views expostas nas migrations. A migration corretiva `202603210005_phase3_rls_hardening.sql` mantém `auth.uid()` + membership ativa + RBAC como fonte exclusiva de autorização, aplica FORCE RLS, torna escopos/identidades imutáveis, protege o último owner, fecha profile de terceiros e oculta soft-deleted. Helpers SECURITY DEFINER mantêm `search_path` fixo e EXECUTE mínimo.

Matriz resumida: anon sem tabelas/RPC bootstrap; viewer lê dados ativos de seu farm; manager lê/escreve domínio sem administrar tenant; owner gerencia farm/memberships/bindings; profile é sempre próprio. Registros de domínio não podem trocar farm/organization/creator/PK. Entidades recuperáveis usam soft delete; hard delete cliente permanece apenas para itens financeiros.

A suíte transacional pgTAP (`supabase/tests/phase3_rls.sql`) simula JWT/role de requests cliente em dois tenants e owner/manager/viewer. Status honesto: validações estáticas passaram, mas integração permanece bloqueada por ausência de Supabase CLI/`psql`; Docker está disponível. A Fase 3 não está concluída até execução 59/59 em banco limpo.

---

## Atualização da Fase 2 — Banco de dados

Foi criado um schema Supabase/PostgreSQL em migrations ordenadas. O tenant é `organizations -> farms -> farm_members`; identidade é `auth.users -> profiles`; autorização usa RBAC normalizado (`roles`, `permissions`, `role_permissions`, `role_bindings`) e membership ativa. Finanças unificam despesas/receitas em `financial_entries` e fornecedores/clientes em `parties`, com itens normalizados e categorias base/customizadas. Animais, documentos e dados geográficos da fazenda completam o domínio comprovado pela UI.

Todas as tabelas públicas usam RLS deny-by-default. Policies consultam `auth.uid()`, membership e permissões por helpers `security definer` com `search_path` fixo, sem usar metadata para autorização. O bootstrap de signup cria profile, organização, fazenda, membership e owner; a SPA também chama um bootstrap idempotente pós-auth para contas existentes.

A fronteira permanece explícita: CRUDs de notas, itens, animais, documentos e localização ainda usam `localStorage`; somente identidade/bootstrap do tenant usa o banco nesta fase. Tarefas, estoque, equipamentos/manutenção, notificações, sync queue, saúde/vacinas/eventos detalhados, orçamentos e centros de custo foram adiados por falta de evidência funcional. Detalhes operacionais estão em `supabase/README.md`.

---

## Atualização da Fase 1 — Autenticação

A SPA continua estática e sem build/backend próprio, preservando os módulos de domínio. A identidade agora é fornecida pelo Supabase Auth no navegador, usando exclusivamente a URL pública e chave publishable/anon em `config.js` local. O login usa e-mail/senha; cadastro, restauração, refresh, logout, recuperação e alteração de senha usam a API oficial. A aplicação permanece fechada até `getSession()` validar uma sessão e acompanha `onAuthStateChange`, bloqueando o app em `SIGNED_OUT` ou erro de restauração.

CPF/CNPJ deixou de autenticar: fica em `user_metadata.cpf_cnpj`, não editável no perfil, e segue como chave de compatibilidade para os dados locais de domínio existentes. Nome, fazenda e telefone ficam em metadata e são alterados com `updateUser`. As chaves legadas de credencial/sessão são removidas em best-effort; as chaves de notas, documentos, animais, localização e itens não são apagadas.

Novos artefatos: `config.example.js`, `.gitignore` e `README.md`. `config.js` precisa ser criado pelo operador e publicado junto ao site. `_headers` adiciona somente `https://*.supabase.co` a `connect-src`; o README recomenda trocar pelo host exato após definir o project ref. A dependência UMD oficial `@supabase/supabase-js` tem versão fixada no mesmo CDN já permitido.

Fluxos novos: `signUp`, `signInWithPassword`, `signOut`, `getSession`, `onAuthStateChange`, `resetPasswordForEmail` e `updateUser`. O retorno `PASSWORD_RECOVERY` abre exclusivamente a troca de senha. Redirects são calculados por `location.origin + location.pathname`, compatíveis com raiz ou subcaminho estático.

Limite mantido: dados de domínio continuam locais e não ganham autorização remota nesta fase. Não houve teste de rede por ausência de credenciais; configuração manual e Redirect URLs estão no README.

---

> As seções abaixo preservam o inventário histórico da Fase 0. Quando houver divergência sobre autenticação, prevalece a atualização da Fase 1 acima.

## 1. Escopo e evidências

Auditoria estática do repositório local, sem execução em navegador e sem alteração do produto. Foram lidos `index.html`, `_headers`, `netlify.toml`, `robots.txt`, `.postman/resources.yaml` e `postman/globals/workspace.globals.yaml`.

Inventário anterior à documentação:

| Arquivo | Bytes | Linhas | Papel |
|---|---:|---:|---|
| `index.html` | 146.779 | 2.685 | Aplicação inteira: HTML, CSS e JavaScript |
| `_headers` | 872 | 11 | Cabeçalhos de segurança para hospedagem compatível |
| `netlify.toml` | 545 | 24 | Publicação estática, fallback SPA e cache |
| `robots.txt` | 86 | 5 | Permite rastreamento; declara ausência de sitemap |
| `.postman/resources.yaml` | 344 | 10 | Associação do diretório ao workspace local |
| `postman/globals/workspace.globals.yaml` | 25 | 3 | Globals vazios |

SHA-256 original de `index.html`: `28e427bc73288a61e881b5a643caebbc3ebcb0c852b7c5717828be7fadcf377c`.

## 2. Visão arquitetural

O OLHO é uma SPA estática, client-side e monolítica, sem etapa de build e sem backend próprio. `index.html` concentra marcação, um `<style>` e um `<script>` inline. A publicação usa a raiz (`publish = "."`) e redireciona rotas desconhecidas para `/index.html` (`netlify.toml`, linhas 1–12).

Camadas atuais, apenas conceituais:

1. **Apresentação:** DOM estático, CSS e componentes visuais no mesmo arquivo.
2. **Controle:** 67 declarações de função globais e 2 funções arrow atribuídas a variáveis.
3. **Estado:** objeto global `estado`, `relatorioAtual` e instâncias globais de gráficos.
4. **Persistência:** `localStorage`, segmentado pelo CPF/CNPJ textual do usuário.
5. **Integrações:** Open-Meteo, Google Fonts, Chart.js via CDN e link para Google Maps.

Não há módulos ES, roteador, gerenciador de pacotes, framework, API interna, banco de dados, migrations, service worker, manifesto web ou suíte de testes no repositório.

## 3. Páginas/telas

A navegação alterna a classe `.ativa` em 11 telas (`navegarPara`, `index.html` ~1671):

- **Login/cadastro:** autenticação local por CPF/CNPJ e senha.
- **Dashboard:** totais, últimos lançamentos, despesas por categoria e atalhos.
- **Lançar NF:** inclusão manual, leitura local de XML de NF-e e seleção de PDF.
- **Gráficos:** despesas, receitas, resultado, margem, barras, donut e acumulado.
- **Categorias:** 27 categorias fixas e seus itens.
- **Itens Manuais:** itens customizados por categoria.
- **Relatórios:** filtro por mês/texto, consolidação e CSV.
- **Clima:** condição atual, sete dias e alertas derivados.
- **Localização:** dados da propriedade e geolocalização do navegador.
- **Documentos:** cadastro, filtro, vencimentos e CSV.
- **Rebanho:** cadastro, filtro, indicadores e CSV.
- **Perfil:** edição parcial de nome e fazenda.

Há dois modais: documento e animal; toast global; sidebar responsiva; busca global; tema claro/escuro.

## 4. Componentes e funções

Os “componentes” são convenções de classes/IDs, não unidades isoladas: sidebar, topbar, cards, tabelas, formulários, badges, modais, toast, drop area, busca, gráficos e painéis de login.

As 67 funções declaradas agrupam-se em:

- **Estado/persistência:** `salvarEstado`, `carregarEstadoUsuario`, `inicializarDocumentosPadrao`.
- **UI/navegação:** tema, sidebar, topbar, busca, tabs, modais, toast e navegação.
- **Autenticação:** `fazerCadastro`, `fazerLogin`, `iniciarSessao`, `sair`.
- **Domínios:** NF, dashboard, categorias, relatórios, clima, localização, documentos, rebanho, perfil e itens manuais.
- **Arquivos/exportação:** XML/PDF, `Blob`, CSV e `URL.createObjectURL`.
- **Gráficos:** três instâncias Chart.js recriadas por renderização.

Métricas estáticas de `index.html`:

| Métrica | Contagem |
|---|---:|
| Declarações `function` | 67 |
| Arrow functions atribuídas a variável | 2 |
| Tags iniciais HTML (aproximação lexical) | 921 |
| Atribuições a `innerHTML` | 34 |
| Dessas, template literals diretos | 7 |
| Atribuições a `textContent` | 57 |
| Atributos de evento inline (`on*=`) | 78 |
| Atributos `style=` inline | 109 |
| `addEventListener` | 11 |
| Referências a `localStorage` | 24 |
| Chamadas `fetch` | 2 |
| Inputs de senha / arquivo | 2 / 1 |
| `DOMParser`/`parseFromString` | 2 |
| `Blob` / `URL.createObjectURL` | 3 / 1 |
| `eval`, `new Function`, `document.write`, `outerHTML` | 0 |

As contagens são lexicais e reproduzíveis; não equivalem a análise completa de AST.

## 5. Estado e modelos de dados

Estado global (`index.html` ~1399):

```text
estado = {
  usuario: CPF/CNPJ,
  notas: Nota[],
  documentos: Documento[],
  animais: Animal[],
  localizacao: Localizacao,
  itensCustom: Record<categoriaId, ItemCustom[]>
}
```

Modelos inferidos do código:

- **Usuário:** `{ nome, doc, fazenda, senha }`.
- **Nota:** `{ id, tipo, numero, data, fornecedor, descricao, valor, qtd, unidade, categoriaId, categoriaNome, subitem, mes, obs }`.
- **Documento:** `{ tipo, numero, emissao, vencimento, obs }`.
- **Animal:** `{ brinco, categoria, raca, peso, nascimento, status }`.
- **Localização:** `{ nome, matricula, area, pastagem, lat, lng, municipio, estado }`.
- **Item customizado:** `{ nome, unidade, obs }`.

Não há schema formal, versão de dados, migração, integridade referencial ou tratamento centralizado para JSON inválido.

## 6. Fluxos de dados

- **Cadastro/login:** formulário → array `olho_usuarios` → comparação local → `olho_sessao` → carga dos dados do usuário.
- **Domínios:** formulário → objeto global → array em `estado` → `salvarEstado()` → renderização por `innerHTML`/`textContent`.
- **NF XML:** `FileReader.readAsText` → `DOMParser` → extração de tags → preenchimento do formulário → confirmação do usuário → nota no storage.
- **PDF:** apenas seleção e exibição do nome; o conteúdo não é analisado nem armazenado.
- **Clima:** cidade/UF e coordenadas → duas chamadas Open-Meteo → DOM; não há cache nem cancelamento.
- **Geolocalização:** API do navegador → formulário/DOM → opcionalmente storage e link externo.
- **CSV:** arrays locais → serialização com `escapeCsv` → `Blob` → download local.

## 7. Autenticação e autorização

A autenticação é somente uma simulação client-side. Senhas e sessão são gravadas em texto claro no `localStorage`; login compara strings no navegador (`index.html` ~1616–1643). Qualquer script na origem ou usuário com acesso ao perfil do navegador pode ler/alterar usuários, sessão e dados. Não existe servidor, hash de senha, token assinado, expiração, recuperação, MFA, autorização por recurso ou auditoria. A separação por usuário usa o documento como sufixo de chave e não constitui isolamento de segurança.

## 8. Armazenamento (`localStorage`)

Chaves estáticas:

- `olho_usuarios`
- `olho_sessao`
- `olho_theme`
- `olho_ultima_tela`

Chaves por usuário:

- `olho_notas_${u}`
- `olho_docs_${u}`
- `olho_animais_${u}`
- `olho_loc_${u}`
- `olho_itens_${u}`

Dados pessoais, financeiros, patrimoniais, geográficos e credenciais permanecem no dispositivo sem criptografia, expiração, limite funcional, backup ou sincronização.

## 9. Dependências e integrações

- **Chart.js 4.4.4:** `cdn.jsdelivr.net`, script com `defer`; sem SRI.
- **Google Fonts:** Fraunces e DM Sans em `fonts.googleapis.com`/`fonts.gstatic.com`.
- **Open-Meteo:** geocodificação e previsão, sem chave (`index.html` ~1945–1950).
- **Google Maps:** link gerado após geolocalização (`index.html` ~2012); não é API embutida.
- **APIs do navegador:** localStorage, DOMParser, FileReader, DataTransfer, Blob, URL, geolocation, navigator.onLine, matchMedia.

A CSP em `_headers` permite os dois endpoints Open-Meteo, Google Fonts e jsDelivr. Não foi encontrado secret/API key no código ou nos globals.

## 10. `innerHTML`, eventos e estilos inline

Há 34 atribuições a `innerHTML`. Várias interpolam dados controláveis pelo usuário, por XML ou storage: busca global (~1535), dashboard (~1828), categorias/relatórios (~1862/1910), localização (~2008), documentos (~2080), rebanho (~2158), resultado de XML (~2383), gráficos e itens customizados (~2523/2581/2627). Isso mistura apresentação e dados e cria superfície de XSS armazenado/DOM.

Os 78 handlers inline e 109 estilos inline acoplam marcação e comportamento. Eles também obrigam a CSP atual a aceitar `'unsafe-inline'` em scripts e estilos. Existem 11 listeners programáticos, usados em busca, conectividade, teclado e drag-and-drop.

## 11. Funcionalidades incompletas, placeholders e bugs prováveis

- PDF é “carregado”, mas não processado nem persistido; a mensagem de automação pode induzir expectativa incorreta.
- Tabs “Movimentações” e “Pesagens” do rebanho apenas mudam classe e rerenderizam a mesma tabela; não há modelos/fluxos específicos (`tabRebanho`, ~2240).
- O mapa é um placeholder; somente gera link externo após geolocalização.
- `editarDoc` remove e salva o documento antes da confirmação; cancelar o modal pode causar perda do registro (~2119).
- `salvarPerfil` não lê/salva `edit-tel`; telefone é campo sem persistência (~2215).
- `sair` recria `estado` sem `itensCustom`; o próximo login corrige na carga, mas o shape fica temporariamente inconsistente (~1661).
- `alternarTab` e `tabRebanho` dependem do `event` global implícito, não portátil.
- O seletor de ano dos gráficos contém apenas 2026 e `renderizarGraficos` não filtra pelo valor escolhido.
- `robots.txt` permite crawling embora o comentário chame o sistema de privado; não é controle de acesso.
- Documentos padrão são dados demonstrativos persistidos automaticamente quando a lista está vazia; apagar todos faz os cinco reaparecerem no próximo carregamento.
- A edição de documento é implementada como remover + recadastrar, podendo alterar ordem e perder dado em cancelamento.
- Ausência de tratamento para resposta HTTP não OK, timeout, schema inesperado ou JSON corrompido.

## 12. Responsividade e acessibilidade observável

Existem duas media queries para `max-width: 900px` e uma para `prefers-reduced-motion`. Em telas menores: login empilha, sidebar vira drawer, topbar fixa, busca e ações principais somem, e FAB aparece.

Riscos:

- Diversos grids têm `grid-template-columns` inline e não recebem override específico; podem causar conteúdo estreito/overflow.
- Tabelas dependem de `.tabela-wrap` para rolagem; a usabilidade móvel não foi validada em browser.
- Busca global desaparece no mobile sem alternativa equivalente.
- Muitos controles são `div` com `onclick`, sem semântica de botão/teclado.
- Modais não mostram gerenciamento de foco, `role="dialog"`, `aria-modal` ou fechamento por Escape.
- Há labels visuais sem `for` em vários formulários.

## 13. Proposta incremental de arquitetura futura

Sem big bang:

1. **Primeiro, segurança e testes de caracterização:** cobrir login, CRUD, renderizações e storage antes de mudar estrutura.
2. **Extrair constantes/modelos:** categorias, keywords, chaves e validações para módulos sem alterar UI.
3. **Criar camada de storage versionada:** parse seguro, migrações, limites e repositórios por domínio.
4. **Eliminar sinks gradualmente:** componentes DOM com `textContent` e criação de elementos; remover handlers inline por tela.
5. **Separar domínios:** `auth`, `notas`, `documentos`, `rebanho`, `clima`, `localizacao`, `relatorios`.
6. **Introduzir backend de identidade/dados:** autenticação real, autorização por proprietário, auditoria, backup e política de retenção.
7. **Endurecer CSP:** scripts/estilos externos ou com nonce/hash; retirar `'unsafe-inline'`; adicionar SRI/asset local.
8. **Evoluir upload:** limites, validação estrutural, processamento seguro e UX explícita para XML/PDF.
9. **Acessibilidade/responsividade:** componentes semânticos, foco de modal, teclado e testes em breakpoints.
10. **Observabilidade:** erros de integração, métricas, logs sem dados sensíveis e monitoramento.

Cada passo deve manter compatibilidade de dados ou fornecer migração e pode ser entregue isoladamente.