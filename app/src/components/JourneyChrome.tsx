import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { colors, radii, spacing, type } from '../theme';
import { VoyaIcon } from './VoyaIcon';
import type { VoyaIconName } from './VoyaIcon';

export type JourneyPrimaryAction = {
  label: string;
  onPress?: () => void;
  icon?: VoyaIconName;
  disabled?: boolean;
  loading?: boolean;
};

export type JourneyNavItem = {
  key: string;
  label: string;
  icon: VoyaIconName;
  activeIcon?: VoyaIconName;
  onPress?: () => void;
  disabled?: boolean;
  badge?: string | number;
  accessibilityLabel?: string;
};

export type BottomJourneyNavProps = {
  items: JourneyNavItem[];
  activeKey?: string;
  primaryAction?: JourneyPrimaryAction;
  floating?: boolean;
  bottomInset?: number;
  style?: StyleProp<ViewStyle>;
};

export function BottomJourneyNav({
  items,
  activeKey,
  primaryAction,
  floating = true,
  bottomInset = spacing.sm,
  style,
}: BottomJourneyNavProps) {
  return (
    <View
      style={[
        floating && styles.floatingChrome,
        styles.bottomChrome,
        {
          minHeight: primaryAction ? 128 : 74,
          paddingBottom: bottomInset,
        },
        style,
      ]}
    >
      {primaryAction ? <PrimaryJourneyAction action={primaryAction} /> : null}
      <View style={styles.navRow}>
        {items.map(item => {
          const active = item.key === activeKey;
          const icon = active ? item.activeIcon ?? item.icon : item.icon;

          return (
            <Pressable
              key={item.key}
              accessibilityLabel={item.accessibilityLabel ?? item.label}
              accessibilityRole="button"
              disabled={item.disabled || !item.onPress}
              hitSlop={8}
              onPress={item.onPress}
              style={({ pressed }) => [
                styles.navItem,
                {
                  opacity: item.disabled ? 0.38 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <View>
                <VoyaIcon name={icon} size={22} color={active ? colors.primary : colors.textMuted} />
                {item.badge ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{item.badge}</Text>
                  </View>
                ) : null}
              </View>
              <Text
                numberOfLines={1}
                style={[
                  type.bodySm,
                  styles.navLabel,
                  { color: active ? colors.primary : colors.textMuted, fontWeight: active ? '800' : '600' },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export type SaveSkipActionRowProps = {
  onSave?: () => void;
  onSkip?: () => void;
  saved?: boolean;
  skipped?: boolean;
  saveLabel?: string;
  skipLabel?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function SaveSkipActionRow({
  onSave,
  onSkip,
  saved,
  skipped,
  saveLabel = 'Save',
  skipLabel = 'Skip',
  disabled,
  style,
}: SaveSkipActionRowProps) {
  return (
    <View style={[styles.actionRow, style]}>
      <DecisionAction
        label={skipLabel}
        icon="skip"
        active={skipped}
        tone="skip"
        onPress={onSkip}
        disabled={disabled}
      />
      <DecisionAction
        label={saveLabel}
        icon={saved ? 'saved' : 'save'}
        active={saved}
        tone="save"
        onPress={onSave}
        disabled={disabled}
      />
    </View>
  );
}

export type StatusChipTone = 'cream' | 'forest' | 'terracotta' | 'success' | 'warning' | 'danger' | 'muted';

export type StatusChipProps = {
  label: string;
  icon?: VoyaIconName;
  tone?: StatusChipTone;
  solid?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

export function StatusChip({ label, icon, tone = 'cream', solid, style, textStyle }: StatusChipProps) {
  const palette = getChipPalette(tone, solid);

  return (
    <View
      style={[
        styles.statusChip,
        {
          backgroundColor: palette.background,
          borderColor: palette.border,
        },
        style,
      ]}
    >
      {icon ? <VoyaIcon name={icon} size={13} color={palette.text} /> : null}
      <Text numberOfLines={1} style={[styles.statusChipText, { color: palette.text }, textStyle]}>
        {label}
      </Text>
    </View>
  );
}

function PrimaryJourneyAction({ action }: { action: JourneyPrimaryAction }) {
  return (
    <Pressable
      accessibilityLabel={action.label}
      accessibilityRole="button"
      disabled={action.disabled || action.loading || !action.onPress}
      onPress={action.onPress}
      style={({ pressed }) => [
        styles.primaryAction,
        {
          opacity: action.disabled ? 0.42 : pressed ? 0.84 : 1,
        },
      ]}
    >
      {action.loading ? (
        <ActivityIndicator color={colors.surface} />
      ) : (
        <>
          {action.icon ? <VoyaIcon name={action.icon} size={18} color={colors.surface} /> : null}
          <Text numberOfLines={1} style={[type.button, styles.primaryActionText]}>
            {action.label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

function DecisionAction({
  label,
  icon,
  active,
  tone,
  onPress,
  disabled,
}: {
  label: string;
  icon: VoyaIconName;
  active?: boolean;
  tone: 'save' | 'skip';
  onPress?: () => void;
  disabled?: boolean;
}) {
  const palette = getDecisionPalette(tone, active);

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled || !onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.decisionButton,
        {
          borderColor: palette.border,
          backgroundColor: palette.background,
          opacity: disabled ? 0.42 : pressed ? 0.78 : 1,
        },
      ]}
    >
      <VoyaIcon name={icon} size={18} color={palette.icon} />
      <Text numberOfLines={1} style={[type.bodySm, styles.decisionLabel, { color: palette.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

function getDecisionPalette(tone: 'save' | 'skip', active?: boolean) {
  if (tone === 'save' && active) {
    return {
      background: colors.primary,
      border: colors.primary,
      icon: colors.surface,
      text: colors.surface,
    };
  }

  if (tone === 'skip' && active) {
    return {
      background: colors.redSoft,
      border: colors.voteSkip,
      icon: colors.voteSkip,
      text: colors.voteSkip,
    };
  }

  return {
    background: colors.surface,
    border: colors.border,
    icon: tone === 'save' ? colors.primary : colors.textMuted,
    text: colors.text,
  };
}

function getChipPalette(tone: StatusChipTone, solid?: boolean) {
  const palettes: Record<StatusChipTone, { background: string; border: string; text: string; solid: string }> = {
    cream: { background: colors.surface, border: colors.border, text: colors.text, solid: colors.primary },
    forest: { background: colors.greenSoft, border: colors.primaryDim, text: colors.primary, solid: colors.primary },
    terracotta: { background: colors.amberSoft, border: colors.accent, text: colors.accent, solid: colors.accent },
    success: { background: colors.greenSoft, border: colors.voteWant, text: colors.voteWant, solid: colors.voteWant },
    warning: { background: colors.amberSoft, border: colors.accent, text: colors.accent, solid: colors.accent },
    danger: { background: colors.redSoft, border: colors.voteSkip, text: colors.voteSkip, solid: colors.voteSkip },
    muted: { background: colors.surfaceAlt, border: colors.borderStrong, text: colors.textMuted, solid: colors.primaryDim },
  };
  const palette = palettes[tone];

  if (!solid) return palette;

  return {
    background: palette.solid,
    border: palette.solid,
    text: colors.surface,
    solid: palette.solid,
  };
}

const styles = {
  floatingChrome: {
    position: 'absolute' as const,
    left: 0,
    right: 0,
    bottom: 0,
  },
  bottomChrome: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  primaryAction: {
    height: 50,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexDirection: 'row' as const,
    gap: spacing.sm,
  },
  primaryActionText: {
    color: colors.surface,
    maxWidth: '82%' as const,
  },
  navRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-around' as const,
    alignItems: 'center' as const,
    paddingTop: spacing.sm,
  },
  navItem: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 3,
    minWidth: 62,
    minHeight: 48,
    paddingHorizontal: spacing.xs,
  },
  navLabel: {
    fontSize: 11,
    lineHeight: 14,
    maxWidth: 74,
  },
  badge: {
    position: 'absolute' as const,
    right: -9,
    top: -7,
    minWidth: 16,
    height: 16,
    borderRadius: radii.pill,
    paddingHorizontal: 4,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: colors.accent,
    borderWidth: 1,
    borderColor: colors.surface,
  },
  badgeText: {
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '800' as const,
    color: colors.surface,
  },
  actionRow: {
    flexDirection: 'row' as const,
    gap: spacing.sm,
  },
  decisionButton: {
    flex: 1,
    height: 48,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  decisionLabel: {
    color: colors.text,
    fontWeight: '800' as const,
  },
  statusChip: {
    minHeight: 24,
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 5,
    alignSelf: 'flex-start' as const,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    maxWidth: '100%' as const,
  },
  statusChipText: {
    ...type.label,
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 1.1,
  },
};
