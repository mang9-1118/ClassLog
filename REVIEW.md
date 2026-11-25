# REVIEW

## 오늘 한 일 (내 언어로)

ClassLog를 폰 앱이 아니라 브라우저로 쓰는 웹 서비스로 바꿨다. 계획서에서 앱 출시 내용을 빼고, 웹에서 안 뜨던 오류 알림, 새로고침하면 화면을 못 찾던 문제, 저장 중에 창을 닫으면 기록이 사라지던 문제를 고쳤다.
시험용 학원과 원장·선생님·학생 계정을 잠깐 만들어 모든 화면을 PC 폭과 폰 폭에서 눌러 보고, 누른 값이 실제로 저장됐는지까지 확인했다. 끝난 뒤 시험용 데이터는 모두 지웠고, 실제 데이터 개수가 시작 전과 똑같은 것도 확인했다.
점검 중 찾은 다섯 가지(기기 다크 모드에서 반쯤만 어두움, 한국어가 글자 중간에서 줄바꿈, 새로고침 후 뒤로가기 없음, 복사 실패를 알리지 않음, 학생 화면 스크롤 막대가 화면 가운데에 있음)를 고쳤다.

## 경계: 어디가 무엇을 맡나

| 부분 | 맡는 일 | 문제가 생기면 볼 곳 |
|---|---|---|
| 화면 (브라우저) | 로그인, 대시보드, 집중 모드, 반·학생 관리, 캘린더, 공지, 학생 잔디 | `app/`, `features/*/`, 브라우저 개발자 도구 Console |
| 로그인 상태·학원 정보 | 누가 어떤 학원의 무슨 역할인지 정하고 알맞은 화면으로 보냄. 불러오기 실패 시 알림 | `stores/session.ts` |
| 저장 대기·온라인 여부 | 끊겼을 때 기록을 멈췄다가 다시 보냄, 대기 중 새로고침 경고 | `lib/queryClient.ts`, `features/focus/queries.ts` |
| 다크 모드 | 기기 설정을 따르거나 직접 고른 테마 적용 | `app/_layout.tsx`, `stores/theme.ts`, 브라우저 저장소 `classlog-theme` |
| 호스팅 | 빌드해서 정적 파일로 배포, 모든 주소를 첫 화면 파일로 돌림. 주소 https://classlog-three.vercel.app, GitHub main에 올리면 자동 배포 | `vercel.json`, Vercel 대시보드(프로젝트 `classlog`), 환경 변수 2개 |
| 데이터·권한 | 학원 간 데이터 분리, 역할별 읽기·쓰기 권한 | Supabase 대시보드, `supabase/migrations/` |
| 학생 계정 | 학생 생성·코드 재발급·퇴원·복귀 | `supabase/functions/student-accounts/`, Supabase Edge Function 로그 |
| 코드 저장소 | 원본 코드 (GitHub main) | github.com/mang9-1118/ClassLog |

## AI가 혼자 정한 것

