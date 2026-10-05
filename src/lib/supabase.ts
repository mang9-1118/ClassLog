import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error('.env.local에 VITE_SUPABASE_URL과 VITE_SUPABASE_ANON_KEY를 채워 주세요.')
}

export const supabase = createClient<Database>(url, anonKey)
