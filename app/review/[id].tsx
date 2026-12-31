import { useLocalSearchParams } from 'expo-router';
import { PracticeEncounter } from '@/components/mark/PracticeEncounter';

export default function ReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PracticeEncounter key={id} id={Number(id)} review />;
}
