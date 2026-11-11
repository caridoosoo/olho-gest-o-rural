---
name: ui-ux-pro-max
description: Diretrizes avançadas de UX e ergonomia de campo sob luz solar intensa ("UX Pé no Barro") para o OLHO - Gestão Rural. Garante contraste AAA, alvos táteis >= 52px, cálculo em tempo real Quantidade x Unitário = Total e linguagem 100% livre de contabilês.
---

# UI/UX Pro Max — Ergonomia Rural Sob Luz Solar (`OLHO`)

Ative esta skill em todo trabalho de interface em `apps/web` e futuro `apps/mobile`.

## Padrões de Usabilidade de Campo
1. **Legibilidade Solar AAA:**
   - Fundo base `#F6F5F0` (Areia Quente) + cartões `#FFFFFF` com bordas físicas visíveis (`1.5px solid #DCD9CE`), pois sombras suaves desaparecem sob o sol do meio-dia.
   - Texto primário `#161A16` e secundário `#444C44` (contraste `> 7:1`).
2. **Ergonomia Tátil ("Mão no Curral / Caminhonete"):**
   - Todo botão, aba de navegação, seletor de categoria e input numérico deve ter no mínimo `52px` de altura (`56px` nas ações primárias e na barra inferior).
   - Inputs numéricos usam `inputMode="decimal"`, exibem `Quantidade × Valor Unitário = Total` instantaneamente e formatam números com `font-variant-numeric: tabular-nums`.
3. **Tradução Semântica Adaptativa:**
   - Respeitar `perfilProdutivo` da fazenda:
     - `pecuaria`: *"Pasto / Lote"*, *"Caixa na Mão do Vaqueiro/Gerente"*, *"Venda de Gado"*.
     - `lavoura`: *"Talhão / Safra"*, *"Caixa na Mão do Gerente/Operador"*, *"Venda de Colheita/Grãos"*.
     - `misto`: exibe ambos de forma organizada.
   - Zero termos contábeis na superfície; o mapeamento LCDPR ocorre 100% nos bastidores.
