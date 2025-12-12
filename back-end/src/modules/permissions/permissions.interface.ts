export interface Permission {
  id?: number;
  company_id: number;
  role_id: number;
  collection: string;
  action: 'create' | 'read' | 'update' | 'delete';
  fields?: string;
  conditions?: Record<string, any>;
  created_at?: Date;
  updated_at?: Date;
}

export interface Role {
  id?: number;
  company_id: number;
  name: string;
  description?: string;
  created_at?: Date;
  updated_at?: Date;
}