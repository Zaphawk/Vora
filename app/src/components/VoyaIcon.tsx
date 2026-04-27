import React from 'react';
import { Pressable } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii } from '../theme';

type IoniconName = keyof typeof Ionicons.glyphMap;

export const VOYA_ICONS = {
  add: 'add',
  back: 'chevron-back',
  bell: 'notifications-outline',
  calendar: 'calendar-outline',
  check: 'checkmark',
  chevronDown: 'chevron-down',
  close: 'close',
  closeCircle: 'close-circle-outline',
  community: 'people-outline',
  details: 'information-circle-outline',
  discover: 'compass',
  discoverOutline: 'compass-outline',
  drag: 'reorder-three-outline',
  edit: 'create-outline',
  filter: 'funnel-outline',
  itinerary: 'map-outline',
  location: 'location-outline',
  map: 'map-outline',
  more: 'ellipsis-horizontal',
  person: 'person-outline',
  profile: 'person-outline',
  remove: 'remove',
  save: 'bookmark-outline',
  saved: 'bookmark',
  search: 'search-outline',
  share: 'share-outline',
  skip: 'close',
  sparkles: 'sparkles-outline',
  sun: 'sunny-outline',
  trips: 'calendar-outline',
} satisfies Record<string, IoniconName>;

export type VoyaIconName = keyof typeof VOYA_ICONS;

export type VoyaIconProps = {
  name: VoyaIconName;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
};

export function VoyaIcon({ name, size = 20, color = colors.text, style }: VoyaIconProps) {
  return <Ionicons name={VOYA_ICONS[name]} size={size} color={color} style={style} />;
}

export type VoyaIconButtonVariant = 'ghost' | 'cream' | 'outline' | 'solid' | 'terracotta';
export type VoyaIconButtonSize = 'sm' | 'md' | 'lg';

export type VoyaIconButtonProps = {
  icon: VoyaIconName;
  accessibilityLabel: string;
  onPress?: () => void;
  selected?: boolean;
  disabled?: boolean;
  variant?: VoyaIconButtonVariant;
  size?: VoyaIconButtonSize;
  iconSize?: number;
  style?: StyleProp<ViewStyle>;
};

const iconButtonSizes: Record<VoyaIconButtonSize, number> = {
  sm: 34,
  md: 38,
  lg: 44,
};

export function VoyaIconButton({
  icon,
  accessibilityLabel,
  onPress,
  selected,
  disabled,
  variant = 'cream',
  size = 'md',
  iconSize,
  style,
}: VoyaIconButtonProps) {
  const dimension = iconButtonSizes[size];
  const palette = getIconButtonPalette(variant, selected);

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      disabled={disabled || !onPress}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: dimension,
          height: dimension,
          borderRadius: size === 'sm' ? 8 : radii.md,
          borderWidth: palette.borderWidth,
          borderColor: palette.border,
          backgroundColor: palette.background,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.42 : pressed ? 0.78 : 1,
        },
        style,
      ]}
    >
      <VoyaIcon name={icon} size={iconSize ?? (size === 'lg' ? 22 : 19)} color={palette.icon} />
    </Pressable>
  );
}

function getIconButtonPalette(variant: VoyaIconButtonVariant, selected?: boolean) {
  if (selected || variant === 'solid') {
    return {
      background: colors.primary,
      border: colors.primary,
      borderWidth: 1,
      icon: colors.surface,
    };
  }

  if (variant === 'terracotta') {
    return {
      background: colors.amberSoft,
      border: colors.accent,
      borderWidth: 1,
      icon: colors.accent,
    };
  }

  if (variant === 'outline') {
    return {
      background: 'transparent',
      border: colors.borderStrong,
      borderWidth: 1,
      icon: colors.primary,
    };
  }

  if (variant === 'ghost') {
    return {
      background: 'transparent',
      border: 'transparent',
      borderWidth: 1,
      icon: colors.text,
    };
  }

  return {
    background: colors.surface,
    border: colors.border,
    borderWidth: 1,
    icon: colors.primary,
  };
}
