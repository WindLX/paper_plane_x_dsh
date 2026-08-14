/**
 * Shared wire types for the /ppx/* JSON API served by the node half and
 * consumed by the browser half. Type-only: no runtime code, so both bundles
 * (node ESM + browser CJS) can import from here without sharing runtime state.
 */

/** Resolved ppx context (base URL + project id), as managed by the ppx CLI. */
export interface PpxContext {
  baseUrl: string
  projectId: string
}

/** `POST /ppx/context` request body. */
export interface SetContextRequest {
  /** API base URL to save; omit to leave unchanged. */
  baseUrl?: string
  /** Project id to save; empty string clears it. */
  projectId?: string
  /** Write to the global context file instead of the local one (CLI --global). */
  global?: boolean
}

/** One paper summary for the mention candidate list. */
export interface PaperSummary {
  paper_id: string
  title: string
  authors: string[]
  year: number | null
}

/** `POST /ppx/search` response. */
export interface SearchResponse {
  papers: PaperSummary[]
}
