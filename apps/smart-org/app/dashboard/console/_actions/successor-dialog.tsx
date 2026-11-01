'use client'

// "جانشین در زنجیره‌ی موجود" — card ۳۰, DESIGN.md §۴-۱. `code` is a free
// input here (v1 has no chain picker UI of its own — out of this card's
// scope, card ۲۸ owns `components/**`); a bad/unknown code simply surfaces
// the service's own `422 no_such_chain` as a plain Persian sentence.
import { useState } from 'react'
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, Label, Textarea } from '@atlas/ui'
import { StepUpDialog } from '../_security/step-up-dialog'
import type { ConsoleVerbClass } from '../_security/hooks'
import { consoleActionStrings as t } from './strings'
import { useRequestSuccessorAction, ConsoleStepUpRequiredError, type RequestSuccessorResult } from './hooks'

export interface SuccessorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultCode?: string
  instance?: string
}

export function SuccessorDialog({ open, onOpenChange, defaultCode = '', instance }: SuccessorDialogProps) {
  const [code, setCode] = useState(defaultCode)
  const [prompt, setPrompt] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<RequestSuccessorResult | null>(null)
  const [stepUp, setStepUp] = useState<ConsoleVerbClass | null>(null)

  const mutation = useRequestSuccessorAction()

  function reset() {
    setCode(defaultCode)
    setPrompt('')
    setError(null)
    setResult(null)
    setStepUp(null)
  }

  function create() {
    setError(null)
    setResult(null)
    mutation.mutate(
      { code: code.trim(), prompt, instance },
      {
        onSuccess: (data) => setResult(data),
        onError: (err) => {
          if (err instanceof ConsoleStepUpRequiredError) {
            setStepUp(err.verbClass)
            return
          }
          setError(err instanceof Error ? err.message : t.genericError)
        },
      }
    )
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          onOpenChange(next)
          if (!next) reset()
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.successorTitle}</DialogTitle>
            <DialogDescription dir="auto">{t.successorDescription}</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <Label htmlFor="successor-code">{t.codePlaceholder}</Label>
              <Input id="successor-code" dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} placeholder={t.codePlaceholder} />
            </div>
            <div>
              <Label htmlFor="successor-prompt">{t.promptPlaceholder}</Label>
              <Textarea
                id="successor-prompt"
                dir="auto"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={t.promptPlaceholder}
                rows={4}
              />
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
          {result?.queued && <p className="text-sm text-amber-600">{t.successorQueued}</p>}
          {result && !result.queued && result.name && (
            <p dir="auto" className="text-sm text-emerald-600">
              {t.successorSpawned(result.name)}
            </p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t.cancel}
            </Button>
            <Button onClick={create} disabled={mutation.isPending || !code.trim() || !prompt.trim()}>
              {mutation.isPending ? t.creating : t.create}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <StepUpDialog
        open={stepUp !== null}
        onOpenChange={(next) => !next && setStepUp(null)}
        verbClass={stepUp ?? 'spawn'}
        onUnlocked={() => {
          setStepUp(null)
          create()
        }}
      />
    </>
  )
}
