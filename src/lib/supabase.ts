import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error('.env.local에 VITE_SUPABASE_URL과 VITE_SUPABASE_ANON_KEY를 채워 주세요.')
}

// ponytail: DB 타입은 M1에서 `supabase gen types`로 생성한 뒤 createClient<Database>로 바꾼다
export const supabase = createClient(url, anonKey)
