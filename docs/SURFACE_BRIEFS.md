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
