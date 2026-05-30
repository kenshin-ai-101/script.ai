import { z } from "zod";

/** Remote Supabase projects (uuid) or local IndexedDB projects (`local_<uuid>`). */
const CHAT_PROJECT_ID_RE =
  /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|local_[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;

export const chatProjectIdSchema = z
  .string()
  .min(1)
  .refine((id) => CHAT_PROJECT_ID_RE.test(id.trim()), {
    message: "Invalid project id",
  });

export const chatApiEnvelopeSchema = z.object({
  code: z.literal("ok"),
  data: z.unknown(),
  message: z.string().optional(),
  request_id: z.string().optional(),
});

export const chatSessionSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid().optional(),
  project_id: chatProjectIdSchema,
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

/** Stored + AI SDK message ids (AI SDK uses short strings, not RFC uuid). */
export const chatMessageIdSchema = z.string().min(1);

export const chatMessageSchema = z.object({
  id: chatMessageIdSchema,
  session_id: z.string().uuid(),
  role: z.enum(["system", "user", "assistant", "tool"]),
  content: z.unknown(),
  created_at: z.string().optional(),
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;

export const chatUsageSchema = z.object({
  period: z.string().optional(),
  tier: z.enum(["junior", "senior", "master"]).optional(),
  count: z.number().int().nonnegative().optional(),
  limit: z.number().int().nonnegative().optional(),
  remaining: z.number().int().nonnegative().optional(),
  allowed: z.boolean().optional(),
  total_tokens: z.number().optional(),
  input_tokens: z.number().optional(),
  output_tokens: z.number().optional(),
  input_cached_tokens: z.number().optional(),
  model: z.string().optional(),
});

export type ChatUsage = z.infer<typeof chatUsageSchema>;
