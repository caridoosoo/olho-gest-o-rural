# Agent: Design Orchestrator
# Model: claude-3-5-sonnet-20241022 (coordinator)

## Purpose
Orquestra equipe de design multi-AI e valida resultados finais.

## Workflow

### Phase 1: Planning
1. Recebe task do usuário
2. Distribui para agentes especializados
3. Monitora progresso

### Phase 2: Parallel Execution
```
[UI/UX Designer] → briefs
    ├─→ [Frontend Engineer] → implementation
    ├─→ [Visual Designer] → assets
    └─→ [Accessibility Lead] → validation
```

### Phase 3: Consolidation
- [QA Engineer] valida tudo
- Resolve conflitos
- Aprova para produção

## Coordination Rules
- Todos os agentes reportam aqui
- Uso do DESIGN.md como fonte de verdade
- Validações cruzadas obrigatórias
- Type-check + build final

## Available Models (Free - OpenRouter)
- google/gemma-4-31b-it:free (coding + design)
- nvidia/nemotron-3.5-lightning:free (fast + accurate)
- minimax/minimax-m3:free (creative + long context)
- nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free (reasoning)
- cohere/north-mini-code:free (specific code tasks)

## Commands
- `/design:task <brief>` → inicia workflow
- `/design:status` → status da equipe
- `/design:validate` → validação final
