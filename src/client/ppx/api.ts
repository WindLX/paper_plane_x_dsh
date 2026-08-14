/**
 * Browser half of the /ppx/* JSON API. Same-origin fetches to the node half's
 * routes on the DSH web server (no CORS, no base URL): context is managed by
 * the ppx CLI on the host, and paper search runs host-side against the ppx
 * backend.
 */

import type { PaperSummary, PpxContext, SearchResponse, SetContextRequest } from '../../shared/types.ts'

async function request<T>(path: string, init?: RequestInit, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
    signal,
  })
  const text = await response.text()
  const parsed = text === '' ? undefined : (JSON.parse(text) as T | { error: string })
  if (!response.ok) {
    const message = parsed !== undefined && typeof parsed === 'object' && parsed !== null
      && 'error' in parsed && typeof (parsed as { error: unknown }).error === 'string'
      ? (parsed as { error: string }).error
      : text
    throw new Error(message || `ppx request failed (${response.status})`)
  }
  return parsed as T
}

/** Read the effective ppx context (resolved by the ppx CLI on the host). */
export function getContext(signal?: AbortSignal): Promise<PpxContext> {
  return request<PpxContext>('/ppx/context', undefined, signal)
}

/** Save the ppx context through the ppx CLI on the host. */
export function setContext(payload: SetContextRequest): Promise<PpxContext> {
  return request<PpxContext>('/ppx/context', { method: 'POST', body: JSON.stringify(payload) })
}

/** Search papers host-side; returns display-ready summaries. */
export function searchPapers(query: string, signal?: AbortSignal): Promise<SearchResponse> {
  return request<SearchResponse>('/ppx/search', { method: 'POST', body: JSON.stringify({ query }) }, signal)
}

export type { PaperSummary }
