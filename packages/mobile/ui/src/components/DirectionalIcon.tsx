import React from 'react'
import { I18nManager } from 'react-native'
import AppText from './AppText'

export type DirectionalIconProps = {
  direction: 'back' | 'forward'
  size?: number
}

export default function DirectionalIcon({ direction, size = 20 }: DirectionalIconProps) {
  const isRtl = I18nManager.isRTL
  const pointsRight = direction === 'forward' ? !isRtl : isRtl
  return (
    <AppText variant="body" style={{ fontSize: size, lineHeight: size + 2 }}>
      {pointsRight ? '›' : '‹'}
    </AppText>
  )
}
