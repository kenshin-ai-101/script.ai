# Laper monorepo architecture

前后端分离后的仓库布局。根目录 `src/` 为过渡期的 **Laper Web**（Next.js 16），同时承载官网与创造页；各子项目逐步迁出为独立应用/服务。

## 服务一览

| 目录 | 技术栈 | 职责 | 状态 |
|------|--------|------|------|
| [`laper-app/`](laper-app/) | React 19 · Vite · Plate · Loro | 创造页 SPA（`/app` 工作区） | 脚手架，待从 `src/app/[locale]/app` 迁出 |
| [`laper-cms-admin/`](laper-cms-admin/) | React 19 · Vite · shadcn | 官网 / Landing / 内容管理 | 脚手架，待从 `src/app/[locale]/*` 营销路由迁出 |
| [`laper-backend/`](laper-backend/) | Go · Gin · Supabase REST | 生产 API `api.laper.ai` | Go 占位；`node-api/` 为当前 Next 兼容实现 |
| [`laper-lorosync/`](laper-lorosync/) | Node · WebSocket | 剧本 CRDT 实时同步 | **已提取** — `npm run dev:lorosync` |
| [`laper-agent/`](laper-agent/) | Python 3.13 · ADK · FastAPI | AI Agent 编排 | 占位 |
| [`laper-chat/`](laper-chat/) | Node · Mastra · Hono · ai-sdk | 对话 / Chat 服务（本地对齐 `chat.laper.ai`） | **`npm run dev:chat`** |

## 共享包 (`packages/`)

| 包名 | 内容 |
|------|------|
| `@laper/loro` | Loro 文档模型、Plate 序列化、IndexedDB 快照 |
| `@laper/shared` | Supabase、鉴权、`app-storage` 环境策略、路由常量 |
| `@laper/api-client` | 调用 `api.laper.ai` 的 TS SDK |
| `@laper/backend-api` | `laper-backend/node-api` — 与 Supabase 对接的 HTTP 处理器 |
| `@laper/lorosync` | 客户端 session/WS + 本地 dev server |

## 数据流（剧本同步）

```mermaid
flowchart LR
  App[Laper-App / Web]
  IDB[(IndexedDB)]
  Loro[Loro CRDT]
  WS[laper-lorosync]
  API[laper-backend]

  App --> Loro
  Loro --> IDB
  Loro <-->|可选| WS
  App -->|项目列表 JWT| API
  WS -->|JWT verify| Supabase[(Supabase Auth)]
```

## 本地开发

```bash
npm install
cp .env.example .env.local

# 终端 1 — 官网 + 创造页（过渡期合一）
npm run dev

# 终端 2 — 剧本跨浏览器同步
npm run dev:lorosync

# 终端 3 — 编剧副手 Chat（Mastra + /v1，对齐 chat.laper.ai）
npm run dev:chat
# .env.local: NEXT_PUBLIC_LAPER_CHAT_URL=http://127.0.0.1:8090
```

`.env.local` 中 `NEXT_PUBLIC_LORO_SYNC_URL=ws://127.0.0.1:8787`。

## 迁移顺序（建议）

1. **lorosync** — 已完成独立包与服务目录  
2. **backend** — Go 实现与 `node-api` 契约对齐后，Next 仅保留反向代理或去掉 `/api/v1`  
3. **Laper-App** — Vite SPA，依赖 `@laper/loro` + `@laper/lorosync` + `@laper/api-client`  
4. **Laper-CMS-admin** — 营销页与 changelog/blog 内容源  
5. **Agent / Chat** — 新服务对接现有 AI 路由（`ai/design/*`）

## 兼容层

`src/lib/laper-*` 目录保留薄 re-export，避免一次性改完全部 `@/` 引用。新代码请直接使用 `@laper/*` 包名。
