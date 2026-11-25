# ClassLog P0 구현 계획

> 기준 문서: 이 파일. `prd.md`는 원본 요구사항으로만 두고 수정하지 않는다. 둘이 다르면 이 파일이 우선한다(플랫폼·기술 스택 등).
> 원본: `prd.md`. P0만 구현하고 사용자 승인 후 P1을 진행한다. 스키마는 P1(학부모·알림)을 붙일 수 있게 설계한다.

## 0. 플랫폼 (2026-11-25 변경: 앱 → 웹 전용 서비스)

- 학생·선생님·원장·학부모 **모두 같은 웹 주소 하나**를 브라우저로 쓴다. 학생·학부모는 폰 브라우저, 선생님·원장은 PC·태블릿 브라우저(폰도 지원).
- 앱 스토어 출시(EAS Build/Submit)는 **하지 않는다**. 코드는 Expo(React Native)로 짠 그대로 두고 웹 출력(react-native-web)만 배포한다.
- PRD 4장의 프론트 스택(React + Vite, Tailwind + shadcn/ui)은 다음으로 바꾼다. 백엔드(Supabase)와 상태 관리(Zustand, TanStack Query)는 PRD 그대로다.

| 용도 | 사용 |
|---|---|
| 프레임워크 | Expo (React Native + react-native-web, TypeScript), 화면 이동은 expo-router |
| 스타일 | NativeWind (Tailwind 문법) + React Native Reusables (shadcn/ui의 React Native판) |
| 상태 | Zustand(세션·테마), TanStack Query(서버 데이터) |
| 세션 저장 | AsyncStorage (웹에서는 브라우저 localStorage에 저장됨) |
| 글꼴 | 기기 기본 한글 글꼴. Pretendard는 필요하면 웹 글꼴로 붙인다 |
| 빌드 | `npm run build` (= `expo export -p web`) → `dist/` 정적 파일 |
| 호스팅 | 추천: Vercel. `vercel.json`에 빌드 명령·출력 폴더와 "모든 경로를 index.html로" 설정이 있어 새로고침·주소 직접 접속이 된다. 배포 주소는 https여야 한다(복사 버튼이 https에서만 동작) |

- 웹으로 만든 M0·M2 화면 코드는 Expo로 다시 만들었다(2026-10-05). Supabase DB·보안 규칙·Edge Function·테스트(M1)와 로그인·세션 로직은 그대로 쓴다.
- 개발 중 확인은 `npm run dev`(브라우저로 열림)로 하고, 넓은 화면(PC)과 폰 폭 둘 다 본다.

## 1. DB 스키마 (Supabase)

```
academies          id, name, created_by
teacher_codes      academy_id, code                                    ← 선생님 초대 코드, 원장만 조회 (학생이 읽으면 선생님으로 가입할 수 있어서 분리)
academy_members    academy_id, user_id, role(owner|teacher|student|parent), name, left_at?   PK(academy_id, user_id)
                                                                       ← left_at: 학생 퇴원 시각 (null이면 재원)
student_codes      student_id, academy_id, code                        ← 학생 로그인 코드, staff만 조회
classes            id, academy_id, name, teacher_id?
class_schedules    class_id, academy_id, weekday(0-6), start_time, end_time   ← 요일마다 시간 따로
class_students     class_id, student_id, academy_id
assignments        id, academy_id, class_id, title, memo?, due_date    ← 숙제. 마감일 수업에서 검사
homework_checks    assignment_id, student_id, academy_id, status(done|partial|none)   ← 숙제별 상태, 학생 본인 조회 가능
absences           class_id, date, student_id, academy_id              ← 행이 있으면 결석, 학생 본인 조회 가능
grades             class_id, date, student_id, academy_id, grade(high|mid|low)        ← 그날 수업 성취도, staff만 (P1: 학부모)
events             id, academy_id, class_id?(null=학원 전체), title, kind(exam|cancel|makeup|etc), date, time?, memo
notices            id, academy_id, class_id?, title, body, author_id, created_at
```

