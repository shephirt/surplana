import { test } from "node:test";
import assert from "node:assert/strict";
import { extractSection, releaseChangelog } from "../lib/changelog.ts";

const base = "# Changelog\n\n## [Unveröffentlicht]\n\n### Neu\n- Etwas\n\n## [0.1.0] – 2026-01-01\n\n### Neu\n- Alt\n";

test("releaseChangelog moves unreleased entries under the new version", () => {
  const out = releaseChangelog(base, "0.2.0", "2026-02-02");
  assert.match(out, /## \[Unveröffentlicht\]\n\n## \[0\.2\.0\] – 2026-02-02\n\n### Neu\n- Etwas/);
  assert.match(out, /## \[0\.1\.0\] – 2026-01-01/);
  assert.equal(extractSection(out, "0.2.0"), "### Neu\n- Etwas");
});

test("releaseChangelog refuses an empty unreleased section", () => {
  assert.throws(() => releaseChangelog("# C\n\n## [Unveröffentlicht]\n\n## [0.1.0] – x\n- a\n", "0.2.0", "d"));
  assert.throws(() => releaseChangelog("# C\n", "0.2.0", "d"));
});

test("extractSection finds exact versions only", () => {
  assert.equal(extractSection(base, "0.1.0"), "### Neu\n- Alt");
  assert.equal(extractSection(base, "0.1"), null);
  assert.equal(extractSection(base, "9.9.9"), null);
});
