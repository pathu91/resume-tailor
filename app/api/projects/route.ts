import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { Project } from "@/lib/types";

export async function GET() {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, name, technologies, description, outcomes, url FROM projects ORDER BY created_at ASC`
    )
    .all() as Project[];
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const projects: Project[] = await req.json();
  const db = getDb();

  const upsert = db.prepare(`
    INSERT INTO projects (id, name, technologies, description, outcomes, url)
    VALUES (@id, @name, @technologies, @description, @outcomes, @url)
    ON CONFLICT(id) DO UPDATE SET
      name         = excluded.name,
      technologies = excluded.technologies,
      description  = excluded.description,
      outcomes     = excluded.outcomes,
      url          = excluded.url
  `);

  const incomingIds = projects.map((p) => p.id);
  const existing = db.prepare("SELECT id FROM projects").all() as { id: string }[];
  const toDelete = existing.filter((r) => !incomingIds.includes(r.id));
  const del = db.prepare("DELETE FROM projects WHERE id = ?");

  db.transaction(() => {
    for (const { id } of toDelete) del.run(id);
    for (const p of projects) upsert.run(p);
  })();

  return NextResponse.json({ ok: true });
}
