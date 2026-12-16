// Existing browser-local preview cards remain viewable. All new processing must use
// the signed-in queue so it goes through the database-enforced credit ledger.
export async function handlePreviewRequest(request: Request, mode = process.env.NODE_ENV): Promise<Response> {
  const respond = (body: unknown, status: number) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  if (mode !== "development") return respond({ error: "Not found" }, 404);
  const endpoint = new URL(request.url);
  let browserOrigin: URL;
  try { browserOrigin = new URL(request.headers.get("host") ? `${endpoint.protocol}//${request.headers.get("host")}` : endpoint.origin); }
  catch { return respond({ error: "Invalid preview host." }, 403); }
  if (!["localhost", "127.0.0.1", "[::1]"].includes(browserOrigin.hostname) || request.headers.get("origin") !== browserOrigin.origin) {
    return respond({ error: "Preview requests must come from this localhost app." }, 403);
  }
  return respond({ error: "Sign in with Google to process videos with your 3 free credits.", signInUrl: "/onboarding" }, 401);
}
