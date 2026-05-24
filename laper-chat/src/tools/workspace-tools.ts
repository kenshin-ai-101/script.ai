import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { tool } from "ai";
import { z } from "zod";

import { workspaceDir } from "../db/store.js";

function assertInWorkspace(root: string, target: string): string {
  const abs = resolve(root, target);
  const rel = relative(root, abs);
  if (rel.startsWith("..") || resolve(abs) === resolve(root, "..")) {
    throw new Error("path escapes workspace");
  }
  return abs;
}

export function createWorkspaceTools(input: {
  userId: string;
  projectId: string;
  sessionId: string;
}) {
  const root = workspaceDir(input.userId, input.projectId, input.sessionId);

  return {
    read_file: tool({
      description: "Read a file uploaded in the current chat session workspace",
      inputSchema: z.object({ path: z.string().min(1) }),
      execute: async ({ path }) => {
        const abs = assertInWorkspace(root, path);
        const text = readFileSync(abs, "utf8");
        const max = 32_000;
        if (text.length <= max) return { path, content: text };
        return {
          path,
          content: text.slice(0, max),
          truncated: true,
          total_chars: text.length,
        };
      },
    }),
    list_files: tool({
      description: "List files in the current session workspace",
      inputSchema: z.object({
        path: z.string().optional(),
      }),
      execute: async ({ path }) => {
        const dir = path ? assertInWorkspace(root, path) : root;
        const names = readdirSync(dir);
        return {
          path: path ?? ".",
          files: names.map((name) => {
            const abs = join(dir, name);
            const st = statSync(abs);
            return {
              name,
              type: st.isDirectory() ? "dir" : "file",
              size: st.isFile() ? st.size : undefined,
            };
          }),
        };
      },
    }),
    file_stat: tool({
      description: "File metadata in the session workspace",
      inputSchema: z.object({ path: z.string().min(1) }),
      execute: async ({ path }) => {
        const abs = assertInWorkspace(root, path);
        const st = statSync(abs);
        return {
          path,
          size: st.size,
          isFile: st.isFile(),
          isDirectory: st.isDirectory(),
          mtime: st.mtime.toISOString(),
        };
      },
    }),
    grep_workspace: tool({
      description: "Search session workspace files for a pattern",
      inputSchema: z.object({
        pattern: z.string().min(1),
        max_results: z.number().int().positive().max(50).optional(),
      }),
      execute: async ({ pattern, max_results }) => {
        const limit = max_results ?? 20;
        const hits: { path: string; line: number; text: string }[] = [];
        const walk = (dir: string) => {
          for (const name of readdirSync(dir)) {
            const abs = join(dir, name);
            const st = statSync(abs);
            if (st.isDirectory()) {
              walk(abs);
              continue;
            }
            if (!st.isFile()) continue;
            const text = readFileSync(abs, "utf8");
            const lines = text.split("\n");
            for (let i = 0; i < lines.length; i++) {
              if (!lines[i]!.includes(pattern)) continue;
              hits.push({
                path: relative(root, abs),
                line: i + 1,
                text: lines[i]!.slice(0, 200),
              });
              if (hits.length >= limit) return;
            }
          }
        };
        walk(root);
        return { pattern, matches: hits };
      },
    }),
  };
}
