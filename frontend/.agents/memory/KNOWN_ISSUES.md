# Known Issues — `frontend`

1. **Next.js 16 Breaking Changes:** Training-data Next.js conventions may differ from `next@16.5.1`. Always check `node_modules/next/dist/docs/` before writing routing, caching, or Server Component code.
2. **Generated `AGENTS.md` Blocks:** `next dev` automatically maintains `<!-- BEGIN:nextjs-* -->` sections in `frontend/AGENTS.md`; do not remove or modify inside those markers.
3. **SSE Auth Header:** Native `EventSource` does not support `Authorization: Bearer` headers; `chatService.ts` must use `fetch()` + `ReadableStream` SSE parsing.