- **수업**은 별도 테이블 없이 `(class_id, date)`로 식별한다. 결석과 성취도는 수업 단위로, 숙제 상태는 숙제 단위로 기록한다.
- `notices.author_id`는 멤버십이 아닌 auth 사용자를 가리킨다. 그래서 선생님을 내보내도 그 선생님이 쓴 공지가 남는다.
- `classes.teacher_id`는 담당 선생님이 나가면 null이 된다.

**학원 간 데이터 분리 (RLS)**
- 헬퍼 함수 `is_member(aid)`, `is_staff(aid)`, `is_owner(aid)`, `in_class(cid)`를 `security definer`로 만든다. `academy_members`의 RLS가 자기 자신을 다시 조회하며 무한 반복되는 문제를 피하기 위해서다.
- `is_member`는 퇴원한 학생(`left_at`이 있음)을 제외한다.
- 읽기 권한: 같은 학원 멤버만 읽을 수 있다. 학생은 자기 반 데이터, 학원 전체(class_id가 null) 데이터, 자기 기록(숙제 상태, 결석)만 본다.
- 쓰기 권한: 원장·선생님(staff)만 쓸 수 있고, 학원의 모든 반을 다룬다. 멤버 관리와 선생님 초대 코드는 원장만 한다.
- `academy_members`에는 INSERT 정책을 두지 않는다. 멤버 추가는 세 경로로만 하므로, 사용자가 스스로 역할을 올릴 수 없다.
  - 원장: RPC `create_academy(name)`
  - 선생님: RPC `join_academy(teacher_code, name)`
  - 학생: Edge Function `student-accounts`
- **복합 FK**: 예를 들어 `(class_id, academy_id) → classes(id, academy_id)` 같은 FK를 건다. 이게 없으면 A학원 선생님이 `academy_id=A`로 행을 넣으면서 B학원의 `class_id`를 지정해 B학원 학생 화면에 글을 끼워 넣을 수 있다. RLS만으로는 이 경우를 막지 못한다.
- `grades`와 `student_codes`에는 학생용 select 정책이 아예 없다. 화면에서 숨기는 게 아니라 데이터 자체를 받지 못한다.

## 2. 계정

**원장·선생님**
- 이메일로 가입하고 로그인한다.
- P0에서는 이메일 인증을 끄고 비밀번호 재설정도 넣지 않는다. Supabase 기본 메일은 팀원 주소로만 시간당 2통까지 보내기 때문이다. 운영 전에 외부 메일 서비스(SMTP)를 연결한다.
- P0에서는 계정 하나가 학원 하나에만 속한다. 이미 소속이 있으면 다른 학원 코드 입력을 막는다. 스키마는 여러 학원을 지원하므로, 나중에 전환 메뉴만 추가하면 된다.
- 원장이 선생님을 내보내면 학원 소속만 해제된다. 계정은 남는다.

**학생 (개인 코드 로그인)**
- **생성**: **원장만** '학생 관리' 탭에서 학생을 한 명씩 추가한다(이름 필수, 나이·학교·과목 선택). Edge Function `student-accounts`가 처리하고, 선생님이 호출하면 403. 반에는 반 상세의 '학생 배정'으로 넣는다.
  - auth 사용자 생성 (관리자 권한인 service_role이 필요해서 브라우저에서는 할 수 없음)
  - `academy_members`(student), `student_codes`, `student_profiles` 저장
  - 호출한 사람이 해당 학원의 staff인지 먼저 확인한다.
- **로그인**: 학생은 코드만 입력한다.
  - 내부적으로는 코드로 만든 이메일을 아이디로, 코드를 비밀번호로 써서 `signInWithPassword`를 호출한다.
  - 세션이 유지되므로 매번 입력할 일은 거의 없다.
