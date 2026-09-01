# Referência criativa — Aegro

> Documento de observação para orientar o Impeccable no OLHO. Não é uma cópia de identidade, layout, texto, logo ou asset da Aegro. As conclusões abaixo descrevem padrões criativos observados nas páginas públicas do site em 01/09/2026.

## 1. Tese criativa

O Aegro se posiciona como a ponte entre o campo e o escritório. A sua promessa visual é simples: transformar uma operação agrícola complexa em uma rotina clara, mensurável e executável.

A linguagem não tenta parecer uma empresa de software genérica nem uma marca rural tradicional. Ela combina:

- interface e dados como prova de competência;
- pessoas reais, lavouras, máquinas e dispositivos como prova de uso;
- linguagem direta, coloquial e orientada a resultado;
- verde vibrante como sinal de ação, progresso e produto ativo;
- teal escuro como base de confiança e autoridade;
- páginas longas, modulares e repetitivas, construídas para conversão.

### Mecanismo de marca

**Do dado produzido no campo ao resultado entendido no escritório.**

Esse mecanismo aparece em quase todas as famílias de páginas: registrar, conectar, comparar, planejar, controlar e decidir.

## 2. Direção visual observada

### Paleta funcional

Os valores abaixo são amostras observadas no CSS renderizado, não uma afirmação de tokens oficiais da marca.

| Papel | Amostra observada | Uso recorrente |
|---|---:|---|
| Fundo principal | `#FFFFFF` | Base das páginas, hero e áreas de leitura |
| Fundo secundário | `#F8F8F8` | Faixas de conteúdo, cards e separação de módulos |
| CTA verde | `#00C65E` | Teste grátis, demonstração, ações de conversão |
| Verde de hover/ênfase | `#09DE6E` | Estado de ação e brilho de CTA |
| Teal profundo | `#024344` | Headlines, faixas de autoridade, blocos de prova |
| Teal intermediário | `#0A6668` | Links, ícones, destaques e conteúdo de suporte |
| Texto primário | `#000000` / `#111827` | Headlines e títulos em páginas de solução |
| Texto secundário | `#4B5563` / `#6B7280` | Corpo, descrições e metadados |
| Dourado | `#FFD700` | Estrelas, prêmios, recompensa e celebração |
| Vermelho | `#E53E3E` | Erros e estados de atenção |
| Bordas | `#E5E7EB` | Divisórias e campos neutros |

**Leitura:** o branco não é vazio; é o palco para screenshots, fotos, dispositivos e números. O verde não funciona como decoração, mas como um marcador visual de ação. O teal concentra credibilidade, diferenciação e blocos narrativos mais densos.

### Tipografia

- **Display e headings:** DM Sans, peso 700, com tracking levemente negativo. No hero de uma página de solução, foi observado `48px` com line-height de aproximadamente `57.6px`.
- **Corpo e controles:** Roboto, pesos 400–600. O texto é funcional, legível e sem personalidade excessivamente editorial.
- **Ícones:** Material Symbols Outlined. A escolha é utilitária e consistente: `receipt_long`, `attach_money`, `agriculture`, `map`, `phone_android`, `show_chart`, `verified`, `support_agent`.
- **Hierarquia:** eyebrow em caixa alta verde → headline com benefício → parágrafo curto → CTA. A headline carrega a promessa; o eyebrow categoriza o assunto.

### Forma e profundidade

- Botões principais aparecem em verde sólido, com texto branco, sombra discreta e raio observado entre `4px` e `8px`.
- Cards usam raio moderado, borda clara e sombra suave; a profundidade é baixa e funcional.
- A interface é predominantemente flat com pequenos sinais de elevação. Não há dependência de glassmorphism, neon ou fundos atmosféricos.
- A direção evita textura agrícola ornamental. O agro entra por fotografia, telas reais, mapas, talhões, máquinas e pessoas.
- O ritmo é feito por whitespace, alternância de faixas e imagens grandes; não por uma grade de cards densos.

## 3. Composição de página

### Navegação global

O header é branco, horizontal e persistente, com logo à esquerda e quatro menus de descoberta:

`Planos` · `Soluções` · `Para Você` · `Educação`

No lado direito, duas ações com hierarquia explícita:

1. `Teste grátis` — CTA verde preenchido;
2. `Entrar no Aegro` — ação secundária com aparência mais leve.

O menu organiza a marca por intenção do visitante, não por estrutura interna da empresa.

