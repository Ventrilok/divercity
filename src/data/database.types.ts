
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
            "lakes": {
                  Row: {
                    "bounds": unknown,"created_at": string | null,"id": string,"kind": Database["public"]['Enums']["water_body_kind"],"lake_level_m": number | null,"name": string,"name_de": string | null,"name_en": string | null,"tiles_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bounds"?: unknown,"created_at"?: string | null,"id": string,"kind"?: Database["public"]['Enums']["water_body_kind"],"lake_level_m"?: number | null,"name": string,"name_de"?: string | null,"name_en"?: string | null,"tiles_url"?: string | null
                  }
                  Update: {
                    "bounds"?: unknown,"created_at"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["water_body_kind"],"lake_level_m"?: number | null,"name"?: string,"name_de"?: string | null,"name_en"?: string | null,"tiles_url"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"pin_revisions": {
                  Row: {
                    "action": Database["public"]['Enums']["revision_action"],"changed_at": string,"changed_by": string | null,"id": number,"pin_id": string,"snapshot": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "action": Database["public"]['Enums']["revision_action"],"changed_at"?: string,"changed_by"?: string | null,"id"?: never,"pin_id": string,"snapshot": NonNullable<Json>
                  }
                  Update: {
                    "action"?: Database["public"]['Enums']["revision_action"],"changed_at"?: string,"changed_by"?: string | null,"id"?: never,"pin_id"?: string,"snapshot"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "pin_revisions_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pin_revisions_pin_id_fkey"
      columns: ["pin_id"]
isOneToOne: false
      referencedRelation: "pins"
      referencedColumns: ["id"]
    }
                  ]
                },"pin_sightings": {
                  Row: {
                    "diver_id": string,"pin_id": string,"seen_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "diver_id": string,"pin_id": string,"seen_at"?: string
                  }
                  Update: {
                    "diver_id"?: string,"pin_id"?: string,"seen_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pin_sightings_diver_id_fkey"
      columns: ["diver_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pin_sightings_pin_id_fkey"
      columns: ["pin_id"]
isOneToOne: false
      referencedRelation: "pins"
      referencedColumns: ["id"]
    }
                  ]
                },"pins": {
                  Row: {
                    "created_at": string,"created_by": string | null,"deleted_at": string | null,"depth_m": number | null,"depth_typed": boolean,"geom": unknown,"id": string,"name": string,"note": string,"sightings_reset_at": string | null,"sightings_reset_depth_m": number | null,"sightings_reset_geom": unknown,"site_id": string,"type": Database["public"]['Enums']["pin_type"],"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"depth_m"?: number | null,"depth_typed"?: boolean,"geom": unknown,"id"?: string,"name": string,"note"?: string,"sightings_reset_at"?: string | null,"sightings_reset_depth_m"?: number | null,"sightings_reset_geom"?: unknown,"site_id": string,"type": Database["public"]['Enums']["pin_type"],"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"depth_m"?: number | null,"depth_typed"?: boolean,"geom"?: unknown,"id"?: string,"name"?: string,"note"?: string,"sightings_reset_at"?: string | null,"sightings_reset_depth_m"?: number | null,"sightings_reset_geom"?: unknown,"site_id"?: string,"type"?: Database["public"]['Enums']["pin_type"],"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pins_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pins_site_id_fkey"
      columns: ["site_id"]
isOneToOne: false
      referencedRelation: "sites"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pins_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"places": {
                  Row: {
                    "collected_on": string,"kind": Database["public"]['Enums']["place_kind"],"name": string | null,"opening_hours": string | null,"osm_id": string,"position": unknown
                  }
                  ComputedFields: never
                  Insert: {
                    "collected_on": string,"kind": Database["public"]['Enums']["place_kind"],"name"?: string | null,"opening_hours"?: string | null,"osm_id": string,"position": unknown
                  }
                  Update: {
                    "collected_on"?: string,"kind"?: Database["public"]['Enums']["place_kind"],"name"?: string | null,"opening_hours"?: string | null,"osm_id"?: string,"position"?: unknown
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "account_deleted": boolean,"display_name": string,"id": string,"locale": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_deleted"?: boolean,"display_name": string,"id": string,"locale"?: string
                  }
                  Update: {
                    "account_deleted"?: boolean,"display_name"?: string,"id"?: string,"locale"?: string
                  }
                  Relationships: [
                    
                  ]
                },"site_revisions": {
                  Row: {
                    "action": Database["public"]['Enums']["revision_action"],"changed_at": string,"changed_by": string | null,"id": number,"site_id": string,"snapshot": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "action": Database["public"]['Enums']["revision_action"],"changed_at"?: string,"changed_by"?: string | null,"id"?: never,"site_id": string,"snapshot": NonNullable<Json>
                  }
                  Update: {
                    "action"?: Database["public"]['Enums']["revision_action"],"changed_at"?: string,"changed_by"?: string | null,"id"?: never,"site_id"?: string,"snapshot"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "site_revisions_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "site_revisions_site_id_fkey"
      columns: ["site_id"]
isOneToOne: false
      referencedRelation: "sites"
      referencedColumns: ["id"]
    }
                  ]
                },"sites": {
                  Row: {
                    "access_note": string,"by_boat": boolean,"created_at": string,"created_by": string | null,"dangers": string,"deleted_at": string | null,"description": string,"entry": unknown,"entry_note": string,"from_shore": boolean,"id": string,"lake_id": string | null,"level": Database["public"]['Enums']["site_level"] | null,"name": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "access_note"?: string,"by_boat"?: boolean,"created_at"?: string,"created_by"?: string | null,"dangers"?: string,"deleted_at"?: string | null,"description"?: string,"entry": unknown,"entry_note"?: string,"from_shore"?: boolean,"id"?: string,"lake_id"?: string | null,"level"?: Database["public"]['Enums']["site_level"] | null,"name": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "access_note"?: string,"by_boat"?: boolean,"created_at"?: string,"created_by"?: string | null,"dangers"?: string,"deleted_at"?: string | null,"description"?: string,"entry"?: unknown,"entry_note"?: string,"from_shore"?: boolean,"id"?: string,"lake_id"?: string | null,"level"?: Database["public"]['Enums']["site_level"] | null,"name"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sites_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sites_lake_id_fkey"
      columns: ["lake_id"]
isOneToOne: false
      referencedRelation: "lakes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sites_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "confirm_sighting":
{ Args: { "pin": string }; Returns: string
                           },
"delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"display_name_taken":
{ Args: { "candidate": string }; Returns: boolean
                           },
"is_clean_name":
{ Args: { "name": string }; Returns: boolean
                           },
"nearest_places":
{ Args: { "site": string }; Returns: {
              "collected_on": string,"distance_m": number,"kind": Database["public"]['Enums']["place_kind"],"lat": number,"lon": number,"name": string,"opening_hours": string
            }[]
                           },
"pin_sighting_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "divers": number,"last_seen_at": string,"pin_id": string,"since": string
            }[]
                           }
          }
          Enums: {
            "pin_type": "wreck"|"structure"|"statue"|"relief"|"fauna_flora"|"landmark"|"hazard"|"other","place_kind": "defibrillator"|"parking"|"toilets"|"stop","revision_action": "create"|"update"|"delete","site_level": "beginner"|"intermediate"|"advanced","water_body_kind": "lake"|"river"|"pond"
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
            "pin_type": ["wreck", "structure", "statue", "relief", "fauna_flora", "landmark", "hazard", "other"],"place_kind": ["defibrillator", "parking", "toilets", "stop"],"revision_action": ["create", "update", "delete"],"site_level": ["beginner", "intermediate", "advanced"],"water_body_kind": ["lake", "river", "pond"]
          }
        }
} as const
