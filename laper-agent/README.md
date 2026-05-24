# Laper Agent (`@laper/agent`)

编剧副手（Screenwriting copilot）— 对接生产环境 `https://chat.laper.ai`，或在本地用开发服务器调试。

## 包结构

| 路径 | 说明 |
|------|------|
| `src/client` | `chat.laper.ai` REST（会话、历史消息、用量）+ Supabase JWT |
| `src/tools` | 客户端工具（对齐 chat.laper.ai）：`read_script`（outline=场次列表）、`read_entities`（含 `project_meta`）、`edit_script`、`edit_entities` |
| `src/prompts` | System prompt + 六阶段创作流程（真实故事→剧本，与线上一致） |
| `src/react` | `ScreenwritingAgentProvider`、`ScreenwritingChatPanel`、`useScreenwritingChat` |
| `src/server` | 可选本地 Hono 服务（`POST /v1/chat` SSE，DeepSeek 兼容 API） |
| `src/laper_agent` | 旧 Python FastAPI 占位（保留，非主路径） |

## 环境变量

| 变量 | 说明 |
|------|------|
| `NEXT_PUBLIC_LAPER_CHAT_URL` | 聊天 API 根地址。生产：`https://chat.laper.ai`；本地 dev：`http://127.0.0.1:8090` |
| `DEEPSEEK_API_KEY` | 仅本地 `npm run dev:agent` 需要 |
| `DEEPSEEK_BASE_URL` | 可选，默认 `https://api.deepseek.com` |
| `DEEPSEEK_MODEL` | 可选，默认 `deepseek-chat` |

Next 应用还需已配置的 Supabase（`NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`），以便携带 `Authorization: Bearer` 调用生产 chat API。

## 在 monorepo 中使用

根目录已加入 workspace 依赖 `@laper/agent`。剧本页写作侧栏的 **Laper AI** 按钮会打开编剧副手面板。

`edit_script` 在客户端改 Slate 节点后，经 `writePlate` → `commitPlate` 写入 Loro 并 `syncScenesFromPlate` 同步场景表。请在 **Script** 视图下使用（需已加载 `plateValue`）。

`edit_entities` 写入人物 / 地点 / 节拍实体；`replan_beat_timing` 按总时长（分钟）重排节拍的 `startTime`/`endTime`。UI 会在工具完成后显示状态芯片（如「已查阅剧本全文」）。

本地 dev 的 system prompt 内含六阶段流程：项目扫描 → 目标格式 → 建人物地点 → 戏剧化改编 → 节拍表 → 迭代精修。

```bash
# 安装依赖（根目录）
npm install

# 本地 chat（8090，Mastra + /v1 — 见 ../laper-chat/README.md）
npm run dev:chat

# 指向本地 chat（.env.local）
# NEXT_PUBLIC_LAPER_CHAT_URL=http://127.0.0.1:8090
# SUPABASE_JWT_SECRET=...
# DEEPSEEK_API_KEY=...

**注意**：改 `.env.local` 后需同时重启 `npm run dev` 与 `npm run dev:agent`。若只跑 Next 不跑 `dev:agent`，或 8090 进程启动时没有 `DEEPSEEK_API_KEY`，发送故事会无回复（`/v1/chat` 500）。

npm run dev
```

## Python 占位服务（旧）

```bash
cd laper-agent
python3.13 -m venv .venv && source .venv/bin/activate
pip install -e .
uvicorn laper_agent.main:app --reload --port 8090
```

TypeScript 开发服务器与 Python 默认端口相同，请勿同时占用 8090。
