export const REPO_URL = "https://github.com/shephirt/surplana";
export const RELEASES_URL = `${REPO_URL}/releases`;
export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "dev";

/** Parses "v1.2.3" / "1.2.3" (pre-release suffix ignored for ordering). Returns null if not a version. */
export function parseVersion(value: string): [number, number, number] | null {
  const m = /^v?(\d+)\.(\d+)\.(\d+)/.exec(value.trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** True if `latest` is a newer version than `current`. Unparseable input never counts as newer. */
export function isNewerVersion(latest: string, current: string): boolean {
  const a = parseVersion(latest), b = parseVersion(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}
