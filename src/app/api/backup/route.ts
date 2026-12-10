import { NextResponse } from "next/server";
import { ensureDatabase, pool } from "@/lib/db";
import { loadAll } from "@/lib/data";
import { BACKUP_FORMAT, BACKUP_VERSION, resetAll, restoreBackup, validateBackup, type BackupPayload } from "@/lib/backup";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    await ensureDatabase();
    const body = { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data: await loadAll(pool) };
    const stamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(JSON.stringify(body, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="surplana-backup-${stamp}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Backup export failed", error);
    return NextResponse.json({ error: "Sicherung konnte nicht erstellt werden." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Die Datei ist kein gültiges JSON." }, { status: 400 });
  }
  const problem = validateBackup(body);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  try {
    await ensureDatabase();
    await restoreBackup(pool, (body as { data: BackupPayload }).data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Backup import failed", error);
    return NextResponse.json({ error: "Import fehlgeschlagen. Die bestehenden Daten wurden nicht verändert." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  let body: { confirm?: string } = {};
  try { body = await request.json(); } catch { /* handled below */ }
  if (body.confirm !== "ZURÜCKSETZEN") return NextResponse.json({ error: "Bestätigung fehlt." }, { status: 400 });
  try {
    await ensureDatabase();
    await resetAll(pool);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Reset failed", error);
    return NextResponse.json({ error: "Zurücksetzen fehlgeschlagen. Die Daten wurden nicht verändert." }, { status: 500 });
  }
}