- [ ] 저장 대기 기록 보호는 "새로고침·탭 닫기 전에 브라우저가 확인을 묻는 것"까지만 했다. 그래도 떠나거나 브라우저가 꺼지면 사라진다. 완전히 살리려면 저장 대기열을 브라우저에 보관하는 기능이 따로 필요하다
- [ ] 호스팅은 Vercel 기준으로 설정 파일을 넣었다 (`vercel.json`). 11/25에 `classlog-three.vercel.app`으로 배포했다 (아래 🔴 첫 항목). 주소는 Vercel이 정한 기본 주소라 `classlog`가 아니라 `classlog-three`다
- [ ] Vercel 프로젝트 `classlog`를 만들면서 GitHub 저장소와 연결해 main 자동 배포를 켰다. 환경 변수는 `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` 두 개만 Production·Preview에 넣었다(둘 다 브라우저에 공개되는 값이고 anon 키임을 확인). service_role·토큰·DB 비밀번호는 등록하지 않았다
- [ ] Vercel CLI가 `.env.local`에 `VERCEL_OIDC_TOKEN`을 써 넣고 `.gitignore`를 고쳐서, 그 줄은 바로 지우고 `.gitignore`에는 `.vercel`만 남겼다. `.env.local`의 토큰 줄(`SUPABASE_ACCESS_TOKEN`)을 지운 자리에 설명 주석 한 줄이 남아 있다(무해)
- [ ] 폰 전용 코드 정리: 네트워크 상태 패키지 삭제, 앱 백그라운드 처리 삭제, iOS/Android 설정과 `android`·`ios` 실행 명령 삭제. `npm run dev`는 이제 브라우저로 열린다
- [ ] 빌드 페이지 언어가 영어(`lang="en"`)로 나와 크롬 자동 번역 위험이 있어 한국어로 고쳤다 (`app.json`의 `web.lang`). 쓰이지 않던 `app/+html.tsx`는 지웠다
- [ ] 학원 정보 불러오기 실패 알림 문구를 "앱을 다시 열어 주세요" → "페이지를 새로고침해 주세요"로 바꿨다
- [ ] 화면 점검 스크린샷은 git에 넣지 않고 `.review-shots/`에 보관한다
- [ ] 한국어 줄바꿈을 화면 전체에서 띄어쓰기 단위로 바꿨다 (`global.css`). 띄어쓰기 없이 아주 긴 글자는 칸을 넘칠 수 있다
- [ ] 반 상세·학생 상세를 새로고침하거나 주소로 바로 열어도 목록이 뒤에 깔려 뒤로가기 버튼이 나오게 했다
- [ ] 학생 화면은 넓은 화면에서 홈만 가운데 720px로 두고, 캘린더·공지는 선생님 화면처럼 전체 폭을 쓴다
- [ ] 선생님 계정이 `/teacher/settings`로 들어가면 대시보드로 돌려보내는 기존 동작은 그대로 뒀다 (학원 설정은 원장만)

## 🔴 직접 판단할 것

- [x] 배포 주소(도메인)와 호스팅 계정 → **https://classlog-three.vercel.app** (Vercel 기본 주소, 계정 `811yunsh4-9248`의 팀 `mang10`, 프로젝트 `classlog`). https라 복사 버튼이 동작할 수 있는 환경(`isSecureContext` true, 클립보드 API 있음). 환경 변수 2개 등록, main 자동 배포 연결됨. 직접 도메인을 쓰고 싶으면 Vercel에서 따로 연결해야 한다
- [ ] Supabase Auth의 Site URL·Redirect URLs에 배포 주소 추가. 이번엔 건드리지 않았다(CLI로 읽거나 고칠 방법이 없고, 지금은 이메일 메일이 꺼져 있어 로그인에는 영향 없음). 비밀번호 재설정·이메일 인증을 켜기 전에 Supabase 대시보드 → Authentication → URL Configuration에서 `https://classlog-three.vercel.app`과 `https://classlog-three.vercel.app/**`를 추가한다(기존 값은 지우지 않기)
- [ ] 비밀번호 재설정·이메일 인증 메일 서버(SMTP) 연결. 지금은 둘 다 꺼져 있어 원장·선생님이 비밀번호를 잊으면 되찾을 방법이 없다
- [x] Supabase 관리 토큰(`.env.local`의 `SUPABASE_ACCESS_TOKEN`)이 만료됐다 → 11/25에 그 줄만 지웠다(주인 승인). CLI 로그인을 대신 쓰며, 프로젝트 폴더 안에서 `npx supabase projects list`가 통과한다(프로젝트 2개, ClassLog 연결됨). `.env.local`은 git이 무시하므로 커밋되지 않는다
- [ ] 저장 대기 기록을 브라우저에 보관하는 기능까지 만들지 (위 "AI가 혼자 정한 것" 첫 항목)
- [ ] Supabase 무료 플랜 유지 여부. 운영하면 백업·일시정지 때문에 Pro 플랜 검토 (PLAN.md 5장)

## 직접 눌러볼 것

