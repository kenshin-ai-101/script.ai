# Laper Agent (`@laper/agent`)

编剧副手（Screenwriting copilot）— 对接 `https://chat.laper.ai`（或本地 `laper-chat`）。

## 包结构

| 路径 | 说明 |
|------|------|
| `src/client` | `chat.laper.ai` REST（会话、历史消息、用量）+ Supabase JWT |
| `src/tools` | 客户端工具（对齐 chat.laper.ai）：`read_script`、`read_entities`、`edit_script`、`edit_entities` |
| `src/react` | `ScreenwritingAgentProvider`、`ScreenwritingChatPanel`、`useScreenwritingChat` |
| `src/server` | 共享工具：`buildDeepSeekMessages`、`loadDevServerEnv`（供 `laper-chat` 使用） |
| `src/laper_agent` | 旧 Python FastAPI 占位（保留，非主路径） |

系统提示词在 **`laper-chat`** 的 `script-agent.instructions.md`（与生产同步），不在本包内维护。

## 环境变量

| 变量 | 说明 |
|------|------|
| `NEXT_PUBLIC_LAPER_CHAT_URL` | 聊天 API 根地址。生产：`https://chat.laper.ai`；本地：`http://127.0.0.1:8090` |

Next 应用还需已配置的 Supabase，以便携带 `Authorization: Bearer` 调用 chat API。

## 在 monorepo 中使用

```bash
npm install

# 本地 chat（8090 — 见 ../laper-chat/README.md）
npm run dev:chat

# .env.local
# NEXT_PUBLIC_LAPER_CHAT_URL=http://127.0.0.1:8090

npm run dev
```

`edit_script` 在客户端改 Slate 节点后写入 Loro；`edit_entities` 写入人物 / 地点 / 节拍实体。请在 **Script** 视图下使用。

## Python 占位服务（旧）

```bash
cd laper-agent
python3.13 -m venv .venv && source .venv/bin/activate
pip install -e .
uvicorn laper_agent.main:app --reload --port 8090
```

勿与 `laper-chat`（默认 8090）同时占用同一端口。
