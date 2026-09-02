# Briefs de superfície — Pulso de Campo

Cada módulo mantém a mesma pergunta: o que mudou, por que importa e o que faço agora? Dados, estados vazios e ações devem ser provenientes dos serviços e schemas do produto.

| Superfície | Usuário e tarefa principal | Dados necessários | Estados essenciais |
|---|---|---|---|
| Dashboard | Gestor; entender o estado do dia e abrir a próxima decisão | fazenda, lançamentos, animais, documentos, clima | carregando, vazio, erro, offline, decisão disponível |
| Financeiro | Gestor financeiro; comparar entradas e despesas e auditar registros | `FinancialSummary`, `FinancialEntry[]` | sem lançamentos, filtros sem resultado, exportação, erro |
| Lançar NF | Operador; importar ou registrar uma nota com conferência | XML, categorias, `CreateFinancialEntryDTO` | arquivo inválido, extração parcial, confirmação, erro de gravação |
| Documentos | Gestor; encontrar vencimentos e manter evidências válidas | `DocumentRecord[]` | sem documentos, vencido, vencendo, atualizado |
| Clima | Operador de campo; decidir janela de operação | `AgroClimaticMetrics` | sem coordenadas, sem rede, janela favorável/restrita |
| Rebanho | Zootecnista; acompanhar lote, peso e movimentos | `Animal[]`, `HerdMetrics` | sem animais, peso ausente, erro de sincronização |
| Mapa | Gestor; relacionar talhão, localização e tarefa | coordenadas e limites reais | localização ausente, camada indisponível, seleção |
| Relatórios | Gestor; filtrar e exportar uma leitura confiável | dados agregados dos módulos | sem dados, filtros, exportação concluída |
| Copilot | Gestor; interpretar evidências e executar uma ação | contexto interno e fontes | confiança, fontes, dados insuficientes |
| Conta e assinatura | Proprietário; administrar segurança, plano e permissões | perfil, assinatura, permissões | carregando, alteração salva, erro |
| Home | Visitante; entender o produto sem promessa falsa e decidir se cria acesso | copy factual, fluxos reais do produto, asset editorial documentado | loading, menu mobile, FAQ, motion reduzido, conteúdo sem métricas inventadas |
| Auth | Visitante; entrar ou criar acesso com segurança | copy factual e fluxo Supabase | erro, loading, recuperação, permissão, conteúdo sem métricas inventadas |

## Home pública — brief executável v1

### Assunção de escopo

Como o popup de escolha não estava disponível nesta tarefa, este brief começa pela Homepage em formato executável. A decisão pode ser revisada antes de gerar imagem ou alterar código.

### Job, público e modo

- **Modo:** Persuade, com disciplina de produto operacional.
- **Público:** proprietário, gestor rural, financeiro ou responsável administrativo de fazendas brasileiras que sente perda de contexto entre documentos, caixa, rebanho, clima e decisões.
- **Situação de chegada:** visitante ainda não confia em promessa de software; precisa reconhecer que o OLHO entende rotina, evidência e responsabilidade operacional.
- **Tarefa principal:** entender em menos de um viewport que o OLHO conecta origem do dado, leitura e próxima ação; depois escolher `Criar acesso` ou explorar os fluxos.

### Resultado e prova

- A primeira leitura deve começar por estado e decisão, não por IA.
- A prova principal é o "Dossiê de operação": origem → conferência → conexão → rastreabilidade.
- A homepage não deve usar números fabricados, dashboard falso, logos de clientes inexistentes, depoimentos sem fonte ou imagens que pareçam banco genérico.
- O Copilot aparece como confiança e evidência, não como personagem, orbe, mascote ou espetáculo futurista.

### Direção selecionada

**Dossiê de campo em papel vivo:** a página parece uma peça de trabalho confiável, com calor de papel e precisão de sala de controle. O risco visual permitido é trocar o hero SaaS clássico por um documento operacional composto: texto editorial de alto impacto, um painel de fluxo auditável e uma imagem documental só quando ela provar contexto real.

Consequência de implementação:

- manter o hero assimétrico, mas impedir que o painel vire card decorativo;
- a Linha de Horizonte deve carregar relação entre origem, leitura, contexto e ação;
- imagem raster só entra se reforçar trabalho real no Brasil e deixar a interface mais confiável do que o diagrama sozinho.

### Conteúdo e sequência

