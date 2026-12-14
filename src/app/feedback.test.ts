import { describe, expect, it } from 'vitest'
import { feedbackUrl } from './feedback'

describe('the feedback link', () => {
  it('opens the feedback form with the version filled in', () => {
    const url = new URL(feedbackUrl('0.0.0+4d9cc72'))
    expect(url.origin + url.pathname).toBe('https://github.com/Tanksis/syncopate-drums/issues/new')
    expect(url.searchParams.get('template')).toBe('feedback.yml')
    expect(url.searchParams.get('version')).toBe('0.0.0+4d9cc72')
  })

  it('escapes a build the query would otherwise misread', () => {
    const url = new URL(feedbackUrl('1.0.0 dev&x=1'))
    expect(url.searchParams.get('version')).toBe('1.0.0 dev&x=1')
    expect(url.searchParams.get('x')).toBeNull()
  })
})
