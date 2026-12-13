/**
 * Index definitions per schema version. Only indexed properties are listed —
 * records carry more fields than this. Booleans are deliberately not indexed:
 * IndexedDB cannot use them as keys.
 */
export const SCHEMA_V1 = {
  game_sessions: "id, status, created_at",
  session_players: "id, session_id",
  game_categories: "id, slug, sort_order",
  game_contents: "id, category_id, [type+difficulty], created_at",
  game_history: "id, session_id, player_id, content_id, [session_id+turn_number]",
  app_settings: "key",
  content_history: "id, content_id, created_at",
} as const;
