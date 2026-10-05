import { useLocalSearchParams } from 'expo-router'
import { StudentDetail } from '@/features/students/StudentDetail'

export default function Screen() {
  return <StudentDetail id={useLocalSearchParams<{ id: string }>().id} />
}
