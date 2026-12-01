import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import { Check } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';

export type Choice<T extends string> = {
  value: T;
  label: string;
  hint?: string;
  icon: (props: { size: number; color: string }) => React.ReactNode;
  tone?: 'blue' | 'indigo' | 'green' | 'orange' | 'red' | 'cyan';
};

const CARD_GAP = 10;

/**
 * A row of choice cards that scrolls sideways.
 *
 * The setups used segmented controls, which are fine for two or three words and wrong for a
 * choice you want someone to look at: every option read the same, and nothing about "Ispitni
 * režim" versus "Slabe tačke" was visible until you had read both. Each option gets an icon, a
 * colour and room for a line of explanation instead.
 */
export function ChoiceCards<T extends string>({ options, value, getChecked, onChange, inBottomSheet = false, horizontalPadding, singleLineLabels = false }: {
  options: Choice<T>[];
  onChange: (value: T) => void;
  inBottomSheet?: boolean;
  horizontalPadding?: number;
  singleLineLabels?: boolean;
} & ({ value: T; getChecked?: never } | { value?: never; getChecked: (value: T) => boolean })) {
  const { colors } = useTheme();
  const HorizontalScrollView = inBottomSheet ? GestureScrollView : ScrollView;
  const cardWidth = singleLineLabels ? 160 : 132;
  const webSnap = inBottomSheet && Platform.OS === 'web';
  const nativeSnap = inBottomSheet && !webSnap;
  const webSnapInset: ViewStyle & { scrollPaddingLeft: number } = { scrollPaddingLeft: horizontalPadding ?? 0 };

  const styles = StyleSheet.create({
    scroller: { flexGrow: 0 },
    row: { gap: CARD_GAP, paddingVertical: 2, paddingLeft: horizontalPadding ?? 0, paddingRight: horizontalPadding ?? 4 },
    card: {
      width: cardWidth, minHeight: 112, borderRadius: 18, padding: 12,
      backgroundColor: colors.card, gap: 7, justifyContent: 'flex-start',
      // The ring is kept in the layout and only coloured in when the card is chosen: a border
      // that appears on selection would nudge everything beside it by a point.
      borderWidth: 1, borderColor: 'transparent',
    },
    iconWrap: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    label: { color: colors.text, fontSize: 13.5, fontWeight: '700' },
    hint: { color: colors.muted, fontSize: 11.5, lineHeight: 15 },
    // The selected card says so twice — a tinted border and a tick — because on a dark screen a
    // border alone is easy to miss at a glance.
    tick: { position: 'absolute', top: 10, right: 10 },
  });

  const cards = options.map(option => {
    const tint = colors[option.tone ?? 'blue'];
    const selected = getChecked ? getChecked(option.value) : option.value === value;

    return (
      <Pressable
        key={option.value}
        onPress={() => {
          void Haptics.selectionAsync();
          onChange(option.value);
        }}
        accessibilityRole={getChecked ? 'checkbox' : 'radio'}
        accessibilityState={{ checked: selected }}
        accessibilityLabel={option.label}
        accessibilityHint={option.hint}
        style={({ pressed }) => [
          styles.card,
          selected && { borderColor: tint, backgroundColor: tint + '1A' },
          { opacity: pressed ? 0.75 : 1 },
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: tint + '22' }]}>
          {option.icon({ size: 19, color: tint })}
        </View>
        <Text style={styles.label} numberOfLines={singleLineLabels ? 1 : 2} adjustsFontSizeToFit={singleLineLabels}>{option.label}</Text>
        {option.hint ? <Text style={styles.hint} numberOfLines={2}>{option.hint}</Text> : null}
        {selected ? <Check size={15} color={tint} style={styles.tick} /> : null}
      </Pressable>
    );
  });

  return (
    <HorizontalScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.scroller, webSnap && webSnapInset]}
      contentContainerStyle={styles.row}
      decelerationRate={nativeSnap ? 'fast' : undefined}
      snapToInterval={nativeSnap ? cardWidth + CARD_GAP : undefined}
      pagingEnabled={webSnap || undefined}
    >
      {cards}
    </HorizontalScrollView>
  );
}
