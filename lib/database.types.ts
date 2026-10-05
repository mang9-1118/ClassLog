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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      absences: {
        Row: {
          academy_id: string
          class_id: string
          date: string
          student_id: string
        }
        Insert: {
          academy_id: string
          class_id: string
          date: string
          student_id: string
        }
        Update: {
          academy_id?: string
          class_id?: string
          date?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "absences_academy_id_student_id_fkey"
            columns: ["academy_id", "student_id"]
            isOneToOne: false
            referencedRelation: "academy_members"
            referencedColumns: ["academy_id", "user_id"]
          },
          {
            foreignKeyName: "absences_class_id_academy_id_fkey"
            columns: ["class_id", "academy_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id", "academy_id"]
          },
        ]
      }
      academies: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
          status: Database["public"]["Enums"]["academy_status"]
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          name: string
          status?: Database["public"]["Enums"]["academy_status"]
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          status?: Database["public"]["Enums"]["academy_status"]
        }
        Relationships: []
      }
      academy_members: {
        Row: {
          academy_id: string
          created_at: string
          left_at: string | null
          name: string
          role: Database["public"]["Enums"]["member_role"]
          user_id: string
        }
        Insert: {
          academy_id: string
          created_at?: string
          left_at?: string | null
          name: string
          role: Database["public"]["Enums"]["member_role"]
          user_id: string
        }
        Update: {
          academy_id?: string
          created_at?: string
          left_at?: string | null
          name?: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "academy_members_academy_id_fkey"
            columns: ["academy_id"]
            isOneToOne: false
            referencedRelation: "academies"
            referencedColumns: ["id"]
          },
        ]
      }
      academy_requests: {
        Row: {
          academy_id: string
          address: string
          contact: string
          created_at: string
        }
        Insert: {
          academy_id: string
          address: string
          contact: string
          created_at?: string
        }
        Update: {
          academy_id?: string
          address?: string
          contact?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "academy_requests_academy_id_fkey"
            columns: ["academy_id"]
            isOneToOne: true
            referencedRelation: "academies"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments: {
        Row: {
          academy_id: string
          class_id: string
          created_at: string
          created_by: string | null
          due_date: string
          id: string
          memo: string | null
          title: string
        }
        Insert: {
          academy_id: string
          class_id: string
          created_at?: string
          created_by?: string | null
          due_date: string
          id?: string
          memo?: string | null
          title: string
        }
        Update: {
          academy_id?: string
          class_id?: string
          created_at?: string
          created_by?: string | null
          due_date?: string
          id?: string
          memo?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignments_class_id_academy_id_fkey"
            columns: ["class_id", "academy_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id", "academy_id"]
          },
        ]
      }
      class_schedules: {
        Row: {
          academy_id: string
          class_id: string
          end_time: string
          start_time: string
          weekday: number
        }
        Insert: {
          academy_id: string
          class_id: string
          end_time: string
          start_time: string
          weekday: number
        }
        Update: {
          academy_id?: string
          class_id?: string
          end_time?: string
          start_time?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "class_schedules_class_id_academy_id_fkey"
            columns: ["class_id", "academy_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id", "academy_id"]
          },
        ]
      }
      class_students: {
        Row: {
          academy_id: string
          class_id: string
          student_id: string
        }
        Insert: {
          academy_id: string
          class_id: string
          student_id: string
        }
        Update: {
          academy_id?: string
          class_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_students_academy_id_student_id_fkey"
            columns: ["academy_id", "student_id"]
            isOneToOne: false
            referencedRelation: "academy_members"
            referencedColumns: ["academy_id", "user_id"]
          },
          {
            foreignKeyName: "class_students_class_id_academy_id_fkey"
            columns: ["class_id", "academy_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id", "academy_id"]
          },
        ]
      }
      classes: {
        Row: {
          academy_id: string
          created_at: string
          id: string
          name: string
          teacher_id: string | null
        }
        Insert: {
          academy_id: string
          created_at?: string
          id?: string
          name: string
          teacher_id?: string | null
        }
        Update: {
          academy_id?: string
          created_at?: string
          id?: string
          name?: string
          teacher_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "classes_academy_id_fkey"
            columns: ["academy_id"]
            isOneToOne: false
            referencedRelation: "academies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classes_academy_id_teacher_id_fkey"
            columns: ["academy_id", "teacher_id"]
            isOneToOne: false
            referencedRelation: "academy_members"
            referencedColumns: ["academy_id", "user_id"]
          },
        ]
      }
      events: {
        Row: {
          academy_id: string
          class_id: string | null
          created_at: string
          created_by: string | null
          date: string
          id: string
          kind: Database["public"]["Enums"]["event_kind"]
          memo: string | null
          time: string | null
          title: string
        }
        Insert: {
          academy_id: string
          class_id?: string | null
          created_at?: string
          created_by?: string | null
          date: string
          id?: string
          kind?: Database["public"]["Enums"]["event_kind"]
          memo?: string | null
          time?: string | null
          title: string
        }
        Update: {
          academy_id?: string
          class_id?: string | null
          created_at?: string
          created_by?: string | null
          date?: string
          id?: string
          kind?: Database["public"]["Enums"]["event_kind"]
          memo?: string | null
          time?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_academy_id_fkey"
            columns: ["academy_id"]
            isOneToOne: false
            referencedRelation: "academies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_class_id_academy_id_fkey"
            columns: ["class_id", "academy_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id", "academy_id"]
          },
        ]
      }
      grades: {
        Row: {
          academy_id: string
          class_id: string
          date: string
          grade: Database["public"]["Enums"]["grade_level"]
          student_id: string
        }
        Insert: {
          academy_id: string
          class_id: string
          date: string
          grade: Database["public"]["Enums"]["grade_level"]
          student_id: string
        }
        Update: {
          academy_id?: string
          class_id?: string
          date?: string
          grade?: Database["public"]["Enums"]["grade_level"]
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "grades_academy_id_student_id_fkey"
            columns: ["academy_id", "student_id"]
            isOneToOne: false
            referencedRelation: "academy_members"
            referencedColumns: ["academy_id", "user_id"]
          },
          {
            foreignKeyName: "grades_class_id_academy_id_fkey"
            columns: ["class_id", "academy_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id", "academy_id"]
          },
        ]
      }
      homework_checks: {
        Row: {
          academy_id: string
          assignment_id: string
          status: Database["public"]["Enums"]["homework_status"]
          student_id: string
          updated_at: string
        }
        Insert: {
          academy_id: string
          assignment_id: string
          status: Database["public"]["Enums"]["homework_status"]
          student_id: string
          updated_at?: string
        }
        Update: {
          academy_id?: string
          assignment_id?: string
          status?: Database["public"]["Enums"]["homework_status"]
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "homework_checks_academy_id_student_id_fkey"
            columns: ["academy_id", "student_id"]
            isOneToOne: false
            referencedRelation: "academy_members"
            referencedColumns: ["academy_id", "user_id"]
          },
          {
            foreignKeyName: "homework_checks_assignment_id_academy_id_fkey"
            columns: ["assignment_id", "academy_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id", "academy_id"]
          },
        ]
      }
      notices: {
        Row: {
          academy_id: string
          author_id: string | null
          body: string
          class_id: string | null
          created_at: string
          id: string
          title: string
          updated_at: string
        }
        Insert: {
          academy_id: string
          author_id?: string | null
          body?: string
          class_id?: string | null
          created_at?: string
          id?: string
          title: string
          updated_at?: string
        }
        Update: {
          academy_id?: string
          author_id?: string | null
          body?: string
          class_id?: string | null
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notices_academy_id_fkey"
            columns: ["academy_id"]
            isOneToOne: false
            referencedRelation: "academies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notices_class_id_academy_id_fkey"
            columns: ["class_id", "academy_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id", "academy_id"]
          },
        ]
      }
      platform_admins: {
        Row: {
          user_id: string
        }
        Insert: {
          user_id: string
        }
        Update: {
          user_id?: string
        }
        Relationships: []
      }
      student_codes: {
        Row: {
          academy_id: string
          code: string
          student_id: string
        }
        Insert: {
          academy_id: string
          code: string
          student_id: string
        }
        Update: {
          academy_id?: string
          code?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_codes_academy_id_student_id_fkey"
            columns: ["academy_id", "student_id"]
            isOneToOne: true
            referencedRelation: "academy_members"
            referencedColumns: ["academy_id", "user_id"]
          },
        ]
      }
      student_profiles: {
        Row: {
          academy_id: string
          age: number | null
          school: string | null
          student_id: string
          subjects: string[]
        }
        Insert: {
          academy_id: string
          age?: number | null
          school?: string | null
          student_id: string
          subjects?: string[]
        }
        Update: {
          academy_id?: string
          age?: number | null
          school?: string | null
          student_id?: string
          subjects?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "student_profiles_academy_id_student_id_fkey"
            columns: ["academy_id", "student_id"]
            isOneToOne: true
            referencedRelation: "academy_members"
            referencedColumns: ["academy_id", "user_id"]
          },
        ]
      }
      teacher_codes: {
        Row: {
          academy_id: string
          code: string
        }
        Insert: {
          academy_id: string
          code?: string
        }
        Update: {
          academy_id?: string
          code?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_codes_academy_id_fkey"
            columns: ["academy_id"]
            isOneToOne: true
            referencedRelation: "academies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      approve_academy: { Args: { p_academy_id: string }; Returns: undefined }
      create_academy: {
        Args: {
          p_academy_name: string
          p_address: string
          p_contact: string
          p_owner_name: string
        }
        Returns: string
      }
      gen_code: { Args: never; Returns: string }
      in_class: { Args: { cid: string }; Returns: boolean }
      is_admin: { Args: never; Returns: boolean }
      is_member: { Args: { aid: string }; Returns: boolean }
      is_owner: { Args: { aid: string }; Returns: boolean }
      is_staff: { Args: { aid: string }; Returns: boolean }
      join_academy: {
        Args: { p_code: string; p_name: string }
        Returns: string
      }
      regenerate_teacher_code: {
        Args: { p_academy_id: string }
        Returns: string
      }
      reject_academy: { Args: { p_academy_id: string }; Returns: undefined }
    }
    Enums: {
      academy_status: "pending" | "approved"
      event_kind: "exam" | "cancel" | "makeup" | "etc"
      grade_level: "high" | "mid" | "low"
      homework_status: "done" | "partial" | "none"
      member_role: "owner" | "teacher" | "student" | "parent"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      academy_status: ["pending", "approved"],
      event_kind: ["exam", "cancel", "makeup", "etc"],
      grade_level: ["high", "mid", "low"],
      homework_status: ["done", "partial", "none"],
      member_role: ["owner", "teacher", "student", "parent"],
    },
  },
} as const
