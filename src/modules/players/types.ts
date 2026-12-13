export interface Player {
  id: string;
  session_id: string;
  name: string;
  is_active: boolean;
  /** Completed challenges only. Skipped and abandoned cards do not count. */
  turn_count: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}