- [ ] 기기를 다크 모드로 두고 로그인 화면을 연다 → 배경·카드·입력칸이 모두 어둡게 나온다 (예전엔 배경만 어둡고 나머지는 밝았음)
- [ ] 로그아웃 상태에서 주소창에 `/teacher/classes`를 직접 입력 → 로그인 화면으로 간다 (배포 후 Vercel 주소에서도 확인)
- [ ] 로그인 후 아무 화면에서 새로고침 → 같은 화면이 다시 뜬다 (배포 후 확인)
- [ ] 집중 모드에서 개발자 도구 Network를 Offline으로 두고 칸을 누른 뒤 새로고침 → 브라우저가 "사이트를 나가시겠습니까?"를 묻는다
- [ ] **배포 주소 `https://classlog-three.vercel.app`에서 직접 로그인해 한 바퀴 돈다(이번엔 로그인을 못 해 봤다)**: 원장 계정으로 로그인 → 반 상세 → 새로고침 → 같은 화면, 학생 계정으로 로그인 → 학생 홈
- [ ] 배포 주소에서 학생 코드에 8자 아무 값(예: `ZZZZ9999`)을 넣고 로그인 → "코드가 올바르지 않아요"가 뜬다(서버 연결이 되는 증거. 이번에 확인함)
- [ ] 배포 주소에서 반 상세의 "이름+코드 목록 복사" → 붙여 넣기에 목록이 나온다
- [ ] 폰 브라우저에서 반 이름이 긴 반을 본다 → 단어 중간("이 / 름이")에서 줄이 끊기지 않는다
- [ ] 반 상세 화면에서 새로고침 → 왼쪽 위에 ← 버튼이 있고, 누르면 반 목록으로 간다
- [ ] PC에서 학생 계정으로 로그인 → 화면 양옆 빈 곳에서 마우스 휠을 굴려도 스크롤되고, 스크롤 막대는 오른쪽 끝에 있다
- [ ] 네트워크가 끊긴 채 Supabase 접속에 실패하게 해서 로그인 → "학원 정보를 불러오지 못했어요. 페이지를 새로고침해 주세요." 알림이 뜬다 (이번에는 직접 확인하지 못함)

실제로 돌린 명령과 결과:

