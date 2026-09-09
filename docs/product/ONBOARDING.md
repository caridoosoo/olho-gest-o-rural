# OLHO — Onboarding (Milestone 7)

## Princípio

Um passo de conta + fazenda, depois explorar. Nada de 30 campos,
integrações ou billing antes do primeiro valor.

## Fluxo

1. **Cadastro** (`/cadastro`): nome, CPF/CNPJ, nome da fazenda,
   email, senha (12+ chars), aceite de termos. Validação nativa +
   server-side (`validateSignUp`); confirmação por email quando o
   provedor exigir.
2. **Entrada** (`/inicio`): tenant provisionado automaticamente
   (`ensureMyTenant` no primeiro `getTenantContext`). Sem wizard.
3. **Vazio humano**: "Você ainda não tem movimentações registradas."
   + CTA "Enviar documento". Sem erro técnico.
4. **Primeiro documento** (`/dashboard/lancar-nf`): XML/Excel/CSV →
   `Documento recebido` → `Registrado`/`Precisa de revisão` (nunca
   "Upload successful").
5. **Primeira inteligência**: com dados, `Vale atenção` + `Pergunte
   ao Olho` aparecem no contexto; sem dados, estado vazio real.
6. **Automação** (quando disponível): endpoint por fazenda; banner
   diz "Não configurado — envie pelo Movimentações por enquanto".

## Estados

Normal, erro de validação (campo + mensagem), sessão existente
(middleware redireciona a `/inicio`), refresh (SSR re-resolve tenant),
sessão expirada (redirect `/login?next=`), falha de documento
(retry humano, job preservado), confirmação de email pendente.

## Segurança

IDs de tenant/farm nunca vêm do browser (sessão + `ensureMyTenant`);
`farm_id` manipulado não atravessa RLS. Testado: submit vazio
bloqueado (7 inválidos nativos), rotas autenticadas redirecionam.

## Billing

Fora do onboarding. Assinatura só em `/dashboard/assinatura` quando
o produtor procurar; trial/premium sem bloqueio do fluxo inicial.
