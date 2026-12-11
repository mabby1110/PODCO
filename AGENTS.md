# AGENTS.md

## Contexto del Proyecto (Svelte 5)

- Este proyecto usa **Svelte 5 con runas** (`$state`, `$derived`, `$effect`, `$props`).
- No uses sintaxis heredada de Svelte 4 (`export let`, `$:`, `on:click`).
- Documentación local disponible en: `AGENTS/docs/`.
- Usar el sistema de diseño que se encuentra en lib en especifico `app/src/lib/global.css`

**Regla:** Antes de escribir o corregir código de Svelte 5 cuyas APIs no estén ya en esta conversación, lee `docs/references/svelte5-docs.txt` desde el disco. No busques en internet.

**Producción**: No hacer commits a la rama `NOISE` principal (solo a ramificaciones). Nunca tocar archivos sensibles: `.env`, `.gitignore`, `.dockerignore`, `.vscode/`. Si no puedes leerlos, tampoco los modificas.

**IA & agentes**:
- Cada agente debe seguir las pautas de AGENTS.md.
- Usa `skill_view` para consultar reglas antes de actuar.
- Resuelve siempre incertidumbres con preguntas concretas antes de asumir.

**Código base**:
- Svelte 5, Supabase, Vercel/GCP.