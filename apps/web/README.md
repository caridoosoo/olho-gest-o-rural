# `@olho/web` — PWA Web "Pé no Barro" (Next.js App Router + Dexie.js Offline-First)

Aplicação Web/PWA do **OLHO — Gestão Rural**, construída sob governança estrita do [`.agent/MASTER.md`](../../.agent/MASTER.md) (contraste solar AAA `#F6F5F0` / `#1B5E20`, alvos táteis `>= 52px`, `tabular-nums` e zero jargão contábil).

## Módulos Implementados (Etapa 5)
1. **[`OnboardingRural`](src/components/OnboardingRural.tsx):** Abertura em 30 segundos com flag `criarFazendaModelo: true` pré-populando saldos, centros operacionais e 2 notas fiscais na fila de 1 Toque.
2. **[`PainelLucroNoBolso`](src/components/PainelLucroNoBolso.tsx):** Resumo executivo em Regime de Caixa, saldos separados de Banco vs. Mão do Vaqueiro/Gerente e baixa de parcelas com retenção de FUNRURAL/SENAR.
3. **[`CentralNotas1Toque`](src/components/CentralNotas1Toque.tsx):** E-mail exclusivo `*@notas.olho.agro`, simulador ao vivo de chegada de NF-e e confirmação em 1 toque (`[ ✅ Confirmar Compra ]`) alimentando Financeiro + Estoque Sombra.
4. **[`ModalLancamentoRapido`](src/components/ModalLancamentoRapido.tsx):** Cálculo em tempo real `Quantidade × Valor Unitário = Total`, categorias adaptativas e fila Offline-First (`Dexie.js` IndexedDB).
5. **[`AbaFazendaAjustes`](src/components/AbaFazendaAjustes.tsx):** Comutador de Perfil (`Pecuária / Lavoura / Misto`), ativação do Galpão/Estoque Sombra com Conferência Inicial, escala visual solar e botão de limpar dados de demonstração em 1 clique.
