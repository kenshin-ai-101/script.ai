import { requireUser } from "@/lib/laper-api-server/auth";
import { dispatchLaperApi, dispatchLaperPublic } from "@/lib/laper-api-server/router";
import { apiFail } from "@/lib/laper-api-server/response";

export const runtime = "nodejs";

async function handle(request: Request, pathSegments: string[]) {
  const path = pathSegments.join("/");
  if (!path) {
    return apiFail("Missing API path", 404);
  }

  if (path === "public/credit-config" && request.method === "GET") {
    return dispatchLaperPublic(path, request.method);
  }

  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;

  let body: Record<string, unknown> = {};
  if (request.method === "POST" || request.method === "PUT" || request.method === "PATCH") {
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      body = {};
    }
  }

  return dispatchLaperApi(path, auth.client, auth.user, body, request.method);
}

type RouteContext = { params: Promise<{ path: string[] }> };

export async function POST(request: Request, context: RouteContext) {
  const { path } = await context.params;
  return handle(request, path);
}

export async function GET(request: Request, context: RouteContext) {
  const { path } = await context.params;
  return handle(request, path);
}
