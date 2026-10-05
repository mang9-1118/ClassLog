# ClassLog P0 구현 계획

> 기준 문서: `prd.md`. P0만 구현하고 사용자 승인 후 P1을 진행한다. 스키마는 P1(학부모·알림)을 붙일 수 있게 설계한다.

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
- **생성**: 선생님이 반 상세에서 이름을 한 줄에 하나씩 붙여 넣으면 Edge Function `student-accounts`가 한 번에 처리한다.
  - auth 사용자 생성 (관리자 권한인 service_role이 필요해서 브라우저에서는 할 수 없음)
  - `academy_members`(student) 추가, 반 배정, `student_codes` 저장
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

## 3. 프론트 구조

```
src/
  lib/        supabase.ts, database.types.ts(supabase gen), date.ts(todayKST), streak.ts(+test)
  stores/     session.ts      ← Zustand: 세션, 현재 학원/역할, 테마
  features/
    auth/       LoginPage(학생 코드 / 선생님 이메일), OnboardingPage(원장·선생님), queries.ts
    classes/    ClassesPage, ClassDetailPage, StudentHistory, queries.ts
    focus/      FocusModeDialog, queries.ts   ← 낙관적 업데이트
    dashboard/  TeacherDashboard, StudentDashboard, StreakCard
    calendar/   CalendarPage, EventDialog, queries.ts
    notices/    NoticesPage, NoticeDialog, queries.ts
    settings/   SettingsPage (선생님 초대 코드, 멤버 관리, 원장 전용)
  components/ ui/(shadcn), layout/(TeacherLayout, StudentLayout), EmptyState
supabase/
  migrations/0001_init.sql
  functions/student-accounts/index.ts
  tests/rls.test.sql, tests/student-accounts.test.mjs
```

- 각 기능 폴더의 `queries.ts`(TanStack Query 훅 + Supabase 호출)에 로직을 두고, 컴포넌트는 화면만 담당한다. PRD의 "UI와 로직 분리"는 이걸로 충족하고, service/repository 같은 추가 계층은 만들지 않는다.
- `any`는 typescript-eslint 기본 규칙으로 막고, DB 타입은 `supabase gen types`로 생성한다.
- 오늘 날짜는 `todayKST()`로 구한다. `toISOString()`은 UTC 기준이라 오전 9시 전에는 어제 날짜가 나온다.
- 다크모드는 기기 설정을 따르고, 직접 바꿀 수 있는 토글도 둔다.
- `/settings` 라우트는 PRD에 없지만, 선생님 초대 코드를 관리할 화면이 필요해서 추가한다.

## 4. 마일스톤

