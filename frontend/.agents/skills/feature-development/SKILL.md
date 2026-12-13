---
name: feature-development
description: >-
  Use this skill when building UI components, pages, hooks, or API services
  in frontend.
---

# Feature Development — `frontend`

1. **Check Next.js 16 Docs:** Read relevant guides in `node_modules/next/dist/docs/` before creating or editing routes/layouts.
2. **Design & Styling:**
   - Match the clean Gemini/Claude/ChatGPT aesthetic (subtle surfaces, clear typography, high contrast, smooth streaming).
   - Write styles in `<Component>.module.scss`; create custom SVG icons in `components/icons/`.
3. **Modular File Sizing (40–80 lines):**
   - Keep every `.ts`, `.tsx`, and `.js` file strictly **40–80 lines**. Split API calls (`services/`), state (`stores/`), hooks (`hooks/`), and subcomponents cleanly.
4. **Verify:**
   - Add Vitest tests in `tests/`, run `npm run lint`, `npx tsc --noEmit`, `npm test`, and `npm run build`, then update `.agents/memory/`.
