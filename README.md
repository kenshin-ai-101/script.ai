# Script - AI-Powered Screenplay Creation Platform

A monorepo for [Script](https://laper.ai) — an intelligent screenplay writing platform with real-time collaboration, AI assistance, and multi-language support.

## Features

### Core Writing Experience
- **Screenplay Editor** — Professional screenplay editing with scene management, character tracking, and beat sheet support
- **Project Management** — Create, organize, and manage screenplay projects with cover cards and action menus
- **Writing Statistics** — Track writing progress and statistics
- **Community** — Browse and share screenplays with the community

### AI Integration
- **Script Agent** — AI-powered assistant for screenplay creation and enhancement
- **Smart Suggestions** — Context-aware writing assistance and prompts
- **Starter Chips** — Quick-start prompts for common screenplay scenarios

### Real-time Collaboration
- **Loro CRDT Sync** — Conflict-free real-time synchronization across browsers
- **IndexedDB Storage** — Local-first data persistence
- **Cross-device Access** — Seamless workflow across multiple devices

### Multi-language Support
- English, Chinese (中文), Spanish (Español)
- Locale-aware routing and content

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 (App Router) |
| UI | React 19, Tailwind CSS v4, shadcn/ui |
| Motion | Framer Motion |
| Icons | Lucide React |
| Real-time Sync | Loro CRDT (WASM) |
| Auth | Supabase (Google OAuth) |
| Rich Text | Slate editor |
| 3D Effects | Three.js (OGL) |

## Project Structure

```
laper-ai/
├── src/
│   ├── app/[locale]/           # Localized routes (en, zh, es)
│   ├── components/
│   │   ├── app/                # App shell, editor, project views
│   │   ├── waves/              # Canvas background effects
│   │   └── ...
│   └── lib/                    # Supabase clients, utilities
├── laper-app/                  # Standalone app (in progress)
├── laper-agent/                # AI agent services
├── laper-lorosync/             # Real-time sync server
├── laper-chat/                 # Chat services (Mastra + Hono)
├── laper-backend/              # Backend API (Go + Node API)
└── packages/                  # Shared packages (@laper/*)
```

## Getting Started

### Prerequisites

- Node.js 20+
- npm or pnpm

### Installation

```bash
npm install
```

### Development

```bash
# Start the main app (localhost:3000)
npm run dev

# Start lorosync server (script sync)
npm run dev:lorosync

# Start chat/agent services
npm run dev:chat
```

### Environment Setup

1. Copy `.env.example` to `.env.local`
2. Configure Supabase credentials for authentication
3. Set appropriate API URLs for local/remote services

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed architecture documentation.

## Recent Updates

- **Jun 2026** — New chat view with 5 starter chips, improved writing statistics
- **App Optimization** — Script agent integration, scene/beat/character panel improvements
- **Data Sync** — Loro sync fixes for multi-device scenarios
- **Storage** — IndexedDB-based local storage with cloud sync

## Documentation

- [Architecture](./ARCHITECTURE.md) — System design and data flow
- [Tech Stack](./tech-stack.md) — Detailed technology choices

## License

Private — All rights reserved.