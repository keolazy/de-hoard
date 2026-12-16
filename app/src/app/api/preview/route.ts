import { handlePreviewRequest } from "@/lib/local-preview";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(request: Request) {
  return handlePreviewRequest(request);
}