- **재발급**: 이메일과 비밀번호를 새 코드로 바꿔서 기존 코드는 즉시 무효가 된다.
- **퇴원과 복귀**: 퇴원하면 `left_at`을 기록하고, 코드를 무효로 하고, 로그인을 막는다. 기록은 남는다. 복귀하면 새 코드를 발급한다. 완전 삭제 기능은 P0에 없다.
- 재발급·퇴원·복귀는 모두 Edge Function이 처리한다.
- **코드 형식**: 8자리이고, 헷갈리는 문자(0/O, 1/I/L)는 뺀다. 조합이 약 1조 개라 Supabase 로그인 횟수 제한과 함께면 무작위 대입으로 뚫기 어렵다.
- **감수할 점**: 코드를 아는 사람은 선생님을 포함해 누구나 그 학생으로 로그인할 수 있다. 코드는 평문으로 저장한다.
- **나중에 바꾸려면**: 학생이 직접 아이디와 비밀번호를 쓰게 하고 싶어지면, 기존 코드 계정에 "아이디/비밀번호 설정" 기능만 추가하면 된다.

## 2-1. 학원 개설 승인 (개발자 대시보드)

- 원장이 온보딩에서 **학원 이름, 원장 이름, 연락처, 학원 주소**를 입력해 개설을 **신청**한다. 승인 전까지 원장에게는 '승인 대기 중' 화면만 보인다.
- 개발자는 앱 안의 **개발자 대시보드**에서 신청 목록(학원 이름, 원장 이름, 연락처, 주소, 신청일)을 보고 승인하거나 반려한다.
  - 개발자 계정은 이메일로 가입한 뒤, `platform_admins` 테이블에 SQL로 직접 추가한다. 앱에서 개발자를 지정하는 기능은 없다.
  - 개발자 계정은 학원에 소속되지 않고, 로그인하면 바로 개발자 대시보드가 열린다.
- 반려하면 신청한 학원이 삭제되고, 원장은 다시 신청 화면으로 돌아간다. 반려 사유는 앱에 남기지 않고, 연락처로 개발자가 직접 연락한다.
- 승인 전 학원은 보안 규칙에서 막힌다. `is_member`, `is_staff`, `is_owner`가 승인된 학원만 인정하므로, 반 만들기나 선생님 초대 같은 모든 기능이 승인 후에 열린다. 선생님 초대 코드로도 승인 전 학원에는 합류할 수 없다.
- 연락처와 주소는 학원 정보 테이블과 분리해서 `academy_requests`에 둔다. 원장과 개발자만 읽을 수 있고, 선생님·학생은 볼 수 없다.
- 신청 알림은 P0에서 만들지 않는다. 개발자가 대시보드를 직접 확인한다.

```
academies          + status(pending|approved)
academy_requests   academy_id, contact, address, created_at     ← 원장·개발자만 조회
platform_admins    user_id                                       ← 개발자 계정. SQL로만 추가
RPC                create_academy(이름, 원장 이름, 연락처, 주소) → pending으로 생성
                   approve_academy(id), reject_academy(id)       ← 개발자만
```

## 3. 앱 구조

```
app/                    ← expo-router 화면 (파일 = 화면)
  login.tsx, onboarding.tsx
  (teacher)/            ← 원장·선생님: 넓은 화면은 왼쪽 고정 사이드바, 좁은 화면은 서랍(drawer) 메뉴
    dashboard, classes/, calendar, notices, settings
  (student)/            ← 학생(P1: 학부모): 하단 탭바
    dashboard, calendar, notices
  admin.tsx             ← 개발자 대시보드 (platform_admins만)
  teacher/students/     ← 학생 관리: 원장·선생님 모두. 나이순 + 나이마다 구분선, 검색 → 학생 상세. 학생 추가는 원장만
lib/          supabase.ts, database.types.ts(supabase gen), date.ts(todayKST), streak.ts(+test), studentCode.ts
stores/       session.ts, theme.ts   ← Zustand
features/     auth, classes, focus, dashboard, calendar, notices, settings  ← 각 폴더에 queries.ts(로직) + 화면 컴포넌트
components/   ui/(React Native Reusables), EmptyState
supabase/
  migrations/0001_init.sql
  functions/student-accounts/index.ts
  tests/rls.test.sql, tests/student-accounts.test.mjs
```

