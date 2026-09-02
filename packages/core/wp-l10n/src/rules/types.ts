export interface MirrorParams {
  apiHost: string
  staticHost: string
  brandDomain: string
  brandNameEn: string
  brandNameFa: string
}

export const defaultMirrorParams: MirrorParams = {
  apiHost: 'api.payamchin.ir',
  staticHost: 's.payamchin.ir',
  brandDomain: 'payamchin.ir',
  brandNameEn: 'PayamChin',
  brandNameFa: 'پیامچین',
}

export interface Replacement {
  pattern: RegExp
  replace: string
}

export interface RegexRule {
  id: string
  category: string
  description: string
  files: string[]
  strategy: 'regex'
  replacements(params: MirrorParams): Replacement[]
}

export interface RtlSiblingOnlyRule {
  id: string
  category: string
  description: string
  files: string[]
  strategy: 'rtl-sibling-only'
  replacements(params: MirrorParams, isMinified: boolean): Replacement[]
}

export type Rule = RegexRule | RtlSiblingOnlyRule
