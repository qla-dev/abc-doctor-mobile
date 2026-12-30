import { View } from 'react-native';
import { CircleCheck } from 'lucide-react-native';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/theme/ThemeProvider';

export function ReviewBadge() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  return (
    <View accessible accessibilityLabel={t('sim.reviewed')} style={{
      width: 24, height: 24, borderRadius: 12, backgroundColor: colors.green + '20',
      alignItems: 'center', justifyContent: 'center',
    }}>
      <CircleCheck size={16} color={colors.green} />
    </View>
  );
}
