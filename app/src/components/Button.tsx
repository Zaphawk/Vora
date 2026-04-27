import React from 'react';
import { Pressable, Text, View, ViewStyle, ActivityIndicator } from 'react-native';
import { colors, radii, spacing, type } from '../theme';

interface Props {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textColor?: string;
}

export function Button({ label, onPress, variant = 'primary', loading, disabled, style, textColor }: Props) {
  const isPrimary = variant === 'primary';
  const resolvedText = textColor ?? (isPrimary ? colors.surface : colors.primary);
  return (
    <Pressable
      onPress={loading || disabled ? undefined : onPress}
      style={({ pressed }) => [
        {
          backgroundColor: isPrimary ? colors.primary : 'transparent',
          borderWidth: isPrimary ? 0 : 1,
          borderColor: colors.primary,
          paddingVertical: 14,
          paddingHorizontal: spacing.lg,
          borderRadius: radii.md,
          alignItems: 'center',
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={resolvedText} />
      ) : (
        <Text style={[type.button, { color: resolvedText }]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function Pill({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: radii.pill,
        borderWidth: 1,
        borderColor: active ? colors.primary : colors.borderStrong,
        backgroundColor: active ? colors.primary : 'transparent',
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Text style={{ ...type.bodySm, color: active ? colors.surface : colors.text, fontWeight: '500' }}>{label}</Text>
    </Pressable>
  );
}
