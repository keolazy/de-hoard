export type SourcePlatform = "tiktok" | "instagram";

export interface ParsedSaveUrl {
  source_platform: SourcePlatform;
  source_url: string;
}

export function parseSaveUrl(value: string): ParsedSaveUrl {
  const source_url = value.trim();

  let url: URL;
  try {
    url = new URL(source_url);
  } catch {
    throw new Error("Paste a TikTok or Instagram link.");
  }

  const host = url.hostname.replace(/^www\./, "");
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) {
    return { source_platform: "tiktok", source_url };
  }

  if (host === "instagram.com" || host.endsWith(".instagram.com")) {
    return { source_platform: "instagram", source_url };
  }

  throw new Error("Paste a TikTok or Instagram link.");
}
