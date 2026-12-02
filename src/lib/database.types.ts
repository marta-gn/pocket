
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "budgets": {
                  Row: {
                    "amount_cents": number,"category_id": string,"created_at": string,"effective_from": string,"id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"category_id": string,"created_at"?: string,"effective_from"?: string,"id"?: string,"user_id"?: string
                  }
                  Update: {
                    "amount_cents"?: number,"category_id"?: string,"created_at"?: string,"effective_from"?: string,"id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "budgets_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "archived": boolean,"created_at": string,"emoji": string | null,"group_id": string,"id": string,"name": string,"sort_order": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived"?: boolean,"created_at"?: string,"emoji"?: string | null,"group_id": string,"id"?: string,"name": string,"sort_order"?: number,"user_id"?: string
                  }
                  Update: {
                    "archived"?: boolean,"created_at"?: string,"emoji"?: string | null,"group_id"?: string,"id"?: string,"name"?: string,"sort_order"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "categories_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "category_groups"
      referencedColumns: ["id"]
    }
                  ]
                },"category_groups": {
                  Row: {
                    "created_at": string,"id": string,"kind": Database["public"]['Enums']["group_kind"],"name": string,"sort_order": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": Database["public"]['Enums']["group_kind"],"name": string,"sort_order"?: number,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["group_kind"],"name"?: string,"sort_order"?: number,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"recurring_rules": {
                  Row: {
                    "active": boolean,"amount_cents": number,"category_id": string | null,"created_at": string,"day_of_month": number,"end_date": string | null,"frequency": string,"id": string,"last_generated_on": string | null,"name": string,"note": string,"start_date": string,"transfer_wallet_id": string | null,"type": Database["public"]['Enums']["tx_type"],"user_id": string,"wallet_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"amount_cents": number,"category_id"?: string | null,"created_at"?: string,"day_of_month": number,"end_date"?: string | null,"frequency"?: string,"id"?: string,"last_generated_on"?: string | null,"name": string,"note"?: string,"start_date": string,"transfer_wallet_id"?: string | null,"type": Database["public"]['Enums']["tx_type"],"user_id"?: string,"wallet_id": string
                  }
                  Update: {
                    "active"?: boolean,"amount_cents"?: number,"category_id"?: string | null,"created_at"?: string,"day_of_month"?: number,"end_date"?: string | null,"frequency"?: string,"id"?: string,"last_generated_on"?: string | null,"name"?: string,"note"?: string,"start_date"?: string,"transfer_wallet_id"?: string | null,"type"?: Database["public"]['Enums']["tx_type"],"user_id"?: string,"wallet_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recurring_rules_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recurring_rules_transfer_wallet_id_fkey"
      columns: ["transfer_wallet_id"]
isOneToOne: false
      referencedRelation: "wallet_totals"
      referencedColumns: ["wallet_id"]
    },{
      foreignKeyName: "recurring_rules_transfer_wallet_id_fkey"
      columns: ["transfer_wallet_id"]
isOneToOne: false
      referencedRelation: "wallets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recurring_rules_wallet_id_fkey"
      columns: ["wallet_id"]
isOneToOne: false
      referencedRelation: "wallet_totals"
      referencedColumns: ["wallet_id"]
    },{
      foreignKeyName: "recurring_rules_wallet_id_fkey"
      columns: ["wallet_id"]
isOneToOne: false
      referencedRelation: "wallets"
      referencedColumns: ["id"]
    }
                  ]
                },"transactions": {
                  Row: {
                    "amount_cents": number,"category_id": string | null,"created_at": string,"date": string,"id": string,"import_batch_id": string | null,"note": string,"recurring_rule_id": string | null,"transfer_wallet_id": string | null,"type": Database["public"]['Enums']["tx_type"],"user_id": string,"wallet_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"category_id"?: string | null,"created_at"?: string,"date": string,"id"?: string,"import_batch_id"?: string | null,"note"?: string,"recurring_rule_id"?: string | null,"transfer_wallet_id"?: string | null,"type": Database["public"]['Enums']["tx_type"],"user_id"?: string,"wallet_id": string
                  }
                  Update: {
                    "amount_cents"?: number,"category_id"?: string | null,"created_at"?: string,"date"?: string,"id"?: string,"import_batch_id"?: string | null,"note"?: string,"recurring_rule_id"?: string | null,"transfer_wallet_id"?: string | null,"type"?: Database["public"]['Enums']["tx_type"],"user_id"?: string,"wallet_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transactions_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transactions_recurring_rule_id_fkey"
      columns: ["recurring_rule_id"]
isOneToOne: false
      referencedRelation: "recurring_rules"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transactions_transfer_wallet_id_fkey"
      columns: ["transfer_wallet_id"]
isOneToOne: false
      referencedRelation: "wallet_totals"
      referencedColumns: ["wallet_id"]
    },{
      foreignKeyName: "transactions_transfer_wallet_id_fkey"
      columns: ["transfer_wallet_id"]
isOneToOne: false
      referencedRelation: "wallets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transactions_wallet_id_fkey"
      columns: ["wallet_id"]
isOneToOne: false
      referencedRelation: "wallet_totals"
      referencedColumns: ["wallet_id"]
    },{
      foreignKeyName: "transactions_wallet_id_fkey"
      columns: ["wallet_id"]
isOneToOne: false
      referencedRelation: "wallets"
      referencedColumns: ["id"]
    }
                  ]
                },"wallets": {
                  Row: {
                    "archived": boolean,"created_at": string,"emoji": string | null,"id": string,"initial_balance_cents": number,"name": string,"sort_order": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived"?: boolean,"created_at"?: string,"emoji"?: string | null,"id"?: string,"initial_balance_cents"?: number,"name": string,"sort_order"?: number,"user_id"?: string
                  }
                  Update: {
                    "archived"?: boolean,"created_at"?: string,"emoji"?: string | null,"id"?: string,"initial_balance_cents"?: number,"name"?: string,"sort_order"?: number,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "monthly_category_totals": {
                  Row: {
                    "category_id": string | null,"month": string | null,"total_cents": number | null,"tx_count": number | null,"type": Database["public"]['Enums']["tx_type"],"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "transactions_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"wallet_totals": {
                  Row: {
                    "expense_cents": number | null,"income_cents": number | null,"transfer_in_cents": number | null,"transfer_out_cents": number | null,"user_id": string,"wallet_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "seed_defaults_for":
{ Args: { "p_user": string }; Returns: undefined
                           }
          }
          Enums: {
            "group_kind": "income"|"expense","tx_type": "income"|"expense"|"transfer"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "group_kind": ["income", "expense"],"tx_type": ["income", "expense", "transfer"]
          }
        }
} as const
