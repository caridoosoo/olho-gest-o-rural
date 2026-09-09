# Auditoria Retrospectiva — o que M0–M4 disseram vs o que M5 comprovou

| Milestone | Promessa | Evidência real (M5) | Estado |
|---|---|---|---|
| 0 | Inventário + baseline honesto (29 suítes; "1280+ asserts, 0 falhas" de TEST_READY não se confirmou) | Divergência TEST_READY confirmada de novo: suítes `src/*`/`m7` com falhas de conteúdo; scaffold supabase-test existia mesmo | PASS (o M0 foi honesto; o problema era o doc antigo) |
| 1 | Ingestão unificada + hardening SEC-01/02/03/04 | Pipeline único confirmado no código; webhook fail-closed confirmado (linhas 30–38); CSP sem `unsafe-eval`/hosts de API; RLS aditivo. "Excel E2E ao vivo" e "RLS validado em PG vivo" — parte ambiental nunca foi feita | PARTIAL → sem ressalva ambiental seria PASS |
| 2 | Intake automático + auth por endpoint + Gmail preparado | Bearer opaco + rotação/revogação + `X-Sent-At` + 403 hopping + retry só-transitório confirmados; suítes M2 verdes. Gmail/n8n real nunca conectado (docs sempre disseram "contrato validado") | PASS como contrato; NOT CONNECTED como integração viva |
| 3 | UX 4 áreas, zero mocks, sem aba IA | Confirmado: nav intacta, contratos/estados/acessibilidade verdes, sem jargão na UI | PASS |
| 4 | Intelligence layer com grounding | Confirmado: ordem determinístico→LLM no código, 22/22 testes, tenant via sessão, sem segredos. "Tenant isolation testado" era contrato/estático, não dinâmico | PARTIAL → sem PG/LLM vivo seria PASS |

## Afirmações não comprovadas encontradas

1. M1/M4 "RLS validado" — nunca houve PG vivo neste ambiente; é
   validação estática + contrato. Reclassificado, não escondido.
2. M2 "Gmail pronto" — docs sempre marcaram "sem implementação aqui";
   confirmado NOT CONNECTED.
3. M0→M1 "remover/proteger supabase-test antes de produção" — nunca
   feito até M5 (corrigido: F1).
4. "Build verde" dos handoffs M1–M3 — quebrou em algum ponto com a
   convivência `.ts`+`.js` ESM; M5 corrigiu (F4) e o build voltou a
   ser verde de forma reproduzível.

## Conclusão

Nenhum milestone mentiu sobre lógica de negócio; as lacunas são todas
ambientais (sem PG/n8n/LLM vivos) ou adiamentos sem dono (supabase-test,
build). Tudo agora registrado com dono: §5 do FULL_SYSTEM_AUDIT.
