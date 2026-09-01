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
| Auth e Home | Visitante; entrar ou entender o produto sem promessa falsa | copy factual e fluxo Supabase | erro, loading, recuperação, conteúdo sem métricas inventadas |
