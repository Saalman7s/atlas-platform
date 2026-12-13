import { glob, unlink } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const standalone = fileURLToPath(new URL('../.next/standalone/', import.meta.url))
// Next applies tracing exclusions to routes, but its instrumentation trace can copy runtime snapshots.
const snapshotName = /^backup-.+-\d{13}(?:-[0-9a-f-]{36})?\.json(?:\.tmp)?$/i
for await (const file of glob(['**/backup-*.json', '**/backup-*.json.tmp'], { cwd: standalone })) {
  if (snapshotName.test(basename(file))) await unlink(join(standalone, file))
}
