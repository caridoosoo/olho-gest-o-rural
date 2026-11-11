# OLHO — Gestão Rural | Manual de Operação Autônoma (Próximos 6 Dias)

Este guia prático permite operar, testar, apresentar para produtores-piloto e escritórios contábeis, e conectar chaves reais de nuvem **sem depender de IA**.

---

## 1. Subir o Sistema Localmente (Dual-Mode Instantâneo — Sem Chaves Externas)

Em um terminal PowerShell na raiz `c:\OLHO`:

```powershell
# Terminal 1 — API Fastify (Porta 3333)
npm --workspace @olho/api run dev

# Terminal 2 — Aplicação Web PWA (Porta 3000)
npm --workspace @olho/web run dev
```

Acesse no navegador ou celular (mesma rede Wi-Fi):
- **Aplicação PWA:** `http://localhost:3000`
- **Healthcheck da API:** `http://localhost:3333/health`
- **Documentação OpenAPI 3.0:** `http://localhost:3333/openapi.json`

> **Dica de Campo (Celular na Mesma Rede Wi-Fi):** descubra o IP do computador com `ipconfig` (ex.: `192.168.1.15`) e defina `NEXT_PUBLIC_API_URL=http://192.168.1.15:3333` no `.env` antes de subir o `@olho/web`.

---

## 2. Roteiro de Demonstração Comercial de 5 Minutos (Produtor Piloto + Contador)

1. **Vitrine "Por que o OLHO?" (30s):** Na tela inicial, toque em **"Por que o OLHO?"** para mostrar o comparativo direto contra o caderninho e os ERPs burocráticos.
2. **Abertura em 1 Toque (30s):** Mantenha **"Iniciar com Fazenda Modelo"** marcado e toque em **"Entrar na Fazenda Agora"**.
3. **Notas & Copiloto Multimodal (1 min):**
   - Na aba **Notas**, confirme em **1 Toque** a nota de Sal Mineral ou Diesel S10 (abastece o Galpão Sombra sozinho).
   - Toque em **"+ Lançar"** → **Voz / Foto** e teste uma fala de campo (ex.: *"Comprei 40 sacos de sal mineral por 4800 reais na Casa do Fazendeiro"*).
4. **Conciliação Bancária BB / Sicredi / Sicoob & Barter (1 min):**
   - Na aba **Caixa**, toque em **"Conciliação & Barter"**.
   - Toque em **"Carregar Extrato Exemplo (Sicredi / BB / Sicoob)"** → veja o pareamento automático por `FITID` (incluindo boletos, vendas líquidas de FUNRURAL e tarifas) e confirme tudo em **1 Toque**.
   - Role até **Produção Comprometida vs. Saldo Livre** para mostrar as travas de `@` de Boi Gordo e Barter de Soja.
5. **Rebanho ADAPEC & NFP-e em < 1 Minuto (1 min):**
   - Na aba **Rebanho**, mostre o alerta dos 14 bezerros nascidos no pasto e ainda não declarados na ficha da ADAPEC; emita uma **NFP-e de Venda de Gado** com cálculo automático de FUNRURAL.
6. **Folha de Bolso A4 + Visão do Contador LCDPR (1 min):**
   - No topo da tela, toque em **"Folha de Bolso"** → **"Imprimir / Salvar PDF"** para gerar o resumo executivo de 1 página para o gerente do banco ou sócio.
   - Na aba **LCDPR**, gere o arquivo `.txt` oficial da Receita Federal (Blocos `0045`, `Q100`, `Q200`) e ative a **Visão Somente-Leitura do Contador** (provando o bloqueio `HTTP 403` contra alterações acidentais).

---

## 3. Rodar Bateria Completa de Testes e Auditoria Técnica

```powershell
# Compilar todos os pacotes do monorepo
npm run build

# Checagem estrita de tipos TypeScript
npm run typecheck

# Executar todas as suítes automatizadas (Fiscal Engine + API RBAC/BOLA + Web)
npm run test -- --force

# Auditorias determinísticas de Segurança e Acessibilidade AAA
c:\OLHO\.agent\library-vault\.runtime\python312\python.exe c:\OLHO\.agent\skills\security-core\scripts\security_scan.py c:\OLHO
c:\OLHO\.agent\library-vault\.runtime\python312\python.exe c:\OLHO\.agent\skills\ui-ux-pro-max\scripts\ux_audit.py c:\OLHO\apps\web\src
c:\OLHO\.agent\library-vault\.runtime\python312\python.exe c:\OLHO\.agent\skills\ui-ux-pro-max\scripts\accessibility_checker.py c:\OLHO\apps\web\src
```

---

## 4. Virada para Produção Cloud (Supabase + SEFAZ + Gemini + Deploy)

Quando estiver pronto para conectar o banco em nuvem (10 migrations SQL prontas em `supabase/migrations/20261102000001_*` até `20261104000010_*`):

1. Copie `.env.example` para `.env` na raiz `c:\OLHO\.env` e preencha:
   - `SUPABASE_PROJECT_REF`, `SUPABASE_DB_PASSWORD`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - Gere a chave mestra de 32 bytes (64 hex) para o Cofre de Certificados `.pfx` (`AES-256-GCM`):
     ```powershell
     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
     ```
     Cole o resultado em `OLHO_VAULT_MASTER_KEY_HEX`.
   - *(Opcional)* `FISCAL_GATEWAY_PROVIDER=nuvem_fiscal` + `NUVEM_FISCAL_CLIENT_ID` / `NUVEM_FISCAL_CLIENT_SECRET`
   - *(Opcional)* `GEMINI_API_KEY=...` (ativa extração multimodal em nuvem com fallback local automático).

2. Aplique todas as **10 migrations + catálogo oficial `seed.sql`** no Supabase Cloud com um único comando:
   ```powershell
   npm run db:deploy
   ```

3. Reinicie a API: o endpoint `/health` passará automaticamente de `"storageMode": "in_memory_fallback"` para `"storageMode": "supabase"` com RLS PostgreSQL ativo em todas as tabelas.
