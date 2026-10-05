// 학생은 코드만 입력한다. 내부적으로 코드로 만든 이메일 + 코드 비밀번호로 로그인한다.
// supabase/functions/student-accounts/index.ts의 codeToEmail과 같아야 한다.
export const codeToEmail = (code: string) => `${code.trim().toLowerCase()}@student.classlog.invalid`
