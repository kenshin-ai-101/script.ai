# Laper-backend

生产环境 API 服务（目标：**Go · Gin · Supabase REST · Goroutine Pool**）。

## 目录

| 路径 | 说明 |
|------|------|
| [`go/`](go/) | Go 服务占位（`cmd/server`） |
| [`node-api/`](node-api/) | 过渡期 Node 实现（`@laper/backend-api`），当前由根目录 Next `/api/v1` 挂载 |

## 本地 API（过渡期）

在 monorepo 根目录：

```bash
NEXT_PUBLIC_APP_STORAGE_MODE=aligned
NEXT_PUBLIC_LAPER_API_URL=http://localhost:3000
npm run dev
```

请求走 `http://localhost:3000/api/v1/*`，实现位于 `node-api/src/`。

## Go 服务（待实现）

```bash
cd go
go run ./cmd/server
```

默认监听 `:8080`，健康检查 `GET /health`。
