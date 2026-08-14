/**
 * The `/ppx-context` slash source. Typing `/ppx-context` (or its prefix) offers
 * a single command candidate that opens the context panel in the composer
 * overlay; picking it removes the token from the draft and opens the panel.
 */

import type {
  ClientSessionContext,
  InputTriggerCandidate,
  InputTriggerSource,
} from '@deepseek-ai/dsh-client-ui-input-trigger/client'
import { openPanel } from './panel-store.ts'

export const CONTEXT_COMMAND = 'ppx-context'

export function createContextSource(t: (key: string) => string): InputTriggerSource {
  return {
    trigger: '/',
    name: CONTEXT_COMMAND,
    order: 5,
    async candidates(_session: ClientSessionContext, { query }) {
      const q = query.trim()
      if (q === '' || CONTEXT_COMMAND.startsWith(q) || q.startsWith(CONTEXT_COMMAND)) {
        const candidate: InputTriggerCandidate = {
          name: CONTEXT_COMMAND,
          description: t('cmd.context'),
        }
        return [candidate]
      }
      return []
    },
    onPick() {
      openPanel('context')
      // Replace the `/ppx-context` token span with nothing; the panel owns the
      // interaction from here.
      return { text: '' }
    },
  }
}
