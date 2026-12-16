import raw from '../../tokens/tokens.json'

export type MobileTokens = {
  color: Record<keyof typeof raw.color, string>
  space: Record<keyof typeof raw.space, number>
  radius: Record<keyof typeof raw.radius, number>
  font: Record<keyof typeof raw.font, string>
}

export const tokens = raw as MobileTokens
