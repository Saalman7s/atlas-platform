// lib/ai/ollama-models.ts — route 3's model list (card ۲۶), the Ollama
// counterpart of `stations.ts`. Entirely app-side config
// (`SMART_ORG_OLLAMA_MODELS`) for the same reason stations are: the picker
// (card ۱۰, extended here) needs the list before any conversation (and
// therefore any gateway call) exists.
//
// Deliberately NOT `stations.ts`'s `id:label` format — an Ollama model id
// already contains a `:` (`qwen3:8b`), which `getConfiguredClaudeStations`'s
// `indexOf(':')` split would mis-parse as `id="qwen3"`, `label="8b"`. So
// this env is a plain comma list of model ids; the label is derived
// (`Ollama — qwen3:8b`), matching the brief's own done-criterion wording
// (`SMO-M10-پنل-دستیار.md` item ۳) exactly, so the UI never needs a second
// Persian label to keep in sync with the model id.
export interface OllamaModelOption {
  id: string
  label: string
}

/**
 * Parses `SMART_ORG_OLLAMA_MODELS`, e.g. `qwen3:8b,gemma3:4b`. Empty/unset
 * ⇒ `[]` (no Ollama option in the picker, nothing else changes — card's
 * explicit requirement). A blank entry from a stray comma is skipped, never
 * thrown — same "one typo must not take down the whole list" rule as
 * `stations.ts`.
 */
export function getConfiguredOllamaModels(): OllamaModelOption[] {
  const raw = process.env.SMART_ORG_OLLAMA_MODELS
  if (!raw) return []

  const models: OllamaModelOption[] = []
  for (const entry of raw.split(',')) {
    const id = entry.trim()
    if (!id) continue
    models.push({ id, label: `Ollama — ${id}` })
  }
  return models
}

export function isKnownOllamaModel(id: string): boolean {
  return getConfiguredOllamaModels().some((m) => m.id === id)
}
