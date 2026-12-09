import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase as connectedClient } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

// The application's required schema, not a claim about the connected database.
// Keep generated introspection types untouched when a new backend is empty.
export type SpendlyDatabase = {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; username: string; created_at: string };
        Insert: { id: string; username: string; created_at?: string };
        Update: { id?: string; username?: string; created_at?: string };
        Relationships: [];
      };
      finances: {
        Row: { user_id: string; data: Json; updated_at: string };
        Insert: { user_id: string; data: Json; updated_at?: string };
        Update: { user_id?: string; data?: Json; updated_at?: string };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { username_taken: { Args: { name: string }; Returns: boolean } };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

// Reuse the connected session and transport; do not create a second auth client.
// The existing SQL migrations must be installed before account persistence works.
export const supabase = connectedClient as unknown as SupabaseClient<SpendlyDatabase>;