/**
 * The `/ppx-paper` slash source. Typing `/ppx-paper` offers a single command
 * candidate; picking it opens the paper-search panel in the composer overlay
 * (above the input) and removes the token from the draft. The search itself
 * lives in the panel's own input, so multi-word queries work (the trigger
 * token cannot span whitespace).
 */

import type {
  ClientSessionContext,
  InputTriggerCandidate,
  InputTriggerSource,
} from '@deepseek-ai/dsh-client-ui-input-trigger/client'
import { openPanel } from './panel-store.ts'

export const PAPER_COMMAND = 'ppx-paper'

export function createPaperSource(t: (key: string) => string): InputTriggerSource {
  return {
    trigger: '/',
    name: PAPER_COMMAND,
    order: 10,
    async candidates(_session: ClientSessionContext, { query }) {
      const q = query.trim()
      if (q === '' || PAPER_COMMAND.startsWith(q) || q.startsWith(PAPER_COMMAND)) {
        const candidate: InputTriggerCandidate = {
          name: PAPER_COMMAND,
          description: t('cmd.paper'),
        }
        return [candidate]
      }
      return []
    },
    onPick() {
      openPanel('search')
      // Replace the `/ppx-paper` token span with nothing; the panel owns the
      // interaction from here.
      return { text: '' }
    },
  }
}
