import { z } from "zod";

export const chatApiEnvelopeSchema = z.object({
  code: z.literal("ok"),
  data: z.unknown(),
  message: z.string().optional(),
  request_id: z.string().optional(),
});

export const chatSessionSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid().optional(),
  project_id: z.string().uuid(),
  title: z.string(),
  title_source: z.string().optional(),
  model: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
  deleted_at: z.string().nullable().optional(),
});

export type ChatSession = z.infer<typeof chatSessionSchema>;

export const chatSessionSummarySchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  model: z.string(),
  updated_at: z.string(),
  msg_count: z.number().int().nonnegative(),
});

export type ChatSessionSummary = z.infer<typeof chatSessionSummarySchema>;

export const chatMessageSchema = z.object({
  id: z.string().uuid(),
  session_id: z.string().uuid(),
  role: z.enum(["system", "user", "assistant", "tool"]),
  content: z.unknown(),
  created_at: z.string().optional(),
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;

export const chatUsageSchema = z.object({
  period: z.string().optional(),
  total_tokens: z.number().optional(),
  input_tokens: z.number().optional(),
  output_tokens: z.number().optional(),
  input_cached_tokens: z.number().optional(),
  model: z.string().optional(),
});

export type ChatUsage = z.infer<typeof chatUsageSchema>;
