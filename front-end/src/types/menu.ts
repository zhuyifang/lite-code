export interface Menu {
  id?: number;
  company_id: number;
  parent_id?: number | null;
  name: string;
  icon?: string;
  path?: string;
  component?: string;
  redirect?: string;
  sort_order: number;
  is_visible: boolean;
  permission_key?: string;
  description?: string;
  created_at?: Date;
  updated_at?: Date;
  children?: Menu[];
}