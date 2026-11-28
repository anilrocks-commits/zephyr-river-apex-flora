import { createFileRoute } from "@tanstack/react-router";
import { auth } from "@/lib/auth/server";

function jsonError(message: string, status = 500): Response {
  return new Response(JSON.stringify({ message }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

async function run(request: Request): Promise<Response> {
  try {
    const res = await auth.handler(request);
    if (res.status < 500) return res;
    const text = await res.clone().text();
    if (text.trim()) return res;
    console.error("[auth] empty error", res.status, request.url);
    return jsonError("Sign-in failed before a login page could open.");
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sign-in failed";
    console.error("[auth]", err);
    return jsonError(message);
  }
}

export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: ({ request }) => run(request),
      POST: ({ request }) => run(request),
    },
  },
});