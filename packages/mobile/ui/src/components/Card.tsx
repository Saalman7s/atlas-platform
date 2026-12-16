import React from 'react'
import { StyleSheet, View, type ViewProps } from 'react-native'
import { useTheme } from '../providers/ThemeProvider'

export default function Card({ style, ...rest }: ViewProps) {
  const theme = useTheme()
  return (
    <View
      {...rest}
      style={[
        styles.base,
        {
          backgroundColor: theme.color.surface,
          borderColor: theme.color.border,
          borderRadius: theme.radius.lg,
          padding: theme.space.lg,
        },
        style,
      ]}
    />
  )
}

const styles = StyleSheet.create({
  base: { borderWidth: 1, width: '100%' },
})
