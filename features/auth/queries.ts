import { useMutation } from '@tanstack/react-query'
import { queryClient } from '@/lib/queryClient'
import { codeToEmail } from '@/lib/studentCode'
import { supabase } from '@/lib/supabase'
import { useSession } from '@/stores/session'

// Supabase Auth 오류는 영어로 오므로 자주 나오는 것만 한국어로 바꾼다
function authMessage(message: string, wrongCredentials: string) {
  if (message.includes('Invalid login credentials')) return wrongCredentials
  if (message.includes('already registered')) return '이미 가입된 이메일이에요'
  if (message.includes('at least 6 characters')) return '비밀번호는 6자 이상이어야 해요'
  if (message.includes('valid email') || message.includes('invalid format')) return '이메일 형식이 올바르지 않아요'
  return message
}

const fail = (message: string, wrong = '') => {
  throw new Error(authMessage(message, wrong))
}

export function useStudentLogin() {
  return useMutation({
    mutationFn: async (rawCode: string) => {
      const code = rawCode.replace(/\s/g, '').toUpperCase()
      const { error } = await supabase.auth.signInWithPassword({ email: codeToEmail(code), password: code })
      if (error) fail(error.message, '코드가 올바르지 않아요')
    },
  })
}

export function useStaffLogin() {
  return useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (error) fail(error.message, '이메일 또는 비밀번호가 올바르지 않아요')
    },
  })
}

export function useStaffSignUp() {
  return useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const { error } = await supabase.auth.signUp({ email: email.trim(), password })
      if (error) fail(error.message)
    },
  })
}

export interface AcademyApplication {
  academyName: string
  myName: string
  contact: string
  address: string
}

// 학원 개설 신청. 개발자가 승인할 때까지 pending
export function useApplyAcademy() {
  return useMutation({
    mutationFn: async ({ academyName, myName, contact, address }: AcademyApplication) => {
      const { error } = await supabase.rpc('create_academy', {
        p_academy_name: academyName,
        p_owner_name: myName,
        p_contact: contact,
        p_address: address,
      })
      if (error) throw new Error(error.message)
      await useSession.getState().refresh()
    },
  })
}

export function useJoinAcademy() {
  return useMutation({
    mutationFn: async ({ code, myName }: { code: string; myName: string }) => {
      const { error } = await supabase.rpc('join_academy', { p_code: code, p_name: myName })
      if (error) throw new Error(error.message)
      await useSession.getState().refresh()
    },
  })
}

export async function signOut() {
  await supabase.auth.signOut()
  queryClient.clear()
}