| # | 내용 | 완료 기준 |
|---|---|---|
| **M0 세팅** ✅ | Vite react-ts, Tailwind v4, shadcn, react-router, TanStack Query, Zustand, supabase-js 설치. Supabase CLI는 설치하지 않고 `npx supabase`로 실행하며, `init`과 `link`로 호스팅 프로젝트에 연결. `.env.local`에는 Project URL과 anon(publishable) 키만 넣고, service_role 키는 프론트에 두지 않음. `lang="ko"`, Pretendard 폰트 적용. PRD 색상을 shadcn CSS 변수로 지정하되, Emerald는 shadcn `--accent`(hover용 색)와 겹치므로 `--streak` 토큰으로 따로 둠. 다크모드 토글, `git init` | 빈 앱이 라이트/다크로 뜨고 Supabase 프로젝트 접속 성공, lint/build 통과 |
| **M1 DB + RLS** ✅ | `20261005000000_init.sql`(enum → 테이블 → 헬퍼 → 정책 → RPC)을 `npx supabase db push`로 적용. Edge Function `student-accounts`(생성·재발급·퇴원·복귀)는 `npx supabase functions deploy --use-api`로 배포(Docker 불필요). 타입 생성. RLS 테스트는 `npx supabase db query --linked -f supabase/tests/rls.test.sql`로 실행(`supabase test db`는 원격 대상이어도 Docker가 필요해서 이 방식). 파일 전체가 `begin … rollback`이라 데이터가 남지 않음. Edge Function 테스트는 `node --env-file=.env.local supabase/tests/student-accounts.test.mjs`(만든 계정은 끝나면 삭제) | RLS 테스트 통과: ① A·B 학원 간 select/insert 차단 ② 학생의 grades·student_codes 조회 결과 0행 ③ 학생의 역할 자가 변경 불가 ④ 다른 학원 class_id를 넣으면 FK 에러 ⑤ 다른 학원 staff가 Edge Function을 호출하면 거부 ⑥ 퇴원한 학생은 학원 데이터 조회 불가 |
| **M2 인증/레이아웃** ✅ | 원장·선생님은 이메일로 가입·로그인하고, 소속이 없으면 `/onboarding`(학원 만들기 또는 선생님 초대 코드 입력). 학생은 코드로 로그인하고 온보딩이 없음. 선생님은 사이드바(모바일에선 Sheet 햄버거 메뉴), 학생은 하단 탭바. `/classes`, `/settings`는 staff만 접근 | 원장이 학원 생성 → 선생님이 초대 코드로 합류 → 학생이 개인 코드로 로그인 → 역할별로 다른 레이아웃이 보임. 이미 소속이 있는 계정은 다른 학원 코드를 입력해도 막힘 |
| **M3 반·학생 관리** | 반 카드 목록(이름, 요일별 시간, 인원). 아이콘 없이 값을 클릭해 편집. 반 상세에서는 다음을 함. ① 이름을 여러 줄 붙여 넣어 학생 일괄 추가(계정과 코드 생성, 반 배정) ② 학원의 기존 학생을 반에 추가/제외 ③ 코드를 누르면 복사·재발급 메뉴 ④ 이름+코드 목록 복사 ⑤ 학생 이름을 누르면 날짜별 이력(숙제 상태, 결석, 성취도. 통계는 없음) ⑥ 퇴원/복귀(퇴원 학생은 명단에서 숨기고, 이력에는 '퇴원' 표시로 남김). `/settings`에서는 선생님 초대 코드, 멤버 목록, 선생님 내보내기 | 일괄 추가한 학생이 받은 코드로 로그인됨. 재발급 후 이전 코드로 로그인 실패. 퇴원한 학생은 로그인 실패 |
| **M4 집중 모드** ⭐ | 대시보드에 오늘 요일 수업(내 담당 반 먼저) + [수업 시작]. 반 목록에서도 [수업 시작](보강 수업용). 다이얼로그 제목은 `10/5 · 중등 수학반 수업`이고, 날짜를 누르면 과거 날짜로 바꿔 기록·수정 가능(미래 불가). 화면은 표 형태로, 행은 학생이고 열은 `결석 \| 숙제별 완료/미흡/안함 \| 성취도 상/중/하`. 열 머리글에 숙제 제목과 '나머지 완료' 버튼(아직 비어 있는 칸만 완료로 채움). 결석을 켜면 그 행이 비활성. 같은 버튼을 다시 누르면 해제. 폰에서는 학생별 카드로 쌓음. 그날 마감인 숙제가 없으면 그 자리에서 추가. 하단에서 "다음 숙제"(제목+메모) 등록, 마감일 기본값은 반의 다음 수업일. 반 상세에 숙제 목록을 두고, 제목이나 마감일을 눌러 수정(검사가 미뤄지면 마감일을 바꿈) | DevTools Slow 3G/오프라인에서도 탭 즉시 반영, 연결 복구 후 DB와 일치. '나머지 완료'를 눌러도 이미 누른 칸은 그대로 |
| **M5 캘린더·공지** | shadcn Calendar에 일정 있는 날 점 표시. 날짜를 고르면 아래에 정규 수업(요일별 시간표) + 일정(시험/휴강/보강/기타) + 숙제 마감 목록. 휴강·보강은 일정으로만 등록하고, 정규 수업 표시는 바뀌지 않음. 일정·공지 작성과 편집은 staff, 학생은 읽기 전용(자기 반 + 학원 전체) | 시나리오 3, 5 통과 |
| **M6 학생 뷰** | 다가오는 숙제와 최근 숙제에 상태 배지(검사 전/완료/미흡/안함/결석). Streak 카드: "🔥 N회 연속" + 최근 12주 잔디(Emerald 농도) | 시나리오 4, 5 통과 |
| **M7 마감** | 모든 목록에 Skeleton, 역할별 빈 화면 문구. 375/768/1280px 반응형과 다크모드 점검. 같은 와이파이에서 태블릿·폰으로 개발 서버(`npm run dev -- --host`)에 접속해 시나리오 1~5 실행(localStorage 값도 확인), 테스트 데이터 원복 | lint/build 통과 → **P0 보고 후 승인 대기**. 배포는 그 뒤에 함 |

**M4 낙관적 업데이트 방식**
- `onMutate`에서 `setQueryData`로 화면을 바로 바꾸고, 실패하면 롤백 후 토스트를 띄운다.
- 같은 칸을 연타하면 요청 순서가 꼬일 수 있어서, TanStack v5의 `scope: { id: 칸 키 }`로 같은 칸 요청을 순서대로 실행한다.
- 오프라인이면 TanStack이 기본으로 mutation을 멈췄다가 연결되면 다시 보낸다.
- 한계: 오프라인 상태에서 탭을 닫으면 아직 안 보낸 기록이 사라진다. 문제가 되면 mutation 영속화(persist)를 추가한다.

**Streak 규칙**
- 숙제 마감일 단위로 센다. 학생이 다니는 모든 반을 합쳐서 판단한다.
- 그날 숙제를 모두 완료했으면 +1이고, 하나라도 미흡이나 안함이면 0으로 끊긴다.
- 결석한 수업의 숙제와 아직 검사 전인 숙제는 계산에서 뺀다. 남는 숙제가 없는 날은 건너뛴다.
- 화면에는 "🔥 N회 연속"으로 표시한다. 숙제가 없는 날을 건너뛰므로 "N일"이라고 하면 달력 날짜로 오해할 수 있다.
- 이 로직은 `streak.ts` 순수 함수로 만들고 테스트를 하나 둔다.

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
| 기기 확인 | 같은 와이파이에서 개발 서버로 확인, 배포는 P0 이후 | 지금 Vercel 연결 |

## 6. 시작 전 사용자 준비물

- supabase.com 가입
- 새 프로젝트 생성 (리전: Northeast Asia (Seoul))
- Project URL, anon(publishable) 키, DB 비밀번호
- `npx supabase login` 한 번 (브라우저 인증)
- Authentication 설정에서 이메일 인증(Confirm email) 끄기 (M0에서 안내)
