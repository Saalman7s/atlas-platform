import React from 'react'
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native'
import AppText from './AppText'
import { useTheme } from '../providers/ThemeProvider'

type Variant = 'primary' | 'secondary' | 'ghost'

export type ButtonProps = {
  title: string
  onPress?: () => void
  variant?: Variant
  loading?: boolean
  disabled?: boolean
  fullWidth?: boolean
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  fullWidth = true,
}: ButtonProps) {
  const theme = useTheme()
  const isDisabled = disabled || loading
  const backgroundColor =
    variant === 'primary' ? theme.color.primary : variant === 'secondary' ? theme.color.surfaceAlt : 'transparent'
  const borderColor = variant === 'ghost' ? theme.color.border : backgroundColor
  const textTone = variant === 'primary' ? 'onPrimary' : 'text'

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor,
          borderColor,
          borderRadius: theme.radius.md,
          paddingVertical: theme.space.md,
          paddingHorizontal: theme.space.lg,
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? theme.color.primaryForeground : theme.color.text} />
      ) : (
        <AppText variant="label" tone={textTone}>
          {title}
        </AppText>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    minHeight: 44,
  },
})
