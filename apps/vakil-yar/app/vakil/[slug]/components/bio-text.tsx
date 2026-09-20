interface BioTextProps {
  text: string
  className?: string
}

export function BioText({ text, className }: BioTextProps) {
  return <p className={className ?? 'whitespace-pre-line text-sm text-muted-foreground'}>{text}</p>
}
