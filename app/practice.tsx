import { useLocalSearchParams } from 'expo-router';
import { BottomScrollEdgeProvider } from '@/components/common/BottomScrollEdge';
import { PracticeSetup } from '@/components/mark/PracticeSetup';
import { PracticeWorkflowList } from '@/components/mark/PracticeWorkflowList';
import { PracticeEncounter } from '@/components/mark/PracticeEncounter';

export default function PracticeScreen() {
  const { conversationId, workflowId, setup } = useLocalSearchParams<{ conversationId?: string; workflowId?: string; setup?: string }>();
  const id = Number(conversationId);
  if (id) return <PracticeEncounter key={id} id={id} />;
  if (workflowId || setup === '1') return <PracticeSetup key={workflowId ?? 'all'} workflowId={Number(workflowId) || undefined} />;

  return (
    <BottomScrollEdgeProvider>
      <PracticeWorkflowList />
    </BottomScrollEdgeProvider>
  );
}
