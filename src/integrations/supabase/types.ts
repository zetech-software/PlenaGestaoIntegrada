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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      access_events: {
        Row: {
          at: string
          day: string
          id: string
          kind: string
          tenant_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          day?: string
          id?: string
          kind: string
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          at?: string
          day?: string
          id?: string
          kind?: string
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      anamneses: {
        Row: {
          created_at: string
          development: string
          expectations: string
          family: string
          gestation: string
          health: string
          id: string
          main_complaint: string
          referral: string
          school: string
          specialty: string
          student_id: string
          template_answers: NonNullable<Json>
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          development?: string
          expectations?: string
          family?: string
          gestation?: string
          health?: string
          id?: string
          main_complaint: string
          referral?: string
          school?: string
          specialty: string
          student_id: string
          template_answers?: NonNullable<Json>
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          development?: string
          expectations?: string
          family?: string
          gestation?: string
          health?: string
          id?: string
          main_complaint?: string
          referral?: string
          school?: string
          specialty?: string
          student_id?: string
          template_answers?: NonNullable<Json>
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anamneses_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anamneses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          at: string
          detail: string
          id: string
          resource: string
          role: string
          student_id: string | null
          tenant_id: string
          user_email: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          at?: string
          detail?: string
          id?: string
          resource: string
          role?: string
          student_id?: string | null
          tenant_id?: string
          user_email?: string
          user_id?: string
        }
        Update: {
          action?: string
          at?: string
          detail?: string
          id?: string
          resource?: string
          role?: string
          student_id?: string | null
          tenant_id?: string
          user_email?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_plans: {
        Row: {
          active: boolean
          created_at: string
          duration_days: number
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          duration_days: number
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          duration_days?: number
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      charges: {
        Row: {
          amount_cents: number
          created_at: string
          description: string
          due_date: string
          id: string
          method: string | null
          paid_on: string | null
          status: string
          student_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          description: string
          due_date: string
          id?: string
          method?: string | null
          paid_on?: string | null
          status?: string
          student_id: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          description?: string
          due_date?: string
          id?: string
          method?: string | null
          paid_on?: string | null
          status?: string
          student_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "charges_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "charges_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clinic_settings: {
        Row: {
          address: string
          city: string
          document: string
          email: string
          name: string
          phone: string
          responsible: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          city?: string
          document?: string
          email?: string
          name?: string
          phone?: string
          responsible?: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          address?: string
          city?: string
          document?: string
          email?: string
          name?: string
          phone?: string
          responsible?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinic_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clinical_templates: {
        Row: {
          fields: NonNullable<Json>
          kind: string
          specialty: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          fields?: NonNullable<Json>
          kind: string
          specialty: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          fields?: NonNullable<Json>
          kind?: string
          specialty?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinical_templates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      consents: {
        Row: {
          created_at: string
          granted_on: string
          guardian: string
          id: string
          purpose: string
          revoked_on: string | null
          student_id: string
          tenant_id: string
          term_version: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_on?: string
          guardian: string
          id?: string
          purpose: string
          revoked_on?: string | null
          student_id: string
          tenant_id?: string
          term_version?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          granted_on?: string
          guardian?: string
          id?: string
          purpose?: string
          revoked_on?: string | null
          student_id?: string
          tenant_id?: string
          term_version?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      guardian_links: {
        Row: {
          created_at: string
          student_id: string
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          student_id: string
          tenant_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          student_id?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "guardian_links_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guardian_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guardian_links_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      intervention_plans: {
        Row: {
          created_at: string
          id: string
          kind: string
          review_date: string
          specialty: string
          start_date: string
          status: string
          student_id: string
          summary: string
          tenant_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          review_date: string
          specialty: string
          start_date: string
          status?: string
          student_id: string
          summary?: string
          tenant_id?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          review_date?: string
          specialty?: string
          start_date?: string
          status?: string
          student_id?: string
          summary?: string
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "intervention_plans_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intervention_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_goals: {
        Row: {
          created_at: string
          deadline: string
          description: string
          id: string
          plan_id: string
          position: number
          progress: number
          strategy: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deadline: string
          description: string
          id?: string
          plan_id: string
          position?: number
          progress?: number
          strategy?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deadline?: string
          description?: string
          id?: string
          plan_id?: string
          position?: number
          progress?: number
          strategy?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_goals_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "intervention_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string
          full_name?: string
          id: string
          tenant_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      record_entries: {
        Row: {
          activities: string
          created_at: string
          date: string
          evolution: string
          family_observations: boolean
          id: string
          next_steps: string
          objectives: string
          observations: string
          specialty: string
          student_id: string
          template_answers: NonNullable<Json>
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activities?: string
          created_at?: string
          date: string
          evolution: string
          family_observations?: boolean
          id?: string
          next_steps?: string
          objectives: string
          observations: string
          specialty: string
          student_id: string
          template_answers?: NonNullable<Json>
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          activities?: string
          created_at?: string
          date?: string
          evolution?: string
          family_observations?: boolean
          id?: string
          next_steps?: string
          objectives?: string
          observations?: string
          specialty?: string
          student_id?: string
          template_answers?: NonNullable<Json>
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "record_entries_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "record_entries_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_blocks: {
        Row: {
          created_at: string
          end_date: string
          id: string
          reason: string
          start_date: string
          tenant_id: string
          therapist_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          reason?: string
          start_date: string
          tenant_id?: string
          therapist_id: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          reason?: string
          start_date?: string
          tenant_id?: string
          therapist_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_blocks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_blocks_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      session_attendance_events: {
        Row: {
          duration: number
          id: string
          note: string
          previous_status: string
          recorded_at: string
          recorded_by: string | null
          session_date: string
          session_id: string
          session_start: string
          status: string
          student_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          duration: number
          id?: string
          note?: string
          previous_status: string
          recorded_at?: string
          recorded_by?: string | null
          session_date: string
          session_id: string
          session_start: string
          status: string
          student_id: string
          tenant_id?: string
        }
        Update: {
          duration?: number
          id?: string
          note?: string
          previous_status?: string
          recorded_at?: string
          recorded_by?: string | null
          session_date?: string
          session_id?: string
          session_start?: string
          status?: string
          student_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_attendance_events_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_attendance_events_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_attendance_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      session_reservations: {
        Row: {
          occupied: unknown
          session_id: string
          tenant_id: string
          therapist_id: string
        }
        ComputedFields: never
        Insert: {
          occupied: unknown
          session_id: string
          tenant_id: string
          therapist_id: string
        }
        Update: {
          occupied?: unknown
          session_id?: string
          tenant_id?: string
          therapist_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_reservations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_reservations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_reservations_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          attendance_note: string
          created_at: string
          date: string
          duration: number
          id: string
          second_therapist_id: string | null
          start: string
          status: string
          student_id: string
          tenant_id: string
          therapist_id: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attendance_note?: string
          created_at?: string
          date: string
          duration: number
          id?: string
          second_therapist_id?: string | null
          start: string
          status?: string
          student_id: string
          tenant_id?: string
          therapist_id: string
          type?: string
          updated_at?: string
        }
        Update: {
          attendance_note?: string
          created_at?: string
          date?: string
          duration?: number
          id?: string
          second_therapist_id?: string | null
          start?: string
          status?: string
          student_id?: string
          tenant_id?: string
          therapist_id?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sessions_second_therapist_id_fkey"
            columns: ["second_therapist_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_assignments: {
        Row: {
          created_at: string
          student_id: string
          student_ref: string | null
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          student_id?: string
          student_ref?: string | null
          tenant_id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          student_id?: string
          student_ref?: string | null
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_assignments_student_ref_fkey"
            columns: ["student_ref"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_assignments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_attachments: {
        Row: {
          added_on: string
          created_at: string
          description: string
          id: string
          name: string
          origin: string
          size: number
          storage_path: string
          student_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          added_on?: string
          created_at?: string
          description?: string
          id?: string
          name: string
          origin: string
          size: number
          storage_path: string
          student_id: string
          tenant_id?: string
        }
        Update: {
          added_on?: string
          created_at?: string
          description?: string
          id?: string
          name?: string
          origin?: string
          size?: number
          storage_path?: string
          student_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_attachments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_attachments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          allergies: string
          birth_date: string
          created_at: string
          email: string
          emergency_name: string
          emergency_phone: string
          food_intolerances: string
          grade: string
          guardian: string
          guardian_cpf: string
          health_notes: string
          id: string
          name: string
          notes: string
          package_hours: number | null
          phone: string
          photo_path: string | null
          relationship: string
          school: string
          seizure_history: string
          start_date: string
          status: string
          tenant_id: string
          tone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allergies?: string
          birth_date: string
          created_at?: string
          email?: string
          emergency_name?: string
          emergency_phone?: string
          food_intolerances?: string
          grade?: string
          guardian?: string
          guardian_cpf?: string
          health_notes?: string
          id?: string
          name: string
          notes?: string
          package_hours?: number | null
          phone?: string
          photo_path?: string | null
          relationship?: string
          school?: string
          seizure_history?: string
          start_date?: string
          status?: string
          tenant_id?: string
          tone?: string
          updated_at?: string
        }
        Update: {
          allergies?: string
          birth_date?: string
          created_at?: string
          email?: string
          emergency_name?: string
          emergency_phone?: string
          food_intolerances?: string
          grade?: string
          guardian?: string
          guardian_cpf?: string
          health_notes?: string
          id?: string
          name?: string
          notes?: string
          package_hours?: number | null
          phone?: string
          photo_path?: string | null
          relationship?: string
          school?: string
          seizure_history?: string
          start_date?: string
          status?: string
          tenant_id?: string
          tone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_tiers: {
        Row: {
          annual_monthly_cents: number
          audience: string
          code: string
          cost_cents: number
          created_at: string
          extra_seat_annual_cents: number
          extra_seat_cents: number
          id: string
          included_seats: number
          max_seats: number | null
          min_seats: number
          monthly_cents: number
          name: string
          position: number
        }
        ComputedFields: never
        Insert: {
          annual_monthly_cents: number
          audience: string
          code: string
          cost_cents?: number
          created_at?: string
          extra_seat_annual_cents?: number
          extra_seat_cents?: number
          id?: string
          included_seats: number
          max_seats?: number | null
          min_seats: number
          monthly_cents: number
          name: string
          position?: number
        }
        Update: {
          annual_monthly_cents?: number
          audience?: string
          code?: string
          cost_cents?: number
          created_at?: string
          extra_seat_annual_cents?: number
          extra_seat_cents?: number
          id?: string
          included_seats?: number
          max_seats?: number | null
          min_seats?: number
          monthly_cents?: number
          name?: string
          position?: number
        }
        Relationships: []
      }
      tenant_payments: {
        Row: {
          amount_cents: number
          created_at: string
          created_by: string | null
          external_id: string | null
          id: string
          method: string
          notes: string
          paid_on: string
          period_end: string | null
          period_start: string | null
          plan_id: string | null
          tenant_id: string
          tier_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          created_by?: string | null
          external_id?: string | null
          id?: string
          method: string
          notes?: string
          paid_on: string
          period_end?: string | null
          period_start?: string | null
          plan_id?: string | null
          tenant_id: string
          tier_id?: string | null
        }
        Update: {
          amount_cents?: number
          created_at?: string
          created_by?: string | null
          external_id?: string | null
          id?: string
          method?: string
          notes?: string
          paid_on?: string
          period_end?: string | null
          period_start?: string | null
          plan_id?: string | null
          tenant_id?: string
          tier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenant_payments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_payments_tier_id_fkey"
            columns: ["tier_id"]
            isOneToOne: false
            referencedRelation: "subscription_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          created_at: string
          created_on: string
          document: string
          id: string
          kind: string
          name: string
          owner_email: string
          owner_name: string
          phone: string
          plan_id: string | null
          registration: string
          seats: number
          status: string
          subscription_env: string | null
          subscription_id: string | null
          subscription_status: string | null
          tier_id: string | null
          updated_at: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_on?: string
          document: string
          id?: string
          kind: string
          name: string
          owner_email: string
          owner_name?: string
          phone?: string
          plan_id?: string | null
          registration?: string
          seats?: number
          status?: string
          subscription_env?: string | null
          subscription_id?: string | null
          subscription_status?: string | null
          tier_id?: string | null
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          created_at?: string
          created_on?: string
          document?: string
          id?: string
          kind?: string
          name?: string
          owner_email?: string
          owner_name?: string
          phone?: string
          plan_id?: string | null
          registration?: string
          seats?: number
          status?: string
          subscription_env?: string | null
          subscription_id?: string | null
          subscription_status?: string | null
          tier_id?: string | null
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenants_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenants_tier_id_fkey"
            columns: ["tier_id"]
            isOneToOne: false
            referencedRelation: "subscription_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      waitlist_entries: {
        Row: {
          created_at: string
          created_on: string
          id: string
          notes: string
          period: string
          specialty: string
          status: string
          student_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_on?: string
          id?: string
          notes?: string
          period?: string
          specialty: string
          status?: string
          student_id: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_on?: string
          id?: string
          notes?: string
          period?: string
          specialty?: string
          status?: string
          student_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "waitlist_entries_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "waitlist_entries_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_assistant_settings: {
        Row: {
          config: NonNullable<Json>
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          config: NonNullable<Json>
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          config?: NonNullable<Json>
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_assistant_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      access_report: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          full_name: string
          last_login_at: string
          last_seen_on: string
          logins_30d: number
          logins_today: number
          logins_total: number
          roles: string[]
          seen_today: boolean
          tenant_id: string
          tenant_name: string
          user_id: string
        }[]
      }
      can_access_student_file: { Args: { _path: string }; Returns: boolean }
      can_see_student: { Args: { _student_id: string }; Returns: boolean }
      check_in_session: {
        Args: { _note?: string; _session_id: string; _status: string }
        Returns: undefined
      }
      create_intervention_plan: {
        Args: { _goals: Json; _plan: Json }
        Returns: string
      }
      create_session_series: {
        Args: { _sessions: Json }
        Returns: {
          attendance_note: string
          created_at: string
          date: string
          duration: number
          id: string
          second_therapist_id: string | null
          start: string
          status: string
          student_id: string
          tenant_id: string
          therapist_id: string
          type: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "sessions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      current_tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      current_term_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      extend_tenant_paid_period: {
        Args: { _period_end: string; _tenant_id: string }
        Returns: undefined
      }
      family_portal: { Args: Record<PropertyKey, never>; Returns: Json }
      has_active_consent: {
        Args: { _purpose: string; _student_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      in_my_tenant: { Args: { _user_id: string }; Returns: boolean }
      is_platform_operator: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_tenant_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_valid_cpf: { Args: { _cpf: string }; Returns: boolean }
      list_therapists: {
        Args: Record<PropertyKey, never>
        Returns: {
          full_name: string
          id: string
        }[]
      }
      record_access: { Args: { _login: boolean }; Returns: undefined }
      schedule_waitlist_entry: {
        Args: { _entry_id: string; _sessions: Json }
        Returns: {
          attendance_note: string
          created_at: string
          date: string
          duration: number
          id: string
          second_therapist_id: string | null
          start: string
          status: string
          student_id: string
          tenant_id: string
          therapist_id: string
          type: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "sessions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      staff_sees_member: { Args: { _user_id: string }; Returns: boolean }
      student_guardians: {
        Args: { _student_id: string }
        Returns: {
          created_at: string
          email: string
          full_name: string
          user_id: string
        }[]
      }
      tenant_is_active: { Args: Record<PropertyKey, never>; Returns: boolean }
      tenant_period_is_valid: {
        Args: { _requires_payment: boolean; _valid_until: string }
        Returns: boolean
      }
      tenant_seat_usage: {
        Args: Record<PropertyKey, never>
        Returns: {
          tenant_id: string
          used: number
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "terapeuta" | "clinica" | "plataforma"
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
    Enums: {
      app_role: ["admin", "terapeuta", "clinica", "plataforma"],
    },
  },
} as const
