/**
 * `ppx` namespace dictionaries. The Chinese dictionary is the key-set source
 * of truth; the English dictionary is checked complete against it.
 */

export const NS = 'ppx'

/** Simplified Chinese dictionary. */
export const zh = {
  'panel.title': 'Paper Plane X',
  'panel.baseUrl': 'API Base URL',
  'panel.projectId': 'Project ID',
  'panel.projectIdPlaceholder': 'prj_xxx（可选，留空清除）',
  'panel.globalWrite': '写入全局 context（~/.config/paper-plane-x/context.json）',
  'panel.save': '保存',
  'panel.saving': '保存中…',
  'panel.saved': '已保存',
  'panel.openProject': '打开项目页 ↗',
  'panel.noProject': '未设置 project_id，无法跳转项目页',
  'panel.close': '关闭',
  'cmd.context': '打开 Paper Plane X 上下文面板',
  'cmd.paper': '搜索并引用论文',
  'search.placeholder': '输入关键词或 paper_id 检索论文',
  'search.noResults': '未找到论文',
  'search.loading': '检索中…',
} satisfies Record<string, string>

/** The ppx namespace key union. */
export type PpxKey = keyof typeof zh

/** English dictionary, checked complete against the zh key set. */
export const en = {
  'panel.title': 'Paper Plane X',
  'panel.baseUrl': 'API Base URL',
  'panel.projectId': 'Project ID',
  'panel.projectIdPlaceholder': 'prj_xxx (optional, leave empty to clear)',
  'panel.globalWrite': 'Write global context (~/.config/paper-plane-x/context.json)',
  'panel.save': 'Save',
  'panel.saving': 'Saving…',
  'panel.saved': 'Saved',
  'panel.openProject': 'Open project page ↗',
  'panel.noProject': 'No project_id set; cannot open project page',
  'panel.close': 'Close',
  'cmd.context': 'Open the Paper Plane X context panel',
  'cmd.paper': 'Search and cite papers',
  'search.placeholder': 'Search papers by keyword or paper_id',
  'search.noResults': 'No papers found',
  'search.loading': 'Searching…',
} satisfies Record<PpxKey, string>
