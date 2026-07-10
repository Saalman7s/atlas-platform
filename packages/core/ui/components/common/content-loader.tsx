import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/utils'
import { LoaderCircleIcon } from 'lucide-react'

export function ContentLoader({ className }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <div className={cn('flex items-center justify-center grow w-full py-10', className)}>
      <div className="flex items-center gap-2.5">
        <LoaderCircleIcon className="animate-spin text-muted-foreground opacity-50" />
        <span className="text-muted-foreground font-medium text-sm">
          {t('atlasUi.loading', { defaultValue: 'Loading...' })}
        </span>
      </div>
    </div>
  )
}
