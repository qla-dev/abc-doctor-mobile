import { useAuth } from '@/context/AuthContext';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { ChartNoAxesCombined, ChevronRight, Crown, Mail, MessageCircle, Mic, Moon, Smartphone, Sun, UserRound, X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { useLanguage } from '@/context/LanguageContext';
import { createGlobalStyles } from '@/theme/styles';
import { List } from '@/components/common/List';
import { OptionRow, SettingsRow } from '@/components/common/Rows';
import { SectionHeader } from '@/components/common/SectionHeader';
import { HeaderCircleButton } from '@/components/common/HeaderCircleButton';
import { AppButton } from '@/components/common/AppButton';
import { AppCard } from '@/components/common/AppCard';
import { LearningProgress } from '@/components/common/LearningProgress';
import { resetAll } from '@/services/storage';
import { Auth, type AccountInfo, type SignInMethod } from '@/services/auth';
import { SignInMethodRow } from '@/components/auth/SignInMethodRow';
import { AccountPrivacy } from '@/components/auth/AccountPrivacy';
import type { ThemeMode } from '@/theme/colors';
import { usePurchaseState, useInvalidatePurchaseState } from '@/hooks/usePurchases';
import { apiRequest } from '@/lib/api';
import { useAppPreferencesStore } from '@/stores/appPreferencesStore';
import { canUseLiquidGlass } from '@/lib/liquidGlass';
import { createNativeHeaderIconButtonItem } from '@/lib/nativeHeaderItems';
import { useNativeIOSHeadersActive } from '@/lib/nativeTabBarPreference';

function EditNameSheet({ currentName, onSaved, onCancel }: { currentName: string; onSaved: (name: string) => void; onCancel: () => void }) {
  const { colors } = useTheme();
  const [name, setName] = useState(currentName);
  const [saving, setSaving] = useState(false);
  const trimmed = name.trim();
  const valid = trimmed.length > 0 && trimmed !== currentName;

  const save = async () => {
    if (!valid || saving) return;
    setSaving(true);
    try {
      await Auth.updateProfile({ name: trimmed });
      onSaved(trimmed);
    } catch (e: any) {
      Alert.alert('Greška', e?.message ?? 'Pokušajte ponovo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ padding: 16, gap: 12 }}>
      <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>Ime</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Unesite ime"
        placeholderTextColor={colors.muted}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => void save()}
        style={{
          color: colors.text, fontSize: 16, backgroundColor: colors.input,
          borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
        }}
      />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <AppButton label="Odustani" tone="secondary" onPress={onCancel} full />
        </View>
        <View style={{ flex: 1 }}>
          <AppButton
            label={saving ? 'Sprema se…' : 'Spremi'}
            onPress={() => void save()}
            disabled={!valid || saving}
            full
          />
        </View>
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const { streakDay, streakSelection } = useLocalSearchParams<{ streakDay?: string; streakSelection?: string }>();
  const { user, signOut } = useAuth();
  const { colors, mode, setMode } = useTheme();
  const { t, language, setLanguage, languages } = useLanguage();
  const router = useRouter();
  const nativeHeader = useNativeIOSHeadersActive();
  const progressTitle = t('progress.title');
  const closeLabel = t('common.close');
  const closeProfile = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  const openProgress = () => {
    void Haptics.selectionAsync();
    router.navigate('/progress');
  };
  const { data: purchaseState } = usePurchaseState();
  const invalidatePurchases = useInvalidatePurchaseState();
  const glassEnabled = useAppPreferencesStore(s => s.liquidGlassTabBarEnabled);
  const setGlassEnabled = useAppPreferencesStore(s => s.setLiquidGlassTabBarEnabled);
  const glassAvailable = canUseLiquidGlass();
  const [recharging, setRecharging] = useState(false);
  const g = createGlobalStyles(colors);
  const [studyRevision, refreshStudy] = useState(0);
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [editingName, setEditingName] = useState(false);

  const loadAccount = useCallback(async () => {
    try {
      const data = await Auth.me();
      setAccount(data);
    } catch {}
  }, []);

  useEffect(() => { void loadAccount(); }, [loadAccount]);

  const themeOptions: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: 'system', label: t('settings.system'), icon: Smartphone },
    { value: 'light', label: t('settings.light'), icon: Sun },
    { value: 'dark', label: t('settings.dark'), icon: Moon },
  ];

  const styles = StyleSheet.create({
    glassRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    glassControl: { alignSelf: 'stretch', justifyContent: 'center', minHeight: 44 },
  });

  const confirmReset = () => {
    Alert.alert(
      t('settings.reset'),
      t('settings.resetBody'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('settings.reset'),
          style: 'destructive',
          onPress: () => { resetAll(); refreshStudy(value => value + 1); },
        },
      ]
    );
  };

  const methods: SignInMethod[] = account?.sign_in_methods ?? [];

  return (
    <ScrollView
      key={streakSelection}
      contentInsetAdjustmentBehavior="automatic"
      style={g.screen} contentContainerStyle={g.scrollContent} showsVerticalScrollIndicator={false}>
      <Stack.Screen options={{
        title: t('common.profile'),
        headerBackVisible: false,
        unstable_headerLeftItems: nativeHeader ? () => [createNativeHeaderIconButtonItem({
          sfSymbol: 'xmark',
          accessibilityLabel: closeLabel,
          identifier: 'profile-close',
          tintColor: colors.blue,
          onPress: closeProfile,
        })] : undefined,
        headerLeft: nativeHeader ? undefined : () => (
          <HeaderCircleButton accessibilityLabel={closeLabel} onPress={closeProfile}>
            <X size={22} color={colors.blue} />
          </HeaderCircleButton>
        ),
        unstable_headerRightItems: nativeHeader ? () => [createNativeHeaderIconButtonItem({
          sfSymbol: 'chart.line.uptrend.xyaxis',
          accessibilityLabel: progressTitle,
          identifier: 'progress',
          tintColor: colors.blue,
          onPress: openProgress,
        })] : undefined,
        headerRight: nativeHeader ? undefined : () => (
          <HeaderCircleButton accessibilityLabel={progressTitle} onPress={openProgress}>
            <ChartNoAxesCombined size={22} color={colors.blue} />
          </HeaderCircleButton>
        ),
      }} />
      <LearningProgress key={studyRevision} streakDay={streakDay} />

      {/* ── Korisničko ime ─────────────────────────────────── */}
      <SectionHeader title="Korisničko ime" />
      {editingName && account ? (
        <AppCard>
          <EditNameSheet
            currentName={account.name}
            onSaved={(newName) => {
              setAccount(prev => prev ? { ...prev, name: newName } : prev);
              setEditingName(false);
              void loadAccount();
            }}
            onCancel={() => setEditingName(false)}
          />
        </AppCard>
      ) : (
        <List>
          <SettingsRow
            label="Ime"
            description={account?.name || user?.name || 'Nije postavljeno'}
            leading={<UserRound size={18} color={colors.muted} />}
            badge={{ label: t('settings.edit') }}
            onPress={() => setEditingName(true)}
          />
          <SettingsRow label="Email" description={account?.email || user?.email || 'Nije postavljeno'} leading={<Mail size={18} color={colors.muted} />} last />
        </List>
      )}

      {/* ── Načini prijave ─────────────────────────────────── */}
      <SectionHeader title="Načini prijave" />
      <List>
        {Platform.OS === 'ios' && (
          <SignInMethodRow provider="apple" methods={methods} onUpdated={() => void loadAccount()} />
        )}
        <SignInMethodRow provider="google" methods={methods} onUpdated={() => void loadAccount()} last />
      </List>

      {/* ── Kupovina ────────────────────────────────────── */}
      <SectionHeader title="Kupovina" />
      {purchaseState && (
        <AppCard>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' }}>
            <View style={{ alignItems: 'center', gap: 2 }}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: colors.blue }}>{purchaseState.messages}</Text>
              <Text style={{ fontSize: 11, fontWeight: '600', color: colors.muted }}>poruka</Text>
            </View>
            <View style={{ width: StyleSheet.hairlineWidth, height: 30, backgroundColor: colors.separator }} />
            <View style={{ alignItems: 'center', gap: 2 }}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: colors.green }}>{purchaseState.voice_minutes}</Text>
              <Text style={{ fontSize: 11, fontWeight: '600', color: colors.muted }}>minuta</Text>
            </View>
            <View style={{ width: StyleSheet.hairlineWidth, height: 30, backgroundColor: colors.separator }} />
            <View style={{ alignItems: 'center', gap: 2 }}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: colors.orange }}>
                {purchaseState.subscription_tier === 'pro' ? 'Pro' : purchaseState.subscription_tier === 'basic' ? 'Basic' : '—'}
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '600', color: colors.muted }}>plan</Text>
            </View>
          </View>
        </AppCard>
      )}
      <AppCard onPress={async () => {
        if (recharging) return;
        setRecharging(true);
        try {
          await apiRequest('/purchases/recharge', { method: 'POST' });
          invalidatePurchases();
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch (e) {
          Alert.alert('Greška', e instanceof Error ? e.message : 'Recharge failed.');
        } finally {
          setRecharging(false);
        }
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: colors.red + '18', alignItems: 'center', justifyContent: 'center' }}>
            {recharging ? <ActivityIndicator size="small" color={colors.red} /> : <Text style={{ fontSize: 18 }}>+</Text>}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.red, fontSize: 15, fontWeight: '700' }}>Quick Admin Recharge</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>+100 poruka, +100 minuta</Text>
          </View>
        </View>
      </AppCard>
      <AppCard onPress={() => router.push('/store/messages')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: colors.blue + '18', alignItems: 'center', justifyContent: 'center' }}>
            <MessageCircle size={18} color={colors.blue} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }}>Poruke</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>od $2.99</Text>
          </View>
          <ChevronRight size={16} color={colors.muted} />
        </View>
      </AppCard>
      <AppCard onPress={() => router.push('/store/voice')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: colors.green + '18', alignItems: 'center', justifyContent: 'center' }}>
            <Mic size={18} color={colors.green} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }}>Glasovne minute</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>od $5.99</Text>
          </View>
          <ChevronRight size={16} color={colors.muted} />
        </View>
      </AppCard>
      <AppCard onPress={() => router.push('/store/subscription')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: colors.orange + '18', alignItems: 'center', justifyContent: 'center' }}>
            <Crown size={18} color={colors.orange} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }}>Pretplata</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>od $9.99/mj</Text>
          </View>
          <ChevronRight size={16} color={colors.muted} />
        </View>
      </AppCard>

      <SectionHeader title={t('common.theme')} />
      <AppCard>
        <View style={styles.glassRow}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>{t('settings.liquidGlass')}</Text>
            <Text style={{ color: colors.muted, fontSize: 12.5, lineHeight: 18, marginTop: 3 }}>
              {t(glassAvailable ? 'settings.liquidGlassDescription' : 'settings.liquidGlassUnavailable')}
            </Text>
          </View>
          <View style={styles.glassControl}>
            <Switch
              accessibilityLabel={t('settings.liquidGlass')}
              value={glassAvailable && glassEnabled}
              disabled={!glassAvailable}
              trackColor={{ true: colors.blue, false: colors.input }}
              onValueChange={enabled => { void Haptics.selectionAsync(); setGlassEnabled(enabled); }}
            />
          </View>
        </View>
      </AppCard>
      <List>
        {themeOptions.map((option, index) => {
          const Icon = option.icon;
          return (
            <OptionRow
              key={option.value}
              label={option.label}
              leading={<Icon size={18} color={colors.muted} />}
              selected={mode === option.value}
              onSelect={() => setMode(option.value)}
              last={index === themeOptions.length - 1}
            />
          );
        })}
      </List>

      <SectionHeader title={t('common.language')} />
      <List>
        {languages.map((option, index) => (
          <OptionRow
            key={option.code}
            label={option.label}
            leading={<Text style={{ fontSize: 19 }}>{option.flag}</Text>}
            selected={language === option.code}
            onSelect={() => setLanguage(option.code)}
            last={index === languages.length - 1}
          />
        ))}
      </List>

      <SectionHeader title={t('settings.data')} />
      <AppButton label={t('settings.reset')} tone="danger" onPress={confirmReset} full />
      <AccountPrivacy />

      <SectionHeader title="" />
      <AppButton label="Odjavi se" onPress={() => void signOut().catch(e => Alert.alert('Greška', e.message))} full />
    </ScrollView>
  );
}
