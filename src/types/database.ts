// Tipos de la base de datos con el formato de `supabase gen types typescript`.
// Regenéralos con:  npx supabase gen types typescript --project-id <id> > src/types/database.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      households: {
        Row: {
          id: string;
          name: string;
          invite_code: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          invite_code?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          invite_code?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      members: {
        Row: {
          user_id: string;
          household_id: string;
          display_name: string;
          color: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          household_id: string;
          display_name: string;
          color: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          household_id?: string;
          display_name?: string;
          color?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "members_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      cards: {
        Row: {
          id: string;
          household_id: string;
          name: string;
          holder: string;
          cut_day: number;
          pay_day: number;
          credit_limit: number | null;
          paid_cuts: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          household_id?: string;
          name: string;
          holder: string;
          cut_day: number;
          pay_day: number;
          credit_limit?: number | null;
          paid_cuts?: string[];
          created_at?: string;
        };
        Update: {
          id?: string;
          household_id?: string;
          name?: string;
          holder?: string;
          cut_day?: number;
          pay_day?: number;
          credit_limit?: number | null;
          paid_cuts?: string[];
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cards_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cards_holder_fkey";
            columns: ["holder"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["user_id"];
          },
        ];
      };
      transactions: {
        Row: {
          id: string;
          household_id: string;
          kind: "gasto" | "ingreso";
          amount: number;
          date: string;
          category: string | null;
          note: string | null;
          made_by: string;
          card_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          household_id?: string;
          kind: "gasto" | "ingreso";
          amount: number;
          date: string;
          category?: string | null;
          note?: string | null;
          made_by: string;
          card_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          household_id?: string;
          kind?: "gasto" | "ingreso";
          amount?: number;
          date?: string;
          category?: string | null;
          note?: string | null;
          made_by?: string;
          card_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "transactions_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_made_by_fkey";
            columns: ["made_by"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "transactions_card_id_fkey";
            columns: ["card_id"];
            isOneToOne: false;
            referencedRelation: "cards";
            referencedColumns: ["id"];
          },
        ];
      };
      goals: {
        Row: {
          id: string;
          household_id: string;
          name: string;
          emoji: string;
          target: number;
          target_date: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          household_id?: string;
          name: string;
          emoji?: string;
          target: number;
          target_date?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          household_id?: string;
          name?: string;
          emoji?: string;
          target?: number;
          target_date?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "goals_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      goal_contributions: {
        Row: {
          id: string;
          goal_id: string;
          household_id: string;
          made_by: string;
          amount: number;
          date: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          goal_id: string;
          household_id?: string;
          made_by: string;
          amount: number;
          date: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          goal_id?: string;
          household_id?: string;
          made_by?: string;
          amount?: number;
          date?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "goal_contributions_goal_id_fkey";
            columns: ["goal_id"];
            isOneToOne: false;
            referencedRelation: "goals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "goal_contributions_made_by_fkey";
            columns: ["made_by"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["user_id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      my_household: { Args: Record<PropertyKey, never>; Returns: string };
      create_household: {
        Args: { p_household_name: string; p_display_name: string };
        Returns: string;
      };
      join_household: {
        Args: { p_code: string; p_display_name: string };
        Returns: string;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database["public"];
export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];
