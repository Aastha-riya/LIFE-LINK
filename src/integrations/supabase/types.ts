export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      blood_banks: {
        Row: {
          area: string | null
          city: string
          created_at: string
          id: number
          organization_name: string
          postal_code: string
          registration_number: string
          state: string
          status: string
          updated_at: string
          user_id: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          city: string
          created_at?: string
          id?: number
          organization_name: string
          postal_code: string
          registration_number: string
          state: string
          status?: string
          updated_at?: string
          user_id: string
          verification_status?: string
        }
        Update: {
          area?: string | null
          city?: string
          created_at?: string
          id?: number
          organization_name?: string
          postal_code?: string
          registration_number?: string
          state?: string
          status?: string
          updated_at?: string
          user_id?: string
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "blood_banks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      blood_inventory: {
        Row: {
          available_units: number
          blood_bank_id: number
          blood_group: string
          created_at: string
          id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          available_units: number
          blood_bank_id: number
          blood_group: string
          created_at?: string
          id?: number
          updated_at?: string
        }
        Update: {
          available_units?: number
          blood_bank_id?: number
          blood_group?: string
          created_at?: string
          id?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blood_inventory_blood_bank_id_fkey"
            columns: ["blood_bank_id"]
            isOneToOne: false
            referencedRelation: "blood_banks"
            referencedColumns: ["id"]
          },
        ]
      }
      blood_matches: {
        Row: {
          blood_bank_id: number | null
          blood_request_id: number
          created_at: string
          donor_id: number | null
          id: number
          source_type: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          blood_bank_id?: number | null
          blood_request_id: number
          created_at?: string
          donor_id?: number | null
          id?: number
          source_type: string
          status?: string
          updated_at?: string
        }
        Update: {
          blood_bank_id?: number | null
          blood_request_id?: number
          created_at?: string
          donor_id?: number | null
          id?: number
          source_type?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blood_matches_blood_bank_id_fkey"
            columns: ["blood_bank_id"]
            isOneToOne: false
            referencedRelation: "blood_banks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blood_matches_blood_request_id_fkey"
            columns: ["blood_request_id"]
            isOneToOne: false
            referencedRelation: "blood_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blood_matches_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donors"
            referencedColumns: ["id"]
          },
        ]
      }
      blood_requests: {
        Row: {
          area: string | null
          blood_group: string
          city: string
          created_at: string
          description: string | null
          id: number
          required_by: string
          state: string
          status: string
          units_required: number
          updated_at: string
          urgency: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          blood_group: string
          city: string
          created_at?: string
          description?: string | null
          id?: number
          required_by: string
          state: string
          status?: string
          units_required: number
          updated_at?: string
          urgency?: string
          user_id: string
        }
        Update: {
          area?: string | null
          blood_group?: string
          city?: string
          created_at?: string
          description?: string | null
          id?: number
          required_by?: string
          state?: string
          status?: string
          units_required?: number
          updated_at?: string
          urgency?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "blood_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      donors: {
        Row: {
          area: string | null
          availability_status: string
          blood_group: string
          city: string
          created_at: string
          date_of_birth: string
          id: number
          last_donation_date: string | null
          state: string
          updated_at: string
          user_id: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          availability_status?: string
          blood_group: string
          city: string
          created_at?: string
          date_of_birth: string
          id?: number
          last_donation_date?: string | null
          state: string
          updated_at?: string
          user_id: string
          verification_status?: string
        }
        Update: {
          area?: string | null
          availability_status?: string
          blood_group?: string
          city?: string
          created_at?: string
          date_of_birth?: string
          id?: number
          last_donation_date?: string | null
          state?: string
          updated_at?: string
          user_id?: string
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "donors_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: number
          message: string
          read_at: string | null
          reference_id: number | null
          reference_type: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          message: string
          read_at?: string | null
          reference_id?: number | null
          reference_type?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          message?: string
          read_at?: string | null
          reference_id?: number | null
          reference_type?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: string
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string | null
          source_user_id: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_status?: string
          created_at?: string
          email?: string
          full_name?: string
          id: string
          phone?: string | null
          source_user_id?: number | null
          updated_at?: string
        }
        Update: {
          account_status?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
          source_user_id?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cancel_blood_request: {
        Args: { p_request_id: number }
        Returns: undefined
      }
      create_blood_match: {
        Args: {
          p_request_id: number
          p_source_id: number
          p_source_type: string
        }
        Returns: number
      }
      discover_resources: {
        Args: {
          p_blood_group?: string
          p_city?: string
          p_page?: number
          p_postal_code?: string
          p_size?: number
          p_source_type?: string
          p_state?: string
        }
        Returns: Json
      }
      get_blood_matches: { Args: { p_request_id: number }; Returns: Json }
      lifelink_cancel_blood_request_impl: {
        Args: { p_request_id: number }
        Returns: undefined
      }
      lifelink_create_blood_match_impl: {
        Args: {
          p_request_id: number
          p_source_id: number
          p_source_type: string
        }
        Returns: number
      }
      lifelink_discover_resources_impl: {
        Args: {
          p_blood_group?: string
          p_city?: string
          p_page?: number
          p_postal_code?: string
          p_size?: number
          p_source_type?: string
          p_state?: string
        }
        Returns: Json
      }
      lifelink_get_blood_matches_impl: {
        Args: { p_request_id: number }
        Returns: Json
      }
      lifelink_is_active_user: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      lifelink_list_my_blood_matches_impl: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      lifelink_require_active_user: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      lifelink_transition_blood_match_impl: {
        Args: { p_action: string; p_match_id: number }
        Returns: undefined
      }
      list_my_blood_matches: { Args: Record<PropertyKey, never>; Returns: Json }
      transition_blood_match: {
        Args: { p_action: string; p_match_id: number }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
