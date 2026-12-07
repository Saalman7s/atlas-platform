'use client'

import { Check, Loader2 } from 'lucide-react'
import { Button } from '@atlas/ui'
import { useSetStepCompleted } from '@/hooks/use-roshdaneh'

interface Step {
  id: string
  title: string
  description?: string | null
  points: number
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'
}

export function StepChecklist({ steps, enrolled }: { steps: Step[]; enrolled: boolean }) {
  const { mutate, isPending, variables } = useSetStepCompleted()

  return (
    <ol className="space-y-3">
      {steps.map((step, index) => {
        const done = step.status === 'COMPLETED'
        const pending = isPending && variables?.stepId === step.id
        return (
          <li
            key={step.id}
            className={`flex items-start gap-3 rounded-lg border p-4 transition-colors ${done ? 'border-success/40 bg-success/5' : 'border-border'}`}
          >
            <span className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${done ? 'bg-success text-success-foreground' : 'bg-muted text-muted-foreground'}`}>
              {done ? <Check className="size-4" /> : index + 1}
            </span>
            <div className="min-w-0 grow">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-foreground">{step.title}</p>
                <span className="text-2xs text-muted-foreground">{step.points} امتیاز</span>
              </div>
              {step.description && <p className="mt-1 text-xs text-muted-foreground">{step.description}</p>}
            </div>
            <Button
              variant={done ? 'outline' : 'primary'}
              size="sm"
              disabled={!enrolled || pending}
              onClick={() => mutate({ stepId: step.id, completed: !done })}
              className="shrink-0"
            >
              {pending && <Loader2 className="me-1 size-3.5 animate-spin" />}
              {done ? 'بازگشت' : 'تکمیل'}
            </Button>
          </li>
        )
      })}
    </ol>
  )
}
