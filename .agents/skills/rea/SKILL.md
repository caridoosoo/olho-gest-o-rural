---
name: rea
description: Engenharia reversa de produto, fluxos UX e modelos de dados de benchmarks rurais (Finagro, Aegro, MyFarm, Farmbox, Lucro Rural, Ambrook, AgriWebb) usando o servidor MCP rea para reduzir em 2/3 o número de cliques no OLHO - Gestão Rural.
---

# REA — Reverse Engineering Rural Benchmarks (`OLHO`)

Use esta skill sempre que precisar analisar aplicativos concorrentes ou referências de mercado agrícola/financeiro antes de desenhar novos fluxos no **OLHO**.

## Procedimento Operacional
1. **Inspeção Baseada em Evidência:** Utilizar as ferramentas do servidor MCP `rea` (`analyze_javascript_application`, `analyze_web_bundle`, `compare_artifacts`) sobre bundles e artefatos públicos, nunca adivinhando estruturas internas.
2. **Filtro "1/3 dos Cliques":**
   - Mapear quantos passos o concorrente exige para uma tarefa de campo (ex.: lançar compra de sal mineral, ratear diesel no trator, exportar LCDPR).
   - Eliminar cadastros prévios bloqueantes (Plano de Contas manual, Fornecedor obrigatório antes da nota) substituindo por **automação invisível + confirmação em 1 toque**.
3. **Preservação de Rigor:** Unir a simplicidade visual de apps mobile-first (Finagro/Ambrook) com integridade relacional ACID no PostgreSQL (evitando inconsistências de bancos NoSQL sem transação).