- 각 기능 폴더의 `queries.ts`(TanStack Query 훅 + Supabase 호출)에 로직을 두고, 컴포넌트는 화면만 담당한다. PRD의 "UI와 로직 분리"는 이걸로 충족하고, service/repository 같은 추가 계층은 만들지 않는다.
- `any`는 typescript-eslint 기본 규칙으로 막고, DB 타입은 `supabase gen types`로 생성한다.
- 오늘 날짜는 `todayKST()`로 구한다. `toISOString()`은 UTC 기준이라 오전 9시 전에는 어제 날짜가 나온다.
- 다크모드는 기기 설정을 따르고, 직접 바꿀 수 있는 토글도 둔다.
- 학원 설정 화면은 PRD에 없지만, 선생님 초대 코드를 관리할 화면이 필요해서 추가한다.
- shadcn(React Native Reusables) 기본 입력칸·버튼의 `sm:h-*`(넓은 화면에서 작게)는 지웠다. 선생님이 태블릿 브라우저로도 쓰므로 터치 영역이 줄면 안 된다.
- 누르는 영역은 겹치지 않게 한다(카드를 누르면 펼침 + 제목을 누르면 수정 → 영역을 나눈다).
- 확인 명령: `npm run lint`(oxlint) + `npm run typecheck`(tsc) + `npm run build`(웹 빌드). 커밋 전에 셋 다 돌린다.

## 4. 마일스톤

