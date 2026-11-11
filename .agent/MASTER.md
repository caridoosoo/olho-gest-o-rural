# OLHO — Gestão Rural | MASTER DESIGN SYSTEM ("UX Pé no Barro" & Anti-AI-Slop)

> **Documento Governante de Interface (Etapa 5+ — `apps/web` PWA & Futuro `apps/mobile` Expo)**
> Toda tela, componente e microinteração do **OLHO** deve obedecer estritamente a estas diretrizes antes de qualquer commit de Front-end.

---

## 1. Filosofia Estética: Utilitarismo Rural de Alta Legibilidade Solar ("Anti-AI-Slop")

O produtor rural usa o celular na caminhonete, no curral empoeirado ou sob o sol do meio-dia no Tocantins, Mato Grosso ou Goiás.

### Proibições Absolutas (Zero Cara de Template de IA)
- **PROIBIDO** usar gradientes roxos, magentas, cianos neon ou fundos `backdrop-blur` translúcidos de baixo contraste.
- **PROIBIDO** usar dashboards poluídos com 8 gráficos decorativos na tela inicial ou jargões contábeis (*"DRE Gerencial"*, *"Plano de Contas Contábil"*, *"Centro de Resultado"*, *"Competência vs. Regime"*).
- **PROIBIDO** usar fontes finas (`font-light`), textos cinza-claro sobre branco (`#9CA3AF` em `#FFFFFF`) ou botões menores que `48px` de altura.

### Referências de Engenharia Visual
- **Instrumentação Agrícola (John Deere Operations Center / Cabine de Trator):** Alto contraste, hierarquia funcional imediata, estados inequívocos (Pago, Vencendo, Aguardando 1 Toque).
- **Finagro & Ambrook:** Linguagem humana de fazenda, cartões de triagem rápida com 1 ação primária clara e tipografia financeira impecável.

---

## 2. Paleta de Cores ("Terra, Folha & Sol do Meio-Dia")

| Token Semântico | Hexadecimal | Uso Obrigatório | Contraste Mínimo |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F6F5F0` | Fundo principal "Papel Areia Quente" (reduz ofuscamento solar vs. branco puro `#FFF`) | — |
| `--bg-surface` | `#FFFFFF` | Cartões de Notas, Lançamentos e Modais | Borda `#DCD9CE` (`1.5px`) |
| `--text-primary` | `#161A16` | Títulos, valores em Reais e rótulos principais | `> 14:1` (AAA) |
| `--text-secondary` | `#444C44` | Subtítulos, datas de vencimento e unidades (`sc`, `L`, `cabeça`) | `> 7:1` (AAA) |
| `--brand-forest` | `#1B5E20` | Ação Primária ("Confirmar em 1 Toque", "Salvar Gasto") | Texto `#FFFFFF` (`> 8:1`) |
| `--brand-forest-hover` | `#124416` | Estado pressionado/hover do botão primário | Texto `#FFFFFF` |
| `--accent-ochre` | `#B45309` | Alertas de Notas Aguardando Confirmação / Boletos da Semana | Fundo `#FEF3C7` |
| `--danger-oxide` | `#B91C1C` | Contas Vencidas / Exclusão / Limpar Fazenda Modelo | Fundo `#FEE2E2` |
| `--money-in` | `#15803D` | Entradas / Venda de Gado ou Safra | Sempre acompanhado de sinal `+` |
| `--money-out` | `#991B1B` | Saídas / Compras e Custos | Sempre acompanhado de sinal `-` |

---

## 3. Tipografia & Números Financeiros

1. **Família Tipográfica:** Sans-serif humanista de alta abertura (*Plus Jakarta Sans* ou *Inter* para UI + *JetBrains Mono* ou `font-variant-numeric: tabular-nums` obrigatório em todos os valores monetários, quantidades, pesos e chaves de NF-e).
2. **Regra `tabular-nums` Inegociável:** Todo valor em `R$`, hectares (`ha`), sacas (`sc`), litros (`L`) e cabeças deve alinhar perfeitamente casa decimal com casa decimal em listas e resumos.
3. **Escala Visual Adaptativa (`perfis_usuarios.escala_visual`):**
   - `normal`: Corpo base `16px` (`1rem`), valores principais `24px–32px`.
   - `grande`: Escala raiz `112.5%` (`18px`).
   - `extra_grande`: Escala raiz `125%` (`20px`) para leitura sem óculos de perto no campo.

---

## 4. Ergonomia Tátil ("Regra do Dedo Calejador / Luva")

- **Altura mínima de botões, inputs e linhas clicáveis:** `52px` (`min-h-[52px]`), chegando a `56px–60px` nos CTAs primários de rodapé.
- **Espaçamento mínimo entre ações destrutivas e primárias:** `16px` (impede toque acidental com a caminhonete em movimento).
- **Teclado Numérico Nativo:** Campos de quantidade e valor unitário devem acionar `inputMode="decimal"` no celular, calculando `Quantidade × Valor Unitário = Total` em tempo real sem exigir botão "Calcular".

---

## 5. Dicionário Obrigatório da Interface ("Zero Contabilês")

| Proibido na Tela (Contabilês) | Obrigatório no OLHO (Linguagem do Produtor) |
| :--- | :--- |
| Plano de Contas / Classificação Contábil | **Em que foi esse gasto?** (Categorias com ícone claro) |
| Centro de Custo / Unidade Gerencial | **Para onde foi?** (*Pasto, Lote, Talhão ou Máquina*) |
| Transferência Interbancária / Mútuo | **Dinheiro na Mão do Gerente / Vaqueiro** |
| Regime de Competência vs. Caixa | **Data da Compra** vs. **Dia que Saiu do Banco** |
| Retenção Tributária Sub-rogada | **Desconto de FUNRURAL na Nota** |
| Conciliação de DFe Pendente | **Notas que Chegaram Sozinhas (Confirmar com 1 Toque)** |

---

## 6. Estado Offline-First Visível e Calmo

- **Nunca bloquear a tela com modal de "Sem Internet":** Quando `navigator.onLine === false`, exibir uma barra discreta e tranquila no topo em tom âmbar-terra: *"Modo Fazenda sem Sinal — Seus lançamentos estão salvos no aparelho e sobem sozinhos quando voltar a internet (2 na fila)"*.
- **Service Worker Silencioso:** Atualizações de versão do PWA nunca recarregam a página durante o preenchimento de um formulário.
