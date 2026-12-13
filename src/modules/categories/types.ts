export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string;
  is_default: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}
