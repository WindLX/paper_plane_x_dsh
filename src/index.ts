/**
 * Paper Plane X DSH plugin, node half. Serves a small same-origin JSON API at
 * `/ppx/*` that the browser half calls:
 *
 * - `GET  /ppx/context`  — resolved context via `ppx context show`.
 * - `POST /ppx/context`  — save context via `ppx context set`.
 * - `POST /ppx/search`   — paper search via the ppx backend HTTP API.
 *
 * Context is managed through the installed `ppx` CLI so it stays consistent
 * with the CLI's own context files; the plugin assumes `ppx` is on PATH.
 */

import { execFile } from 'node:child_process'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

const DEFAULT_BASE_URL = 'http://127.0.0.1:8000/api/v1'
const PAPER_ID_RE = /^pap[-_]?[a-z0-9]+$/i

/** Minimal cordis Context surface the node half uses (avoids a runtime import of @deepseek-ai/cordis). */
interface HostContext {
  get(name: string): unknown
  effect(effect: () => unknown, label?: string): void
}

interface WebRoute {
  kind: 'prefix' | 'exact'
  path: string
  handler: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>
}

interface WebServerLike {
  register(route: WebRoute): () => void
}

/** Required services: the web server, so this plugin can serve /ppx/*. */
export const inject = ['webServer']

/** One ppx CLI invocation, returning its parsed JSON stdout. */
async function runPpx(args: string[]): Promise<Record<string, unknown>> {
  try {
    const { stdout } = await execFileAsync('ppx', args, { encoding: 'utf8' })
    return JSON.parse(stdout) as Record<string, unknown>
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Error('未找到 ppx CLI：请先安装 paper-plane-x-cli 并确保其在 PATH 中')
    }
    throw error
  }
}

/** Resolve the effective ppx context through the CLI. */
async function getContext(): Promise<{ baseUrl: string; projectId: string }> {
  const out = await runPpx(['context', 'show'])
  const resolved = (out.resolved ?? {}) as Record<string, unknown>
  const baseUrl = typeof resolved.base_url === 'string' && resolved.base_url !== ''
    ? resolved.base_url
    : DEFAULT_BASE_URL
  const projectId = typeof resolved.project_id === 'string' ? resolved.project_id : ''
  return { baseUrl, projectId }
}

/** Save context through the CLI, then re-read the resolved result. */
async function setContext(body: Record<string, unknown>): Promise<{ baseUrl: string; projectId: string }> {
  const args = ['context', 'set']
  const baseUrl = typeof body.baseUrl === 'string' ? body.baseUrl.trim() : ''
  if (baseUrl !== '') args.push('--base-url', baseUrl)
  if (typeof body.projectId === 'string') {
    const projectId = body.projectId.trim()
    // An empty project id clears the saved value (CLI `none`/`null` semantics).
    args.push('--project-id', projectId === '' ? 'none' : projectId)
  }
  if (body.global === true) args.push('--global')
  await runPpx(args)
  return getContext()
}

/** Fetch JSON from the ppx backend and throw on non-2xx. */
async function backendJson<T>(baseUrl: string, path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  })
  if (!response.ok) {
    const text = await response.text()
    throw new Error(text || `ppx backend ${path} failed (${response.status})`)
  }
  const body = await response.text()
  if (!body) return undefined as T
  return JSON.parse(body) as T
}

/** Search papers through the ppx backend, returning display-ready summaries. */
async function searchPapers(query: string): Promise<{ papers: unknown[] }> {
  const { baseUrl, projectId } = await getContext()
  const trimmed = query.trim()
  const isPaperId = PAPER_ID_RE.test(trimmed)
  const search = await backendJson<{ paper_ids?: string[] }>(baseUrl, '/librarian/search', {
    method: 'POST',
    body: JSON.stringify({
      project_id: projectId || null,
      paper_id: isPaperId ? trimmed : null,
      simple_query: trimmed !== '' && !isPaperId ? trimmed : null,
      query_expr: null,
      limit: 10,
      offset: 0,
    }),
  })
  const ids = search.paper_ids ?? []
  if (ids.length === 0) return { papers: [] }
  const list = await backendJson<{ items?: unknown[] }>(baseUrl, `/papers/batch-get?offset=0&limit=${ids.length}`, {
    method: 'POST',
    body: JSON.stringify(ids),
  })
  const papers = (list.items ?? []).map((item) => {
    const p = item as Record<string, unknown>
    return {
      paper_id: p.paper_id,
      title: typeof p.title === 'string' && p.title !== '' ? p.title : p.paper_id,
      authors: Array.isArray(p.authors) ? p.authors.filter((a): a is string => typeof a === 'string') : [],
      year: typeof p.year === 'number' ? p.year : null,
    }
  })
  return { papers }
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(body))
}

function sendError(res: ServerResponse, status: number, message: string): void {
  sendJson(res, status, { error: message })
}

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  const text = Buffer.concat(chunks).toString('utf8')
  if (text === '') return {}
  return JSON.parse(text) as Record<string, unknown>
}

/** The /ppx/* route handler. */
async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const pathname = new URL(req.url ?? '/', 'http://x').pathname
  const subpath = pathname.slice('/ppx'.length)
  try {
    if (req.method === 'GET' && subpath === '/context') {
      sendJson(res, 200, await getContext())
      return
    }
    if (req.method === 'POST' && subpath === '/context') {
      sendJson(res, 200, await setContext(await readJson(req)))
      return
    }
    if (req.method === 'POST' && subpath === '/search') {
      const body = await readJson(req)
      const query = typeof body.query === 'string' ? body.query : ''
      sendJson(res, 200, await searchPapers(query))
      return
    }
    sendError(res, 404, `unknown /ppx route: ${subpath}`)
  } catch (error) {
    sendError(res, 500, error instanceof Error ? error.message : String(error))
  }
}

/** Host plugin body: register the /ppx route on the web server. */
export function apply(ctx: HostContext): void {
  const webServer = ctx.get('webServer') as WebServerLike
  ctx.effect(() => webServer.register({ kind: 'prefix', path: '/ppx', handler }), 'ppx: http route')
}
