import { createMMKV } from 'react-native-mmkv';

// Keep the existing MMKV namespace so drafts and unsent turns survive app updates.
export const conversationStorage = createMMKV({ id: 'conversation-preferences' });
let activeUserId: number | null = null;
export function setConversationUser(userId: number | null) {
  activeUserId = userId;
}
export function conversationKey(key: string) { return `${activeUserId}:${key}`; }

export function removeAccountConversationData(userId: number) {
  for (const key of conversationStorage.getAllKeys()) {
    if (key.startsWith(`${userId}:`)) conversationStorage.remove(key);
  }
}

export function caseHintsKey(conversationId: number) {
  return conversationKey(`case-hints:${conversationId}`);
}

export function caseStartOptionKey(conversationId: number) {
  return conversationKey(`case-start-option:${conversationId}`);
}
