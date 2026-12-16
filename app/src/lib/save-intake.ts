export type SourcePlatform = "tiktok" | "instagram";

export interface ParsedSaveUrl {
  source_platform: SourcePlatform;
  source_url: string;
}

export function parseSaveUrl(value: string): ParsedSaveUrl {
  let source_url = value.trim();

  let url: URL;
  try {
    url = new URL(source_url);
  } catch {
    throw new Error("Paste a TikTok or Instagram link.");
  }

  if (url.protocol !== "https:" || url.username || url.password || url.port || source_url.includes("\\")) {
    throw new Error("Paste an HTTPS TikTok or Instagram video link.");
  }
  url.search = "";
  url.hash = "";
  source_url = url.toString();
  const host = url.hostname;
  if ((["tiktok.com", "www.tiktok.com", "m.tiktok.com"].includes(host) &&
    /^\/(?:@[^/\s]+\/video\/\d+|t\/[A-Za-z0-9_-]+)\/?$/.test(url.pathname)) ||
    (["vm.tiktok.com", "vt.tiktok.com"].includes(host) && /^\/[A-Za-z0-9_-]+\/?$/.test(url.pathname))) {
    return { source_platform: "tiktok", source_url };
  }

  if (["instagram.com", "www.instagram.com"].includes(host) &&
    /^\/(?:reel|reels|p)\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) {
    return { source_platform: "instagram", source_url };
  }

  throw new Error("Paste a TikTok or Instagram link.");
}
