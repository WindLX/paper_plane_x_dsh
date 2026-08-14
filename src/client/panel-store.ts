/**
 * Module-level state for the ppx panel rendered in the composer overlay
 * (`conversation.input.overlay`). The slash sources set the mode; the panel
 * component subscribes through `useSyncExternalStore`.
 */

export type PanelMode = 'context' | 'search'

export interface PanelState {
  open: boolean
  mode: PanelMode
}

let state: PanelState = { open: false, mode: 'context' }
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) listener()
}

export function getPanelState(): PanelState {
  return state
}

export function openPanel(mode: PanelMode): void {
  state = { open: true, mode }
  emit()
}

export function closePanel(): void {
  if (!state.open) return
  state = { ...state, open: false }
  emit()
}

export function subscribePanel(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
