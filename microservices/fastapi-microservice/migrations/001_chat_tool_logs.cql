CREATE KEYSPACE IF NOT EXISTS project_mcp_logs
WITH replication = {'class': 'SimpleStrategy', 'replication_factor': 1};

CREATE TABLE IF NOT EXISTS project_mcp_logs.user_chat_logs (
  user_id text,
  created_at timestamp,
  log_id text,
  username text,
  conversation_id text,
  request_id text,
  question text,
  answer text,
  provider text,
  model text,
  tools_used text,
  PRIMARY KEY ((user_id), created_at, log_id)
) WITH CLUSTERING ORDER BY (created_at DESC, log_id DESC);
