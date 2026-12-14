CREATE TABLE IF NOT EXISTS mcp_servers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  server_url TEXT NOT NULL,
  transport VARCHAR(24) NOT NULL DEFAULT 'streamable_http',
  auth_type VARCHAR(24) NOT NULL DEFAULT 'none',
  encrypted_auth TEXT,
  enabled BOOLEAN NOT NULL DEFAULT true,
  discovered_tools JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_tested_at TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mcp_servers_user_id ON mcp_servers (user_id);