| # | 내용 | 완료 기준 |
|---|---|---|
| **M0 세팅** ✅ (웹, 폐기) → **M0' 앱 세팅** ✅ | Expo 프로젝트로 교체(웹 코드는 git 이력에 남김). expo-router, NativeWind, React Native Reusables, Zustand, TanStack Query, supabase-js(AsyncStorage) 설치. `.env.local`의 Supabase 값은 `EXPO_PUBLIC_` 이름으로 사용. Pretendard, PRD 색상 토큰(Emerald는 `streak`으로 분리), 다크모드(기기 설정 + 토글) | 앱이 라이트/다크로 뜨고 Supabase 접속 성공, lint·typecheck 통과 |
| **M1 DB + RLS** ✅ | `20261005000000_init.sql`(enum → 테이블 → 헬퍼 → 정책 → RPC)을 `npx supabase db push`로 적용. Edge Function `student-accounts`(생성·재발급·퇴원·복귀)는 `npx supabase functions deploy --use-api`로 배포(Docker 불필요). 타입 생성. RLS 테스트는 `npx supabase db query --linked -f supabase/tests/rls.test.sql`로 실행(`supabase test db`는 원격 대상이어도 Docker가 필요해서 이 방식). 파일 전체가 `begin … rollback`이라 데이터가 남지 않음. Edge Function 테스트는 `node --env-file=.env.local supabase/tests/student-accounts.test.mjs`(만든 계정은 끝나면 삭제) | RLS 테스트 통과: ① A·B 학원 간 select/insert 차단 ② 학생의 grades·student_codes 조회 결과 0행 ③ 학생의 역할 자가 변경 불가 ④ 다른 학원 class_id를 넣으면 FK 에러 ⑤ 다른 학원 staff가 Edge Function을 호출하면 거부 ⑥ 퇴원한 학생은 학원 데이터 조회 불가 |
| **M2 인증/레이아웃** ✅ (웹) → **M2' 앱으로 다시** ✅ | 원장·선생님은 이메일로 가입·로그인하고, 소속이 없으면 온보딩(학원 개설 신청 또는 선생님 초대 코드 입력). 신청한 원장은 '승인 대기 중' 화면. 개발자 계정은 개발자 대시보드(신청 목록, 승인·반려). 승인 기능의 DB 변경은 두 번째 migration으로 추가하고 RLS 테스트에 '승인 전 학원은 쓰기 불가', '개발자가 아닌 사람은 승인 불가'를 더함. 학생은 코드로 로그인하고 온보딩이 없음. 선생님은 사이드바(넓은 화면 고정, 좁은 화면은 서랍 메뉴), 학생은 하단 탭바. 반 관리·학원 설정은 staff만 접근 | 원장이 개설 신청 → 승인 대기 화면 → 개발자가 승인 → 원장 대시보드 → 선생님이 초대 코드로 합류 → 학생이 개인 코드로 로그인 → 역할별로 다른 레이아웃이 보임. 반려하면 원장은 신청 화면으로 돌아감. 이미 소속이 있는 계정은 다른 학원 코드를 입력해도 막힘 |
| **M3 반·학생 관리** ✅ (이후 변경: 학생 등록은 '학생 관리' 탭에서 원장만, 반의 학생 배정은 검색으로, 반 만들기·삭제는 원장만, 선생님은 담당 반이 위) | 반 카드 목록(이름, 요일별 시간, 인원). 아이콘 없이 값을 클릭해 편집. 반 상세에서는 다음을 함. ① 이름을 여러 줄 붙여 넣어 학생 일괄 추가(계정과 코드 생성, 반 배정) ② 학원의 기존 학생을 반에 추가/제외 ③ 코드를 누르면 복사·재발급 메뉴 ④ 이름+코드 목록 복사 ⑤ 학생 이름을 누르면 날짜별 이력(숙제 상태, 결석, 성취도. 통계는 없음) ⑥ 퇴원/복귀(퇴원 학생은 명단에서 숨기고, 이력에는 '퇴원' 표시로 남김). `/settings`에서는 선생님 초대 코드, 멤버 목록, 선생님 내보내기 | 일괄 추가한 학생이 받은 코드로 로그인됨. 재발급 후 이전 코드로 로그인 실패. 퇴원한 학생은 로그인 실패 |
| **M4 집중 모드** ⭐ ✅ | 대시보드에 오늘 요일 수업(내 담당 반 먼저) + [수업 시작]. 반 목록에서도 [수업 시작](보강 수업용). 전체 화면 모달 제목은 `10/5 · 중등 수학반 수업`이고, 날짜를 누르면 과거 날짜로 바꿔 기록·수정 가능(미래 불가). 화면은 표 형태로, 행은 학생이고 열은 `결석 \| 숙제별 완료/미흡/안함 \| 성취도 상/중/하`. 열 머리글에 숙제 제목과 '나머지 완료' 버튼(아직 비어 있는 칸만 완료로 채움). 결석을 켜면 그 행이 비활성. 같은 버튼을 다시 누르면 해제. 폰에서는 학생별 카드로 쌓음. 그날 마감인 숙제가 없으면 그 자리에서 추가. 하단에서 "다음 숙제"(제목+메모) 등록, 마감일 기본값은 반의 다음 수업일. 반 상세에 숙제 목록을 두고, 제목이나 마감일을 눌러 수정(검사가 미뤄지면 마감일을 바꿈) | 비행기 모드·느린 네트워크에서도 탭 즉시 반영, 연결 복구 후 DB와 일치. '나머지 완료'를 눌러도 이미 누른 칸은 그대로 |
| **M5 캘린더·공지** ✅ | 월간 캘린더(react-native-calendars)에 일정 있는 날 점 표시. 날짜를 고르면 아래에 정규 수업(요일별 시간표) + 일정(시험/휴강/보강/기타) + 숙제 마감 목록. 휴강·보강은 일정으로만 등록하고, 정규 수업 표시는 바뀌지 않음. 일정·공지 작성과 편집은 staff, 학생은 읽기 전용(자기 반 + 학원 전체) | 시나리오 3, 5 통과 |
| **M6 학생 뷰** ✅ | 다가오는 숙제와 최근 숙제에 상태 배지(검사 전/완료/미흡/안함/결석). Streak 카드: "🔥 N회 연속" + 최근 12주 잔디(Emerald 농도) | 시나리오 4, 5 통과 |
| **M7 마감** ✅ | 모든 목록에 Skeleton, 역할별 빈 화면 문구. 폰 폭·태블릿·PC 화면과 다크모드 점검, 테스트 데이터 원복 | lint·typecheck 통과 → **P0 보고 후 승인 대기** |
| **M8 웹 전용 전환** (2026-11-25) | 스토어 출시 계획 삭제. 웹 오류 알림, 모든 경로 index.html 설정(`vercel.json`), 저장 대기 중 새로고침 경고, 폰 전용 코드(NetInfo·AppState) 정리. 로그인 후 화면을 PC·폰 폭 브라우저에서 점검 | lint·typecheck·build 통과. 배포는 주인이 주소를 정한 뒤 |