1. Hero: promessa concreta, CTA principal, CTA secundário e evidência curta.
2. Prova de produto: dossiê ou fluxo real antes de explicação longa.
3. Plataforma: módulos como relações operacionais, não grade de recursos.
4. Fluxos: entrada fiscal, rebanho e clima com origem, conferência e ação.
5. Inteligência: fonte, contexto, limite e ação; sem teatralizar IA.
6. Segurança: propriedade ativa, registro consultável e permissão clara.
7. Conversão: criar acesso pela operação real, não por demonstração genérica.

### Brief de imagem editorial

- **Superfície:** Home pública, hero ou faixa de prova logo após o hero.
- **Função:** humanizar a operação e mostrar contexto brasileiro real sem virar fotografia decorativa.
- **Mensagem:** há uma pessoa responsável conferindo um registro ou decisão rural com evidência à mão.
- **Proporção:** `16:9` para hero amplo; preparar recortes `4:5` mobile e `1:1` social somente depois de aprovar a imagem base.
- **Composição:** cena documental, plano médio, mãos e superfície de trabalho visíveis; espaço negativo suficiente para sobreposição ou corte, mas sem texto dentro da imagem.
- **Ambiente:** escritório de fazenda, galpão administrativo, mesa de conferência ou área de apoio próxima ao campo; Brasil plausível sem caricatura.
- **Sinais permitidos:** documento fiscal impresso sem texto legível, tablet ou notebook sem UI falsa, rádio, mapa simples, caderno de campo, janela com luz natural, material de trabalho real.
- **Sinais proibidos:** pôr do sol genérico, drone abstrato, trabalhador posando, chapéu como fantasia, dashboard inventado, logo, texto legível, números ou promessa factual.
- **Critério de seleção:** a imagem deve parecer um registro confiável de trabalho, não campanha publicitária agro.

Prompt inicial para imagegen:

```text
Use case: photorealistic-natural
Asset type: Homepage hero editorial image for OLHO, a Brazilian rural management product
Primary request: candid documentary photo of a rural operations manager reviewing a farm document and a tablet during a real work moment
Scene/backdrop: administrative room on a Brazilian farm, practical desk near field operations, natural daylight, grounded rural context without stereotypes
Subject: adult professional focused on checking evidence, hands visible with paper document and tablet or notebook nearby, no direct pose to camera
Style/medium: photorealistic documentary photography, natural color, real material texture, subtle film grain
Composition/framing: wide 16:9 medium shot with useful negative space and safe crop for responsive layout; the work surface and evidence path must be readable as context, not as literal text
Lighting/mood: calm morning or late afternoon natural light, competent and trustworthy, not dramatic
Color palette: warm paper, deep pine green, muted sage, clay and amber accents only if naturally present
Materials/textures: worn paper, matte device screen without readable UI, wood or metal desk, practical field objects
Constraints: no readable text, no logos, no watermarks, no fake dashboard, no fabricated metrics, no futuristic effects, no glamour retouching
Avoid: sunset hero cliché, drone view, staged advertising pose, generic stock agriculture, neon green, purple AI glow, holograms, mascots
```

### Motion

- **Entrada de contexto:** hero e dossiê podem entrar com deslocamento pequeno, duração curta e easing de desaceleração.
- **Pulso de atualização:** permitido apenas em status real de disponibilidade, sincronização, ingestão ou atualização.
- **Expansão de evidência:** tabs de fluxo e FAQ devem preservar origem espacial e funcionar sem animação.
- **Correção obrigatória:** a deriva infinita atual do dossiê deve ser removida ou trocada por movimento acionado por estado. Movimento contínuo sem mudança de informação não passa nos critérios anti-IA.
- **Reduced motion:** todo movimento precisa ter estado estático equivalente e manter hierarquia, foco e CTA visíveis.

### Tipografia

- **Fraunces:** somente logo, H1 e títulos de pausa editorial; nunca labels, tabs, FAQ, tabela ou navegação.
- **Geist Sans:** navegação, CTAs, corpo, módulos, FAQ e toda operação.
- **IBM Plex Mono:** reservado para metadados reais quando houver identificadores, datas, coordenadas ou códigos; não usar como fantasia tecnológica na homepage.
- **Aceite:** criar tokens de escala para hero, H2, corpo, label, CTA e metadado antes de expandir a página.

### Ícones e vetores

