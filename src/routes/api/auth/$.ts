import { createFileRoute } from "@tanstack/react-router";
import { auth } from "@/lib/auth/server";
import { getSql } from "@/lib/db";

function jsonError(message: string, status = 500): Response {
  return new Response(JSON.stringify({ message }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

async function run(request: Request): Promise<Response> {
  if (request.method === "POST" && new URL(request.url).pathname.includes("sign-in")) {
    try {
      const sql = await getSql();
      const rows = await sql<{ ok: number }>`select 1 as ok`;
      if (!rows[0]) return jsonError("Database check returned no rows");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Database failed";
      console.error("[auth] db", err);
      return jsonError(`Database is not ready: ${message}`);
    }
  }
  try {
    const res = await auth.handler(request);
    if (res.status < 500) return res;
    const text = await res.clone().text();
    if (text.trim()) return res;
    const headers = Object.fromEntries(res.headers.entries());
    return jsonError(
      `Sign-in failed (${res.status}). ${JSON.stringify(headers).slice(0, 500)}`,
    );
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