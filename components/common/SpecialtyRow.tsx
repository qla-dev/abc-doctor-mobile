import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { Search } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import type { HandbookField } from '@/hooks/useHandbook';
import { HandbookFieldIcon } from './HandbookFieldIcon';

const TONES = ['red', 'cyan', 'blue', 'indigo', 'green', 'orange'] as const;

/**
 * A field that looks like search but is a button: the screen that owns the real search is
 * elsewhere, and two live search boxes over the same data would be two states to keep in step.
 */
export function SpecialtySearchField({ placeholder, onPress }: {
  placeholder: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();

  const styles = StyleSheet.create({
    search: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      backgroundColor: colors.card, borderRadius: 16,
      paddingHorizontal: 14, minHeight: 50,
    },
    label: { color: colors.muted, fontSize: 15 },
  });

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={placeholder}
      style={({ pressed }) => [styles.search, { opacity: pressed ? 0.75 : 1 }]}
    >
      <Search size={18} color={colors.muted} />
      <Text style={styles.label}>{placeholder}</Text>
    </Pressable>
  );
}

/** The branches, as a row of cards that scrolls sideways. */
export function SpecialtyCards({ fields, gutter, onSelect }: { fields: HandbookField[]; gutter: number; onSelect: (fieldId: string) => void }) {
  const { colors } = useTheme();

  const styles = StyleSheet.create({
    scroller: { marginHorizontal: -gutter },
    row: { gap: 12, paddingVertical: 2, paddingHorizontal: gutter },
    card: {
      width: 104, minHeight: 96, borderRadius: 18,
      backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center',
      gap: 9, paddingHorizontal: 8, paddingVertical: 12,
    },
    label: { color: colors.text, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  });

  return (
    // Horizontal rather than wrapped: the row is a shortcut, not the whole catalogue, and a
    // cut-off card at the edge is what tells people it scrolls.
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroller} contentContainerStyle={styles.row}>
      {fields.map((field, index) => {
        const tone = TONES[index % TONES.length];
        return (
          <Pressable
            key={field.id}
            onPress={() => onSelect(field.id)}
            accessibilityRole="button"
            accessibilityLabel={field.name}
            style={({ pressed }) => [styles.card, { opacity: pressed ? 0.75 : 1 }]}
          >
            <HandbookFieldIcon icon={field.icon} size={26} color={colors[tone]} />
            <Text style={styles.label} numberOfLines={2}>{field.name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
