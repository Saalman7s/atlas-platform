import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import AppText from './AppText'
import { useTheme } from '../providers/ThemeProvider'

export type ScreenProps = {
  children: React.ReactNode
  title?: string
  subtitle?: string
  scroll?: boolean
}

export default function Screen({ children, title, subtitle, scroll = true }: ScreenProps) {
  const theme = useTheme()
  const header = title ? (
    <View style={{ gap: theme.space.xs }}>
      <AppText variant="title">{title}</AppText>
      {subtitle ? (
        <AppText variant="caption" tone="muted">
          {subtitle}
        </AppText>
      ) : null}
    </View>
  ) : null
  const content = (
    <View style={{ gap: theme.space.lg }}>
      {header}
      {children}
    </View>
  )
  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.flex, { backgroundColor: theme.color.background }]}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={{
            padding: theme.space.xl,
            gap: theme.space.lg,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {content}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, padding: theme.space.xl }}>{content}</View>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
})
