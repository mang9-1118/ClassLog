import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useSession } from '@/stores/session'

const academyId = () => useSession.getState().member!.academyId

export interface StudentProfile {
  age: number | null
  school: string | null
  subjects: string[]
}

export interface StudentRow extends StudentProfile {
  id: string
  name: string
  code: string | null
  leftAt: string | null
  classes: string[]
}

export interface NewStudent extends StudentProfile {
  name: string
}

// 나이 입력: 비우면 null, 3~100이 아니면 오류
export function parseAge(text: string): number | null {
  if (!text.trim()) return null
  const age = Number(text)
  if (!Number.isInteger(age) || age < 3 || age > 100) throw new Error('나이는 3~100 사이 숫자로 적어 주세요')
  return age
}

// '수학, 영어 ,,과학' → ['수학', '영어', '과학']
export const parseSubjects = (text: string) =>
  text
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean)

// 학원 전체 학생 (원장 '학생 관리' 탭)
export function useAllStudents() {
  return useQuery({
    queryKey: ['all-students'],
    queryFn: async (): Promise<StudentRow[]> => {
      const [members, codes] = await Promise.all([
        supabase
          .from('academy_members')
          .select('user_id, name, left_at, student_profiles(age, school, subjects), class_students(classes(name))')
          .eq('academy_id', academyId())
          .eq('role', 'student')
          .order('name'),
        supabase.from('student_codes').select('student_id, code').eq('academy_id', academyId()),
      ])
      if (members.error) throw members.error
      if (codes.error) throw codes.error
      const codeOf = new Map(codes.data.map((c) => [c.student_id, c.code]))
      return members.data.map((m) => ({
        id: m.user_id,
        name: m.name,
        leftAt: m.left_at,
        code: codeOf.get(m.user_id) ?? null,
        age: m.student_profiles?.age ?? null,
        school: m.student_profiles?.school ?? null,
        subjects: m.student_profiles?.subjects ?? [],
        classes: m.class_students.flatMap((cs) => (cs.classes ? [cs.classes.name] : [])),
      }))
    },
  })
}

// 학생 계정 생성(원장만). 계정 생성은 service_role이 필요해 Edge Function에서 한다
export function useAddStudent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (student: NewStudent) => {
      const { data, error } = await supabase.functions.invoke('student-accounts', {
        body: { action: 'create', academy_id: academyId(), students: [student] },
      })
      if (error) {
        const detail = await (error as { context?: Response }).context?.json?.().catch(() => null)
        throw new Error(detail?.error ?? error.message)
      }
      return (data as { created: { student_id: string; name: string; code: string }[] }).created[0]
    },
    onSuccess: () => qc.invalidateQueries(),
  })
}

// 나이·학교·과목 수정. 프로필이 없던 학생도 있어서 upsert
export function useUpdateProfile(studentId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (patch: Partial<StudentProfile>) => {
      const { error } = await supabase
        .from('student_profiles')
        .upsert({ academy_id: academyId(), student_id: studentId, ...patch }, { onConflict: 'academy_id,student_id' })
      if (error) throw new Error(error.message)
    },
    onSuccess: () => qc.invalidateQueries(),
  })
}

export const profileText = ({ age, school, subjects }: StudentProfile) =>
  [age != null ? `${age}세` : null, school, subjects.length ? subjects.join(' ') : null].filter(Boolean).join(' · ')