- **Base:** manter Lucide para ações e conceitos reconhecíveis.
- **Ícones próprios necessários nesta superfície:** origem, conferência, conexão, rastreabilidade, decisão e sincronização.
- **Tratamento:** `24 × 24`, stroke `1.75px` ou `2px`, round caps/joins, sem preenchimento decorativo, sem emoji, sem 3D.
- **Vetor funcional:** `field-horizon.svg` continua válido se a Linha de Horizonte mantiver relação informativa. Se virar textura, deve ser removido.

### Estados e ranges

- menu mobile aberto/fechado;
- FAQ expandido/recolhido;
- tabs de fluxos com 3 a 6 fluxos;
- hero sem imagem raster aprovada;
- hero com imagem raster aprovada;
- `prefers-reduced-motion`;
- baixa conectividade com asset carregando lentamente;
- textos longos em português;
- viewport `320px`, `768px`, `1024px` e `1440px`.

### Critérios de aceite

- [x] superfície escolhida para o primeiro brief executável;
- [x] função da imagem editorial definida antes da geração;
- [x] prompt inicial registrado sem texto, logo, UI falsa ou métricas fabricadas;
- [x] decisão de motion registrada com bloqueio para deriva infinita decorativa;
- [x] papéis de Fraunces, Geist Sans e IBM Plex Mono definidos para a superfície;
- [x] necessidades iniciais de ícones próprios listadas;
- [ ] gerar uma candidata raster e revisar antes de publicar;
- [ ] registrar asset final com origem, prompt, licença/indicação de geração, alt text, proporção, peso e superfície de uso;
- [ ] converter imagem final para WebP/AVIF e validar recortes desktop/mobile;
- [ ] remover ou refatorar a deriva infinita do dossiê;
- [ ] criar tokens tipográficos reutilizáveis da homepage;
- [ ] criar SVGs próprios da primeira família de ícones OLHO;
- [ ] validar contraste, teclado, foco, reduced motion, LCP/CLS e screenshots em `320px`, `768px`, `1024px` e `1440px`.

### Decisões abertas antes de gerar a imagem

- confirmar se a primeira imagem deve entrar no hero imediatamente ou em uma faixa de prova abaixo do hero;
- confirmar se a cena deve privilegiar documento fiscal, rebanho, clima/operação ou uma mesa de decisão integrada;
- decidir se a imagem precisa representar uma pessoa específica fornecida pelo cliente ou apenas uma cena editorial gerada.

---

## Documentos — brief executável

### Job, público e modo
- **Modo:** Operate. O gestor precisa achar vencimentos, ver saúde documental e abrir a próxima ação.
- **Público:** gestor rural, contador, administrador que responde por vigência de contratos, licenças, certidões.
- **Tarefa principal:** em um olhar, saber o que vence, o que está expirado e qual documento abrir para renovar ou anexar evidência.

### Dados e componentes proprietários
- **Fonte:** `DocumentsService.loadDocuments(farmId)` → `DocumentRecord[]`
- **Componentes:** `DecisionStrip` (vencido/vencendo), `SignalTile` (contagem válidos), `HorizonTimeline` (histórico de emissão/renovação), `EvidencePanel` (fonte do cadastro), `QuietEmptyState` (sem documentos), `DocumentCardGrid` ou `FieldLedger` (tabela densa).

### Estados e copy
| Estado | Título | Descrição | Ação |
|---|---|---|---|
| `expired` | "Documento vencido" | "Pode interromper operação ou fiscalização." | Renovar / Anexar evidência |
| `expiring_soon` | "Vencimento próximo" | "Faltam X dias para expirar." | Programar renovação |
| `valid` | "Em dia" | "Válido até DD/MM/AAAA." | — |
| vazio | "Nenhum cadastro" | "Cadastre o primeiro documento para começar o controle." | Cadastrar documento |

### Regras de motion
- Entrada de contexto ao carregar a lista.
- Pulso de atualização quando `expiresOn` cruza o limite de 30 dias.
- Expansão de evidência ao clicar no card/linha → abre `DocumentDialog`.

### Acessibilidade
- Tabela com `scope="col"`, resumo textual de contagem por status.
- Foco visível, `Escape` fecha dialog, ordem de tab coerente.
- `prefers-reduced-motion`: estado estático equivalente.

### Critérios de aceite
- [ ] `DecisionStrip` aparece no topo se houver `expired` ou `expiring_soon`.
- [ ] `SignalTile` reflete contagem real (válidos / vencidos / a vencer).
- [ ] Lista/table permite ordenar por vencimento, tipo, status.
- [ ] Exportação CSV/PDF dos filtros atuais.
- [ ] `QuietEmptyState` explica o que falta e aponta para cadastro.
- [ ] Validado em 320/768/1024/1440, modo campo, reduced motion.