**M4 낙관적 업데이트 방식**
- `onMutate`에서 `setQueryData`로 화면을 바로 바꾸고, 실패하면 롤백 후 토스트를 띄운다.
- 같은 칸을 연타하면 요청 순서가 꼬일 수 있어서, TanStack v5의 `scope: { id: 칸 키 }`로 같은 칸 요청을 순서대로 실행한다.
- 오프라인이면 TanStack이 기본으로 mutation을 멈췄다가 연결되면 다시 보낸다.
- 온라인 여부는 TanStack이 브라우저의 online/offline 이벤트로 안다. 실패한 저장은 3번 다시 시도한 뒤 되돌리고, 집중 모드 위쪽에 알린다.
- 집중 모드는 모달이 아닌 일반 화면으로 띄운다. 모달로 띄우면 그 안의 다이얼로그가 모달 아래에 그려져 안 보인다.
- 저장 대기 중인 기록이 있으면 새로고침·탭 닫기 전에 브라우저가 확인을 묻는다(`lib/queryClient.ts`).
- 한계: 그래도 떠나기를 누르거나 브라우저가 꺼지면 아직 안 보낸 기록이 사라진다. 문제가 되면 mutation 영속화(persist)를 추가한다.

**Streak 규칙**
- 숙제 마감일 단위로 센다. 학생이 다니는 모든 반을 합쳐서 판단한다.
- 그날 숙제를 모두 완료했으면 +1이고, 하나라도 미흡이나 안함이면 0으로 끊긴다.
- 결석한 수업의 숙제와 아직 검사 전인 숙제는 계산에서 뺀다. 남는 숙제가 없는 날은 건너뛴다.
- 화면에는 "🔥 N회 연속"으로 표시한다. 숙제가 없는 날을 건너뛰므로 "N일"이라고 하면 달력 날짜로 오해할 수 있다.
- 이 로직은 `lib/streak.ts` 순수 함수다. `node --experimental-strip-types lib/streak.ts`로 규칙 점검 10개가 돈다.

**P1을 위해 지금 하는 것**
- role enum에 `parent`를 미리 넣어 둔다.
- 성취도(`grades`)를 별도 테이블로 분리한다. P1에서는 학부모용 select 정책 하나만 추가하면 된다.
- 학부모도 학생과 같은 개인 코드 방식(학생에 연결)으로 받을 예정이라, 초대 코드 테이블은 따로 만들지 않는다.

`guardian_links`, 알림 테이블, 푸시 알림은 P1에서 만든다.

## 5. 결정 사항 (2026-10-05 확정)

