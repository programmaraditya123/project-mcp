# Coding Standards — `frontend`

## Strict 40–80 Line Rule
- **Every `.ts`, `.tsx`, and `.js` file MUST be 40–80 lines (inclusive).**
- Split complex UI views into small presentational components, custom hooks (`hooks/`), Zustand stores (`stores/`), and API callers (`services/`).
- Pair each component with its own `<Component>.module.scss` file so styles stay modular without bloating `.tsx` files.

## Styling, Icons & React 19 / Next.js 16
- **CSS:** Always use Sass CSS Modules (`*.module.scss`) + CSS variables in `app/globals.scss` for light/dark themes. Do not add Tailwind CSS.
- **Icons:** Build crisp inline SVG components in `components/icons/` accepting `size` and `className` props.
- **Next.js 16 Compliance:** Check `node_modules/next/dist/docs/` for App Router, Server vs Client Component boundaries, and `next.config.ts` options before using new APIs.
- **Strict TypeScript:** No `any`; define API response & SSE event types in `types/`.
