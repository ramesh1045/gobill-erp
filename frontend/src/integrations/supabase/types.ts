export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17";
  };
  public: {
    Tables: {
      app_users: {
        Row: {
          branch_id: string | null;
          company_id: string;
          created_at: string;
          department: string | null;
          email: string | null;
          employee_id: string | null;
          id: string;
          login_id: string;
          mobile: string | null;
          password: string;
          profile_photo: string | null;
          role: string;
          status: string;
          updated_at: string;
          user_name: string;
        };
        Insert: {
          branch_id?: string | null;
          company_id: string;
          created_at?: string;
          department?: string | null;
          email?: string | null;
          employee_id?: string | null;
          id?: string;
          login_id: string;
          mobile?: string | null;
          password: string;
          profile_photo?: string | null;
          role?: string;
          status?: string;
          updated_at?: string;
          user_name: string;
        };
        Update: {
          branch_id?: string | null;
          company_id?: string;
          created_at?: string;
          department?: string | null;
          email?: string | null;
          employee_id?: string | null;
          id?: string;
          login_id?: string;
          mobile?: string | null;
          password?: string;
          profile_photo?: string | null;
          role?: string;
          status?: string;
          updated_at?: string;
          user_name?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          action: string;
          company_id: string;
          created_at: string;
          details: Json | null;
          entity_id: string | null;
          entity_type: string | null;
          id: string;
          ip_address: unknown;
          severity: string;
          user_agent: string | null;
          user_id: string | null;
        };
        Insert: {
          action: string;
          company_id: string;
          created_at?: string;
          details?: Json | null;
          entity_id?: string | null;
          entity_type?: string | null;
          id?: string;
          ip_address?: unknown;
          severity?: string;
          user_agent?: string | null;
          user_id?: string | null;
        };
        Update: {
          action?: string;
          company_id?: string;
          created_at?: string;
          details?: Json | null;
          entity_id?: string | null;
          entity_type?: string | null;
          id?: string;
          ip_address?: unknown;
          severity?: string;
          user_agent?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      backup_restores: {
        Row: {
          backup_id: string;
          company_id: string;
          completed_at: string | null;
          created_at: string;
          id: string;
          message: string | null;
          progress: number;
          restored_by: string | null;
          restored_by_name: string | null;
          scope: string;
          started_at: string | null;
          status: string;
          updated_at: string;
        };
        Insert: {
          backup_id: string;
          company_id: string;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          message?: string | null;
          progress?: number;
          restored_by?: string | null;
          restored_by_name?: string | null;
          scope?: string;
          started_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          backup_id?: string;
          company_id?: string;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          message?: string | null;
          progress?: number;
          restored_by?: string | null;
          restored_by_name?: string | null;
          scope?: string;
          started_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "backup_restores_backup_id_fkey";
            columns: ["backup_id"];
            isOneToOne: false;
            referencedRelation: "backups";
            referencedColumns: ["id"];
          },
        ];
      };
      backup_schedules: {
        Row: {
          backup_type: string;
          company_id: string;
          created_at: string;
          created_by: string | null;
          cron_expression: string | null;
          day_of_month: number | null;
          day_of_week: number | null;
          id: string;
          is_active: boolean;
          last_run_at: string | null;
          name: string;
          next_run_at: string | null;
          run_at: string | null;
          run_time: string | null;
          schedule_type: string;
          updated_at: string;
        };
        Insert: {
          backup_type?: string;
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          cron_expression?: string | null;
          day_of_month?: number | null;
          day_of_week?: number | null;
          id?: string;
          is_active?: boolean;
          last_run_at?: string | null;
          name: string;
          next_run_at?: string | null;
          run_at?: string | null;
          run_time?: string | null;
          schedule_type?: string;
          updated_at?: string;
        };
        Update: {
          backup_type?: string;
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          cron_expression?: string | null;
          day_of_month?: number | null;
          day_of_week?: number | null;
          id?: string;
          is_active?: boolean;
          last_run_at?: string | null;
          name?: string;
          next_run_at?: string | null;
          run_at?: string | null;
          run_time?: string | null;
          schedule_type?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      backup_settings: {
        Row: {
          auto_backup_enabled: boolean;
          backup_time: string;
          cloud_provider: string | null;
          company_id: string;
          created_at: string;
          custom_cron: string | null;
          day_of_month: number | null;
          day_of_week: number | null;
          frequency: string;
          id: string;
          max_backups: number;
          retention_days: number;
          storage_quota_gb: number;
          storage_target: string;
          updated_at: string;
        };
        Insert: {
          auto_backup_enabled?: boolean;
          backup_time?: string;
          cloud_provider?: string | null;
          company_id: string;
          created_at?: string;
          custom_cron?: string | null;
          day_of_month?: number | null;
          day_of_week?: number | null;
          frequency?: string;
          id?: string;
          max_backups?: number;
          retention_days?: number;
          storage_quota_gb?: number;
          storage_target?: string;
          updated_at?: string;
        };
        Update: {
          auto_backup_enabled?: boolean;
          backup_time?: string;
          cloud_provider?: string | null;
          company_id?: string;
          created_at?: string;
          custom_cron?: string | null;
          day_of_month?: number | null;
          day_of_week?: number | null;
          frequency?: string;
          id?: string;
          max_backups?: number;
          retention_days?: number;
          storage_quota_gb?: number;
          storage_target?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      backup_verifications: {
        Row: {
          backup_id: string;
          checked_items: number;
          company_id: string;
          corrupted: boolean;
          created_at: string;
          id: string;
          integrity_ok: boolean;
          issues_found: number;
          report: Json | null;
          status: string;
          verified_by: string | null;
          verified_by_name: string | null;
        };
        Insert: {
          backup_id: string;
          checked_items?: number;
          company_id: string;
          corrupted?: boolean;
          created_at?: string;
          id?: string;
          integrity_ok?: boolean;
          issues_found?: number;
          report?: Json | null;
          status?: string;
          verified_by?: string | null;
          verified_by_name?: string | null;
        };
        Update: {
          backup_id?: string;
          checked_items?: number;
          company_id?: string;
          corrupted?: boolean;
          created_at?: string;
          id?: string;
          integrity_ok?: boolean;
          issues_found?: number;
          report?: Json | null;
          status?: string;
          verified_by?: string | null;
          verified_by_name?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "backup_verifications_backup_id_fkey";
            columns: ["backup_id"];
            isOneToOne: false;
            referencedRelation: "backups";
            referencedColumns: ["id"];
          },
        ];
      };
      backups: {
        Row: {
          backup_type: string;
          checksum: string | null;
          company_id: string;
          completed_at: string | null;
          created_at: string;
          created_by: string | null;
          created_by_name: string | null;
          id: string;
          name: string;
          notes: string | null;
          restore_status: string;
          schedule_id: string | null;
          size_bytes: number;
          started_at: string | null;
          status: string;
          storage_location: string;
          trigger_type: string;
          updated_at: string;
          verification_status: string;
        };
        Insert: {
          backup_type?: string;
          checksum?: string | null;
          company_id: string;
          completed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          created_by_name?: string | null;
          id?: string;
          name: string;
          notes?: string | null;
          restore_status?: string;
          schedule_id?: string | null;
          size_bytes?: number;
          started_at?: string | null;
          status?: string;
          storage_location?: string;
          trigger_type?: string;
          updated_at?: string;
          verification_status?: string;
        };
        Update: {
          backup_type?: string;
          checksum?: string | null;
          company_id?: string;
          completed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          created_by_name?: string | null;
          id?: string;
          name?: string;
          notes?: string | null;
          restore_status?: string;
          schedule_id?: string | null;
          size_bytes?: number;
          started_at?: string | null;
          status?: string;
          storage_location?: string;
          trigger_type?: string;
          updated_at?: string;
          verification_status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "backups_schedule_id_fkey";
            columns: ["schedule_id"];
            isOneToOne: false;
            referencedRelation: "backup_schedules";
            referencedColumns: ["id"];
          },
        ];
      };
      branches: {
        Row: {
          address: string | null;
          branch_manager: string | null;
          city: string | null;
          code: string | null;
          company_id: string;
          created_at: string;
          email: string | null;
          gst_number: string | null;
          id: string;
          is_primary: boolean;
          mobile: string | null;
          name: string;
          pincode: string | null;
          state: string | null;
          status: string;
          updated_at: string;
          warehouse: string | null;
        };
        Insert: {
          address?: string | null;
          branch_manager?: string | null;
          city?: string | null;
          code?: string | null;
          company_id: string;
          created_at?: string;
          email?: string | null;
          gst_number?: string | null;
          id?: string;
          is_primary?: boolean;
          mobile?: string | null;
          name: string;
          pincode?: string | null;
          state?: string | null;
          status?: string;
          updated_at?: string;
          warehouse?: string | null;
        };
        Update: {
          address?: string | null;
          branch_manager?: string | null;
          city?: string | null;
          code?: string | null;
          company_id?: string;
          created_at?: string;
          email?: string | null;
          gst_number?: string | null;
          id?: string;
          is_primary?: boolean;
          mobile?: string | null;
          name?: string;
          pincode?: string | null;
          state?: string | null;
          status?: string;
          updated_at?: string;
          warehouse?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "branches_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      brands: {
        Row: {
          company_id: string;
          created_at: string;
          id: string;
          name: string;
          updated_at: string;
        };
        Insert: {
          company_id: string;
          created_at?: string;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "brands_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          company_id: string;
          created_at: string;
          id: string;
          name: string;
          parent_id: string | null;
          updated_at: string;
        };
        Insert: {
          company_id: string;
          created_at?: string;
          id?: string;
          name: string;
          parent_id?: string | null;
          updated_at?: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          id?: string;
          name?: string;
          parent_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "categories_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "categories_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      companies: {
        Row: {
          address: string | null;
          city: string | null;
          country: string | null;
          created_at: string;
          currency: string;
          email: string | null;
          fiscal_year_start_month: number;
          gstin: string | null;
          id: string;
          legal_name: string | null;
          logo_url: string | null;
          name: string;
          owner_id: string;
          phone: string | null;
          pincode: string | null;
          state: string | null;
          updated_at: string;
        };
        Insert: {
          address?: string | null;
          city?: string | null;
          country?: string | null;
          created_at?: string;
          currency?: string;
          email?: string | null;
          fiscal_year_start_month?: number;
          gstin?: string | null;
          id?: string;
          legal_name?: string | null;
          logo_url?: string | null;
          name: string;
          owner_id: string;
          phone?: string | null;
          pincode?: string | null;
          state?: string | null;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          city?: string | null;
          country?: string | null;
          created_at?: string;
          currency?: string;
          email?: string | null;
          fiscal_year_start_month?: number;
          gstin?: string | null;
          id?: string;
          legal_name?: string | null;
          logo_url?: string | null;
          name?: string;
          owner_id?: string;
          phone?: string | null;
          pincode?: string | null;
          state?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      company_settings: {
        Row: {
          accent_color: string | null;
          address: string | null;
          browser_notifications: boolean | null;
          cin: string | null;
          city: string | null;
          company_id: string;
          country: string | null;
          created_at: string;
          currency: string | null;
          default_tax: number | null;
          email: string | null;
          email_notifications: boolean | null;
          financial_year: string | null;
          gst_enabled: boolean | null;
          gstin: string | null;
          invoice_format: string | null;
          invoice_prefix: string | null;
          language: string | null;
          legal_name: string | null;
          logo_path: string | null;
          logo_url: string | null;
          name: string;
          pan: string | null;
          phone: string | null;
          postal_code: string | null;
          round_off: boolean | null;
          session_timeout: number | null;
          state: string | null;
          theme: string | null;
          timezone: string | null;
          two_factor: boolean | null;
          updated_at: string;
          website: string | null;
        };
        Insert: {
          accent_color?: string | null;
          address?: string | null;
          browser_notifications?: boolean | null;
          cin?: string | null;
          city?: string | null;
          company_id: string;
          country?: string | null;
          created_at?: string;
          currency?: string | null;
          default_tax?: number | null;
          email?: string | null;
          email_notifications?: boolean | null;
          financial_year?: string | null;
          gst_enabled?: boolean | null;
          gstin?: string | null;
          invoice_format?: string | null;
          invoice_prefix?: string | null;
          language?: string | null;
          legal_name?: string | null;
          logo_path?: string | null;
          logo_url?: string | null;
          name?: string;
          pan?: string | null;
          phone?: string | null;
          postal_code?: string | null;
          round_off?: boolean | null;
          session_timeout?: number | null;
          state?: string | null;
          theme?: string | null;
          timezone?: string | null;
          two_factor?: boolean | null;
          updated_at?: string;
          website?: string | null;
        };
        Update: {
          accent_color?: string | null;
          address?: string | null;
          browser_notifications?: boolean | null;
          cin?: string | null;
          city?: string | null;
          company_id?: string;
          country?: string | null;
          created_at?: string;
          currency?: string | null;
          default_tax?: number | null;
          email?: string | null;
          email_notifications?: boolean | null;
          financial_year?: string | null;
          gst_enabled?: boolean | null;
          gstin?: string | null;
          invoice_format?: string | null;
          invoice_prefix?: string | null;
          language?: string | null;
          legal_name?: string | null;
          logo_path?: string | null;
          logo_url?: string | null;
          name?: string;
          pan?: string | null;
          phone?: string | null;
          postal_code?: string | null;
          round_off?: boolean | null;
          session_timeout?: number | null;
          state?: string | null;
          theme?: string | null;
          timezone?: string | null;
          two_factor?: boolean | null;
          updated_at?: string;
          website?: string | null;
        };
        Relationships: [];
      };
      customers: {
        Row: {
          billing_address: string | null;
          city: string | null;
          company_id: string;
          company_name: string | null;
          country: string | null;
          created_at: string;
          created_by: string | null;
          credit_limit: number;
          customer_type: string;
          deleted_at: string | null;
          email: string | null;
          gstin: string | null;
          id: string;
          name: string;
          notes: string | null;
          opening_balance: number;
          pan: string | null;
          phone: string | null;
          postal_code: string | null;
          shipping_address: string | null;
          state: string | null;
          status: string;
          updated_at: string;
        };
        Insert: {
          billing_address?: string | null;
          city?: string | null;
          company_id: string;
          company_name?: string | null;
          country?: string | null;
          created_at?: string;
          created_by?: string | null;
          credit_limit?: number;
          customer_type?: string;
          deleted_at?: string | null;
          email?: string | null;
          gstin?: string | null;
          id?: string;
          name: string;
          notes?: string | null;
          opening_balance?: number;
          pan?: string | null;
          phone?: string | null;
          postal_code?: string | null;
          shipping_address?: string | null;
          state?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          billing_address?: string | null;
          city?: string | null;
          company_id?: string;
          company_name?: string | null;
          country?: string | null;
          created_at?: string;
          created_by?: string | null;
          credit_limit?: number;
          customer_type?: string;
          deleted_at?: string | null;
          email?: string | null;
          gstin?: string | null;
          id?: string;
          name?: string;
          notes?: string | null;
          opening_balance?: number;
          pan?: string | null;
          phone?: string | null;
          postal_code?: string | null;
          shipping_address?: string | null;
          state?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      expenses: {
        Row: {
          amount: number;
          branch_id: string | null;
          category: string | null;
          company_id: string;
          created_at: string;
          created_by: string | null;
          description: string | null;
          expense_date: string;
          id: string;
          payment_method: string;
          reference_no: string | null;
          updated_at: string;
        };
        Insert: {
          amount: number;
          branch_id?: string | null;
          category?: string | null;
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          expense_date?: string;
          id?: string;
          payment_method?: string;
          reference_no?: string | null;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          branch_id?: string | null;
          category?: string | null;
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          expense_date?: string;
          id?: string;
          payment_method?: string;
          reference_no?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "expenses_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "expenses_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      invoice_items: {
        Row: {
          created_at: string;
          description: string | null;
          discount: number;
          id: string;
          invoice_id: string;
          line_total: number;
          product_id: string | null;
          quantity: number;
          tax_amount: number;
          tax_rate: number;
          unit_price: number;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          discount?: number;
          id?: string;
          invoice_id: string;
          line_total?: number;
          product_id?: string | null;
          quantity?: number;
          tax_amount?: number;
          tax_rate?: number;
          unit_price?: number;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          discount?: number;
          id?: string;
          invoice_id?: string;
          line_total?: number;
          product_id?: string | null;
          quantity?: number;
          tax_amount?: number;
          tax_rate?: number;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoice_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      invoices: {
        Row: {
          company_id: string;
          created_at: string;
          customer_id: string | null;
          discount_amount: number;
          due_date: string | null;
          id: string;
          invoice_date: string;
          invoice_no: string;
          notes: string | null;
          paid_amount: number;
          status: string;
          subtotal: number;
          tax_amount: number;
          total_amount: number;
          updated_at: string;
        };
        Insert: {
          company_id: string;
          created_at?: string;
          customer_id?: string | null;
          discount_amount?: number;
          due_date?: string | null;
          id?: string;
          invoice_date?: string;
          invoice_no: string;
          notes?: string | null;
          paid_amount?: number;
          status?: string;
          subtotal?: number;
          tax_amount?: number;
          total_amount?: number;
          updated_at?: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          customer_id?: string | null;
          discount_amount?: number;
          due_date?: string | null;
          id?: string;
          invoice_date?: string;
          invoice_no?: string;
          notes?: string | null;
          paid_amount?: number;
          status?: string;
          subtotal?: number;
          tax_amount?: number;
          total_amount?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "invoices_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
        ];
      };
      memberships: {
        Row: {
          branch_id: string | null;
          company_id: string;
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          branch_id?: string | null;
          company_id: string;
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          branch_id?: string | null;
          company_id?: string;
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "memberships_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "memberships_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          company_id: string;
          created_at: string;
          id: string;
          is_read: boolean;
          link: string | null;
          message: string | null;
          title: string;
          type: string;
          user_id: string | null;
        };
        Insert: {
          company_id: string;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          link?: string | null;
          message?: string | null;
          title: string;
          type?: string;
          user_id?: string | null;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          link?: string | null;
          message?: string | null;
          title?: string;
          type?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          company_id: string;
          created_at: string;
          created_by: string | null;
          customer_id: string | null;
          direction: string;
          id: string;
          method: string;
          notes: string | null;
          payment_date: string;
          purchase_id: string | null;
          reference_no: string | null;
          sale_id: string | null;
          supplier_id: string | null;
          updated_at: string;
        };
        Insert: {
          amount: number;
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          customer_id?: string | null;
          direction: string;
          id?: string;
          method?: string;
          notes?: string | null;
          payment_date?: string;
          purchase_id?: string | null;
          reference_no?: string | null;
          sale_id?: string | null;
          supplier_id?: string | null;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          customer_id?: string | null;
          direction?: string;
          id?: string;
          method?: string;
          notes?: string | null;
          payment_date?: string;
          purchase_id?: string | null;
          reference_no?: string | null;
          sale_id?: string | null;
          supplier_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payments_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payments_purchase_id_fkey";
            columns: ["purchase_id"];
            isOneToOne: false;
            referencedRelation: "purchases";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payments_supplier_id_fkey";
            columns: ["supplier_id"];
            isOneToOne: false;
            referencedRelation: "suppliers";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          barcode: string | null;
          brand_id: string | null;
          category_id: string | null;
          company_id: string;
          cost_price: number;
          created_at: string;
          deleted_at: string | null;
          description: string | null;
          gst_rate: number;
          hsn_code: string | null;
          id: string;
          mrp: number | null;
          name: string;
          reorder_level: number;
          selling_price: number;
          sku: string;
          status: string;
          stock_quantity: number;
          unit_id: string | null;
          updated_at: string;
        };
        Insert: {
          barcode?: string | null;
          brand_id?: string | null;
          category_id?: string | null;
          company_id: string;
          cost_price?: number;
          created_at?: string;
          deleted_at?: string | null;
          description?: string | null;
          gst_rate?: number;
          hsn_code?: string | null;
          id?: string;
          mrp?: number | null;
          name: string;
          reorder_level?: number;
          selling_price?: number;
          sku: string;
          status?: string;
          stock_quantity?: number;
          unit_id?: string | null;
          updated_at?: string;
        };
        Update: {
          barcode?: string | null;
          brand_id?: string | null;
          category_id?: string | null;
          company_id?: string;
          cost_price?: number;
          created_at?: string;
          deleted_at?: string | null;
          description?: string | null;
          gst_rate?: number;
          hsn_code?: string | null;
          id?: string;
          mrp?: number | null;
          name?: string;
          reorder_level?: number;
          selling_price?: number;
          sku?: string;
          status?: string;
          stock_quantity?: number;
          unit_id?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          current_branch_id: string | null;
          current_company_id: string | null;
          email: string | null;
          full_name: string | null;
          id: string;
          phone: string | null;
          updated_at: string;
        };
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          current_branch_id?: string | null;
          current_company_id?: string | null;
          email?: string | null;
          full_name?: string | null;
          id: string;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          current_branch_id?: string | null;
          current_company_id?: string | null;
          email?: string | null;
          full_name?: string | null;
          id?: string;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_current_branch_id_fkey";
            columns: ["current_branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profiles_current_company_id_fkey";
            columns: ["current_company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      purchase_items: {
        Row: {
          created_at: string;
          description: string | null;
          discount: number;
          id: string;
          line_total: number;
          product_id: string | null;
          purchase_id: string;
          quantity: number;
          tax_amount: number;
          tax_rate: number;
          unit_price: number;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          discount?: number;
          id?: string;
          line_total?: number;
          product_id?: string | null;
          purchase_id: string;
          quantity?: number;
          tax_amount?: number;
          tax_rate?: number;
          unit_price?: number;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          discount?: number;
          id?: string;
          line_total?: number;
          product_id?: string | null;
          purchase_id?: string;
          quantity?: number;
          tax_amount?: number;
          tax_rate?: number;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "purchase_items_purchase_id_fkey";
            columns: ["purchase_id"];
            isOneToOne: false;
            referencedRelation: "purchases";
            referencedColumns: ["id"];
          },
        ];
      };
      purchases: {
        Row: {
          bill_date: string;
          bill_no: string;
          branch_id: string | null;
          company_id: string;
          created_at: string;
          created_by: string | null;
          discount_amount: number;
          due_date: string | null;
          id: string;
          notes: string | null;
          other_charges: number;
          paid_amount: number;
          payment_method: string;
          status: string;
          subtotal: number;
          supplier_id: string | null;
          tax_amount: number;
          total_amount: number;
          transport_charges: number;
          updated_at: string;
          warehouse_id: string | null;
        };
        Insert: {
          bill_date?: string;
          bill_no: string;
          branch_id?: string | null;
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          discount_amount?: number;
          due_date?: string | null;
          id?: string;
          notes?: string | null;
          other_charges?: number;
          paid_amount?: number;
          payment_method?: string;
          status?: string;
          subtotal?: number;
          supplier_id?: string | null;
          tax_amount?: number;
          total_amount?: number;
          transport_charges?: number;
          updated_at?: string;
          warehouse_id?: string | null;
        };
        Update: {
          bill_date?: string;
          bill_no?: string;
          branch_id?: string | null;
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          discount_amount?: number;
          due_date?: string | null;
          id?: string;
          notes?: string | null;
          other_charges?: number;
          paid_amount?: number;
          payment_method?: string;
          status?: string;
          subtotal?: number;
          supplier_id?: string | null;
          tax_amount?: number;
          total_amount?: number;
          transport_charges?: number;
          updated_at?: string;
          warehouse_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "purchases_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "purchases_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "purchases_supplier_id_fkey";
            columns: ["supplier_id"];
            isOneToOne: false;
            referencedRelation: "suppliers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "purchases_warehouse_id_fkey";
            columns: ["warehouse_id"];
            isOneToOne: false;
            referencedRelation: "warehouses";
            referencedColumns: ["id"];
          },
        ];
      };
      role_permissions: {
        Row: {
          branch_id: string | null;
          can_add: boolean;
          can_delete: boolean;
          can_edit: boolean;
          can_export: boolean;
          can_print: boolean;
          can_settings: boolean;
          can_view: boolean;
          company_id: string;
          created_at: string;
          id: string;
          module: string;
          role: string;
          updated_at: string;
        };
        Insert: {
          branch_id?: string | null;
          can_add?: boolean;
          can_delete?: boolean;
          can_edit?: boolean;
          can_export?: boolean;
          can_print?: boolean;
          can_settings?: boolean;
          can_view?: boolean;
          company_id: string;
          created_at?: string;
          id?: string;
          module: string;
          role: string;
          updated_at?: string;
        };
        Update: {
          branch_id?: string | null;
          can_add?: boolean;
          can_delete?: boolean;
          can_edit?: boolean;
          can_export?: boolean;
          can_print?: boolean;
          can_settings?: boolean;
          can_view?: boolean;
          company_id?: string;
          created_at?: string;
          id?: string;
          module?: string;
          role?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      stock: {
        Row: {
          company_id: string;
          id: string;
          product_id: string;
          quantity: number;
          updated_at: string;
          warehouse_id: string;
        };
        Insert: {
          company_id: string;
          id?: string;
          product_id: string;
          quantity?: number;
          updated_at?: string;
          warehouse_id: string;
        };
        Update: {
          company_id?: string;
          id?: string;
          product_id?: string;
          quantity?: number;
          updated_at?: string;
          warehouse_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stock_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stock_warehouse_id_fkey";
            columns: ["warehouse_id"];
            isOneToOne: false;
            referencedRelation: "warehouses";
            referencedColumns: ["id"];
          },
        ];
      };
      stock_movements: {
        Row: {
          company_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          movement_type: string;
          notes: string | null;
          product_id: string;
          quantity: number;
          reference_id: string | null;
          reference_type: string | null;
          unit_cost: number | null;
          warehouse_id: string | null;
        };
        Insert: {
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          movement_type: string;
          notes?: string | null;
          product_id: string;
          quantity: number;
          reference_id?: string | null;
          reference_type?: string | null;
          unit_cost?: number | null;
          warehouse_id?: string | null;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          movement_type?: string;
          notes?: string | null;
          product_id?: string;
          quantity?: number;
          reference_id?: string | null;
          reference_type?: string | null;
          unit_cost?: number | null;
          warehouse_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "stock_movements_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stock_movements_warehouse_id_fkey";
            columns: ["warehouse_id"];
            isOneToOne: false;
            referencedRelation: "warehouses";
            referencedColumns: ["id"];
          },
        ];
      };
      suppliers: {
        Row: {
          address: string | null;
          city: string | null;
          company_id: string;
          created_at: string;
          email: string | null;
          gstin: string | null;
          id: string;
          is_active: boolean;
          name: string;
          opening_balance: number;
          phone: string | null;
          pincode: string | null;
          state: string | null;
          updated_at: string;
        };
        Insert: {
          address?: string | null;
          city?: string | null;
          company_id: string;
          created_at?: string;
          email?: string | null;
          gstin?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          opening_balance?: number;
          phone?: string | null;
          pincode?: string | null;
          state?: string | null;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          city?: string | null;
          company_id?: string;
          created_at?: string;
          email?: string | null;
          gstin?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          opening_balance?: number;
          phone?: string | null;
          pincode?: string | null;
          state?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "suppliers_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      units: {
        Row: {
          company_id: string;
          created_at: string;
          id: string;
          name: string;
          symbol: string;
          updated_at: string;
        };
        Insert: {
          company_id: string;
          created_at?: string;
          id?: string;
          name: string;
          symbol: string;
          updated_at?: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          id?: string;
          name?: string;
          symbol?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "units_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      warehouses: {
        Row: {
          address: string | null;
          branch_id: string | null;
          code: string | null;
          company_id: string;
          created_at: string;
          id: string;
          is_primary: boolean;
          name: string;
          updated_at: string;
        };
        Insert: {
          address?: string | null;
          branch_id?: string | null;
          code?: string | null;
          company_id: string;
          created_at?: string;
          id?: string;
          is_primary?: boolean;
          name: string;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          branch_id?: string | null;
          code?: string | null;
          company_id?: string;
          created_at?: string;
          id?: string;
          is_primary?: boolean;
          name?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "warehouses_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "warehouses_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      company_role: {
        Args: { _company_id: string };
        Returns: Database["public"]["Enums"]["app_role"];
      };
      current_company_id: { Args: never; Returns: string };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      is_member_of: { Args: { _company_id: string }; Returns: boolean };
    };
    Enums: {
      app_role: "owner" | "admin" | "manager" | "staff" | "viewer";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["owner", "admin", "manager", "staff", "viewer"],
    },
  },
} as const;