### Hero recorrente

O padrão mais usado é uma composição em duas colunas:

- lado esquerdo: eyebrow, headline de benefício, parágrafo curto e CTA;
- lado direito: screenshot do produto, laptop + celular, pessoa usando o app, mapa ou diagrama;
- fundo branco ou cinza muito claro;
- headline escura e CTA verde com leitura imediata.

O hero não começa com “tecnologia” ou “IA”. Ele começa com o resultado que o produtor deseja: controlar dinheiro, reduzir retrabalho, emitir nota, planejar a safra, enxergar o custo ou decidir melhor.

### Ritmo narrativo

As páginas seguem uma cadência previsível e eficiente:

1. problema ou resultado prometido;
2. CTA de demonstração/teste;
3. screenshot ou demonstração interativa;
4. prova social com produtores;
5. módulos ou benefícios em ícones;
6. métricas numéricas;
7. apps e mobilidade;
8. integrações;
9. FAQ;
10. CTA final.

O CTA de demonstração reaparece ao longo da página. Isso reduz a dependência de o visitante voltar ao topo.

### Módulos recorrentes

- **Demo interativa:** abas ou estados que mostram o produto em ação sem exigir cadastro imediato.
- **Prova social:** foto, nome, função, fazenda/empresa, cinco estrelas, depoimento e vídeo.
- **Benefício em três colunas:** ícone Material, título curto e uma explicação orientada a tarefa.
- **Resultado numérico:** hectares, usuários, máquinas, NF-e, vendas ou margens.
- **App em dispositivo:** smartphone, notebook ou combinação dos dois, com screenshot do produto.
- **FAQ:** perguntas reais, em accordion, próximas do CTA final.
- **Cookie banner:** faixa branca fixa na base, com borda superior verde e duas ações: configurar e aceitar.

## 4. Imagem e direção de arte

### O que aparece

O site usa imagens como evidência, não como cenário abstrato:

- produtor ou técnico em atividade;
- lavoura e maquinário em contexto;
- pessoas olhando dados em notebook, tablet ou celular;
- mockups de dispositivos com telas do produto;
- mapas, NDVI, talhões e diagramas de integração;
- retratos de clientes para histórias de sucesso;
- imagens de produtos em campanhas de indicação e benefícios.

### Tratamento

- fotografia natural, documental e brasileira;
- luz clara, ambiente real, composição limpa;
- foco no gesto de trabalho e no resultado da ferramenta;
- screenshots preservados com nitidez suficiente para reconhecer o módulo;
- dispositivos levemente angulados para dar sensação de produto real, sem virar render futurista.

### O que não fazer no OLHO

- não usar fotos de banco genéricas de trator como herói sem relação com o produto;
- não substituir screenshots por dashboards abstratos impossíveis de operar;
- não adicionar brilho, partículas, “IA holográfica” ou mapas decorativos sem função;
- não importar a logo, os nomes de produto, depoimentos ou imagens da Aegro para produção;
- não reproduzir a promessa “teste grátis” ou números do Aegro no OLHO.

## 5. Voz e copy

### Tom

Direto, confiante, próximo e pouco cerimonial. A Aegro fala como alguém que entende o trabalho do produtor, mas evita jargão técnico.

### Estruturas de headline

- verbo de ação + resultado: “Controle o dinheiro da safra…”;
- oposição entre esforço antigo e ganho novo: “Aposente as planilhas…”;
- integração de mundos: “Uma só verdade: conecte campo, máquinas e escritório”;
- benefício específico com escala: “Saiba exatamente quanto custa cada hectare…”;
- redução de fricção: “Emissão de nota fiscal rural sem complicação”.

### Verbos dominantes

`controle` · `gerencie` · `planeje` · `acompanhe` · `compare` · `emita` · `conecte` · `decida` · `reduza` · `aumente`.

### Regra de conteúdo

Cada bloco deve responder uma pergunta concreta do visitante:

- O que eu consigo fazer?
- Como isso funciona na prática?
- Quem já usa?
- Qual resultado posso esperar?
- O que acontece no celular ou sem internet?
- Como isso se conecta ao que já tenho?
- Qual é o próximo passo?

## 6. Conversão e arquitetura de confiança

O site constrói confiança em camadas, nesta ordem:

1. reconhece uma dor operacional;
2. mostra o produto ou a tarefa na tela;
3. explica o ganho em linguagem simples;
4. mostra pessoas reais;
5. apresenta números de escala;
6. trata dúvidas e objeções;
7. repete o CTA com baixa fricção.

