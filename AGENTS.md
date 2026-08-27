# Paper Plane X DSH 插件开发指南

## 作用域与工具链

- 本文件适用于 DSH 插件独立仓库。若在 monorepo 中开发，同时遵循上级 `AGENTS.md`；冲突时以本文件的项目级规则为准。
- 本项目是独立的 TypeScript / pnpm package。以 `package.json`、`pnpm-lock.yaml`、`tsconfig.json`、`tsdown.config.ts`、`cordis.patch.yml`、本目录 `justfile` 和测试为事实源。
- 常用命令：`just setup`、`just test [ARGS]`、`just build`、`just pre-commit`。依赖变化通过 pnpm 更新 lockfile，不使用 npm、yarn 或根目录依赖代替。
- DSH host 契约可能随依赖版本变化；不要凭旧文档猜测 API。修改注入、bundle 或 host 集成前，先核对当前类型、依赖源码、现有测试和构建输出。

## 边界与实现规则

- 严格区分 Node/host 端与 browser/client 端。只有共享的纯类型和无平台副作用逻辑可跨边界复用；不得把 Node builtin、文件系统、进程对象或服务端凭据打进 client bundle。
- host 路由负责与外部 CLI / HTTP 服务交互，client 只调用插件公开的受控接口。不要在浏览器侧直接执行命令、读取本地配置或绕过 host 边界访问私有资源。
- 子进程调用使用参数数组和明确的 executable，不通过 shell 拼接用户输入；处理 timeout、退出码、stderr 和无效 JSON，并对返回给 UI 的错误做脱敏。
- TypeScript 核心路径不使用 `any`、非必要的 `unknown as T`、动态属性探测或无说明的禁用指令。外部 host 数据先验证再收窄，使用 discriminated union 和穷举分支表达状态。
- UI 状态保持单一来源，副作用集中在明确的 action / adapter 中；避免组件渲染期间触发网络、进程或全局注册。注册的命令、面板、listener 和资源必须支持重复加载并在卸载时正确清理。
- 保持 DSH 现有 UI primitive、token 和 locale 体系，不复制 host 样式或硬编码主题颜色。交互控件必须可用键盘操作，具有可访问名称，并覆盖 loading、empty、error 和 stale 状态。
- 用户可见文案同步维护中文和英文；不在日志、UI 错误、测试快照或浏览器 bundle 中泄露本地路径、token、私有服务响应和论文正文。

## 测试与交付

- 新行为使用 Vitest 覆盖纯逻辑、host 边界、错误映射和 UI 状态；外部 `ppx`、网络和 DSH host 使用确定性 fake，不依赖开发者已安装或已登录的环境。
- Node/client 边界、bundle 注入、exports、依赖或构建配置变化必须运行 `just build`；业务逻辑变化至少运行定向 `just test ...`。提交级改动运行 `just pre-commit`。
- 构建后确认 package exports 与 `files` 声明包含所需产物，且 client bundle 未意外引入 Node-only 模块或敏感常量。
- 不手改 `lib/` 构建产物、缓存或 vendored 文件。除依赖任务外不改 lockfile。不得声称未运行的验证已通过；失败需报告命令、失败项和与本次修改的关系。
- 修改与 `ppx` CLI 或 backend 的跨项目契约时，同步更新生产方、消费方、共享类型、测试和 README；不能用客户端静默 fallback 掩盖版本不一致。
- Markdown 无新段落时不因行宽机械换行；非直观的检索、排序或状态算法应在代码中解释假设，并在 `docs/` 中记录规则、限制与验证方式。
