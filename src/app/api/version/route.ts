import { NextResponse } from "next/server";
import { APP_VERSION, RELEASES_URL, REPO_URL, isNewerVersion } from "@/lib/version";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const API = "https://api.github.com/repos/shephirt/surplana/releases/latest";
const TTL = 6 * 60 * 60 * 1000;
let cache: { at: number; latest: string | null; url: string } | null = null;

/**
 * Current version plus an optional update check. The check runs on the server (the browser never contacts GitHub),
 * is cached for 6 hours and can be turned off with UPDATE_CHECK=false.
 */
export async function GET() {
  const base = { version: APP_VERSION, repoUrl: REPO_URL, releasesUrl: RELEASES_URL };
  if (process.env.UPDATE_CHECK === "false") return NextResponse.json({ ...base, checked: false });
  if (!cache || Date.now() - cache.at > TTL) {
    try {
      const response = await fetch(API, { headers: { Accept: "application/vnd.github+json", "User-Agent": "surplana-update-check" }, signal: AbortSignal.timeout(5000) });
      if (response.status === 404) cache = { at: Date.now(), latest: null, url: RELEASES_URL };
      else if (response.ok) { const body = await response.json(); cache = { at: Date.now(), latest: String(body.tag_name ?? ""), url: String(body.html_url ?? RELEASES_URL) }; }
      else throw new Error(`HTTP ${response.status}`);
    } catch (error) {
      console.warn("Update check failed", error);
      return NextResponse.json({ ...base, checked: false });
    }
  }
  const latest = cache.latest || null;
  return NextResponse.json({ ...base, checked: true, latest, updateAvailable: latest ? isNewerVersion(latest, APP_VERSION) : false, releaseUrl: cache.url });
}
