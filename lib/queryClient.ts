import { QueryClient } from '@tanstack/react-query'

// 온라인 여부는 TanStack이 브라우저의 online/offline 이벤트로 안다.
// 오프라인이면 기록(mutation)을 멈춰 두었다가 연결되면 이어서 보낸다 (교실 와이파이 불안정 대비)
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000 },
    mutations: { retry: 3 }, // 순간적인 실패는 잠깐 뒤 다시 시도
  },
})

// 아직 저장하지 못한 기록이 있으면 새로고침·탭 닫기 전에 브라우저가 확인을 묻는다.
// ponytail: 확인을 누르거나 브라우저가 꺼지면 대기 기록은 사라진다. 꼭 살려야 하면 mutation 영속화(persist)를 붙인다
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', (e) => {
    if (queryClient.isMutating() > 0) e.preventDefault()
  })
}
