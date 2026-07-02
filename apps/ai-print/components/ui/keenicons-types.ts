// Source: apps/etebar/components/ui/keenicons-types.ts
export type KeeniconsStyle = 'duotone' | 'filled' | 'solid' | 'outline';

export interface KeeniconsProps {
  icon: string;
  style?: KeeniconsStyle;
  className?: string;
}
