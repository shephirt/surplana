const UNRELEASED = "## [Unveröffentlicht]";
const EMPTY_UNRELEASED = `${UNRELEASED}\n\n`;

/** Moves the "Unveröffentlicht" section under a new version heading and starts a fresh, empty one. */
export function releaseChangelog(text: string, version: string, date: string): string {
  const start = text.indexOf(UNRELEASED);
  if (start < 0) throw new Error(`Abschnitt "${UNRELEASED}" fehlt in CHANGELOG.md`);
  const bodyStart = start + UNRELEASED.length;
  const next = text.indexOf("\n## [", bodyStart);
  const body = text.slice(bodyStart, next < 0 ? undefined : next).trim();
  if (!body) throw new Error("Unter „Unveröffentlicht“ steht nichts. Bitte zuerst Änderungen eintragen.");
  const rest = next < 0 ? "" : text.slice(next + 1);
  return `${text.slice(0, start)}${EMPTY_UNRELEASED}## [${version}] – ${date}\n\n${body}\n\n${rest}`.replace(/\n{3,}/g, "\n\n").replace(/\n*$/, "\n");
}

/** Returns the body of the section for `version`, or null if missing or empty. */
export function extractSection(text: string, version: string): string | null {
  const heading = new RegExp(`^## \\[${version.replace(/\./g, "\\.")}\\][^\\n]*$`, "m").exec(text);
  if (!heading) return null;
  const from = heading.index + heading[0].length;
  const next = text.indexOf("\n## [", from);
  const body = text.slice(from, next < 0 ? undefined : next).trim();
  return body || null;
}