---

## Clima — brief executável

### Job, público e modo
- **Modo:** Operate. Operador de campo decide janela de pulverização, plantio, colheita.
- **Público:** aplicador, engenheiro agrônomo, gestor de operações.
- **Tarefa principal:** ler condição agora, janela de ação (Delta T, vento, chuva) e abrir detalhe se precisar comparar histórico.

### Dados e componentes
- **Fonte:** `WeatherService.fetchWeather({latitude, longitude, city, state})` → `AgroClimaticMetrics`
- **Componentes:** `WeatherCurrentCard` (condição agora + THI + Delta T), `SprayingAdvisoryCard` (janela + recomendação), `Forecast7Days` (tendência), `SignalTile` no dashboard.

### Copy por janela
| THI | Label | Ação |
|---|---|---|
| < 72 | Conforto térmico | Operação normal |
| 72–78 | Alerta leve | Monitorar animais |
| 78–88 | Estresse moderado | Evitar manejo intensivo |
| > 88 | Estresse severo | Suspender atividade, oferecer sombra/água |

| Delta T | Vento | Recomendação |
|---|---|---|
| 2–8 | 3–15 km/h | Favorável |
| fora | ou > 15 km/h | Restrita / Não recomendada |

### Motion
- Entrada de contexto (cards entram em sequência).
- Pulso quando `spraying.recommendation` muda de favorável para restrita.
- Reduced motion: cards estáticos com cor/texto.

### Critérios de aceite
- [ ] Condição agora (temp, umidade, vento, chuva) visível sem scroll.
- [ ] THI bovino calculado e classificado.
- [ ] Delta T e janela de pulverização com recomendação textual.
- [ ] Previsão 7 dias colapsável.
- [ ] Se sem coordenadas → `QuietEmptyState` orienta cadastrar localização.
- [ ] Validado offline (última leitura cacheada com timestamp).

---

## Rebanho — brief executável

### Job, público e modo
- **Modo:** Operate. Zootecnista/gestor acompanha lote, peso, movimentos, saúde e rentabilidade.
- **Público:** zootecnista, gerente de pecuária, proprietário.
- **Tarefa principal:** em uma visão, ver lote ativo, peso médio, pressão de pastagem, eventos recentes e abrir detalhe do animal.

### Dados e componentes
- **Fonte:** `HerdService.loadHerd(farmId)` → `Animal[]`, `calculateHerdMetrics`
- **Componentes:** `HerdKPICards` (cabeças, matrizes, reprodutores, cria, peso médio, pressão), `AnimalTable` (lista densa com filtro, ordenação, paginação), `AnimalDialog` (criar/editar), `HorizonTimeline` (histórico do lote), `SignalTile` no dashboard.

### Estados
| Estado | Copy | Ação |
|---|---|---|
| vazio | "Nenhum animal cadastrado" | "Registre o primeiro lote para acompanhar peso, movimentos e saúde." |
| peso ausente | "Peso não informado" | "Registre pesagem para calcular média e ganho." |
| erro sync | "Falha ao sincronizar" | "Tente novamente ou verifique conexão." |

### Motion
- Entrada de contexto (KPIs → tabela).
- Pulso quando novo animal ou pesagem chega via sync.
- Tabela: `prefers-reduced-motion` remove animações de linha.

### Critérios de aceite
- [ ] 4 KPIs principais + pressão de pastagem (se `pasture_hectares`).
- [ ] Tabela com busca por brinco, categoria, status; ordenação por peso, nascimento.
- [ ] Dialog de animal cria/edita com validação (brinco único, categoria válida).
- [ ] Timeline do lote mostra nascimento, movimentações, pesagens, ocorrências.
- [ ] Exportação CSV da tabela filtrada.
- [ ] Validado modo campo (alvos 48px, tipografia maior).

---

## Mapa — brief executável

### Job, público e modo
- **Modo:** Operate. Gestor visualiza limites, camadas, estado atual e liga para tarefa.
- **Público:** gestor, agrônomo, operador de campo.
- **Tarefa principal:** ver talhões, identificar área, criar/editar limite, abrir tarefa vinculada.

### Dados e componentes
- **Fonte:** `FarmAreasService` (GeoJSON Polygon WGS84), `Farm` (lat/lon)
- **Componentes:** `SmartMapView` (Leaflet), camadas base (OSM, satélite), desenho de polígono, lista de áreas (`FarmArea[]`), `SignalTile` no dashboard.

