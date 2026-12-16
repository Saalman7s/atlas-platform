import React from 'react'
import { StyleSheet, Text, type TextProps } from 'react-native'
import { useTheme } from '../providers/ThemeProvider'

type Variant = 'title' | 'subtitle' | 'body' | 'caption' | 'label'
type Tone = 'text' | 'muted' | 'primary' | 'danger' | 'success' | 'onPrimary'

export type AppTextProps = TextProps & {
  variant?: Variant
  tone?: Tone
}

const VARIANT_FONT: Record<Variant, 'regular' | 'medium' | 'semibold' | 'bold'> = {
  title: 'bold',
  subtitle: 'semibold',
  body: 'regular',
  caption: 'regular',
  label: 'medium',
}

const TONE_COLOR: Record<Tone, 'text' | 'textMuted' | 'primary' | 'danger' | 'success' | 'primaryForeground'> = {
  text: 'text',
  muted: 'textMuted',
  primary: 'primary',
  danger: 'danger',
  success: 'success',
  onPrimary: 'primaryForeground',
}

const VARIANT_SIZE: Record<Variant, number> = {
  title: 22,
  subtitle: 17,
  body: 15,
  caption: 12,
  label: 13,
}

export default function AppText({ variant = 'body', tone = 'text', style, ...rest }: AppTextProps) {
  const theme = useTheme()
  const color = theme.color[TONE_COLOR[tone]]
  return (
    <Text
      {...rest}
      style={[
        styles.base,
        {
          color,
          fontSize: VARIANT_SIZE[variant],
          fontFamily: theme.font[VARIANT_FONT[variant]],
        },
        style,
      ]}
    />
  )
}

const styles = StyleSheet.create({
  base: { textAlign: 'right' },
})
