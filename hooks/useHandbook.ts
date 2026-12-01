import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api';
import type { Topic } from '@/types';

export type HandbookField = { id: string; name: string; icon?: string | null };

const handbookQuery = queryOptions({
  queryKey: ['handbook'],
  queryFn: ({ signal }) => apiRequest<{ fields: HandbookField[]; topics: Topic[]; latestTopicIds?: string[] }>('/handbook', { signal }),
  staleTime: 30_000,
});

export function useHandbook() {
  const client = useQueryClient();
  useFocusEffect(useCallback(() => { void client.prefetchQuery(handbookQuery); }, [client]));
  return useQuery(handbookQuery);
}
