import { describe, expect, it } from 'vitest'
import { cleanupDir, makeFixtureTree } from './test-helpers'
import { verifyAgainstGroundTruth } from './verify'
import type { ExclusionEntry } from './exclusions'

describe('verifyAgainstGroundTruth', () => {
  it('فایل‌های یکسان را match و تفاوت‌ها را با دلیل گزارش می‌کند', () => {
    const pipelineOutput = makeFixtureTree({
      'a.php': 'same content',
      'b.php': 'different in output',
      'only-in-output.php': 'x',
    })
    const groundTruth = makeFixtureTree({
      'a.php': 'same content',
      'b.php': 'different in ground truth',
      'only-in-ground-truth.php': 'y',
    })
    try {
      const result = verifyAgainstGroundTruth(pipelineOutput, groundTruth)
      expect(result.matchedFiles).toBe(1)
      expect(result.mismatchedFiles).toBe(3)
      expect(result.diffs).toEqual(
        expect.arrayContaining([
          { path: 'b.php', reason: 'content-mismatch' },
          { path: 'only-in-ground-truth.php', reason: 'missing-in-output' },
          { path: 'only-in-output.php', reason: 'missing-in-ground-truth' },
        ]),
      )
    } finally {
      cleanupDir(pipelineOutput)
      cleanupDir(groundTruth)
    }
  })

  it('دیف‌های exclusions-دار را از unexplainedDiffs جدا می‌کند', () => {
    const pipelineOutput = makeFixtureTree({ 'a.php': 'match' })
    const groundTruth = makeFixtureTree({
      'a.php': 'match',
      'dev/tool.py': 'not part of core output',
      'wp-includes/mystery.php': 'a rule we have not written yet',
    })
    const exclusions: ExclusionEntry[] = [{ pattern: 'dev/**', bucket: 'explicit-exclusion', reason: 'ابزار مخزن مبدأ' }]
    try {
      const result = verifyAgainstGroundTruth(pipelineOutput, groundTruth, exclusions)
      expect(result.unexplainedDiffs).toEqual([{ path: 'wp-includes/mystery.php', reason: 'missing-in-output' }])
      expect(result.explainedDiffs).toEqual([
        { path: 'dev/tool.py', reason: 'missing-in-output', bucket: 'explicit-exclusion', exclusionReason: 'ابزار مخزن مبدأ' },
      ])
    } finally {
      cleanupDir(pipelineOutput)
      cleanupDir(groundTruth)
    }
  })
})