| 주제 | 결정 | 택하지 않은 것 (이유) |
|---|---|---|
| Supabase | 호스팅 무료 플랜. 운영 전에 백업과 일시정지 때문에 Pro 플랜을 검토 | 로컬 Docker (Docker·WSL 설치 부담) |
| 학생 로그인 | 선생님이 만든 개인 코드 | 학생이 아이디·비밀번호로 직접 가입 (가입 전 학생이 명단에 없음, 비밀번호 분실, 구현량 많음) |
| 변경 이력 | git 커밋. PRD의 주석 보존 규칙은 적용하지 않음 | 코드 주석으로 남기기 (읽기 어려워짐) |
| 선생님 이메일 | P0에서는 인증·재설정 없음. 운영 전 SMTP 연결 | 지금 SMTP 연결 (도메인 필요), 카카오·구글 로그인 (콘솔 앱 등록 필요) |
| 소속 | P0에서는 계정 하나에 학원 하나 | 학원 전환 메뉴 (아직 필요 없음) |
| 선생님 권한 | 학원의 모든 반을 다룸 | 담당 반만 (대신 수업할 때 막힘) |
| 성취도 | 그날 수업 평가(수업 단위) | 숙제 평가 (숙제 없는 날 기록 불가) |
| 숙제 상태 | 숙제마다 따로 기록하고, 열마다 '나머지 완료' 버튼 | 수업당 상태 하나 |
| 결석 | 이름 옆 토글 하나로, 수업 단위. Streak는 건너뜀 | 출결 기능 전체 (PRD 범위 밖) |
| 숙제와 검사의 연결 | 마감일 수업에서 검사. 미뤄지면 마감일을 변경 | 다음 수업으로 자동 이월 (추적이 복잡) |
| 시간표 | 요일마다 시간 따로 | 시간 하나 (나중에 바꾸기 비쌈) |
| 휴강·보강 | 일정에 메모로 등록 | 날짜별 예외 기능 |
| 숙제 내용 | 제목 + 메모 | 파일 첨부 |
| 지난 기록 | 집중 모드에서 날짜를 눌러 과거 날짜 수정 | 오늘만 |
| 퇴원 | 비활성화(기록 유지, 복귀 가능) | 완전 삭제 (무료 플랜은 백업이 없어 되돌릴 수 없음) |
| 선생님 내보내기 | 학원 소속만 해제 | 퇴사 상태로 보관 |
| 학생 등록 | '학생 관리' 탭(원장·선생님 모두 보임)에서 원장만 한 명씩(이름·나이·학교·과목). 나이는 입력값 그대로 저장(해가 바뀌어도 자동 증가 안 함) | 반 상세에서 이름만 일괄 등록(처음 계획) |
| 반 만들기·삭제 | 원장만 (DB 규칙). 이름·시간표·담당 수정은 선생님도 | 선생님도 가능(처음 계획) |
| 학원 개설 | 신청(연락처·주소) → 개발자가 앱 안의 개발자 대시보드에서 승인. 반려는 삭제 후 개발자가 직접 연락 | 누구나 바로 개설(처음 계획), 원장 초대 코드 |
| 플랫폼 (2026-11-25 변경) | 모든 역할이 쓰는 웹 서비스 하나. 코드는 Expo(React Native) 그대로, 웹 출력만 배포 | 스토어 출시 앱(10-05 결정, 11-25 주인 결정으로 취소), 웹을 앱으로 감싸기(Capacitor) |
| 기기 확인 | PC·폰 브라우저로 확인 | 스토어 등록 |

## 6. 시작 전 사용자 준비물

- supabase.com 가입
- 새 프로젝트 생성 (리전: Northeast Asia (Seoul))
- Project URL, anon(publishable) 키, DB 비밀번호
- `npx supabase login` 한 번 (브라우저 인증)
- ~~Authentication 설정에서 이메일 인증 끄기~~ (M1에서 완료)
- 배포 때: Vercel 계정, GitHub 저장소 연결, 환경 변수 `EXPO_PUBLIC_SUPABASE_URL`·`EXPO_PUBLIC_SUPABASE_ANON_KEY` 등록, 배포 주소(https) 결정