O produto é vendido por demonstração visual, não por uma grande declaração institucional. “Veja o Aegro na prática” aparece como uma promessa de redução de risco.

## 7. Famílias de páginas

| Família | Papel criativo | Padrão visual |
|---|---|---|
| Home | apresentar o ecossistema | hero amplo + produto em uso + prova + módulos |
| Soluções | vender um problema resolvido | hero específico + screenshots + demo + CTA |
| Planos | comparar maturidade | tabela/comparação + escada de valor + prova |
| Para você | falar na linguagem do perfil | headline segmentada + rotina do público + benefícios |
| Apps | comunicar mobilidade | device-first + tarefas rápidas + lojas |
| Educação | gerar autoridade e entrada orgânica | cards editoriais, thumbnails, categorias e busca |
| Casos | reduzir risco por identificação | retrato, contexto, depoimento e resultado |
| Ecossistema | expandir confiança | parceiros, benefícios, integrações e recompensas |
| Institucional/legal | dar segurança | tipografia de leitura, índice, estrutura documental |

## 8. Tradução recomendada para o OLHO

O OLHO não deve virar uma imitação do Aegro. A melhor transferência é de disciplina de produto:

- trocar a estética escura/conceitual como padrão por uma base branca ou cinza muito clara nas superfícies de venda;
- colocar screenshots reais do OLHO nos heróis e nas demos;
- usar um verde de ação mais luminoso para CTA, mantendo a personalidade própria do OLHO no teal/terra;
- reduzir metáforas e aumentar evidência operacional;
- tratar cada módulo como uma tarefa que o produtor reconhece em segundos;
- reservar o dark mode para estados do produto, Copilot e inteligência — não para toda a comunicação;
- transformar o diferencial do OLHO em sequência visual: NF-e → financeiro → documentos → clima → rebanho → decisão;
- manter a tipografia do sistema coerente: DM Sans para interface e uma serif própria apenas onde a marca realmente precisa de assinatura;
- construir confiança com screenshots, fluxos reais e estados honestos, nunca com números fictícios;
- repetir CTAs contextuais, mas sem transformar cada seção em um card de venda.

### Contrato visual para o Impeccable

**OLHO deve parecer um sistema agropecuário premium que funciona no mundo real: claro como um painel operacional, convincente como uma demonstração e humano como uma ferramenta feita para quem está entre a lavoura e o escritório.**

## 9. Fontes primárias consultadas

- [Aegro — página inicial](https://aegro.com.br/)
- [Aegro — produtos e comparação de planos](https://aegro.com.br/produtos/)
- [Aegro — plano Lucratividade](https://aegro.com.br/produtos/plano-aegro-lucratividade/)
- [Aegro — plano Avançado](https://aegro.com.br/produtos/plano-aegro-avancado/)
- [Aegro — plano Premium](https://aegro.com.br/produtos/plano-aegro-premium/)
- [Aegro — gestão financeira](https://aegro.com.br/solucoes/gestao-financeira-propriedade-rural)
- [Aegro — gestão rural](https://aegro.com.br/solucoes/gestao-rural)
- [Aegro — nota fiscal do produtor rural](https://aegro.com.br/solucoes/nota-fiscal-produtor-rural)
- [Aegro — integrações](https://aegro.com.br/solucoes/integracoes-aegro)
- [Aegro — produtor rural](https://aegro.com.br/para-voce/produtor-rural)
- [Aegro — contabilidade do agronegócio](https://aegro.com.br/para-voce/contabilidade-do-agronegocio)
- [Aegro — consultor agronômico](https://aegro.com.br/para-voce/software-para-consultor-agronomico)
- [Aegro — sobre nós](https://aegro.com.br/sobre-nos/)
- [Aegro — blog](https://aegro.com.br/blog)
- [Aegro — cursos](https://aegro.com.br/cursos)
- [Aegro — central de suporte](https://aegro.com.br/suporte/)

### Limite da extração

Foram cobertas as rotas públicas de primeira camada encontradas na navegação principal e no footer, incluindo planos, soluções, públicos, educação, apps, clube, indicação, parceiros e páginas legais. Áreas externas como o app autenticado, Compare Preços, formulários de demonstração, treinamento, lojas de aplicativos, YouTube e subdomínios editoriais foram tratadas como handoffs, não como parte do sistema visual principal do domínio.
