import NetInfo from '@react-native-community/netinfo'
import { onlineManager, QueryClient } from '@tanstack/react-query'
import { Platform } from 'react-native'

// 폰은 브라우저와 달리 온라인 여부를 TanStack이 모르므로 NetInfo로 알려 준다.
// 오프라인이면 기록(mutation)을 멈춰 두었다가 연결되면 이어서 보낸다 (교실 와이파이 불안정 대비)
if (Platform.OS !== 'web') {
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => setOnline(state.isConnected !== false && state.isInternetReachable !== false)),
  )
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000 },
    mutations: { retry: 3 }, // 순간적인 실패는 잠깐 뒤 다시 시도
  },
})