### Interações
1. Selecionar área → destaca no mapa + abre painel lateral com nome, tipo, cultura, área (ha).
2. Desenhar novo talhão → 3+ pontos → `Concluir desenho` → salva via `saveArea`.
3. Editar → arrastar vértices → salva.
4. Arquivar → soft delete (`deleted_at`).
5. Link para tarefa (ex: pulverização no talhão X).

### Permissões
- `map.read`: viewer, manager, owner veem.
- `map.write`: manager, owner criam/editam/arquivam.

### Motion
- Pan/zoom suaves (Leaflet nativo).
- Desenho: feedback visual de vértices, linha temporária.
- Reduced motion: desativa transições de painel.

### Critérios de aceite
- [ ] Mapa carrega com centro na fazenda (lat/lon) ou fit bounds das áreas.
- [ ] Camadas: base OSM, satélite, limites da propriedade.
- [ ] Lista de áreas sincronizada com seleção no mapa.
- [ ] Desenho exige 3+ pontos, valida geometria (não auto-intersecta).
- [ ] Área calculada em hectares exibida no painel.
- [ ] Offline: última geometria cacheada, aviso de sincronização pendente.
- [ ] Reduced motion testado.

---

## Relatórios — brief executável

### Job, público e modo
- **Modo:** Operate/Read. Gestor filtra, compara e exporta leitura confiável.
- **Público:** gestor financeiro, contador, proprietário, consultor.
- **Tarefa principal:** montar visão (financeiro, rebanho, documentos, clima) com filtros de período, fazenda, categoria e exportar CSV/PDF.

### Dados e componentes
- **Fontes:** agregações de `FinanceService`, `HerdService`, `DocumentsService`, `WeatherService`
- **Componentes:** `ReportsView` (filtros + tabela + gráficos), `FinancialCharts`, `FinancialLedgerTable`, `Table` primitivo, exportação.

### Filtros obrigatórios
- Período (início/fim, presets: mês, trimestre, ano, safra)
- Fazenda (se multi-fazenda)
- Categoria financeira / tipo de documento / status / cultura

### Exportação
- CSV: headers localizados, números tabulares, encoding UTF-8 BOM.
- PDF: layout A4 retrato, cabeçalho com fazenda/período, rodapé com paginação e hash de integridade.

### Critérios de aceite
- [ ] Filtros aplicam em < 500ms (dados já agregados no server).
- [ ] Tabela densa com ordenação, paginação, resumo por coluna.
- [ ] Gráficos usam tokens OLHO (`chart-color-1..6`), sem donut ornamental.
- [ ] Exportação CSV/PDF abre corretamente no Excel/LibreOffice.
- [ ] `QuietEmptyState` se sem dados no período.
- [ ] Validado 320/768/1024/1440, teclado, reduced motion.

---

## Copilot — brief executável

### Job, público e modo
- **Modo:** Operate. Gestor pergunta, recebe interpretação com fonte, confiança e ação.
- **Público:** gestor rural que precisa de síntese rápida sem abrir 5 telas.
- **Tarefa principal:** pergunta em linguagem natural → resposta curta + fontes internas + nível de confiança + ação executável (link para registro).

### Contrato de resposta
```typescript
interface CopilotAnswer {
  answer: string;           // 1–3 frases, verbo no imperativo ou indicativo
  confidence: 'high' | 'medium' | 'insufficient_data';
  sources: string[];        // IDs/rotas dos registros internos (financial_entries, animals, documents, weather)
  action?: { href: string; label: string }; // link para evidência ou próxima tela
}
```

### Regras de copy
| Confiança | Prefixo | Exemplo |
|---|---|---|
| high | "Com base nos lançamentos de maio..." | "A despesa com suplementação subiu 18% vs abril. Ver detalhes por fornecedor." |
| medium | "Os dados sugerem..." | "Há indícios de aumento nos custos de insumos. Confira a categoria 'Suplementação'." |
| insufficient_data | "Não há informação suficiente para concluir." | "Cadastre pelo menos 3 lançamentos na categoria para que eu possa comparar." |

### Componentes
- `CopilotChat` (interface de chat), `CopilotAnswer` (card de resposta), `CopilotPaywall` (se trial/expirado).

### Motion
- Entrada de contexto (resposta aparece com `olho-rise`).
- Pulso quando nova resposta chega.
- Streaming: tokens aparecem progressivamente (Motion.dev `animate`).
- Reduced motion: resposta completa instantânea.

