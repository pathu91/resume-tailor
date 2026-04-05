import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { randomUUID } from "crypto";

export interface HistoryItem {
  id: string;
  resume_name: string;
  job_url: string;
  created_at: number;
}

// GET /api/history — list (no full resume text, just metadata)
export async function GET() {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, resume_name, job_url, created_at
       FROM history ORDER BY created_at DESC LIMIT 50`
    )
    .all() as HistoryItem[];
  return NextResponse.json(rows);
}

// POST /api/history — save a generated resume
export async function POST(req: NextRequest) {
  const { resumeName, jobUrl, tailoredResume } = await req.json();
  const db = getDb();
  const id = randomUUID();
  db.prepare(
    `INSERT INTO history (id, resume_name, job_url, tailored_resume)
     VALUES (?, ?, ?, ?)`
  ).run(id, resumeName ?? "", jobUrl ?? "", tailoredResume);
  return NextResponse.json({ id });
}
