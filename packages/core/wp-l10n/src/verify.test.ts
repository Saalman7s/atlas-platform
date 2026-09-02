import { describe, expect, it } from 'vitest'
import { cleanupDir, makeFixtureTree } from './test-helpers'
import { verifyAgainstGroundTruth } from './verify'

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
})
