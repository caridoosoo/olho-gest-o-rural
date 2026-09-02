# OLHO — Direção Visual e Criativa

> Autoridade visual do produto. Este documento registra a linguagem própria do OLHO e substitui decisões genéricas de “agro premium”, dark mode ornamental ou dashboard SaaS sem contexto. A referência Aegro, John Deere Operations Center, Climate FieldView, Agworld, Farmbrite e Cropwise informa o sistema, mas não deve ser copiada em logo, texto, imagem, cor exata ou composição.

## 1. Direção em uma frase

**Pulso de Campo:** um sistema de gestão que transforma sinais dispersos da fazenda em uma leitura contínua, clara e acionável — do talhão ao caixa, do rebanho ao documento.

## 2. O mundo visual

### Metáfora

O OLHO vive entre dois ambientes reais:

- o papel de campo: anotação, data, lote, área, assinatura, rastreabilidade;
- a sala de controle: contexto, comparação, tendência, risco e próxima decisão.

O resultado é uma interface com aparência de instrumento de trabalho bem projetado: quente o suficiente para ser humana, precisa o suficiente para suportar alto volume financeiro e operacional.

### O que o produto precisa provar

1. O OLHO entende a operação completa, não apenas um módulo isolado.
2. Informação importante aparece como estado e próxima ação, não como decoração.
3. O mesmo fato acompanha o usuário do campo ao escritório.
4. A inteligência ajuda a decidir, mas não encena “IA” com efeitos futuristas.
5. A ferramenta é premium por clareza, consistência, precisão e confiança.

### Clima

Calmo, seguro, brasileiro, operacional e competente. A marca pode ser calorosa, mas nunca infantil; pode ser sofisticada, mas nunca luxuosa a ponto de esconder os dados.

## 3. Fontes de influência e limites

