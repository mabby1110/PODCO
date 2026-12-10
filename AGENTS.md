# AGENTS.md

**Producción**: No hacer commits a la rama `NOISE` principal (solo a ramificaciones). Nunca tocar archivos sensibles: `.env`, `.gitignore`, `.dockerignore`, `.vscode/`. Si no puedes leerlos, tampoco los modificas.

**IA & agentes**:
- Cada agente debe seguir las pautas de AGENTS.md.
- Usa `skill_view` para consultar reglas antes de actuar.
- Si una tarea es demasiado compleja, delega a otro agente con contrato claro.
- Resuelve siempre incertidumbres con preguntas concretas antes de asumir.

**Código base**:
- Svelte 5, Supabase, Vercel/GCP.
- No añadir dependencias nuevas sin PR y test coverage.
- Mantén CI clean: tests passing en rama local.

**Orquestación**:
- Divide tareas en unidades verificables; audita entrada/salida.
- Usa `delegate_task` solo cuando el trabajo sea independiente y medible.