import { useContext, type ComponentProps, type ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Stack, type NativeStackHeaderItem } from 'expo-router';
import { HeaderHeightContext } from 'expo-router/build/react-navigation/elements/Header/HeaderHeightContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HeaderCircleButton } from '@/components/common/HeaderCircleButton';
import { createNativeHeaderIconButtonItem } from '@/lib/nativeHeaderItems';
import { useNativeIOSHeadersActive } from '@/lib/nativeTabBarPreference';
import { useTheme } from '@/theme/ThemeProvider';

type HeaderAction = {
  identifier: string;
  accessibilityLabel: string;
  sfSymbol: string;
  icon: ReactNode;
  onPress: () => void;
};

export function StackScreenHeader({ title, left, right }: { title: string; left: HeaderAction; right?: HeaderAction }) {
  const glass = useNativeIOSHeadersActive();
  const { colors } = useTheme();
  const nativeItems = (action: HeaderAction): NativeStackHeaderItem[] => [createNativeHeaderIconButtonItem({
    identifier: action.identifier,
    accessibilityLabel: action.accessibilityLabel,
    sfSymbol: action.sfSymbol,
    onPress: action.onPress,
    tintColor: colors.blue,
  })];
  const plainItem = (action: HeaderAction) => (
    <HeaderCircleButton accessibilityLabel={action.accessibilityLabel} onPress={action.onPress}>
      {action.icon}
    </HeaderCircleButton>
  );

  return <Stack.Screen options={{
    title,
    headerBackVisible: false,
    headerLargeTitleEnabled: false,
    unstable_headerLeftItems: glass ? () => nativeItems(left) : undefined,
    unstable_headerRightItems: glass && right ? () => nativeItems(right) : undefined,
    headerLeft: glass ? undefined : () => plainItem(left),
    headerRight: !glass && right ? () => plainItem(right) : undefined,
  }} />;
}

export function StackHeaderScrollView({ contentContainerStyle, contentInset, scrollIndicatorInsets, ...props }: ComponentProps<typeof ScrollView>) {
  const glass = useNativeIOSHeadersActive();
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const { bottom } = useSafeAreaInsets();
  const paddingTop = StyleSheet.flatten(contentContainerStyle)?.paddingTop;
  // Use the measured height once, even when UIKit changes its scroll-edge appearance.
  return (
    <ScrollView
      {...props}
      contentInsetAdjustmentBehavior={glass ? 'never' : 'automatic'}
      automaticallyAdjustsScrollIndicatorInsets={!glass}
      contentContainerStyle={[
        contentContainerStyle,
        glass && { paddingTop: headerHeight + (typeof paddingTop === 'number' ? paddingTop : 0) },
      ]}
      contentInset={glass ? { ...contentInset, bottom: contentInset?.bottom ?? bottom } : contentInset}
      scrollIndicatorInsets={glass ? { ...scrollIndicatorInsets, top: headerHeight, bottom } : scrollIndicatorInsets}
    />
  );
}
