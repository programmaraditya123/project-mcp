import type { SqlQueryFn } from "./db.js";

/** Idempotently create and migrate normalized MCP connection, credential, OAuth, and tool tables. */
export async function ensureMcpSchema(query: SqlQueryFn): Promise<void> {
  await query(`CREATE TABLE IF NOT EXISTS mcp_servers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL, description TEXT, server_url TEXT NOT NULL,
    transport_type VARCHAR(24) NOT NULL DEFAULT 'streamable_http',
    auth_type VARCHAR(24) NOT NULL DEFAULT 'none',
    connection_status VARCHAR(32) NOT NULL DEFAULT 'DISCONNECTED',
    server_info JSONB, protocol_version VARCHAR(32), last_connected_at TIMESTAMPTZ, last_error TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  for (const col of [
    "description TEXT",
    "transport_type VARCHAR(24) NOT NULL DEFAULT 'streamable_http'",
    "connection_status VARCHAR(32) NOT NULL DEFAULT 'DISCONNECTED'",
    "server_info JSONB",
    "protocol_version VARCHAR(32)",
    "last_connected_at TIMESTAMPTZ",
  ]) {
    await query(`ALTER TABLE mcp_servers ADD COLUMN IF NOT EXISTS ${col}`);
  }
  await query(`CREATE TABLE IF NOT EXISTS mcp_credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id UUID UNIQUE NOT NULL REFERENCES mcp_servers(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    encrypted_credentials TEXT NOT NULL, encryption_version VARCHAR(16) NOT NULL DEFAULT 'v1',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  await query(`CREATE TABLE IF NOT EXISTS mcp_oauth_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id UUID UNIQUE NOT NULL REFERENCES mcp_servers(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    encrypted_access_token TEXT, encrypted_refresh_token TEXT, encrypted_client_info TEXT,
    encryption_version VARCHAR(16) NOT NULL DEFAULT 'v1',
    token_type VARCHAR(32) NOT NULL DEFAULT 'Bearer', scopes TEXT, expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  await query(`CREATE TABLE IF NOT EXISTS mcp_tools (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id UUID NOT NULL REFERENCES mcp_servers(id) ON DELETE CASCADE,
    tool_name VARCHAR(128) NOT NULL, tool_title VARCHAR(255),
    description TEXT NOT NULL DEFAULT '', input_schema JSONB NOT NULL DEFAULT '{}'::jsonb,
    annotations JSONB, is_enabled BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (connection_id, tool_name)
  )`);
  await query(`CREATE TABLE IF NOT EXISTS mcp_oauth_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    connection_id UUID NOT NULL REFERENCES mcp_servers(id) ON DELETE CASCADE,
    state_hash TEXT UNIQUE NOT NULL, encrypted_code_verifier TEXT NOT NULL,
    redirect_uri TEXT NOT NULL, expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  await query(`CREATE INDEX IF NOT EXISTS idx_mcp_servers_user_id ON mcp_servers (user_id)`);
  await query(`CREATE INDEX IF NOT EXISTS idx_mcp_tools_conn ON mcp_tools (connection_id, is_enabled)`);
}
