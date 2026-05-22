# laper-lorosync

高性能剧本 CRDT 协作同步（对齐生产环境 `lorosync.laper.ai` 协议）。

## 包

- **`@laper/lorosync`** — 浏览器端 `LoroProjectSession`、WebSocket 客户端、同页 Tab 广播
- **`server/dev-server.mjs`** — 本地开发 WS 服务

## 开发

```bash
# 在 monorepo 根目录
npm run dev:lorosync
```

或在本目录：

```bash
npm run dev
```

默认 `ws://127.0.0.1:8787`。在根 `.env.local` 设置：

```bash
NEXT_PUBLIC_LORO_SYNC_URL=ws://127.0.0.1:8787
```

## 数据目录

快照 JSON：`dev-data/`（本包内）。旧路径 `dev-data/lorosync` 仍会在读取时迁移。

## 依赖

- `@laper/loro` — 文档与 Plate 文本
- `@laper/shared` — JWT、`app-storage` URL 策略
