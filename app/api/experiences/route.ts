import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { WorkExperience } from "@/lib/types";

// GET /api/experiences — return all saved experiences
export async function GET() {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, company, role, start_date as startDate, end_date as endDate,
              description, outcomes FROM work_experiences ORDER BY created_at ASC`
    )
    .all() as WorkExperience[];
  return NextResponse.json(rows);
}

// POST /api/experiences — bulk-replace all experiences (full sync)
export async function POST(req: NextRequest) {
  const experiences: WorkExperience[] = await req.json();
  const db = getDb();

  const upsert = db.prepare(`
    INSERT INTO work_experiences (id, company, role, start_date, end_date, description, outcomes)
    VALUES (@id, @company, @role, @startDate, @endDate, @description, @outcomes)
    ON CONFLICT(id) DO UPDATE SET
      company     = excluded.company,
      role        = excluded.role,
      start_date  = excluded.start_date,
      end_date    = excluded.end_date,
      description = excluded.description,
      outcomes    = excluded.outcomes
  `);

  // Delete rows that are no longer in the list
  const incomingIds = experiences.map((e) => e.id);
  const existing = db
    .prepare("SELECT id FROM work_experiences")
    .all() as { id: string }[];
  const toDelete = existing.filter((r) => !incomingIds.includes(r.id));

  const del = db.prepare("DELETE FROM work_experiences WHERE id = ?");
  const syncAll = db.transaction(() => {
    for (const { id } of toDelete) del.run(id);
    for (const exp of experiences) upsert.run(exp);
  });
  syncAll();

  return NextResponse.json({ ok: true });
}
