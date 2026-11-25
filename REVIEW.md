# REVIEW

## 오늘 한 일 (내 언어로)

ClassLog를 폰 앱이 아니라 브라우저로 쓰는 웹 서비스로 바꿨다. 계획서에서 앱 출시 내용을 빼고, 웹에서 안 뜨던 오류 알림, 새로고침하면 화면을 못 찾던 문제, 저장 중에 창을 닫으면 기록이 사라지던 문제를 고쳤다.
로그인 화면을 PC 폭과 폰 폭에서 점검하다가, 기기가 다크 모드면 화면이 반쯤만 어둡게 나오는 문제를 찾아 고쳤다.
로그인 후 화면 점검은 아직이다. 테스트 계정을 만들고 지울 관리 키가 만료돼서 기다리는 중이다.

## 경계: 어디가 무엇을 맡나

| 부분 | 맡는 일 | 문제가 생기면 볼 곳 |
|---|---|---|
| 화면 (브라우저) | 로그인, 대시보드, 집중 모드, 반·학생 관리, 캘린더, 공지, 학생 잔디 | `app/`, `features/*/`, 브라우저 개발자 도구 Console |
| 로그인 상태·학원 정보 | 누가 어떤 학원의 무슨 역할인지 정하고 알맞은 화면으로 보냄. 불러오기 실패 시 알림 | `stores/session.ts` |
| 저장 대기·온라인 여부 | 끊겼을 때 기록을 멈췄다가 다시 보냄, 대기 중 새로고침 경고 | `lib/queryClient.ts`, `features/focus/queries.ts` |
| 다크 모드 | 기기 설정을 따르거나 직접 고른 테마 적용 | `app/_layout.tsx`, `stores/theme.ts`, 브라우저 저장소 `classlog-theme` |
| 호스팅 (예정) | 빌드해서 정적 파일로 배포, 모든 주소를 첫 화면 파일로 돌림 | `vercel.json`, `npm run build` → `dist/` |
| 데이터·권한 | 학원 간 데이터 분리, 역할별 읽기·쓰기 권한 | Supabase 대시보드, `supabase/migrations/` |
| 학생 계정 | 학생 생성·코드 재발급·퇴원·복귀 | `supabase/functions/student-accounts/`, Supabase Edge Function 로그 |
| 코드 저장소 | 원본 코드 (GitHub main) | github.com/mang9-1118/ClassLog |

## AI가 혼자 정한 것

- [ ] 저장 대기 기록 보호는 "새로고침·탭 닫기 전에 브라우저가 확인을 묻는 것"까지만 했다. 그래도 떠나거나 브라우저가 꺼지면 사라진다. 완전히 살리려면 저장 대기열을 브라우저에 보관하는 기능이 따로 필요하다
- [ ] 호스팅은 Vercel 기준으로 설정 파일을 넣었다 (`vercel.json`). 배포는 하지 않았다
- [ ] 폰 전용 코드 정리: 네트워크 상태 패키지 삭제, 앱 백그라운드 처리 삭제, iOS/Android 설정과 `android`·`ios` 실행 명령 삭제. `npm run dev`는 이제 브라우저로 열린다
- [ ] 빌드 페이지 언어가 영어(`lang="en"`)로 나와 크롬 자동 번역 위험이 있어 한국어로 고쳤다 (`app.json`의 `web.lang`). 쓰이지 않던 `app/+html.tsx`는 지웠다
- [ ] 학원 정보 불러오기 실패 알림 문구를 "앱을 다시 열어 주세요" → "페이지를 새로고침해 주세요"로 바꿨다
- [ ] 화면 점검 스크린샷은 git에 넣지 않고 `.review-shots/`에 보관한다

## 🔴 직접 판단할 것

- [ ] 배포 주소(도메인)와 호스팅 계정. 복사 버튼은 https 주소에서만 동작하므로 https여야 한다. Vercel 프로젝트를 만들 때 환경 변수 `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`를 등록해야 한다
- [ ] 비밀번호 재설정·이메일 인증 메일 서버(SMTP) 연결. 지금은 둘 다 꺼져 있어 원장·선생님이 비밀번호를 잊으면 되찾을 방법이 없다
- [ ] Supabase 관리 토큰(`.env.local`의 `SUPABASE_ACCESS_TOKEN`)이 만료됐다. 새로 발급하거나 `npx supabase login`을 해야 DB 점검·테스트 정리를 할 수 있다
- [ ] 저장 대기 기록을 브라우저에 보관하는 기능까지 만들지 (위 "AI가 혼자 정한 것" 첫 항목)
- [ ] Supabase 무료 플랜 유지 여부. 운영하면 백업·일시정지 때문에 Pro 플랜 검토 (PLAN.md 5장)

## 직접 눌러볼 것

- [ ] 기기를 다크 모드로 두고 로그인 화면을 연다 → 배경·카드·입력칸이 모두 어둡게 나온다 (예전엔 배경만 어둡고 나머지는 밝았음)
- [ ] 로그아웃 상태에서 주소창에 `/teacher/classes`를 직접 입력 → 로그인 화면으로 간다 (배포 후 Vercel 주소에서도 확인)
- [ ] 로그인 후 아무 화면에서 새로고침 → 같은 화면이 다시 뜬다 (배포 후 확인)
- [ ] 집중 모드에서 개발자 도구 Network를 Offline으로 두고 칸을 누른 뒤 새로고침 → 브라우저가 "사이트를 나가시겠습니까?"를 묻는다
- [ ] 배포 주소(https)에서 반 상세의 "이름+코드 목록 복사" → 붙여 넣기에 목록이 나온다

실제로 돌린 명령과 결과:

- `npm run lint` → 경고·오류 0
- `npm run typecheck` → 통과
- `npm run build` → `dist/` 생성, `dist/index.html`이 `<html lang="ko">`, 번들에 DB 비밀번호·관리 토큰 없음(grep 0건)
- `npx expo install --check` → "Dependencies are up to date"
- `git push origin main` → `ebcfd05..1b900c7` 성공. GitHub 저장소에 웹훅 0개, 배포 기록 0개, 커밋 상태 체크 0개 → 자동 배포 연결 없음
- 빌드 결과를 로컬 서버(없는 경로는 index.html)로 띄워 로그인 전 화면 점검: 학생/원장·선생님 탭, 틀린 코드 오류("코드가 올바르지 않아요"), 가입 화면, PC 1440px·폰 390px, 라이트·다크. 스크린샷 `.review-shots/01~08-*.png`
- 다크 모드 확인: 저장소 `classlog-theme` 없음(기기 설정 따름) + 기기 다크 → `<html class="dark">` 확인. 점검 중 바꾼 `classlog-theme` 값은 지워서 원래대로(없음) 돌려 놓음
- `npx supabase projects list` → "Invalid access token" (로그인 후 화면 점검 보류 사유)