- `npm run lint` → 경고·오류 0
- `npm run typecheck` → 통과
- `npm run build` → `dist/` 생성, `dist/index.html`이 `<html lang="ko">`, 번들에 DB 비밀번호·관리 토큰 없음(grep 0건)
- `npx expo install --check` → "Dependencies are up to date"
- `git push origin main` → `ebcfd05..1b900c7` 성공. GitHub 저장소에 웹훅 0개, 배포 기록 0개, 커밋 상태 체크 0개 → 자동 배포 연결 없음
- 빌드 결과를 로컬 서버(없는 경로는 index.html)로 띄워 로그인 전 화면 점검: 학생/원장·선생님 탭, 틀린 코드 오류("코드가 올바르지 않아요"), 가입 화면, PC 1440px·폰 390px, 라이트·다크. 스크린샷 `.review-shots/01~08-*.png`
- 다크 모드 확인: 저장소 `classlog-theme` 없음(기기 설정 따름) + 기기 다크 → `<html class="dark">` 확인. 점검 중 바꾼 `classlog-theme` 값은 지워서 원래대로(없음) 돌려 놓음
- 11/25 출시 작업: `.env.local`에서 `SUPABASE_ACCESS_TOKEN` 줄만 삭제 후 `npx supabase projects list` 통과. lint 0, typecheck 통과, build 통과 후 `git push origin main` → `1b900c7..1892e44` 성공(로컬 커밋 5개)
- Vercel: `npx vercel link --yes --project classlog`(GitHub 저장소 `mang9-1118/ClassLog` 자동 연결, Production Branch main) → 환경 변수 2개 등록(`vercel env ls`로 이름·환경 확인) → `npx vercel deploy --prod` → https://classlog-three.vercel.app
- 배포 점검(로그인 전): `/teacher/classes`를 주소창에 직접 입력 → `/login`으로 이동·`<html lang="ko">`·`isSecureContext` true·`navigator.clipboard` 있음, 저장소(localStorage) 비어 있음. 틀린 학생 코드 `ZZZZ9999` → "코드가 올바르지 않아요"(배포본이 Supabase와 통신함). `/student/notices` 직접 입력 → `/login`, 로그인 화면 새로고침 정상. 없는 경로 요청도 200(index.html). 배포 번들에 DB 비밀번호·`service_role` 0건. 스크린샷 `.review-shots/50-*`, `51-*`
- 배포 점검에서 못 한 것: **로그인 후 화면과 복사 버튼**. 운영 주소에서 비밀번호를 대신 입력하지 않는 원칙이라 TEST 계정을 만들지 않았다. 그래서 만든 시험 데이터도 없고, DB 개수는 시작 전과 같음(계정 24, 학원 2, 멤버 22, 반 4, 학생 프로필 17, 학원 신청 2, 선생님 코드 2, 학생 코드 17, 반 학생 28, 숙제 21, 공지 3, 일정 4 — 배포 전후 모두 읽기 전용 조회로 확인)
- `npx supabase projects list` → 처음엔 "Invalid access token". 주인이 CLI 로그인한 뒤 프로젝트 폴더 밖에서 만료 토큰 없이 실행해 통과
- 로그인 후 점검(11/25): 시험용 학원 `TEST 웹점검 학원`과 계정 7개(원장·선생님 각 1, 학생 5, 이름에 TEST)를 만들고 학원 승인. 원장·선생님·학생으로 차례로 로그인해 대시보드, 집중 모드, 반 목록·상세, 학생 관리·상세, 캘린더, 공지, 학원 설정, 서랍 메뉴, 학생 홈·캘린더·공지를 1440px·390px로 촬영(`.review-shots/10~44-*.png`). 모든 화면을 주소 직접 입력으로 열어 새로고침 동작도 함께 확인
- 집중 모드 저장 확인: 화면에서 미흡·결석·성취도 상·"나머지 완료"를 누른 뒤 DB 조회 → 화면과 똑같이 저장됨(이미 누른 미흡·결석 학생은 나머지 완료에서 빠짐)
- 끊김 확인: 브라우저를 오프라인으로 두고 성취도 클릭 → "오프라인 · 기록 1개 대기" 표시, 그동안만 떠나기 확인이 켜짐(true), 다시 연결 후 꺼짐(false)·DB에 저장됨. 참고: 자동화 도구의 새로고침은 확인 창 없이 진행돼 그때 대기 기록 1개가 사라졌다(알려진 한계 그대로)
- 반 이름 수정: 이름을 눌러 "TEST 중등 수학반 · 이름 수정" 창에서 바꿈 → DB 값 일치. 마우스를 올리면 손가락 커서·밑줄·굵게 확인
- 복사: 선생님 초대 코드 "복사" → 실제로 복사된 값이 화면 코드와 같음, 버튼이 "복사됨 ✓"로 바뀜
- 권한: 선생님이 `/teacher/settings` → `/teacher`로, 학생이 `/teacher/classes` → `/student`로 돌아감
- 세션 저장: 로그인 후 브라우저 저장소에 `sb-…-auth-token`만 있음. 테마를 바꿔 본 뒤 `classlog-theme`은 지워 원래대로(없음) 돌림, 마지막에 저장소 비움
- 정리: 지우기 전 읽기 전용으로 대상이 학원 1개·계정 7개뿐인지 확인 → 삭제 → 다시 조회. 내 시험 데이터 남은 것 0. 실제 데이터 개수(계정 24, 학원 2, 멤버 22, 반 4, 숙제 21, 숙제 상태 88, 결석 4, 성취도 78, 일정 4, 공지 3 등 17개 항목)가 시작 전과 모두 같음. 원래 있던 `test.classlog.invalid` 계정 3개는 내 것이 아니어서 손대지 않음
