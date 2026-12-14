CREATE KEYSPACE IF NOT EXISTS project_mcp_logs
WITH replication = {'class': 'SimpleStrategy', 'replication_factor': 1};

CREATE TABLE IF NOT EXISTS project_mcp_logs.conversations (
  user_id text,
  conversation_id text,
  title text,
  pinned boolean,
  provider text,
  model text,
  message_count int,
  last_message_preview text,
  created_at timestamp,
  updated_at timestamp,
  PRIMARY KEY ((user_id), conversation_id)
);

CREATE TABLE IF NOT EXISTS project_mcp_logs.conversation_messages (
  user_id text,
  conversation_id text,
  sequence int,
  message_id text,
  role text,
  content text,
  provider text,
  model text,
  tool_traces text,
  created_at timestamp,
  PRIMARY KEY ((user_id, conversation_id), sequence, message_id)
) WITH CLUSTERING ORDER BY (sequence ASC, message_id ASC);
