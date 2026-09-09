# OLHO — Public Experience (Milestone 7)

## Arquitetura pública

`app/page.tsx` (server, metadata) → `MarketingHome` (client, interativo:
menu mobile, fluxos em tabs, FAQ). Zero dependência de Supabase/OpenAI/
n8n na landing — nenhuma chamada de dados. Homepage é estática por
construção; Fluxos/FAQ são estado local.

## Jornada

`/` → CTA (`/cadastro`, 3 pontos) → cadastro (conta + fazenda, 1 passo)
→ `/inicio` (tenant auto-provisionado server-side via `ensureMyTenant`)
→ empty states humanos → primeiro documento (`/dashboard/lancar-nf`)
→ `Documento registrado` → insights + `Pergunte ao Olho`.

## Posicionamento

"Veja sua fazenda com outros olhos." + evidência/rastreabilidade.
Sem "revolução", sem IA mágica (seção Inteligência declara limite),
sem números inventados (preview avisa; depoimentos: placeholder
explícito até haver caso verificável). Preço exibido (R$ 97/mês)
idêntico a `lib/constants/plans.ts`.

## SEO

Title/description pt-BR, canonical `/`, OG + Twitter, `metadataBase`
por env, favicon `app/icon.svg`, `robots.txt` (landing liberada; app e
API bloqueadas), `sitemap.ts` (só `/`). `X-Robots-Tag: noindex` só na
área privada (headers escopados em `next.config.ts`).

## Acessibilidade

Landmarks header/main/footer, nav rotuladas, menu mobile com
`aria-expanded`, fluxos em tablist com `aria-selected`, alvos ≥44px,
`prefers-reduced-motion` global (M3). Motion decorativo com entrada
suave; nada depende de hover.

## Performance

Landing sem client de dados; imagens do dossier via `picture` com
3 recortes; sem dashboard/Supabase/OpenAI no bundle público.

## Limitações

Analytics de produto não configurado (eventos M7 §20 mapeados para
quando houver; sem coleta hoje). Sem screenshots com dados reais na
landing (correto — nada inventado).
