import React from 'react'
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native'
import AppText from './AppText'
import { useTheme } from '../providers/ThemeProvider'

export type InputProps = TextInputProps & { label?: string }

export default function Input({ label, style, ...rest }: InputProps) {
  const theme = useTheme()
  return (
    <View style={{ gap: theme.space.sm, width: '100%' }}>
      {label ? (
        <AppText variant="label" tone="muted">
          {label}
        </AppText>
      ) : null}
      <TextInput
        {...rest}
        placeholderTextColor={theme.color.textMuted}
        style={[
          styles.input,
          {
            backgroundColor: theme.color.surface,
            borderColor: theme.color.border,
            borderRadius: theme.radius.md,
            color: theme.color.text,
            fontFamily: theme.font.regular,
            fontSize: 15,
            paddingHorizontal: theme.space.lg,
            paddingVertical: theme.space.md,
            textAlign: 'right',
          },
          style,
        ]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, width: '100%', minHeight: 46 },
})
