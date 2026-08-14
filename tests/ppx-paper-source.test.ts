import { describe, expect, it } from 'vitest'
import { createPaperSource } from '../src/client/ppx-paper-source.ts'

const t = (key: string): string => key

describe('ppx-paper source', () => {
  it('offers one command candidate for its prefix and nothing otherwise', async () => {
    const source = createPaperSource(t)
    const session = { sessionId: 's' as never }

    const hit = await source.candidates(session, {
      query: 'ppx-paper',
      position: 'leading',
      signal: new AbortController().signal,
    })
    expect(hit.map(c => c.name)).toEqual(['ppx-paper'])

    const miss = await source.candidates(session, {
      query: 'goal',
      position: 'leading',
      signal: new AbortController().signal,
    })
    expect(miss).toEqual([])
  })
})
