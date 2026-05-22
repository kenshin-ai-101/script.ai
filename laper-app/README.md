# Laper-App

创造页工作区（对应当前网站的 `/app` 路由）。

## 技术栈（目标）

- React 19
- Vite
- Plate / Slate 剧本编辑器
- Loro CRDT（`@laper/loro` + `@laper/lorosync`）

## 迁移来源

从 monorepo 根目录迁移：

- `src/app/[locale]/app/**`
- `src/components/app/**`
- `src/hooks/**`
- 相关 `src/lib/projects/**`、`plate-scenes.ts` 等

## 依赖

- `@laper/loro` — 文档与 Plate
- `@laper/lorosync` — 实时同步
- `@laper/api-client` — 项目列表 / 社区 / 订阅
- `@laper/shared` — Supabase 会话与存储模式

## 开发（待接入 Vite）

```bash
# 过渡期请使用根目录
cd ..
npm run dev
```
