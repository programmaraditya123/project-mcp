# Known Issues — `fastify-backend`

1. **Legacy `.js` files in `modules/auth/`:** `auth.controller.js`, `auth.routes.js`, and `auth.schema.js` are 0-byte `.js` files while the approved stack is Pure TypeScript. Must be replaced with `.ts` equivalents before coding.
2. **`package.json` `"type": "commonjs"`:** Decide between `"type": "module"` + `NodeNext` or CommonJS compilation for `@modelcontextprotocol/sdk` compatibility when installing dependencies.
3. **RedisBloom module requirement:** Standard Redis without the RedisBloom module lacks `BF.*` commands; ensure the local native Redis Stack or managed Redis Cloud instance has RedisBloom enabled.