### Critérios de aceite
- [ ] Resposta sempre cita fontes (ex: "financial_entries: 3 registros de mai/2026").
- [ ] `insufficient_data` nunca usa linguagem prescritiva.
- [ ] Ação leva ao registro original (ex: `/dashboard/financeiro?category=suplementacao`).
- [ ] Paywall aparece se plano free/trial expirado.
- [ ] Histórico de conversa persistido por sessão.
- [ ] Validado teclado, foco, reduced motion, contraste.

---

## Conta e assinatura — brief executável

### Job, público e modo
- **Modo:** Operate. Proprietário gerencia segurança, plano, permissões e uso.
- **Público:** owner da organização.
- **Tarefa principal:** ver plano atual, método de pagamento, renovação, convidar/remover membros, alterar senha, 2FA.

### Dados e componentes
- **Fontes:** `TenantService`, `getOrganizationEntitlement`, `SubscriptionService`, `ProfileService`
- **Componentes:** `SubscriptionCard` (plano, status, renovação, pagamento), `PlanComparison` (free vs premium), `TrialBanner`, `ProfileForm`, `FarmMembers` table, `RoleBindings`.

### Estados
| Plano | Badge | Copy |
|---|---|---|
| premium ativo | Verde "Ativa" | "Cobrança mensal recorrente via Mercado Pago" |
| trial | Amarelo "Período de teste (X dias)" | "Acesso ilimitado ao Copilot Agro e relatórios" |
| past_due | Amarelo "Pagamento pendente" | "Atualize o cartão para manter o premium" |
| cancelled | Cinza "Cancelada" | "Recursos premium desativados" |
| free | Cinza "Plano gratuito" | "Recursos essenciais de gestão rural" |

### Motion
- Entrada de contexto (cards de plano).
- Pulso no `TrialBanner` quando `trialDaysLeft <= 3`.
- Checkout Mercado Pago: loading state no botão.

### Critérios de aceite
- [ ] `SubscriptionCard` reflete status real da assinatura.
- [ ] `PlanComparison` mostra features corretas por plano.
- [ ] Checkout abre Mercado Pago com `returnUrl` correto.
- [ ] Webhook atualiza `subscription_events` e `subscriptions`.
- [ ] Membros: convidar (email + role), remover, alterar role.
- [ ] Perfil: nome, telefone, avatar, senha, 2FA (se habilitado).
- [ ] Validado 320/768/1024/1440, teclado, reduced motion.

---

## Auth — brief executável

### Job, público e modo
- **Modo:** Operate/Persuade híbrido. Visitante entra ou cria acesso com segurança.
- **Público:** produtor, gestor, contador que chega pela primeira vez ou retorna.
- **Tarefa principal:** autenticar ou registrar com validação clara, sem promessa vazia.

### Fluxos
1. **Login:** email + senha → `signInAction` → redirect para `/dashboard` ou `next`.
2. **Cadastro:** nome, CPF/CNPJ, fazenda, email, senha (12+ chars, strength meter) → `signUpAction` → email verification → login.
3. **Recuperar senha:** email → `requestPasswordResetAction` → link expiração 1h → `resetPasswordAction`.
4. **Verificação email:** link → confirma → redirect login com notice.

### Validações
- CPF/CNPJ: módulo 11 + formatação automática.
- Senha: 12+ chars, maiúscula, minúscula, número, símbolo. Meter em tempo real.
- Email: formato + domínio não descartável (opcional).

### Componentes
- `LoginForm`, `SignUpForm`, `RecoveryForm`, `ResetPasswordForm`, `PasswordStrengthMeter`
- Todos usam tokens OLHO (pine deep, paper, ink, clay, amber, sage).

### Motion
- Entrada de contexto (form sobe com `olho-rise`).
- Erro: shake sutil + cor clay.
- Sucesso: pulso verde + redirect.
- Reduced motion: sem animação, foco direto no campo com erro.

### Critérios de aceite
- [ ] Validação client + server (Zod + action errors).
- [ ] `PasswordStrengthMeter` reflete critérios reais.
- [ ] CPF/CNPJ máscara + validação módulo 11.
- [ ] `prefers-reduced-motion` respeitado.
- [ ] Foco visível, `Escape` fecha modais, tab order.
- [ ] Copy em PT-BR operacional ("Registrar NF agora", não "Potencialize sua gestão").
- [ ] Validado 320/768/1024/1440, modo campo.
