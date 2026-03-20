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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      collab_pulse_responses: {
        Row: {
          answers: Json | null
          company_code: string | null
          company_id: string | null
          company_name: string | null
          created_at: string
          dimension_scores: Json | null
          id: string
          respondent_role: string | null
          sector: string | null
          source: string | null
          tenure: string | null
          total_questions: number | null
          total_score: number | null
        }
        Insert: {
          answers?: Json | null
          company_code?: string | null
          company_id?: string | null
          company_name?: string | null
          created_at?: string
          dimension_scores?: Json | null
          id?: string
          respondent_role?: string | null
          sector?: string | null
          source?: string | null
          tenure?: string | null
          total_questions?: number | null
          total_score?: number | null
        }
        Update: {
          answers?: Json | null
          company_code?: string | null
          company_id?: string | null
          company_name?: string | null
          created_at?: string
          dimension_scores?: Json | null
          id?: string
          respondent_role?: string | null
          sector?: string | null
          source?: string | null
          tenure?: string | null
          total_questions?: number | null
          total_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "collab_pulse_responses_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          cnpj: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          phone: string | null
          public_code: string | null
          services_checkup_medico_anual: boolean | null
          services_plano_odontologico: boolean | null
          services_rede_saude_familiar: boolean | null
          services_seguro_ap: boolean | null
          services_seguro_plano_funeral: boolean | null
          services_telemedicina_basica: boolean | null
          services_telemedicina_intermediaria: boolean | null
          services_telemedicina_premium: boolean | null
          updated_at: string
          user_id: string
        }
        Insert: {
          cnpj?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          phone?: string | null
          public_code?: string | null
          services_checkup_medico_anual?: boolean | null
          services_plano_odontologico?: boolean | null
          services_rede_saude_familiar?: boolean | null
          services_seguro_ap?: boolean | null
          services_seguro_plano_funeral?: boolean | null
          services_telemedicina_basica?: boolean | null
          services_telemedicina_intermediaria?: boolean | null
          services_telemedicina_premium?: boolean | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cnpj?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          phone?: string | null
          public_code?: string | null
          services_checkup_medico_anual?: boolean | null
          services_plano_odontologico?: boolean | null
          services_rede_saude_familiar?: boolean | null
          services_seguro_ap?: boolean | null
          services_seguro_plano_funeral?: boolean | null
          services_telemedicina_basica?: boolean | null
          services_telemedicina_intermediaria?: boolean | null
          services_telemedicina_premium?: boolean | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "companies_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      company_churns: {
        Row: {
          churn_date: string
          company_name: string | null
          contract_duration_months: number | null
          created_at: string | null
          customer_id: string
          details: string | null
          id: string
          reason: string
          recovery_attempted: boolean | null
          recovery_notes: string | null
          registered_by: string
          revenue_at_churn: number | null
          vidas_at_churn: number | null
        }
        Insert: {
          churn_date: string
          company_name?: string | null
          contract_duration_months?: number | null
          created_at?: string | null
          customer_id: string
          details?: string | null
          id?: string
          reason: string
          recovery_attempted?: boolean | null
          recovery_notes?: string | null
          registered_by: string
          revenue_at_churn?: number | null
          vidas_at_churn?: number | null
        }
        Update: {
          churn_date?: string
          company_name?: string | null
          contract_duration_months?: number | null
          created_at?: string | null
          customer_id?: string
          details?: string | null
          id?: string
          reason?: string
          recovery_attempted?: boolean | null
          recovery_notes?: string | null
          registered_by?: string
          revenue_at_churn?: number | null
          vidas_at_churn?: number | null
        }
        Relationships: []
      }
      company_events: {
        Row: {
          color: string | null
          created_at: string
          created_by: string | null
          description: string | null
          end_date: string | null
          end_time: string | null
          event_date: string
          event_time: string | null
          event_type: string
          id: string
          title: string
          updated_at: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          end_time?: string | null
          event_date: string
          event_time?: string | null
          event_type?: string
          id?: string
          title: string
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          end_time?: string | null
          event_date?: string
          event_time?: string | null
          event_type?: string
          id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      company_lives_monthly: {
        Row: {
          cnpj_key: string | null
          cnpjs: Json | null
          created_at: string
          empresa: string
          empresa_grupo: string | null
          id: string
          mes_referencia: string
          raw: Json | null
          servicos: Json | null
          subgrupos: Json | null
          updated_at: string
          vidas_ativas: number
        }
        Insert: {
          cnpj_key?: string | null
          cnpjs?: Json | null
          created_at?: string
          empresa: string
          empresa_grupo?: string | null
          id?: string
          mes_referencia: string
          raw?: Json | null
          servicos?: Json | null
          subgrupos?: Json | null
          updated_at?: string
          vidas_ativas?: number
        }
        Update: {
          cnpj_key?: string | null
          cnpjs?: Json | null
          created_at?: string
          empresa?: string
          empresa_grupo?: string | null
          id?: string
          mes_referencia?: string
          raw?: Json | null
          servicos?: Json | null
          subgrupos?: Json | null
          updated_at?: string
          vidas_ativas?: number
        }
        Relationships: []
      }
      company_services: {
        Row: {
          company_id: string
          contracted_at: string | null
          id: string
          service_id: string
        }
        Insert: {
          company_id: string
          contracted_at?: string | null
          id?: string
          service_id: string
        }
        Update: {
          company_id?: string
          contracted_at?: string | null
          id?: string
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_services_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      cs_contact_logs: {
        Row: {
          company_id: string
          company_name: string
          contact_sentiment: string | null
          contact_type: string | null
          created_at: string
          cs_user_email: string | null
          cs_user_id: string
          cs_user_name: string | null
          feedback_notes: string | null
          happened_at: string
          id: string
          month_key: string
        }
        Insert: {
          company_id: string
          company_name: string
          contact_sentiment?: string | null
          contact_type?: string | null
          created_at?: string
          cs_user_email?: string | null
          cs_user_id: string
          cs_user_name?: string | null
          feedback_notes?: string | null
          happened_at?: string
          id?: string
          month_key: string
        }
        Update: {
          company_id?: string
          company_name?: string
          contact_sentiment?: string | null
          contact_type?: string | null
          created_at?: string
          cs_user_email?: string | null
          cs_user_id?: string
          cs_user_name?: string | null
          feedback_notes?: string | null
          happened_at?: string
          id?: string
          month_key?: string
        }
        Relationships: []
      }
      cs_nps_logs: {
        Row: {
          company_id: string
          company_name: string
          created_at: string
          cs_user_email: string | null
          cs_user_id: string
          cs_user_name: string | null
          happened_at: string
          id: string
          nps_score: number
        }
        Insert: {
          company_id: string
          company_name: string
          created_at?: string
          cs_user_email?: string | null
          cs_user_id: string
          cs_user_name?: string | null
          happened_at?: string
          id?: string
          nps_score: number
        }
        Update: {
          company_id?: string
          company_name?: string
          created_at?: string
          cs_user_email?: string | null
          cs_user_id?: string
          cs_user_name?: string | null
          happened_at?: string
          id?: string
          nps_score?: number
        }
        Relationships: []
      }
      event_attendees: {
        Row: {
          created_at: string | null
          email: string
          event_id: string
          id: string
          invite_sent_at: string | null
          name: string | null
          profile_id: string | null
        }
        Insert: {
          created_at?: string | null
          email: string
          event_id: string
          id?: string
          invite_sent_at?: string | null
          name?: string | null
          profile_id?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          event_id?: string
          id?: string
          invite_sent_at?: string | null
          name?: string | null
          profile_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_attendees_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "company_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_attendees_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      health_report_diagnoses: {
        Row: {
          code: string | null
          id: string
          name: string | null
          rank: number | null
          report_id: string
        }
        Insert: {
          code?: string | null
          id?: string
          name?: string | null
          rank?: number | null
          report_id: string
        }
        Update: {
          code?: string | null
          id?: string
          name?: string | null
          rank?: number | null
          report_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_report_diagnoses_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "health_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      health_report_economy: {
        Row: {
          especialidade: string | null
          id: string
          n_consultas: number | null
          report_id: string
          valor_medio_brl: number | null
          valor_total_brl: number | null
        }
        Insert: {
          especialidade?: string | null
          id?: string
          n_consultas?: number | null
          report_id: string
          valor_medio_brl?: number | null
          valor_total_brl?: number | null
        }
        Update: {
          especialidade?: string | null
          id?: string
          n_consultas?: number | null
          report_id?: string
          valor_medio_brl?: number | null
          valor_total_brl?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "health_report_economy_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "health_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      health_reports: {
        Row: {
          csat: number | null
          economia_total_brl: number | null
          empresa: string
          especialidade_principal: string | null
          gerado_em: string
          id: string
          media_espera_min: number | null
          periodo_fim: string
          periodo_inicio: string
          raw: Json | null
          source: string | null
          total_consultas: number
          total_usuarios: number | null
        }
        Insert: {
          csat?: number | null
          economia_total_brl?: number | null
          empresa: string
          especialidade_principal?: string | null
          gerado_em?: string
          id?: string
          media_espera_min?: number | null
          periodo_fim: string
          periodo_inicio: string
          raw?: Json | null
          source?: string | null
          total_consultas?: number
          total_usuarios?: number | null
        }
        Update: {
          csat?: number | null
          economia_total_brl?: number | null
          empresa?: string
          especialidade_principal?: string | null
          gerado_em?: string
          id?: string
          media_espera_min?: number | null
          periodo_fim?: string
          periodo_inicio?: string
          raw?: Json | null
          source?: string | null
          total_consultas?: number
          total_usuarios?: number | null
        }
        Relationships: []
      }
      health_reports_queue: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          payload: Json
          processed_at: string | null
          status: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          payload: Json
          processed_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          payload?: Json
          processed_at?: string | null
          status?: string
        }
        Relationships: []
      }
      lives_monthly_summary: {
        Row: {
          created_at: string
          id: string
          mes_referencia: string
          raw: Json | null
          servicos_totais: Json | null
          total_vidas: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          mes_referencia: string
          raw?: Json | null
          servicos_totais?: Json | null
          total_vidas?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          mes_referencia?: string
          raw?: Json | null
          servicos_totais?: Json | null
          total_vidas?: number
          updated_at?: string
        }
        Relationships: []
      }
      margin_authorized_users: {
        Row: {
          created_at: string
          email: string
          id: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
      margin_monthly_snapshots: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          mes_referencia: string
          notes: string | null
          supplier_costs: Json
          tax_percentage: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          mes_referencia: string
          notes?: string | null
          supplier_costs?: Json
          tax_percentage?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          mes_referencia?: string
          notes?: string | null
          supplier_costs?: Json
          tax_percentage?: number
          updated_at?: string
        }
        Relationships: []
      }
      margin_partner_commissions: {
        Row: {
          cliente_nome: string
          commission_percentage: number
          created_at: string
          id: string
          notes: string | null
          partner_id: string
          updated_at: string
        }
        Insert: {
          cliente_nome: string
          commission_percentage?: number
          created_at?: string
          id?: string
          notes?: string | null
          partner_id: string
          updated_at?: string
        }
        Update: {
          cliente_nome?: string
          commission_percentage?: number
          created_at?: string
          id?: string
          notes?: string | null
          partner_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "margin_partner_commissions_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "margin_partners"
            referencedColumns: ["id"]
          },
        ]
      }
      margin_partners: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          notes: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      margin_supplier_costs: {
        Row: {
          cost_per_life: number
          created_at: string
          id: string
          is_active: boolean
          service_key: string | null
          supplier_name: string
          updated_at: string
        }
        Insert: {
          cost_per_life?: number
          created_at?: string
          id?: string
          is_active?: boolean
          service_key?: string | null
          supplier_name: string
          updated_at?: string
        }
        Update: {
          cost_per_life?: number
          created_at?: string
          id?: string
          is_active?: boolean
          service_key?: string | null
          supplier_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      margin_tax_config: {
        Row: {
          id: string
          tax_percentage: number
          updated_at: string
        }
        Insert: {
          id?: string
          tax_percentage?: number
          updated_at?: string
        }
        Update: {
          id?: string
          tax_percentage?: number
          updated_at?: string
        }
        Relationships: []
      }
      margin_vidas_overrides: {
        Row: {
          cliente_nome: string
          created_at: string
          id: string
          notes: string | null
          servicos: Json | null
          updated_at: string
          vidas_ativas: number
        }
        Insert: {
          cliente_nome: string
          created_at?: string
          id?: string
          notes?: string | null
          servicos?: Json | null
          updated_at?: string
          vidas_ativas?: number
        }
        Update: {
          cliente_nome?: string
          created_at?: string
          id?: string
          notes?: string | null
          servicos?: Json | null
          updated_at?: string
          vidas_ativas?: number
        }
        Relationships: []
      }
      meetings: {
        Row: {
          created_at: string
          id: string
          lead_name: string | null
          owner_name: string | null
          scheduled_at: string
          status: string
          title: string
        }
        Insert: {
          created_at?: string
          id?: string
          lead_name?: string | null
          owner_name?: string | null
          scheduled_at: string
          status?: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          lead_name?: string | null
          owner_name?: string | null
          scheduled_at?: string
          status?: string
          title?: string
        }
        Relationships: []
      }
      outbound_batches: {
        Row: {
          created_at: string
          created_by: string
          file_name: string | null
          id: string
          name: string
          total_records: number | null
        }
        Insert: {
          created_at?: string
          created_by: string
          file_name?: string | null
          id?: string
          name: string
          total_records?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string
          file_name?: string | null
          id?: string
          name?: string
          total_records?: number | null
        }
        Relationships: []
      }
      outbound_call_logs: {
        Row: {
          callback_date: string | null
          called_at: string
          duration_seconds: number | null
          id: string
          notes: string | null
          outcome: string | null
          prospect_id: string | null
          sdr_id: string
          sdr_name: string | null
          status: string
        }
        Insert: {
          callback_date?: string | null
          called_at?: string
          duration_seconds?: number | null
          id?: string
          notes?: string | null
          outcome?: string | null
          prospect_id?: string | null
          sdr_id: string
          sdr_name?: string | null
          status: string
        }
        Update: {
          callback_date?: string | null
          called_at?: string
          duration_seconds?: number | null
          id?: string
          notes?: string | null
          outcome?: string | null
          prospect_id?: string | null
          sdr_id?: string
          sdr_name?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "outbound_call_logs_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "outbound_prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      outbound_prospects: {
        Row: {
          avaliacao: number | null
          batch_id: string | null
          contato_dia: string | null
          contato_horario: string | null
          contato_nome: string | null
          created_at: string
          created_by: string
          empresa: string
          endereco: string | null
          id: string
          n_avaliacoes: number | null
          observacao: string | null
          segmento: string | null
          site: string | null
          status: string
          telefone: string | null
        }
        Insert: {
          avaliacao?: number | null
          batch_id?: string | null
          contato_dia?: string | null
          contato_horario?: string | null
          contato_nome?: string | null
          created_at?: string
          created_by: string
          empresa: string
          endereco?: string | null
          id?: string
          n_avaliacoes?: number | null
          observacao?: string | null
          segmento?: string | null
          site?: string | null
          status?: string
          telefone?: string | null
        }
        Update: {
          avaliacao?: number | null
          batch_id?: string | null
          contato_dia?: string | null
          contato_horario?: string | null
          contato_nome?: string | null
          created_at?: string
          created_by?: string
          empresa?: string
          endereco?: string | null
          id?: string
          n_avaliacoes?: number | null
          observacao?: string | null
          segmento?: string | null
          site?: string | null
          status?: string
          telefone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "outbound_prospects_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "outbound_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_companies: {
        Row: {
          cnpj: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          id: string
          is_active: boolean
          name: string
          notes: string | null
          partner_user_id: string
          services: Json | null
          updated_at: string
        }
        Insert: {
          cnpj?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          partner_user_id: string
          services?: Json | null
          updated_at?: string
        }
        Update: {
          cnpj?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          partner_user_id?: string
          services?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      partner_forms: {
        Row: {
          allow_multiple_registrations: boolean | null
          created_at: string
          default_action_type: string | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          name: string
          partner_company_id: string | null
          partner_user_id: string
          preset_services: Json | null
          show_services_selection: boolean | null
          slug: string
          updated_at: string
          welcome_message: string | null
        }
        Insert: {
          allow_multiple_registrations?: boolean | null
          created_at?: string
          default_action_type?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          partner_company_id?: string | null
          partner_user_id: string
          preset_services?: Json | null
          show_services_selection?: boolean | null
          slug: string
          updated_at?: string
          welcome_message?: string | null
        }
        Update: {
          allow_multiple_registrations?: boolean | null
          created_at?: string
          default_action_type?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          partner_company_id?: string | null
          partner_user_id?: string
          preset_services?: Json | null
          show_services_selection?: boolean | null
          slug?: string
          updated_at?: string
          welcome_message?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_forms_partner_company_id_fkey"
            columns: ["partner_company_id"]
            isOneToOne: false
            referencedRelation: "partner_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_organizations: {
        Row: {
          cnpj: string | null
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          is_active: boolean
          name: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          cnpj?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          name: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          cnpj?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          name?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      partner_users: {
        Row: {
          company_name: string | null
          created_at: string
          created_by: string | null
          email: string
          id: string
          is_active: boolean
          name: string | null
          organization_id: string | null
          partner_role: string
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          company_name?: string | null
          created_at?: string
          created_by?: string | null
          email: string
          id?: string
          is_active?: boolean
          name?: string | null
          organization_id?: string | null
          partner_role?: string
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          company_name?: string | null
          created_at?: string
          created_by?: string | null
          email?: string
          id?: string
          is_active?: boolean
          name?: string | null
          organization_id?: string | null
          partner_role?: string
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_users_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "partner_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      pdi_authorized_managers: {
        Row: {
          created_at: string
          email: string
          id: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
      pdi_employees: {
        Row: {
          created_at: string
          department: string | null
          email: string
          id: string
          is_active: boolean
          name: string | null
          role: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          department?: string | null
          email: string
          id?: string
          is_active?: boolean
          name?: string | null
          role?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          department?: string | null
          email?: string
          id?: string
          is_active?: boolean
          name?: string | null
          role?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pdi_employees_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pdi_goal_history: {
        Row: {
          created_at: string
          goal_id: string
          id: string
          new_value: number | null
          notes: string | null
          previous_value: number | null
          updated_by: string
        }
        Insert: {
          created_at?: string
          goal_id: string
          id?: string
          new_value?: number | null
          notes?: string | null
          previous_value?: number | null
          updated_by: string
        }
        Update: {
          created_at?: string
          goal_id?: string
          id?: string
          new_value?: number | null
          notes?: string | null
          previous_value?: number | null
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "pdi_goal_history_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "pdi_goals"
            referencedColumns: ["id"]
          },
        ]
      }
      pdi_goals: {
        Row: {
          blocked_by_goal_id: string | null
          bonus_type: string
          bonus_value: number | null
          category: string | null
          counts_for_flag: boolean
          created_at: string
          created_by: string
          current_value: number
          custom_bonus_tiers: Json | null
          description: string | null
          direction: string
          employee_email: string
          employee_id: string | null
          goal_order: number | null
          goal_type: string
          id: string
          manager_notes: string | null
          only_counts_after_100: boolean
          period_reference: string
          period_type: string
          status: string
          target_value: number
          title: string
          updated_at: string
          value_type: string
          weight: number
        }
        Insert: {
          blocked_by_goal_id?: string | null
          bonus_type?: string
          bonus_value?: number | null
          category?: string | null
          counts_for_flag?: boolean
          created_at?: string
          created_by: string
          current_value?: number
          custom_bonus_tiers?: Json | null
          description?: string | null
          direction?: string
          employee_email: string
          employee_id?: string | null
          goal_order?: number | null
          goal_type?: string
          id?: string
          manager_notes?: string | null
          only_counts_after_100?: boolean
          period_reference: string
          period_type?: string
          status?: string
          target_value?: number
          title: string
          updated_at?: string
          value_type?: string
          weight?: number
        }
        Update: {
          blocked_by_goal_id?: string | null
          bonus_type?: string
          bonus_value?: number | null
          category?: string | null
          counts_for_flag?: boolean
          created_at?: string
          created_by?: string
          current_value?: number
          custom_bonus_tiers?: Json | null
          description?: string | null
          direction?: string
          employee_email?: string
          employee_id?: string | null
          goal_order?: number | null
          goal_type?: string
          id?: string
          manager_notes?: string | null
          only_counts_after_100?: boolean
          period_reference?: string
          period_type?: string
          status?: string
          target_value?: number
          title?: string
          updated_at?: string
          value_type?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "pdi_goals_blocked_by_goal_id_fkey"
            columns: ["blocked_by_goal_id"]
            isOneToOne: false
            referencedRelation: "pdi_goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdi_goals_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "pdi_employees"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          company_id: string | null
          created_at: string
          email: string | null
          id: string
          name: string | null
          updated_at: string
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          email?: string | null
          id: string
          name?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      prospecting_sessions: {
        Row: {
          answered: number | null
          calls_goal: number | null
          calls_made: number | null
          created_at: string
          duration_minutes: number | null
          ended_at: string | null
          id: string
          meetings_scheduled: number | null
          planned_duration_minutes: number | null
          sdr_id: string
          sdr_name: string | null
          started_at: string
        }
        Insert: {
          answered?: number | null
          calls_goal?: number | null
          calls_made?: number | null
          created_at?: string
          duration_minutes?: number | null
          ended_at?: string | null
          id?: string
          meetings_scheduled?: number | null
          planned_duration_minutes?: number | null
          sdr_id: string
          sdr_name?: string | null
          started_at?: string
        }
        Update: {
          answered?: number | null
          calls_goal?: number | null
          calls_made?: number | null
          created_at?: string
          duration_minutes?: number | null
          ended_at?: string | null
          id?: string
          meetings_scheduled?: number | null
          planned_duration_minutes?: number | null
          sdr_id?: string
          sdr_name?: string | null
          started_at?: string
        }
        Relationships: []
      }
      pulse_rh_diagnostics: {
        Row: {
          answers: Json | null
          company_code: string | null
          company_id: string | null
          company_name: string
          created_at: string
          dimension_scores: Json | null
          headcount: string | null
          id: string
          respondent_email: string | null
          respondent_role: string | null
          score_label: string | null
          segment: string | null
          source: string | null
          total_score: number
        }
        Insert: {
          answers?: Json | null
          company_code?: string | null
          company_id?: string | null
          company_name: string
          created_at?: string
          dimension_scores?: Json | null
          headcount?: string | null
          id?: string
          respondent_email?: string | null
          respondent_role?: string | null
          score_label?: string | null
          segment?: string | null
          source?: string | null
          total_score?: number
        }
        Update: {
          answers?: Json | null
          company_code?: string | null
          company_id?: string | null
          company_name?: string
          created_at?: string
          dimension_scores?: Json | null
          headcount?: string | null
          id?: string
          respondent_email?: string | null
          respondent_role?: string | null
          score_label?: string | null
          segment?: string | null
          source?: string | null
          total_score?: number
        }
        Relationships: [
          {
            foreignKeyName: "pulse_rh_diagnostics_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      quality_area_categories: {
        Row: {
          area_id: string
          created_at: string
          id: string
          name: string
        }
        Insert: {
          area_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          area_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "quality_area_categories_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "quality_areas"
            referencedColumns: ["id"]
          },
        ]
      }
      quality_area_managers: {
        Row: {
          area_id: string
          created_at: string
          id: string
          manager_id: string
        }
        Insert: {
          area_id: string
          created_at?: string
          id?: string
          manager_id: string
        }
        Update: {
          area_id?: string
          created_at?: string
          id?: string
          manager_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quality_area_managers_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "quality_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quality_area_managers_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quality_areas: {
        Row: {
          created_at: string
          id: string
          manager_id: string | null
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          manager_id?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          manager_id?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quality_areas_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quality_entries: {
        Row: {
          actual_value: number
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by: string
          id: string
          indicator_id: string
          observation: string | null
          period_reference: string
          status: string
          updated_at: string
        }
        Insert: {
          actual_value: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by: string
          id?: string
          indicator_id: string
          observation?: string | null
          period_reference: string
          status?: string
          updated_at?: string
        }
        Update: {
          actual_value?: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string
          id?: string
          indicator_id?: string
          observation?: string | null
          period_reference?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quality_entries_indicator_id_fkey"
            columns: ["indicator_id"]
            isOneToOne: false
            referencedRelation: "quality_indicators"
            referencedColumns: ["id"]
          },
        ]
      }
      quality_entry_deletions: {
        Row: {
          actual_value: number
          deleted_at: string
          deleted_by: string
          deleted_by_email: string | null
          entry_id: string
          id: string
          indicator_id: string
          indicator_title: string
          observation: string | null
          original_status: string
          period_reference: string
          reason: string
        }
        Insert: {
          actual_value: number
          deleted_at?: string
          deleted_by: string
          deleted_by_email?: string | null
          entry_id: string
          id?: string
          indicator_id: string
          indicator_title: string
          observation?: string | null
          original_status: string
          period_reference: string
          reason: string
        }
        Update: {
          actual_value?: number
          deleted_at?: string
          deleted_by?: string
          deleted_by_email?: string | null
          entry_id?: string
          id?: string
          indicator_id?: string
          indicator_title?: string
          observation?: string | null
          original_status?: string
          period_reference?: string
          reason?: string
        }
        Relationships: []
      }
      quality_indicator_targets: {
        Row: {
          created_at: string
          id: string
          indicator_id: string
          period_reference: string
          target_value: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          indicator_id: string
          period_reference: string
          target_value?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          indicator_id?: string
          period_reference?: string
          target_value?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quality_indicator_targets_indicator_id_fkey"
            columns: ["indicator_id"]
            isOneToOne: false
            referencedRelation: "quality_indicators"
            referencedColumns: ["id"]
          },
        ]
      }
      quality_indicators: {
        Row: {
          area: string | null
          created_at: string
          created_by: string
          description: string | null
          direction: string
          formula: string | null
          frequency: string
          id: string
          is_active: boolean
          owner_email: string | null
          owner_id: string | null
          started_at: string | null
          target_value: number
          title: string
          tolerance_lower: number | null
          tolerance_upper: number | null
          unit: string
          updated_at: string
        }
        Insert: {
          area?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          direction?: string
          formula?: string | null
          frequency?: string
          id?: string
          is_active?: boolean
          owner_email?: string | null
          owner_id?: string | null
          started_at?: string | null
          target_value?: number
          title: string
          tolerance_lower?: number | null
          tolerance_upper?: number | null
          unit?: string
          updated_at?: string
        }
        Update: {
          area?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          direction?: string
          formula?: string | null
          frequency?: string
          id?: string
          is_active?: boolean
          owner_email?: string | null
          owner_id?: string | null
          started_at?: string | null
          target_value?: number
          title?: string
          tolerance_lower?: number | null
          tolerance_upper?: number | null
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quality_indicators_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quality_nonconformities: {
        Row: {
          action_plan: Json | null
          area: string | null
          closed_at: string | null
          created_at: string
          created_by: string
          description: string | null
          detected_at: string
          entry_id: string | null
          evidence_paths: Json | null
          id: string
          indicator_id: string | null
          responsible: string | null
          root_cause: string | null
          severity: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          action_plan?: Json | null
          area?: string | null
          closed_at?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          detected_at?: string
          entry_id?: string | null
          evidence_paths?: Json | null
          id?: string
          indicator_id?: string | null
          responsible?: string | null
          root_cause?: string | null
          severity?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          action_plan?: Json | null
          area?: string | null
          closed_at?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          detected_at?: string
          entry_id?: string | null
          evidence_paths?: Json | null
          id?: string
          indicator_id?: string | null
          responsible?: string | null
          root_cause?: string | null
          severity?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quality_nonconformities_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "quality_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quality_nonconformities_indicator_id_fkey"
            columns: ["indicator_id"]
            isOneToOne: false
            referencedRelation: "quality_indicators"
            referencedColumns: ["id"]
          },
        ]
      }
      revenue_by_client: {
        Row: {
          cliente_nome: string
          created_at: string
          data_pagamento: string | null
          id: string
          mes_pagamento: string | null
          mes_referencia: string
          quantidade: number | null
          valor_atrasado: number | null
          valor_em_aberto: number | null
          valor_nao_pago: number | null
          valor_pago: number | null
          valor_total: number | null
        }
        Insert: {
          cliente_nome: string
          created_at?: string
          data_pagamento?: string | null
          id?: string
          mes_pagamento?: string | null
          mes_referencia: string
          quantidade?: number | null
          valor_atrasado?: number | null
          valor_em_aberto?: number | null
          valor_nao_pago?: number | null
          valor_pago?: number | null
          valor_total?: number | null
        }
        Update: {
          cliente_nome?: string
          created_at?: string
          data_pagamento?: string | null
          id?: string
          mes_pagamento?: string | null
          mes_referencia?: string
          quantidade?: number | null
          valor_atrasado?: number | null
          valor_em_aberto?: number | null
          valor_nao_pago?: number | null
          valor_pago?: number | null
          valor_total?: number | null
        }
        Relationships: []
      }
      revenue_by_status: {
        Row: {
          created_at: string
          id: string
          mes_referencia: string
          quantidade: number | null
          status: string
          valor_nao_pago: number | null
          valor_pago: number | null
          valor_total: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          mes_referencia: string
          quantidade?: number | null
          status: string
          valor_nao_pago?: number | null
          valor_pago?: number | null
          valor_total?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          mes_referencia?: string
          quantidade?: number | null
          status?: string
          valor_nao_pago?: number | null
          valor_pago?: number | null
          valor_total?: number | null
        }
        Relationships: []
      }
      revenue_entries: {
        Row: {
          ano_vencimento: number | null
          cliente_id: string | null
          cliente_nome: string | null
          created_at: string
          data_alteracao: string | null
          data_criacao: string | null
          data_pagamento: string | null
          data_vencimento: string | null
          descricao: string | null
          dia_vencimento: number | null
          eh_atrasado: boolean | null
          eh_pendente: boolean | null
          eh_recebido: boolean | null
          id: string
          id_evento: string
          mes_pagamento: string | null
          mes_referencia: string | null
          mes_vencimento: number | null
          status: string | null
          status_traduzido: string | null
          updated_at: string
          valor_nao_pago: number | null
          valor_pago: number | null
          valor_total: number | null
        }
        Insert: {
          ano_vencimento?: number | null
          cliente_id?: string | null
          cliente_nome?: string | null
          created_at?: string
          data_alteracao?: string | null
          data_criacao?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          dia_vencimento?: number | null
          eh_atrasado?: boolean | null
          eh_pendente?: boolean | null
          eh_recebido?: boolean | null
          id?: string
          id_evento: string
          mes_pagamento?: string | null
          mes_referencia?: string | null
          mes_vencimento?: number | null
          status?: string | null
          status_traduzido?: string | null
          updated_at?: string
          valor_nao_pago?: number | null
          valor_pago?: number | null
          valor_total?: number | null
        }
        Update: {
          ano_vencimento?: number | null
          cliente_id?: string | null
          cliente_nome?: string | null
          created_at?: string
          data_alteracao?: string | null
          data_criacao?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          dia_vencimento?: number | null
          eh_atrasado?: boolean | null
          eh_pendente?: boolean | null
          eh_recebido?: boolean | null
          id?: string
          id_evento?: string
          mes_pagamento?: string | null
          mes_referencia?: string | null
          mes_vencimento?: number | null
          status?: string | null
          status_traduzido?: string | null
          updated_at?: string
          valor_nao_pago?: number | null
          valor_pago?: number | null
          valor_total?: number | null
        }
        Relationships: []
      }
      revenue_monthly_summary: {
        Row: {
          created_at: string
          id: string
          mes_referencia: string
          updated_at: string
          valor_total_em_aberto: number | null
          valor_total_geral: number | null
          valor_total_recebido: number | null
          valor_total_vencido: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          mes_referencia: string
          updated_at?: string
          valor_total_em_aberto?: number | null
          valor_total_geral?: number | null
          valor_total_recebido?: number | null
          valor_total_vencido?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          mes_referencia?: string
          updated_at?: string
          valor_total_em_aberto?: number | null
          valor_total_geral?: number | null
          valor_total_recebido?: number | null
          valor_total_vencido?: number | null
        }
        Relationships: []
      }
      rfms_analyses: {
        Row: {
          csat_medio: number | null
          customer_id: string | null
          empresa: string | null
          especialidade_principal: string | null
          f: number | null
          faturas_mes: number | null
          faturas_pagas_mes: number | null
          freq30d: number | null
          frequency: number | null
          generated_at: string | null
          id: string
          m: number | null
          mes_referencia: string | null
          monetary: number | null
          motivo: string | null
          needs_ids: boolean | null
          pagamento_status_mes: string | null
          pagante: boolean | null
          prioridade: string | null
          prioridade_int: number | null
          r: number | null
          raw: Json | null
          recency_days: number | null
          recency_dias: number | null
          recomendacao: string | null
          rfm: string | null
          score: string | null
          score_total: number | null
          segment: string | null
          sinistralidade: number | null
          sinistralidade30: number | null
          source: string | null
          status: string | null
          tempo_medio_espera_s: number | null
          valor_em_aberto_mes: number | null
          valor_pago_mes: number | null
          valor_total_mes: number | null
          vidas_ativas: number | null
        }
        Insert: {
          csat_medio?: number | null
          customer_id?: string | null
          empresa?: string | null
          especialidade_principal?: string | null
          f?: number | null
          faturas_mes?: number | null
          faturas_pagas_mes?: number | null
          freq30d?: number | null
          frequency?: number | null
          generated_at?: string | null
          id?: string
          m?: number | null
          mes_referencia?: string | null
          monetary?: number | null
          motivo?: string | null
          needs_ids?: boolean | null
          pagamento_status_mes?: string | null
          pagante?: boolean | null
          prioridade?: string | null
          prioridade_int?: number | null
          r?: number | null
          raw?: Json | null
          recency_days?: number | null
          recency_dias?: number | null
          recomendacao?: string | null
          rfm?: string | null
          score?: string | null
          score_total?: number | null
          segment?: string | null
          sinistralidade?: number | null
          sinistralidade30?: number | null
          source?: string | null
          status?: string | null
          tempo_medio_espera_s?: number | null
          valor_em_aberto_mes?: number | null
          valor_pago_mes?: number | null
          valor_total_mes?: number | null
          vidas_ativas?: number | null
        }
        Update: {
          csat_medio?: number | null
          customer_id?: string | null
          empresa?: string | null
          especialidade_principal?: string | null
          f?: number | null
          faturas_mes?: number | null
          faturas_pagas_mes?: number | null
          freq30d?: number | null
          frequency?: number | null
          generated_at?: string | null
          id?: string
          m?: number | null
          mes_referencia?: string | null
          monetary?: number | null
          motivo?: string | null
          needs_ids?: boolean | null
          pagamento_status_mes?: string | null
          pagante?: boolean | null
          prioridade?: string | null
          prioridade_int?: number | null
          r?: number | null
          raw?: Json | null
          recency_days?: number | null
          recency_dias?: number | null
          recomendacao?: string | null
          rfm?: string | null
          score?: string | null
          score_total?: number | null
          segment?: string | null
          sinistralidade?: number | null
          sinistralidade30?: number | null
          source?: string | null
          status?: string | null
          tempo_medio_espera_s?: number | null
          valor_em_aberto_mes?: number | null
          valor_pago_mes?: number | null
          valor_total_mes?: number | null
          vidas_ativas?: number | null
        }
        Relationships: []
      }
      rfms_health_exclusions: {
        Row: {
          created_at: string
          customer_id: string
          empresa: string | null
          excluded_by: string | null
          id: string
          reason: string | null
        }
        Insert: {
          created_at?: string
          customer_id: string
          empresa?: string | null
          excluded_by?: string | null
          id?: string
          reason?: string | null
        }
        Update: {
          created_at?: string
          customer_id?: string
          empresa?: string | null
          excluded_by?: string | null
          id?: string
          reason?: string | null
        }
        Relationships: []
      }
      services: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      sla_business_hours: {
        Row: {
          day_schedules: Json
          id: string
          sla_target_minutes: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          day_schedules?: Json
          id?: string
          sla_target_minutes?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          day_schedules?: Json
          id?: string
          sla_target_minutes?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      sla_holidays: {
        Row: {
          created_at: string
          created_by: string | null
          holiday_date: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          holiday_date: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          holiday_date?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      sla_registration_agents: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          user_id?: string
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          benefits: Json | null
          code: string
          created_at: string
          description: string | null
          display_order: number
          highlight_color: string | null
          id: string
          is_active: boolean
          is_featured: boolean
          max_consultations: number | null
          max_dependents: number
          name: string
          price_dependent: number
          price_holder: number
          updated_at: string
        }
        Insert: {
          benefits?: Json | null
          code: string
          created_at?: string
          description?: string | null
          display_order?: number
          highlight_color?: string | null
          id?: string
          is_active?: boolean
          is_featured?: boolean
          max_consultations?: number | null
          max_dependents?: number
          name: string
          price_dependent?: number
          price_holder?: number
          updated_at?: string
        }
        Update: {
          benefits?: Json | null
          code?: string
          created_at?: string
          description?: string | null
          display_order?: number
          highlight_color?: string | null
          id?: string
          is_active?: boolean
          is_featured?: boolean
          max_consultations?: number | null
          max_dependents?: number
          name?: string
          price_dependent?: number
          price_holder?: number
          updated_at?: string
        }
        Relationships: []
      }
      tutorial_videos: {
        Row: {
          created_at: string
          description: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          service_type: string | null
          title: string
          updated_at: string
          video_path: string | null
          video_source: string | null
          video_url: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          service_type?: string | null
          title: string
          updated_at?: string
          video_path?: string | null
          video_source?: string | null
          video_url?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          service_type?: string | null
          title?: string
          updated_at?: string
          video_path?: string | null
          video_source?: string | null
          video_url?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_roles_audit: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      v3_lives_by_company: {
        Row: {
          created_at: string
          empresa: string
          empresa_key: string
          gap_contratadas: number
          id: string
          observacao: string | null
          ocupacao_contratadas: number | null
          ocupacao_potencial: number | null
          potencial_vidas: number
          summary_id: string | null
          vidas_cadastradas: number
          vidas_contratadas: number
        }
        Insert: {
          created_at?: string
          empresa: string
          empresa_key: string
          gap_contratadas?: number
          id?: string
          observacao?: string | null
          ocupacao_contratadas?: number | null
          ocupacao_potencial?: number | null
          potencial_vidas?: number
          summary_id?: string | null
          vidas_cadastradas?: number
          vidas_contratadas?: number
        }
        Update: {
          created_at?: string
          empresa?: string
          empresa_key?: string
          gap_contratadas?: number
          id?: string
          observacao?: string | null
          ocupacao_contratadas?: number | null
          ocupacao_potencial?: number | null
          potencial_vidas?: number
          summary_id?: string | null
          vidas_cadastradas?: number
          vidas_contratadas?: number
        }
        Relationships: [
          {
            foreignKeyName: "v3_lives_by_company_summary_id_fkey"
            columns: ["summary_id"]
            isOneToOne: false
            referencedRelation: "v3_lives_summary"
            referencedColumns: ["id"]
          },
        ]
      }
      v3_lives_summary: {
        Row: {
          created_at: string
          gerado_em: string
          id: string
          total_cadastradas: number
          total_contratadas: number
          total_empresas: number
          total_potencial: number
        }
        Insert: {
          created_at?: string
          gerado_em: string
          id?: string
          total_cadastradas?: number
          total_contratadas?: number
          total_empresas?: number
          total_potencial?: number
        }
        Update: {
          created_at?: string
          gerado_em?: string
          id?: string
          total_cadastradas?: number
          total_contratadas?: number
          total_empresas?: number
          total_potencial?: number
        }
        Relationships: []
      }
      vida_forms: {
        Row: {
          allow_multiple_registrations: boolean | null
          company_id: string | null
          company_name: string | null
          created_at: string
          created_by: string | null
          default_action_type: string | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          name: string
          preset_services: Json | null
          show_services_selection: boolean | null
          slug: string
          updated_at: string
          welcome_message: string | null
        }
        Insert: {
          allow_multiple_registrations?: boolean | null
          company_id?: string | null
          company_name?: string | null
          created_at?: string
          created_by?: string | null
          default_action_type?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          preset_services?: Json | null
          show_services_selection?: boolean | null
          slug: string
          updated_at?: string
          welcome_message?: string | null
        }
        Update: {
          allow_multiple_registrations?: boolean | null
          company_id?: string | null
          company_name?: string | null
          created_at?: string
          created_by?: string | null
          default_action_type?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          preset_services?: Json | null
          show_services_selection?: boolean | null
          slug?: string
          updated_at?: string
          welcome_message?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vida_forms_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      vida_registrations: {
        Row: {
          action_type: string
          address: string | null
          approved_at: string | null
          approved_by: string | null
          assigned_at: string | null
          assigned_to: string | null
          birth_date: string | null
          cellphone: string | null
          city: string | null
          company_code: string | null
          company_id: string | null
          company_name: string | null
          cpf: string | null
          created_at: string
          email: string | null
          file_name: string | null
          file_url: string | null
          form_id: string | null
          full_name: string | null
          gender: string | null
          holder_cpf: string | null
          holder_type: string | null
          id: string
          ip_address: string | null
          mother_name: string | null
          n8n_sent: boolean | null
          n8n_sent_at: string | null
          neighborhood: string | null
          observations: string | null
          partner_company_id: string | null
          partner_form_id: string | null
          partner_user_id: string | null
          registration_type: string | null
          rejection_reason: string | null
          resolved_at: string | null
          selected_services: Json | null
          service_type: string | null
          session_id: string | null
          sla_minutes: number | null
          source: string | null
          state: string | null
          status: string
          updated_at: string
          user_agent: string | null
          zip_code: string | null
        }
        Insert: {
          action_type: string
          address?: string | null
          approved_at?: string | null
          approved_by?: string | null
          assigned_at?: string | null
          assigned_to?: string | null
          birth_date?: string | null
          cellphone?: string | null
          city?: string | null
          company_code?: string | null
          company_id?: string | null
          company_name?: string | null
          cpf?: string | null
          created_at?: string
          email?: string | null
          file_name?: string | null
          file_url?: string | null
          form_id?: string | null
          full_name?: string | null
          gender?: string | null
          holder_cpf?: string | null
          holder_type?: string | null
          id?: string
          ip_address?: string | null
          mother_name?: string | null
          n8n_sent?: boolean | null
          n8n_sent_at?: string | null
          neighborhood?: string | null
          observations?: string | null
          partner_company_id?: string | null
          partner_form_id?: string | null
          partner_user_id?: string | null
          registration_type?: string | null
          rejection_reason?: string | null
          resolved_at?: string | null
          selected_services?: Json | null
          service_type?: string | null
          session_id?: string | null
          sla_minutes?: number | null
          source?: string | null
          state?: string | null
          status?: string
          updated_at?: string
          user_agent?: string | null
          zip_code?: string | null
        }
        Update: {
          action_type?: string
          address?: string | null
          approved_at?: string | null
          approved_by?: string | null
          assigned_at?: string | null
          assigned_to?: string | null
          birth_date?: string | null
          cellphone?: string | null
          city?: string | null
          company_code?: string | null
          company_id?: string | null
          company_name?: string | null
          cpf?: string | null
          created_at?: string
          email?: string | null
          file_name?: string | null
          file_url?: string | null
          form_id?: string | null
          full_name?: string | null
          gender?: string | null
          holder_cpf?: string | null
          holder_type?: string | null
          id?: string
          ip_address?: string | null
          mother_name?: string | null
          n8n_sent?: boolean | null
          n8n_sent_at?: string | null
          neighborhood?: string | null
          observations?: string | null
          partner_company_id?: string | null
          partner_form_id?: string | null
          partner_user_id?: string | null
          registration_type?: string | null
          rejection_reason?: string | null
          resolved_at?: string | null
          selected_services?: Json | null
          service_type?: string | null
          session_id?: string | null
          sla_minutes?: number | null
          source?: string | null
          state?: string | null
          status?: string
          updated_at?: string
          user_agent?: string | null
          zip_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vida_registrations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vida_registrations_form_id_fkey"
            columns: ["form_id"]
            isOneToOne: false
            referencedRelation: "vida_forms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vida_registrations_partner_company_id_fkey"
            columns: ["partner_company_id"]
            isOneToOne: false
            referencedRelation: "partner_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vida_registrations_partner_form_id_fkey"
            columns: ["partner_form_id"]
            isOneToOne: false
            referencedRelation: "partner_forms"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      cs_company_summary: {
        Row: {
          cnpj: string | null
          company_id: string | null
          company_name: string | null
          contacts_this_month: number | null
          email: string | null
          last_contact_by: string | null
          last_contact_date: string | null
          last_nps: number | null
          last_nps_date: string | null
          phone: string | null
        }
        Relationships: []
      }
      rfms_enriched: {
        Row: {
          churned: boolean | null
          contact_this_month: number | null
          customer_id: string | null
          dias_sem_contato: number | null
          empresa: string | null
          f: number | null
          generated_at: string | null
          id: string | null
          inadimplente: boolean | null
          last_contact_date: string | null
          m: number | null
          m_enriquecido: number | null
          perdendo_vidas: boolean | null
          perdendo_vidas_acumulado: boolean | null
          r_corrigido: number | null
          r_original: number | null
          receita_bruta_mensal: number | null
          recency_days: number | null
          recency_dias: number | null
          rfm_enriquecido: string | null
          rfms_score_total: number | null
          s_score: number | null
          segment: string | null
          sinistralidade: number | null
          taxa_pagamento: number | null
          ticket: number | null
          variacao_vidas: number | null
          vidas: number | null
        }
        Relationships: []
      }
      rfms_monetary_from_revenue: {
        Row: {
          cliente_nome_norm: string | null
          m_score: number | null
          media_mensal: number | null
          meses_com_pagamento: number | null
          total_pago: number | null
        }
        Relationships: []
      }
      rfv_matrix_cell_details_v1: {
        Row: {
          customer_id: string | null
          f: number | null
          fm: number | null
          m: number | null
          r: number | null
          segment: string | null
        }
        Relationships: []
      }
      rfv_matrix_details_v1: {
        Row: {
          customer_id: string | null
          f: number | null
          fm: number | null
          m: number | null
          r: number | null
          segment: string | null
        }
        Relationships: []
      }
      rfv_matrix_from_pipeline_v1: {
        Row: {
          count: number | null
          fm: number | null
          r: number | null
        }
        Relationships: []
      }
      rfv_matrix_segment_breakdown_v1: {
        Row: {
          count: number | null
          fm: number | null
          r: number | null
          segment: string | null
        }
        Relationships: []
      }
      rfv_matrix_v1: {
        Row: {
          fm: number | null
          pct: number | null
          r: number | null
          total: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      assign_role_admin: {
        Args: {
          _by: string
          _role: Database["public"]["Enums"]["app_role"]
          _target: string
        }
        Returns: undefined
      }
      calculate_business_minutes: {
        Args: { p_end: string; p_start: string }
        Returns: number
      }
      generate_company_public_code: { Args: never; Returns: string }
      generate_form_slug: { Args: never; Returns: string }
      generate_partner_form_slug: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_colaborador: { Args: { _user_id: string }; Returns: boolean }
      is_pdi_goal_owner: {
        Args: { _employee_email: string; _user_id: string }
        Returns: boolean
      }
      is_pdi_manager: { Args: { _user_id: string }; Returns: boolean }
      normalize_company_name: { Args: { name: string }; Returns: string }
      rfv_cell_clients: {
        Args: {
          _fm: number
          _lim?: number
          _off?: number
          _r: number
          _search?: string
          _segments?: string[]
          _sort?: string
        }
        Returns: {
          customer_id: string
          f: number
          m: number
          name: string
          r: number
          segment: string
          ultimo_evento: string
          valor_total: number
        }[]
      }
      unaccent: { Args: { "": string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "user" | "colaborador" | "partner"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user", "colaborador", "partner"],
    },
  },
} as const
