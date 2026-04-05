import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

// GET /api/history/:id — fetch full tailored resume
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM history WHERE id = ?")
    .get(id) as { tailored_resume: string; resume_name: string; job_url: string; created_at: number } | undefined;

  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row);
}

// DELETE /api/history/:id
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  db.prepare("DELETE FROM history WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
