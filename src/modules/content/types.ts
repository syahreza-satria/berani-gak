import type { Difficulty, GameType } from "@/modules/game/types";

export interface Content {
  id: string;
  category_id: string;
  type: GameType;
  content: string;
  difficulty: Difficulty;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface ContentFilters {
  type?: GameType;
  categoryId?: string;
  categoryIds?: string[];
  difficulty?: Difficulty;
  isActive?: boolean;
  search?: string;
}

export const CONTENT_ACTIONS = ["created", "updated", "deleted", "disabled", "enabled"] as const;
export type ContentAction = (typeof CONTENT_ACTIONS)[number];

export interface ContentHistoryEntry {
  id: string;
  content_id: string;
  action: ContentAction;
  old_value: Content | null;
  new_value: Content | null;
  created_at: string;
}
