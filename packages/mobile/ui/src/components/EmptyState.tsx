import React from 'react'
import { StyleSheet, View } from 'react-native'
import AppText from './AppText'
import { useTheme } from '../providers/ThemeProvider'

export default function EmptyState({ title, description }: { title: string; description?: string }) {
  const theme = useTheme()
  return (
    <View style={[styles.base, { gap: theme.space.sm, padding: theme.space.xl }]}>
      <AppText variant="subtitle" tone="muted">
        {title}
      </AppText>
      {description ? (
        <AppText variant="caption" tone="muted" style={styles.center}>
          {description}
        </AppText>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
})
