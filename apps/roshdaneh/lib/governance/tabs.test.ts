import { expect, it } from 'vitest'
import { restricted, tabs } from './tabs'

it('matches nested pages, legacy paths and APIs, with exact path boundaries', () => {
  for (const [key, , pages, routes] of tabs) {
    for (const path of [...pages.map(p => '/dashboard/' + p), ...routes.map(p => '/api/' + p)]) {
      expect(restricted(path, [key])).toBe(true)
      expect(restricted(path + '/item', [key])).toBe(true)
      expect(restricted(path + '-other', [key])).toBe(false)
      expect(restricted(path, [])).toBe(false)
    }
  }
  expect(restricted('/api/conversations/thread/messages', ['messages'])).toBe(true)
  expect(restricted('/api/attendance/report', ['attendance'])).toBe(true)
  expect(restricted('/dashboard/profile', tabs.map(([key]) => key))).toBe(false)
})
