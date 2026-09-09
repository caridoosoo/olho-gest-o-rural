/**
 * OLHO Gestão Rural — Complete Supabase Database Schema Types
 * Generated & Synchronized with Migrations 202603210001 - 202603210007
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          cpf_cnpj: string | null;
          phone: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          cpf_cnpj?: string | null;
          phone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          cpf_cnpj?: string | null;
          phone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      organizations: {
        Row: {
          id: string;
          name: string;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organizations_created_by_fkey";
            columns: ["created_by"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      farms: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          registration_number: string | null;
          legal_name: string | null;
          tax_id: string | null;
          area_hectares: number | null;
          pasture_hectares: number | null;
          productive_area_hectares: number | null;
          main_activity: string | null;
          postal_code: string | null;
          address_line: string | null;
          address_number: string | null;
          address_complement: string | null;
          district: string | null;
          municipality: string | null;
          state_code: string | null;
          latitude: number | null;
          longitude: number | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          registration_number?: string | null;
          legal_name?: string | null;
          tax_id?: string | null;
          area_hectares?: number | null;
          pasture_hectares?: number | null;
          productive_area_hectares?: number | null;
          main_activity?: string | null;
          postal_code?: string | null;
          address_line?: string | null;
          address_number?: string | null;
          address_complement?: string | null;
          district?: string | null;
          municipality?: string | null;
          state_code?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          organization_id?: string;
          name?: string;
          registration_number?: string | null;
          legal_name?: string | null;
          tax_id?: string | null;
          area_hectares?: number | null;
          pasture_hectares?: number | null;
          productive_area_hectares?: number | null;
          main_activity?: string | null;
          postal_code?: string | null;
          address_line?: string | null;
          address_number?: string | null;
          address_complement?: string | null;
          district?: string | null;
          municipality?: string | null;
          state_code?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "farms_organization_id_fkey";
            columns: ["organization_id"];
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          }
        ];
      };
      farm_areas: {
        Row: {
          id: string;
          farm_id: string;
          name: string;
          area_type: 'curral' | 'lavoura' | 'pastagem' | 'reserva' | 'sede' | 'estrada' | 'agua' | 'outro';
          crop: string | null;
          notes: string | null;
          color: string;
          geometry: Json;
          created_by: string;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          farm_id: string;
          name: string;
          area_type: 'curral' | 'lavoura' | 'pastagem' | 'reserva' | 'sede' | 'estrada' | 'agua' | 'outro';
          crop?: string | null;
          notes?: string | null;
          color?: string;
          geometry: Json;
          created_by: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          farm_id?: string;
          name?: string;
          area_type?: 'curral' | 'lavoura' | 'pastagem' | 'reserva' | 'sede' | 'estrada' | 'agua' | 'outro';
          crop?: string | null;
          notes?: string | null;
          color?: string;
          geometry?: Json;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'farm_areas_farm_id_fkey';
            columns: ['farm_id'];
            referencedRelation: 'farms';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'farm_areas_created_by_fkey';
            columns: ['created_by'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      farm_members: {
        Row: {
          id: string;
          farm_id: string;
          organization_id: string;
          user_id: string;
          status: 'active' | 'invited' | 'suspended';
          joined_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          farm_id: string;
          organization_id: string;
          user_id: string;
          status?: 'active' | 'invited' | 'suspended';
          joined_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          farm_id?: string;
          organization_id?: string;
          user_id?: string;
          status?: 'active' | 'invited' | 'suspended';
          joined_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "farm_members_farm_id_organization_id_fkey";
            columns: ["farm_id", "organization_id"];
            referencedRelation: "farms";
            referencedColumns: ["id", "organization_id"];
          },
          {
            foreignKeyName: "farm_members_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      parties: {
        Row: {
          id: string;
          farm_id: string;
          name: string;
          tax_id: string | null;
          is_supplier: boolean;
          is_customer: boolean;
          notes: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          farm_id: string;
          name: string;
          tax_id?: string | null;
          is_supplier?: boolean;
          is_customer?: boolean;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          farm_id?: string;
          name?: string;
          tax_id?: string | null;
          is_supplier?: boolean;
          is_customer?: boolean;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "parties_farm_id_fkey";
            columns: ["farm_id"];
            referencedRelation: "farms";
            referencedColumns: ["id"];
          }
        ];
      };
      finance_categories: {
        Row: {
          id: string;
          farm_id: string | null;
          code: string;
          name: string;
          is_system: boolean;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          farm_id?: string | null;
          code: string;
          name: string;
          is_system?: boolean;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          farm_id?: string | null;
          code?: string;
          name?: string;
          is_system?: boolean;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "finance_categories_farm_id_fkey";
            columns: ["farm_id"];
            referencedRelation: "farms";
            referencedColumns: ["id"];
          }
        ];
      };
      finance_category_items: {
        Row: {
          id: string;
          category_id: string;
          farm_id: string | null;
          name: string;
          default_unit: string | null;
          notes: string | null;
          is_custom: boolean;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          category_id: string;
          farm_id?: string | null;
          name: string;
          default_unit?: string | null;
          notes?: string | null;
          is_custom?: boolean;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          category_id?: string;
          farm_id?: string | null;
          name?: string;
          default_unit?: string | null;
          notes?: string | null;
          is_custom?: boolean;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "finance_category_items_category_id_fkey";
            columns: ["category_id"];
            referencedRelation: "finance_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_category_items_farm_id_fkey";
            columns: ["farm_id"];
            referencedRelation: "farms";
            referencedColumns: ["id"];
          }
        ];
      };
      financial_entries: {
        Row: {
          id: string;
          farm_id: string;
          entry_type: 'expense' | 'revenue';
          document_number: string;
          issue_date: string | null;
          party_id: string | null;
          description: string | null;
          total_amount: number;
          notes: string | null;
          source: string;
          created_by: string;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          farm_id: string;
          entry_type: 'expense' | 'revenue';
          document_number: string;
          issue_date?: string | null;
          party_id?: string | null;
          description?: string | null;
          total_amount: number;
          notes?: string | null;
          source?: string;
          created_by: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          farm_id?: string;
          entry_type?: 'expense' | 'revenue';
          document_number?: string;
          issue_date?: string | null;
          party_id?: string | null;
          description?: string | null;
          total_amount?: number;
          notes?: string | null;
          source?: string;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "financial_entries_farm_id_fkey";
            columns: ["farm_id"];
            referencedRelation: "farms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "financial_entries_party_id_farm_id_fkey";
            columns: ["party_id", "farm_id"];
            referencedRelation: "parties";
            referencedColumns: ["id", "farm_id"];
          },
          {
            foreignKeyName: "financial_entries_created_by_fkey";
            columns: ["created_by"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      financial_entry_items: {
        Row: {
          id: string;
          financial_entry_id: string;
          farm_id: string;
          category_id: string;
          category_item_id: string | null;
          description: string | null;
          quantity: number;
          unit: string | null;
          unit_amount: number | null;
          total_amount: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          financial_entry_id: string;
          farm_id: string;
          category_id: string;
          category_item_id?: string | null;
          description?: string | null;
          quantity?: number;
          unit?: string | null;
          unit_amount?: number | null;
          total_amount: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          financial_entry_id?: string;
          farm_id?: string;
          category_id?: string;
          category_item_id?: string | null;
          description?: string | null;
          quantity?: number;
          unit?: string | null;
          unit_amount?: number | null;
          total_amount?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "financial_entry_items_financial_entry_id_farm_id_fkey";
            columns: ["financial_entry_id", "farm_id"];
            referencedRelation: "financial_entries";
            referencedColumns: ["id", "farm_id"];
          },
          {
            foreignKeyName: "financial_entry_items_category_id_fkey";
            columns: ["category_id"];
            referencedRelation: "finance_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "financial_entry_items_category_item_id_fkey";
            columns: ["category_item_id"];
            referencedRelation: "finance_category_items";
            referencedColumns: ["id"];
          }
        ];
      };
      animals: {
        Row: {
          id: string;
          farm_id: string;
          tag_number: string;
          category: string;
          breed: string | null;
          weight_kg: number | null;
          birth_date: string | null;
          status: string;
          created_by: string;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          farm_id: string;
          tag_number: string;
          category: string;
          breed?: string | null;
          weight_kg?: number | null;
          birth_date?: string | null;
          status?: string;
          created_by: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          farm_id?: string;
          tag_number?: string;
          category?: string;
          breed?: string | null;
          weight_kg?: number | null;
          birth_date?: string | null;
          status?: string;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "animals_farm_id_fkey";
            columns: ["farm_id"];
            referencedRelation: "farms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "animals_created_by_fkey";
            columns: ["created_by"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      documents: {
        Row: {
          id: string;
          farm_id: string;
          document_type: string;
          document_number: string | null;
          issued_on: string | null;
          expires_on: string | null;
          notes: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          farm_id: string;
          document_type: string;
          document_number?: string | null;
          issued_on?: string | null;
          expires_on?: string | null;
          notes?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          farm_id?: string;
          document_type?: string;
          document_number?: string | null;
          issued_on?: string | null;
          expires_on?: string | null;
          notes?: string | null;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "documents_farm_id_fkey";
            columns: ["farm_id"];
            referencedRelation: "farms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "documents_created_by_fkey";
            columns: ["created_by"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      subscriptions: {
        Row: {
          id: string;
          organization_id: string;
          plan: 'free' | 'premium';
          status: 'trial' | 'active' | 'past_due' | 'cancelled' | 'expired';
          trial_start: string;
          trial_end: string;
          mercadopago_preapproval_id: string | null;
          mercadopago_payer_id: string | null;
          current_period_start: string | null;
          current_period_end: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          plan?: 'free' | 'premium';
          status?: 'trial' | 'active' | 'past_due' | 'cancelled' | 'expired';
          trial_start?: string;
          trial_end?: string;
          mercadopago_preapproval_id?: string | null;
          mercadopago_payer_id?: string | null;
          current_period_start?: string | null;
          current_period_end?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          plan?: 'free' | 'premium';
          status?: 'trial' | 'active' | 'past_due' | 'cancelled' | 'expired';
          trial_start?: string;
          trial_end?: string;
          mercadopago_preapproval_id?: string | null;
          mercadopago_payer_id?: string | null;
          current_period_start?: string | null;
          current_period_end?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subscriptions_organization_id_fkey";
            columns: ["organization_id"];
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          }
        ];
      };
      subscription_events: {
        Row: {
          id: string;
          subscription_id: string;
          organization_id: string;
          event_type: string;
          previous_status: string | null;
          new_status: string;
          payload: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          subscription_id: string;
          organization_id: string;
          event_type: string;
          previous_status?: string | null;
          new_status: string;
          payload?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          subscription_id?: string;
          organization_id?: string;
          event_type?: string;
          previous_status?: string | null;
          new_status?: string;
          payload?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subscription_events_subscription_id_fkey";
            columns: ["subscription_id"];
            referencedRelation: "subscriptions";
            referencedColumns: ["id"];
          }
        ];
      };
      roles: {
        Row: {
          id: string;
          code: string;
          name: string;
          description: string | null;
          is_system: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          name: string;
          description?: string | null;
          is_system?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          name?: string;
          description?: string | null;
          is_system?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      permissions: {
        Row: {
          id: string;
          code: string;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          description?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          description?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      role_permissions: {
        Row: {
          role_id: string;
          permission_id: string;
        };
        Insert: {
          role_id: string;
          permission_id: string;
        };
        Update: {
          role_id?: string;
          permission_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "role_permissions_role_id_fkey";
            columns: ["role_id"];
            referencedRelation: "roles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "role_permissions_permission_id_fkey";
            columns: ["permission_id"];
            referencedRelation: "permissions";
            referencedColumns: ["id"];
          }
        ];
      };
      role_bindings: {
        Row: {
          id: string;
          farm_member_id: string;
          role_id: string;
          organization_id: string;
          farm_id: string;
          granted_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          farm_member_id: string;
          role_id: string;
          organization_id: string;
          farm_id: string;
          granted_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          farm_member_id?: string;
          role_id?: string;
          organization_id?: string;
          farm_id?: string;
          granted_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "role_bindings_farm_member_id_fkey";
            columns: ["farm_member_id"];
            referencedRelation: "farm_members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "role_bindings_role_id_fkey";
            columns: ["role_id"];
            referencedRelation: "roles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "role_bindings_organization_id_fkey";
            columns: ["organization_id"];
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "role_bindings_farm_id_fkey";
            columns: ["farm_id"];
            referencedRelation: "farms";
            referencedColumns: ["id"];
          }
        ];
      };
      crop_catalog: {
        Row: {
          id: string;
          code: string;
          name: string;
          scientific_name: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          name: string;
          scientific_name?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          name?: string;
          scientific_name?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      farm_crops: {
        Row: {
          id: string;
          farm_id: string;
          crop_id: string;
          cultivated_area_hectares: number | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          farm_id: string;
          crop_id: string;
          cultivated_area_hectares?: number | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          farm_id?: string;
          crop_id?: string;
          cultivated_area_hectares?: number | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "farm_crops_farm_id_fkey";
            columns: ["farm_id"];
            referencedRelation: "farms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "farm_crops_crop_id_fkey";
            columns: ["crop_id"];
            referencedRelation: "crop_catalog";
            referencedColumns: ["id"];
          }
        ];
      };
      legacy_import_batches: {
        Row: {
          id: string;
          farm_id: string;
          user_id: string;
          source_key_hash: string;
          imported_counts: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          farm_id: string;
          user_id: string;
          source_key_hash: string;
          imported_counts?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          farm_id?: string;
          user_id?: string;
          source_key_hash?: string;
          imported_counts?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "legacy_import_batches_farm_id_fkey";
            columns: ["farm_id"];
            referencedRelation: "farms";
            referencedColumns: ["id"];
          }
        ];
      };
      import_jobs: {
        Row: {
          id: string;
          organization_id: string;
          farm_id: string;
          source: 'manual_xml' | 'manual_excel' | 'manual_csv' | 'email' | 'n8n';
          source_identifier: string;
          original_filename: string | null;
          content_type: string | null;
          checksum: string;
          status: 'received' | 'processing' | 'completed' | 'review_required' | 'failed' | 'duplicate';
          records_detected: number;
          records_imported: number;
          records_rejected: number;
          error_info: Json | null;
          mapping_info: Json | null;
          review_questions: Json | null;
          initiated_by: string | null;
          duplicate_of_job_id: string | null;
          source_metadata: Json | null;
          received_at: string;
          processed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          farm_id: string;
          source: 'manual_xml' | 'manual_excel' | 'manual_csv' | 'email' | 'n8n';
          source_identifier: string;
          original_filename?: string | null;
          content_type?: string | null;
          checksum: string;
          status?: 'received' | 'processing' | 'completed' | 'review_required' | 'failed' | 'duplicate';
          records_detected?: number;
          records_imported?: number;
          records_rejected?: number;
          error_info?: Json | null;
          mapping_info?: Json | null;
          review_questions?: Json | null;
          initiated_by?: string | null;
          duplicate_of_job_id?: string | null;
          source_metadata?: Json | null;
          received_at?: string;
          processed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          farm_id?: string;
          source?: 'manual_xml' | 'manual_excel' | 'manual_csv' | 'email' | 'n8n';
          source_identifier?: string;
          original_filename?: string | null;
          content_type?: string | null;
          checksum?: string;
          status?: 'received' | 'processing' | 'completed' | 'review_required' | 'failed' | 'duplicate';
          records_detected?: number;
          records_imported?: number;
          records_rejected?: number;
          error_info?: Json | null;
          mapping_info?: Json | null;
          review_questions?: Json | null;
          initiated_by?: string | null;
          duplicate_of_job_id?: string | null;
          source_metadata?: Json | null;
          received_at?: string;
          processed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "import_jobs_farm_id_fkey";
            columns: ["farm_id"];
            referencedRelation: "farms";
            referencedColumns: ["id"];
          }
        ];
      };
      ingestion_endpoints: {
        Row: {
          id: string;
          organization_id: string;
          farm_id: string;
          channel: 'email' | 'n8n';
          label: string;
          inbound_local_part: string;
          inbound_email: string;
          token_prefix: string;
          token_hash: string;
          enabled: boolean;
          expires_at: string | null;
          last_used_at: string | null;
          last_status: string | null;
          failure_count: number;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          farm_id: string;
          channel: 'email' | 'n8n';
          label?: string;
          inbound_local_part: string;
          inbound_email: string;
          token_prefix: string;
          token_hash: string;
          enabled?: boolean;
          expires_at?: string | null;
          last_used_at?: string | null;
          last_status?: string | null;
          failure_count?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          farm_id?: string;
          channel?: 'email' | 'n8n';
          label?: string;
          inbound_local_part?: string;
          inbound_email?: string;
          token_prefix?: string;
          token_hash?: string;
          enabled?: boolean;
          expires_at?: string | null;
          last_used_at?: string | null;
          last_status?: string | null;
          failure_count?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ingestion_endpoints_farm_id_fkey";
            columns: ["farm_id"];
            referencedRelation: "farms";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_farm_member: {
        Args: { target_farm_id: string };
        Returns: boolean;
      };
      is_organization_member: {
        Args: { target_organization_id: string };
        Returns: boolean;
      };
      has_farm_permission: {
        Args: { target_farm_id: string; permission_code: string };
        Returns: boolean;
      };
      create_farm_in_my_organization: {
        Args: { target_organization_id: string; farm_name: string };
        Returns: string;
      };
      ensure_my_tenant: {
        Args: Record<string, never>;
        Returns: { farm_id: string; organization_id: string }[];
      };
    };
    Enums: {
      membership_status: 'active' | 'invited' | 'suspended';
      financial_entry_type: 'expense' | 'revenue';
      ingestion_source: 'manual_xml' | 'manual_excel' | 'manual_csv' | 'email' | 'n8n';
      ingestion_status: 'received' | 'processing' | 'completed' | 'review_required' | 'failed' | 'duplicate';
    };
  };
}
