// Follows the `supabase gen types typescript` format.
// Regenerate after changing migrations with: npm run db:types
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      wallets: {
        Row: {
          id: string;
          user_id: string;
          chain: string;
          address: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          chain: string;
          address: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          chain?: string;
          address?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      providers: {
        Row: {
          id: string;
          name: string;
          is_enabled: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          is_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          is_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      assets: {
        Row: {
          id: string;
          chain: string;
          symbol: string;
          token_address: string;
          decimals: number;
          is_enabled: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          chain: string;
          symbol: string;
          token_address: string;
          decimals: number;
          is_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          chain?: string;
          symbol?: string;
          token_address?: string;
          decimals?: number;
          is_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      routes: {
        Row: {
          id: string;
          provider_id: string;
          source_chain: string;
          source_asset: string;
          destination_chain: string;
          destination_asset: string;
          is_enabled: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          provider_id: string;
          source_chain: string;
          source_asset: string;
          destination_chain: string;
          destination_asset: string;
          is_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          provider_id?: string;
          source_chain?: string;
          source_asset?: string;
          destination_chain?: string;
          destination_asset?: string;
          is_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      quotes: {
        Row: {
          id: string;
          user_id: string | null;
          provider_id: string;
          source_chain: string;
          source_asset: string;
          destination_chain: string;
          destination_asset: string;
          input_amount: string;
          expected_output: string;
          minimum_output: string | null;
          fee_data: Json | null;
          route_payload: Json;
          payload_hash: string;
          sender: string;
          recipient: string;
          expires_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          provider_id: string;
          source_chain: string;
          source_asset: string;
          destination_chain: string;
          destination_asset: string;
          input_amount: string;
          expected_output: string;
          minimum_output?: string | null;
          fee_data?: Json | null;
          route_payload: Json;
          payload_hash: string;
          sender: string;
          recipient: string;
          expires_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          provider_id?: string;
          source_chain?: string;
          source_asset?: string;
          destination_chain?: string;
          destination_asset?: string;
          input_amount?: string;
          expected_output?: string;
          minimum_output?: string | null;
          fee_data?: Json | null;
          route_payload?: Json;
          payload_hash?: string;
          sender?: string;
          recipient?: string;
          expires_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          quote_id: string;
          user_id: string | null;
          provider_id: string;
          provider_transaction_id: string | null;
          idempotency_key: string;
          sender: string;
          recipient: string;
          source_tx_hash: string | null;
          destination_tx_hash: string | null;
          status: Database["public"]["Enums"]["tx_status"];
          error_code: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          quote_id: string;
          user_id?: string | null;
          provider_id: string;
          provider_transaction_id?: string | null;
          idempotency_key: string;
          sender: string;
          recipient: string;
          source_tx_hash?: string | null;
          destination_tx_hash?: string | null;
          status?: Database["public"]["Enums"]["tx_status"];
          error_code?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          quote_id?: string;
          user_id?: string | null;
          provider_id?: string;
          provider_transaction_id?: string | null;
          idempotency_key?: string;
          sender?: string;
          recipient?: string;
          source_tx_hash?: string | null;
          destination_tx_hash?: string | null;
          status?: Database["public"]["Enums"]["tx_status"];
          error_code?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      transaction_events: {
        Row: {
          id: string;
          transaction_id: string;
          previous_status: Database["public"]["Enums"]["tx_status"] | null;
          new_status: Database["public"]["Enums"]["tx_status"];
          event_payload: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          transaction_id: string;
          previous_status?: Database["public"]["Enums"]["tx_status"] | null;
          new_status: Database["public"]["Enums"]["tx_status"];
          event_payload?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          transaction_id?: string;
          previous_status?: Database["public"]["Enums"]["tx_status"] | null;
          new_status?: Database["public"]["Enums"]["tx_status"];
          event_payload?: Json | null;
          created_at?: string;
        };
        Relationships: [];
      };
      admin_audit_logs: {
        Row: {
          id: string;
          actor: string;
          action: string;
          target: string | null;
          payload: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor: string;
          action: string;
          target?: string | null;
          payload?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          actor?: string;
          action?: string;
          target?: string | null;
          payload?: Json | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      transition_transaction: {
        Args: {
          p_transaction_id: string;
          p_from: Database["public"]["Enums"]["tx_status"];
          p_to: Database["public"]["Enums"]["tx_status"];
          p_payload?: Json | null;
        };
        Returns: Database["public"]["Tables"]["transactions"]["Row"][];
      };
    };
    Enums: {
      tx_status:
        | "CREATED"
        | "QUOTE_READY"
        | "AWAITING_USER_SIGNATURE"
        | "SOURCE_SUBMITTED"
        | "SOURCE_CONFIRMED"
        | "PROVIDER_PROCESSING"
        | "DESTINATION_SUBMITTED"
        | "COMPLETED"
        | "QUOTE_EXPIRED"
        | "USER_REJECTED"
        | "SOURCE_FAILED"
        | "PROVIDER_FAILED"
        | "DESTINATION_FAILED"
        | "REFUND_PENDING"
        | "REFUNDED"
        | "MANUAL_REVIEW";
    };
    CompositeTypes: { [_ in never]: never };
  };
};