| Referência | Disciplina absorvida | O que fica de fora |
|---|---|---|
| [Aegro](https://aegro.com.br/) | clareza de benefício, produto em uso, CTA contextual e prova social | verde exato, logo, copy, imagens e layout proprietários |
| [John Deere Operations Center](https://www.deere.ca/en/technology-products/precision-ag-technology/operations-center/) | mapa como centro de estado, operação em tempo real, papéis e tarefas | estética de fabricante de máquinas e escala industrial como protagonista |
| [Climate FieldView](https://climate.com/en-us.html) | dados como parceiro de decisão, alertas e visão por ciclo | promessa abstrata de “plataforma líder” sem prova no OLHO |
| [Agworld](https://www.agworld.com/) | orçamento vs. realizado, auditabilidade e histórico operacional | tom genérico de software internacional |
| [Farmbrite](https://www.farmbrite.com/) | visão de fazenda inteira, equipe, rebanho e baixo atrito | aparência de aplicativo genérico para pequenos produtores |
| [Cropwise](https://www.cropwise.com/) | jornada sazonal e conexão entre soluções | marca global distante da linguagem brasileira do OLHO |

## 4. Sistema de cor

Usar cor para indicar condição, prioridade e ação. Não usar cor para “enfeitar” cards.

### Tokens base

| Token | Hex | Função |
|---|---:|---|
| `--olho-pine-950` | `#0C1C14` | texto invertido, auth e superfícies profundas |
| `--olho-pine-900` | `#102A1D` | shell, navegação e blocos de decisão |
| `--olho-pine-700` | `#1F6B49` | ação primária e estado saudável |
| `--olho-pine-600` | `#2E8058` | hover e visualização positiva |
| `--olho-paper-50` | `#FFFDF7` | card e superfície de leitura |
| `--olho-paper-100` | `#F7F4EC` | canvas principal e marketing |
| `--olho-paper-200` | `#EDE9DE` | divisórias, campos e áreas auxiliares |
| `--olho-sage-200` | `#D7E7D5` | fundo de sucesso, seleção e contexto rural |
| `--olho-sage-500` | `#719B78` | dado secundário e vegetação |
| `--olho-amber-500` | `#C88A2E` | atenção, sazonalidade e janela de ação |
| `--olho-clay-600` | `#A9533D` | risco, vencimento e custo crítico |
| `--olho-sky-600` | `#3F7180` | clima, localização e contexto externo |
| `--olho-ink-900` | `#17211B` | texto principal em superfícies claras |
| `--olho-ink-600` | `#4F5E54` | texto secundário e descrição |
| `--olho-line` | `#D8DED6` | bordas de baixa presença |
| `--olho-mist` | `#EEF2EC` | fundo de tabela, hover e skeleton |

### Regras de contraste e estado

- Texto principal usa `--olho-ink-900` em papel e `#FFFFFF` em pine.
- Amber e clay nunca são usados como texto pequeno sobre branco sem escurecimento suficiente.
- Todo estado colorido também recebe texto, ícone ou padrão; cor não é o único sinal.
- Verde significa saudável/pronto/ação possível; amber significa atenção ou janela; clay significa risco/pendência; sky significa contexto, clima ou localização.
- Não usar gradiente em texto, botões ou gráficos de dados.

## 5. Tipografia

### Papéis

- **Fraunces:** assinatura de marca, hero de marketing, auth e títulos de grande pausa. Usar com parcimônia; não em tabelas ou navegação.
- **Geist Sans:** corpo, navegação, formulários, botões, títulos de aplicação e leitura contínua. É a voz operacional do OLHO.
- **IBM Plex Mono:** códigos de NF, coordenadas, timestamps, identificadores, valores comparáveis e pequenos metadados. Nunca como fantasia “tech”.

### Escala

| Papel | Desktop | Mobile | Observação |
|---|---:|---:|---|
| Hero | `clamp(2.75rem, 5vw, 5rem)` | `2.5rem` | 2–4 linhas, largura controlada |
| H1 de aplicação | `2.25rem` | `1.75rem` | sentença, nunca caixa alta |
| H2 | `1.75rem` | `1.4rem` | abre uma ideia, não um card |
| Corpo | `1rem` | `1rem` | line-height entre 1.5 e 1.65 |
| Label | `0.75rem` | `0.75rem` | peso 700, tracking positivo moderado |
| Métrica | `1.75–2.75rem` | `1.5–2rem` | tabular, contexto imediatamente próximo |

Frases são preferidas a rótulos gritados. Caixa alta fica limitada a labels de estado, grupos de navegação e metadados.

## 6. Forma, material e profundidade

- Canvas de papel quente, cards quase brancos, rail pine profundo.
- Raio base de `12px`; `16px` para grandes superfícies; pills somente para status e controles compactos.
- Uma superfície deve escolher borda ou sombra. Preferir borda clara para dados e sombra suave para sobreposição.
- Sombra: deslocamento vertical real, blur amplo e opacidade baixa. Nunca sombra dura decorativa.
- O “campo” aparece em linhas de horizonte, limites de talhão, mapas e fotos reais — nunca em folhas, espigas ou texturas ornamentais gratuitas.
- Ilustrações devem ser diagramas funcionais: talhões, fluxos, alertas, conexões ou ciclos.
- Fotos devem mostrar pessoas trabalhando, equipamentos em contexto e telas reais; evitar banco genérico de pôr do sol.

## 7. Composição e grid

### Marketing e site público

- Container principal de `min(1200px, calc(100vw - 48px))` no desktop.
- Grid de 12 colunas, com hero assimétrico 5/7 ou 6/6.
- Uma ideia forte por viewport; a próxima seção começa com uma mudança de ritmo, não com mais uma fileira de cards.
- Hero: promessa concreta + parágrafo curto + CTA + tela/produto em uso.
- Prova: demo ou screenshot antes da explicação longa.
- Números e depoimentos entram depois da prova, não antes.

### Aplicação autenticada

- Rail lateral de `240px` em desktop, com navegação de primeira intenção.
- Topbar contextual de `64–72px`, com título, farm ativa, estado de conexão e ações.
- Conteúdo com largura confortável, sem transformar cada bloco em um card flutuante.
- Dashboard começa pelo pulso operacional do dia e depois abre detalhe financeiro, fiscal, climático e zootécnico.
- Tabelas e timelines têm prioridade sobre grades de cards quando o usuário precisa comparar registros.

### Mobile e modo campo

- Navegação vira drawer; ação primária vira FAB ou barra inferior quando a tarefa exigir uma mão.
- Alvos de toque mínimos de `48px`.
- Tabelas ganham resumo por linha e detalhe progressivo; nunca forçar uma tabela desktop ilegível.
- Modo Campo usa papel branco, bordas mais fortes, tipografia maior e controles de alta visibilidade.

## 8. Assinatura: a Linha de Horizonte

A **Linha de Horizonte** é o elemento proprietário do OLHO. É uma linha contínua, não necessariamente reta, que conecta:

- passado → presente → próxima ação;
- campo → escritório;
- dado → interpretação → decisão.

Aplicações legítimas:

- timeline operacional;
- evolução de caixa, peso ou clima;
- progresso de ingestão de NF;
- conexão entre mapa, alerta e tarefa;
- trilho de uma jornada de onboarding.

Ela deve sempre carregar informação. Se a linha só estiver ali para “parecer agro”, deve ser removida.

## 9. Shell e navegação

### Rail

- Logo OLHO no topo, com ponto terracota pequeno.
- Seletor de fazenda sempre visível no desktop; mostra nome e estado de contexto.
- Grupos: Gestão, Fazenda, Conta. Rótulos em sentence case ou caixa alta curta, sempre consistentes.
- Item ativo combina fundo sutil, ícone, texto e indicador de estado; não depender apenas de uma barra colorida.
- Rodapé com avatar, nome, papel e acesso a segurança.

### Topbar

- Título da superfície + uma linha de contexto.
- Status `Online`, `Sincronizando` ou `Offline` com texto e ícone.
- Busca global acionável por teclado.
- Ação primária contextual, não uma fila de três botões competindo.

## 10. Componentes proprietários

- **Pulse Header:** título, contexto da fazenda e status do sistema.
- **Decision Strip:** faixa curta com alerta, causa, impacto e ação recomendada.
- **Horizon Timeline:** registros em ordem temporal com estado e ligação para o detalhe.
- **Field Ledger:** tabela densa e escaneável para NF, documentos, pagamentos e movimentos.
- **Signal Tile:** um único sinal importante, sempre com valor, unidade, período e interpretação.
- **Farm Context Switcher:** troca de propriedade preservando contexto e indicando o que mudou.
- **Evidence Panel:** screenshot, fonte do dado, timestamp e ação seguinte.
- **Copilot Answer:** resposta curta, fontes internas, nível de confiança e ação executável.
- **Quiet Empty State:** explica o que falta, por que importa e como começar; sem ilustração decorativa.

O shadcn/ui deve fornecer primitives e acessibilidade, não impor personalidade. Cada primitive recebe tokens OLHO, estados reais e copy em português.

## 11. Dados, gráficos e inteligência

- Começar pelo estado e pela decisão: “o que mudou?”, “por que importa?”, “o que faço agora?”.
- Unificar cores de categoria entre dashboard, relatório, tooltip e exportação.
- Usar linhas, barras e tabelas comparáveis; evitar donut ornamental, sparkline sem escala e números soltos.
- Mostrar unidade, período, origem, atualização e ausência de dado.
- Copilot é uma camada de interpretação; nunca substituir a evidência ou esconder o caminho para o registro original.
- Dados reais vêm do banco e dos schemas do produto; nenhuma arte deve transformar mock/fake em promessa pública.

## 12. Motion grammar

Motion.dev é a biblioteca preferencial para movimento de interface.

### Três movimentos autorizados

1. **Entrada de contexto:** conteúdo aparece em sequência curta, com deslocamento pequeno e easing de desaceleração.
2. **Pulso de atualização:** um sinal recém-atualizado usa mudança de superfície e uma microexpansão, sem piscar.
3. **Expansão de evidência:** uma linha, alerta ou resposta abre detalhe preservando a origem espacial.

Regras:

- animação deve responder a uma mudança de estado ou ajudar a encontrar a próxima informação;
- não animar todos os cards com o mesmo delay;
- respeitar `prefers-reduced-motion` com estado estático equivalente;
- nunca usar movimento para mascarar carregamento ou falta de dados;
- duração curta para controle, maior somente para uma transição de contexto.

## 13. Estados obrigatórios

Toda superfície interativa deve definir:

- carregando;
- vazio, com próxima ação;
- erro, com causa e recuperação;
- sucesso, com confirmação e destino;
- desabilitado;
- offline/sincronizando quando depender de rede;
- hover, focus-visible e pressed;
- conteúdo longo, números grandes e texto traduzido.

## 14. Copy e voz

Voz simples, direta e operacional. Falar com gestores de grandes propriedades sem desumanizar o produtor.

Preferir:

- “Veja o que mudou na fazenda.”
- “A despesa subiu porque…”
- “Há 3 documentos que pedem atenção.”
- “Registrar NF agora.”
- “Abrir detalhe por fornecedor.”

Evitar:

- “revolucionário”, “disruptivo”, “mágico” e “potencialize” sem evidência;
- “IA” como benefício autossuficiente;
- texto institucional antes da tarefa;
- inglês em controles que o usuário opera em português.

## 15. Não fazer

- Não usar o dark mode como identidade única do produto.
- Não transformar cada seção em um conjunto de cards iguais.
- Não usar verde neon, roxo de IA, gradiente ou glow como atalho de modernidade.
- Não usar emoji como ícone.
- Não usar números fictícios em arte pública, dashboard ou demonstração.
- Não colocar uma serif editorial em tabela, input ou navegação.
- Não usar mapa sem localização, período, legenda e ação.
- Não inserir uma ilustração agrícola quando uma tela real do produto resolver melhor.
- Não importar assets ou copiar composições do Aegro ou de qualquer outra referência.

## 16. Tradução por superfície

| Superfície | Aplicação do mundo “Pulso de Campo” |
|---|---|
| Home | papel claro, prova de produto, linha de horizonte conectando campo e escritório |
| Auth | pine profundo, formulário silencioso, segurança e orientação sem excesso de atmosfera |
| Dashboard | pulso do dia, decision strips e evidence panels antes de KPIs secundários |
| Financeiro | ledger, comparações, período explícito e fluxo futuro com linha de horizonte |
| Lançar NF | ingestão como trilho: arquivo → dados extraídos → confirmação → registro |
| Documentos | saúde documental, vencimento e próxima ação com sinais claros |
| Clima | cartão de condição + janela de ação + relação com operação |
| Rebanho | lote, movimento, peso, saúde e rentabilidade no mesmo contexto |
| Mapa | limites, camadas, estado atual e ligação para tarefa |
| Copilot | resposta curta, fonte, confiança e ação; visual calmo, não holográfico |
| Relatórios | densidade editorial, filtros claros e exportação confiável |
| Perfil/assinatura | segurança, permissões, plano e uso sem linguagem de marketing |

## 17. Prontidão de implantação

- `components.json` inicializado para shadcn/ui.
- pacote `motion` instalado para Motion.dev.
- skill oficial `figma` instalada.
- skill oficial `frontend-design` da Anthropic instalada.
- Figma MCP precisa estar conectado e exposto na sessão que for consumir ou comparar arquivos Figma; não estava exposto nesta auditoria.
- Mobbin MCP foi encontrado no catálogo remoto, mas não foi exposto como plugin instalável nesta sessão; não é tratado como instalado.
- A lógica de Supabase, autenticação, MercadoPago, schemas e factories Autonoma permanece fora do escopo visual.

## 18. Fontes de pesquisa

- [Aegro — sistema de gestão rural](https://aegro.com.br/)
- [John Deere Operations Center](https://www.deere.ca/en/technology-products/precision-ag-technology/operations-center/)
- [Climate FieldView](https://climate.com/en-us.html)
- [Agworld](https://www.agworld.com/)
- [Farmbrite](https://www.farmbrite.com/)
- [Cropwise](https://www.cropwise.com/)
- [Direção criativa Aegro extraída](docs/references/aegro-creative-direction.md)
- [Inventário de páginas Aegro](docs/references/aegro-page-inventory.md)
- [Brief de handoff Aegro → Impeccable](docs/references/aegro-impeccable-brief.md)

## 19. Plano de implantação

Este documento está pronto para orientar a implantação visual, mas a interface ainda precisa ser migrada para esta linguagem. A ordem abaixo evita que cada tela crie uma interpretação própria da marca.

### Fase 1 — Fundação visual

Atualizar primeiro:

- `app/globals.css`;
- `app/layout.tsx`;
- `tailwind.config.ts`;
- `components.json`.

Criar uma única fonte de verdade para cores, tipografia, espaçamento, raios, sombras, foco, estados e modo campo. Os tokens OLHO devem alimentar os tokens semânticos do shadcn/ui. Os tokens antigos `verde/cinza/creme`, classes ad hoc de `stone/emerald` e estilos duplicados devem ser migrados gradualmente até não existirem dois sistemas concorrentes.

Carregar os papéis tipográficos definidos neste documento: Fraunces para assinatura e pausa editorial, Geist Sans para operação e IBM Plex Mono para dados utilitários. A fonte não deve ser escolhida por disponibilidade do framework, mas pela função que exerce na leitura.

### Fase 2 — Primitivos e estados

Refatorar ou substituir os componentes base antes das telas compostas:

- Button;
- Input;
- Select;
- Dialog;
- Table;
- Badge;
- Tooltip;
- Tabs;
- Skeleton;
- Toast.

Cada primitivo deve ter anatomia, variantes, foco visível, pressed, disabled, erro, carregamento e comportamento mobile documentados. O shadcn/ui fornece acessibilidade e comportamento; os tokens e a linguagem OLHO fornecem personalidade.

### Fase 3 — Shell da aplicação

Implantar o shell compartilhado em `components/dashboard/shell/`:

- rail lateral;
- Pulse Header;
- Topbar contextual;
- Farm Context Switcher;
- status Online, Sincronizando e Offline;
- busca global;
- navegação mobile;
- modo campo.

O shell deve ser validado antes da expansão dos módulos. Se o shell estiver correto, as telas passam a parecer uma plataforma única em vez de uma coleção de páginas.

### Fase 4 — Primeira fatia vertical

A primeira entrega funcional deve atravessar a jornada:

`Dashboard → Financeiro → Lançar NF`

Essa fatia demonstra o diferencial do OLHO: visão macro, decisão financeira e entrada operacional. Ela deve usar os componentes proprietários Decision Strip, Signal Tile, Field Ledger, Horizon Timeline, Evidence Panel e Copilot Answer, sempre alimentados pelos dados reais e pelos schemas do produto.

Nenhuma tela de demonstração deve fabricar métricas, usuários, documentos ou resultados. Quando não houver dado, usar o Quiet Empty State e explicar a próxima ação.

### Fase 5 — Expansão por módulos

Depois da primeira fatia, seguir nesta ordem:

1. Documentos;
2. Clima;
3. Rebanho;
4. Mapa;
5. Relatórios;
6. Copilot;
7. Perfil e assinatura;
8. Auth;
9. Home e páginas públicas.

Cada módulo deve receber um brief de superfície antes do código: objetivo, usuário, tarefa principal, dados necessários, estados, componentes proprietários, conteúdo e critérios de aceite.

### Fase 6 — Validação de lançamento

Antes de considerar uma superfície pronta, validar desktop e mobile, teclado, foco, contraste, `prefers-reduced-motion`, números grandes, textos longos, estados vazios, erro, sucesso, offline e sincronização. Fazer uma rodada consolidada de screenshots e corrigir os problemas encontrados em lote.

## 20. Sistema de imagens, ícones e vetores

Os assets devem tornar o produto vivo sem transformá-lo em uma colagem de imagens genéricas. Cada asset precisa responder a uma função de produto, de marca ou de orientação.

### Imagens editoriais

A skill de geração de imagens pode ser usada para criar referências e assets editoriais de marketing, desde que o prompt siga o mundo Pulso de Campo:

- pessoas trabalhando e tomando decisões, não poses publicitárias vazias;
- propriedades rurais brasileiras em contexto real;
- equipamentos, documentos, telas e gestos de trabalho;
- luz natural e composição documental;
- paleta de papel, pine, sage, clay e amber;
- espaço negativo previsto para texto e CTA;
- proporções definidas antes da geração: 16:9 para hero, 4:5 para editorial e 1:1 para cards ou avatar.

Não gerar texto legível, logo, número, dado, dashboard falso ou promessa factual dentro de uma imagem. Texto e UI devem ser renderizados pelo produto. A imagem final deve ter origem registrada, alt text, recorte responsivo e versão otimizada em WebP ou AVIF quando for raster.

O banco de imagens deve evitar pôr do sol genérico, drone sem contexto, trabalhador posando para a câmera, plantação abstrata e imagens que poderiam pertencer a qualquer software agropecuário. Quando uma fotografia real do produto ou do cliente for mais confiável, ela tem prioridade sobre a geração.

### Ícones

Ícones de produto devem ser SVG determinísticos, preferencialmente derivados de Lucide quando o significado já existir. Ícones proprietários devem seguir:

- canvas de `24 × 24`;
- stroke padrão de `1.75px` ou `2px`;
- `round` em linecap e linejoin;
- um gesto visual por ícone;
- preenchimento sólido apenas para estado, seleção ou marca pontual;
- sem emoji, brilho, 3D ou metáfora agrícola decorativa;
- nomes semânticos e acessíveis, com `aria-hidden` apenas quando houver texto equivalente.

Os ícones próprios devem nascer como vetor e permanecer editáveis. A família inicial deve cobrir fazenda, talhão, lote, caixa, documento, nota fiscal, fornecedor, clima, rebanho, mapa, alerta, sincronização e decisão.

### Vetores e ilustrações funcionais

Os vetores do OLHO devem explicar relações reais:

- limites de talhão;
- trajetos e conexões de mapa;
- fluxo de ingestão de documento;
- ciclo de caixa;
- linha temporal;
- origem, evidência e próxima ação;
- estados de sincronização.

O vetor não deve ser usado como textura de fundo ou enfeite. A Linha de Horizonte só existe quando conecta informação. Ilustrações devem ser exportáveis em SVG, ter contraste suficiente e possuir uma versão simplificada para mobile e modo campo.

### Organização e governança dos assets

Organizar os arquivos por função, não por ferramenta:

- `public/assets/olho/editorial/` para imagens;
- `public/assets/olho/icons/` para SVGs;
- `public/assets/olho/diagrams/` para vetores funcionais;
- `public/assets/olho/og/` para compartilhamento e metadados.

Todo asset precisa ter nome estável, origem, licença ou indicação de geração, descrição alternativa, proporção e superfície de uso. A biblioteca Figma deve apontar para os mesmos nomes e tokens usados no código.

## 21. Orquestração das skills e ferramentas

As ferramentas não substituem direção de arte; cada uma tem uma responsabilidade clara:

- **Impeccable:** shape, new-work, critique, audit, harden e polish das superfícies;
- **Frontend Design da Anthropic:** decisões de composição, tipografia, conteúdo e risco visual específico do OLHO;
- **shadcn/ui:** primitivas acessíveis, variantes e comportamento base;
- **Motion.dev:** transições e feedback de estado conforme a gramática de motion deste documento;
- **Figma Skill e Figma MCP:** contexto, biblioteca de tokens, componentes, telas compostas e comparação visual;
- **imagegen:** imagens editoriais, referências e variações visuais raster;
- **browser:** pesquisa de referência e validação visual no navegador;
- **Mobbin:** referência opcional de padrões de produto. Não está disponível como MCP nesta sessão e não deve ser tratado como dependência ou bloqueio.

O fluxo ideal é: definir direção → criar tokens → montar biblioteca → construir uma superfície → validar no navegador → capturar feedback → consolidar no código e no Figma. Não gerar dezenas de variações sem critério de seleção.

Para uma superfície ser consolidada, a mesma versão de tokens, componente e conteúdo deve existir no código e na biblioteca Figma. Se o Figma MCP não estiver exposto, registrar a comparação como pendente; não afirmar paridade visual por suposição.

## 22. Critérios anti-IA

O produto será considerado visualmente coerente quando:

- a identidade puder ser reconhecida sem depender de gradientes ou efeitos futuristas;
- a primeira leitura começar pelo estado e pela decisão, não pelo chatbot;
- recomendações de Copilot exibirem fonte, contexto, confiança e ação;
- nenhuma cor, animação ou ilustração existir apenas para preencher espaço;
- o conteúdo usar verbos concretos e dados verificáveis;
- as telas tiverem ritmo, densidade e assimetria intencionais;
- componentes semelhantes compartilharem estrutura, mas não forem repetidos como uma grade automática;
- o produto funcionar bem sem animação, imagem decorativa ou modo escuro;
- a interface continuar clara em baixa conectividade, tela pequena e ambiente externo.

O sinal de qualidade não é parecer feito por IA nem parecer futurista. É parecer uma ferramenta brasileira, confiável e cuidadosamente construída para decisões rurais complexas.

## 23. Checklist de prontidão

### Já disponível

- [x] `components.json` inicializado para shadcn/ui;
- [x] pacote `motion` instalado;
- [x] Figma Skill instalada;
- [ ] Figma MCP disponível nesta sessão;
- [x] Frontend Design Skill da Anthropic instalada;
- [x] Impeccable disponível;
- [x] skill de geração de imagens disponível.
- [x] browser disponível para inspeção e validação local;
- [x] Fraunces, Geist Sans e IBM Plex Mono conectadas em `app/layout.tsx`;
- [x] tokens OLHO mapeados para os tokens semânticos do shadcn/ui;
- [x] estrutura inicial do shell responsivo implantada (rail, topbar, seletor de fazenda, busca e modo campo);
- [x] rotas da fatia Dashboard → Financeiro → Lançar NF e seus componentes principais criados;
- [x] briefs iniciais de superfície centralizados em `docs/SURFACE_BRIEFS.md`;
- [x] brief executável da Home pública definido com imagem editorial, motion, tipografia, ícones, prompt inicial e critérios de aceite;
- [x] diagrama funcional Linha de Horizonte e a estrutura de governança de assets criados;
- [x] homepage usa Motion.dev para entrada e feedback visual, com fallback global para `prefers-reduced-motion`;
- [x] Lucide é a biblioteca de ícones de base e o diagrama da homepage tem texto alternativo;
- [x] `type-check` e `build` executados com sucesso em 2026-09-02.

### Ainda necessário antes do lançamento visual

- [ ] substituir o sistema antigo de tokens por tokens OLHO sem duplicidade;
- [ ] migrar os primitivos e seus estados;
- [ ] criar a primeira fatia Dashboard → Financeiro → Lançar NF;
- [ ] definir briefs de todas as superfícies;
- [ ] criar biblioteca de componentes e variáveis no Figma;
- [ ] criar biblioteca de ícones e vetores SVG;
- [ ] produzir e documentar assets editoriais;
- [ ] registrar origem e licença dos assets;
- [ ] validar acessibilidade, performance, responsividade e motion;
- [ ] garantir que todas as métricas e estados venham de dados reais;
- [ ] rodar `type-check`, `build` e a validação visual consolidada;
- [ ] revalidar fluxos Autonoma quando qualquer modelo ou caminho de criação for alterado.

### Lacunas de aceite que bloqueiam os itens parciais

- [ ] remover aliases `verde/cinza/creme` e classes ad hoc (`stone`, `emerald`, `zinc`, `purple` e `violet`) para eliminar os dois sistemas concorrentes de cor;
- [ ] fechar a matriz de estados dos primitivos: teclado, foco, Escape e foco retido em diálogos, erro anunciado, loading, disabled e mobile;
- [ ] completar o status do shell com `Online`, `Sincronizando` e `Offline`, incluindo recuperação após perda de rede;
- [ ] validar a fatia vertical contra dados reais em todos os estados e confirmar o contrato do Copilot (fonte, contexto, confiança, ação e insuficiência de dados);
- [ ] completar cada brief com objetivo, componentes proprietários, conteúdo, critérios de aceite e viewports de validação;
- [ ] publicar variáveis, componentes e variantes correspondentes no Figma e comparar uma tela composta por superfície;
- [ ] documentar origem/licença, alt text, proporção e uso de cada asset publicado;
- [ ] executar validação visual consolidada em desktop e mobile, com teclado, contraste, zoom, modo campo, baixa conectividade e `prefers-reduced-motion`;
- [ ] medir orçamento de performance por superfície (LCP, INP, CLS, peso de imagem e comportamento em rede lenta);
- [ ] acionar e registrar o ciclo completo criar → usar → teardown do endpoint Autonoma quando houver alteração de modelo ou caminho de criação.

### Imagens, motion, tipografia e ícones

- [ ] definir um brief editorial por imagem antes de gerar: superfície, mensagem, proporção, espaço negativo, público, risco de representação e critério de seleção;
- [ ] produzir no máximo uma imagem editorial candidata por superfície inicial, revisar origem, alt text, recorte, WebP/AVIF e peso antes de publicar; não preencher telas do produto com raster decorativo;
- [ ] registrar o prompt final, a indicação de geração ou licença e a decisão de uso de cada imagem em `public/assets/olho/editorial/`;
- [ ] substituir ou justificar a deriva infinita do dossiê da homepage: movimento contínuo só é aceito se comunicar estado; caso contrário, usar entrada de contexto estática após a chegada;
- [ ] criar um registro de motion por componente contendo gatilho, duração, easing, estado estático equivalente e teste com `prefers-reduced-motion`;
- [ ] limitar `animate-pulse` e `animate-ping` a atualização real, processamento ou indisponibilidade; nenhum alerta deve piscar sem mudança de estado;
- [ ] transformar a escala tipográfica em tokens reutilizáveis (papel, tamanho, line-height, tracking e breakpoint), em vez de depender apenas de classes locais;
- [ ] auditar títulos, labels, tabelas e números para garantir Fraunces apenas em pausa editorial, Geist na operação e Plex Mono em dados comparáveis;
- [ ] criar a família de ícones OLHO que ainda não existe em `public/assets/olho/icons/`, começando por fazenda, talhão, lote, caixa, documento, NF, fornecedor, clima, rebanho, mapa, alerta, sincronização e decisão;
- [ ] substituir cores e metáforas genéricas remanescentes nos ícones e indicadores por tokens e estados OLHO, mantendo Lucide quando o significado já existir.

## 24. Critérios de aceite ainda ausentes do sistema

As diretrizes acima definem uma identidade forte; os contratos abaixo impedem que ela se perca na implementação. Cada superfície nova deve responder a estes pontos no seu brief e na revisão de PR.

### Acessibilidade e operação em campo

- navegação integral por teclado, ordem de foco coerente e foco visível em qualquer contraste;
- diálogo, drawer e busca fecham com `Escape`, devolvem o foco ao gatilho e não deixam o foco escapar para trás;
- mensagens de loading, sucesso, erro, sincronização e atualização são anunciadas sem depender apenas de cor ou animação;
- mapa e gráfico têm resumo textual, tabela ou lista equivalentes quando a visualização não for operável;
- em modo campo e a 200% de zoom, a tarefa principal continua legível, tocável e executável;
- quando estiver offline, o usuário sabe o que foi salvo localmente, o que aguarda envio, a última atualização e como resolver conflito de sincronização.

### Confiança, permissões e Copilot

- toda recomendação do Copilot informa fonte com link ao registro, recorte temporal, atualização, confiança, limitação e ação reversível quando aplicável;
- dados insuficientes, fonte indisponível ou confiança baixa impedem linguagem prescritiva e oferecem um próximo passo verificável;
- o estado de permissão explica por que uma ação está indisponível e direciona ao responsável, sem revelar dados de outra fazenda;
- ações destrutivas explicam impacto, pedem confirmação proporcional e oferecem desfazer ou histórico quando tecnicamente possível.

### Qualidade de implementação e validação

- cada superfície define os viewports de aceite: `320px`, `768px`, `1024px` e `1440px`, além de modo campo quando aplicável;
- contraste de texto e controles deve atender WCAG AA; estados sem cor têm rótulo, ícone ou padrão equivalente;
- toda tela declara uma fonte de verdade de dados e um estado vazio honesto; demonstrações públicas não exibem métricas, pessoas ou resultados fabricados;
- a validação de lançamento combina `type-check`, build, testes de fluxo relevantes, auditoria de acessibilidade/performance e screenshots comparativos aprovados;
- qualquer alteração em schema, modelo ou fluxo que crie dados atualiza a factory/recipe correspondente e revalida o ciclo Autonoma completo.

## 25. Homepage — implementação da direção Pulso de Campo (2026-09-02)

A homepage agora apresenta a operação por contexto, sem métricas demonstrativas, depoimentos ou promessas sem fonte. O primeiro viewport usa a composição “Dossiê de operação”: headline editorial à esquerda e um painel de origem → conferência → conexão → rastreabilidade à direita. A linha de horizonte é o diagrama SVG funcional `public/assets/olho/diagrams/field-horizon.svg`, com alt text e sem texto comercial embutido.

As interações principais são o menu responsivo, abas de fluxos operacionais e FAQ com estados ARIA. A homepage já aplica entrada curta de contexto e pulso de disponibilidade, ambos com estado estático equivalente em `prefers-reduced-motion`. A deriva contínua atual do dossiê precisa ser convertida em movimento ligado a estado ou removida antes do lançamento visual, pois não pode existir apenas como atmosfera. A superfície usa `motion/react` apenas no dossiê, mantendo a informação legível sem animação.

O asset é autorado como diagrama vetorial de produto (não raster gerado): origem, leitura, contexto e ação são os únicos marcadores. A geração raster editorial fica reservada para quando o ambiente de ImageGen estiver disponível; nenhum placeholder fotográfico ou imagem genérica foi usado como promessa.
