/**
 * Paper Plane X plugin, browser half. Registers two slash sources — `/ppx-paper`
 * (open paper search) and `/ppx-context` (open the context panel) — the `ppx`
 * locale namespace, and the combined panel in the composer overlay slot. The
 * panel's inject face exposes `insertText` so picked papers can be written back
 * into the composer draft.
 */

import type { ClientContext, SessionId } from '@deepseek-ai/dsh-client-runtime/client'
import type { InputTriggerServiceContract } from '@deepseek-ai/dsh-client-ui-input-trigger/client'
import type {} from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import { en, NS, zh, type PpxKey } from './locales.ts'
import { PpxPanel } from './ppx-panel.tsx'
import { createPaperSource } from './ppx-paper-source.ts'
import { createContextSource } from './ppx-context-source.ts'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** Copy for the ppx panel and slash commands. */
    ppx: PpxKey
  }
}

/** Loose face of the session-scoped conversation input the panel writes into. */
interface ConversationAccess {
  input: {
    for(actx: unknown): {
      setDraft(text: string): void
      state: { getSnapshot(): { draft: string } }
    }
  }
}

/** Required services: input triggers (slash sources), slots (panel), locale, sessions (insert face). */
export const inject = ['inputTriggers', 'slots', 'locale', 'sessions']

/**
 * Client plugin body.
 * @param ctx - client root context.
 */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'ppx: dictionaries')
  const t = ctx.locale.bind(NS)

  const inputTriggers = ctx.get('inputTriggers') as InputTriggerServiceContract
  ctx.effect(() => inputTriggers.registerSource(createContextSource(t)), 'ppx: /ppx-context source')
  ctx.effect(() => inputTriggers.registerSource(createPaperSource(t)), 'ppx: /ppx-paper source')

  ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
    name: 'conversation.input.overlay',
    id: 'ppx-panel',
    order: 0,
    locale: NS,
    inject: (sessionId: SessionId) => ({
      insertText(text: string): boolean {
        const actx = ctx.sessions.scope(sessionId)
        if (actx === undefined) return false
        const conversation = actx.get('conversation') as ConversationAccess | undefined
        if (conversation === undefined) return false
        const input = conversation.input.for(actx)
        const draft = input.state.getSnapshot().draft
        input.setDraft(draft === '' ? text : `${draft} ${text}`)
        return true
      },
    }),
  }, PpxPanel))
}
