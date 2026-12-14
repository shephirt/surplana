// npm version hook: moves "Unveröffentlicht" under the new version in CHANGELOG.md.
//   node scripts/changelog.ts release      (called by `npm version`)
//   node scripts/changelog.ts extract 0.2.1 (prints the notes of a version; fails if missing)
import { readFileSync, writeFileSync } from "node:fs";
import { extractSection, releaseChangelog } from "../src/lib/changelog.ts";

const file = new URL("../CHANGELOG.md", import.meta.url);
const [command, arg] = process.argv.slice(2);
const text = readFileSync(file, "utf8");
try {
  if (command === "release") {
    const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    writeFileSync(file, releaseChangelog(text, version, new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date())));
    console.log(`CHANGELOG.md: Version ${version} angelegt.`);
  } else if (command === "extract" && arg) {
    const section = extractSection(text, arg);
    if (!section) throw new Error(`Kein Eintrag für Version ${arg} in CHANGELOG.md`);
    console.log(section);
  } else throw new Error("Aufruf: changelog.ts release | extract <version>");
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
