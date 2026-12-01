import { router } from 'expo-router';
import { Trophy } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import type { TabHeaderAction } from '@/components/common/TabHeader';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/theme/ThemeProvider';
import type { HeaderIconItem } from './useScreenHeader';

function openLeaderboard() {
  router.push('/leaderboard');
}

export function useLeaderboardControl(): { native: HeaderIconItem; fallback: TabHeaderAction } {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const action = { accessibilityLabel: t('challenge.leaderboard'), onPress: openLeaderboard };

  return {
    native: {
      ...action,
      identifier: 'leaderboard',
      sfSymbol: 'trophy',
      onPress: () => {
        void Haptics.selectionAsync();
        openLeaderboard();
      },
    },
    fallback: { ...action, icon: <Trophy size={21} color={colors.blue} /> },
  };
}
