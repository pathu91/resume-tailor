import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import path from "path";
import { getDb } from "@/lib/db";
import { scrapeJobDescription } from "@/lib/scrapeJob";
import { buildExperienceDb, buildProjectsDb, buildSystemPrompt, buildUserMessage } from "@/lib/resumePrompt";
import { generateResumePdf } from "@/lib/generatePdf";
import type { WorkExperience, Project } from "@/lib/types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const PDF_OUTPUT_DIR = path.join(process.cwd(), "tailored-resumes");

export async function POST(req: NextRequest) {
  const { jobUrl, resumeLength = "auto" } = await req.json();

  if (!jobUrl) {
    return NextResponse.json({ error: "jobUrl is required." }, { status: 400 });
  }

  const db = getDb();

  // Load candidate profile
  const profile = db
    .prepare("SELECT full_name, resume_text FROM candidate_profile WHERE id = 1")
    .get() as { full_name: string; resume_text: string } | undefined;

  if (!profile?.resume_text) {
    return NextResponse.json(
      { error: "No resume found. Please run through the app first to save your resume." },
      { status: 400 }
    );
  }

  // Load experiences and projects from DB
  const experiences = db
    .prepare("SELECT id, company, role, start_date as startDate, end_date as endDate, description, outcomes FROM work_experiences ORDER BY created_at ASC")
    .all() as WorkExperience[];

  const projects = db
    .prepare("SELECT id, name, technologies, description, outcomes, url FROM projects ORDER BY created_at ASC")
    .all() as Project[];

  // Scrape job description
  let jobDescription: string;
  try {
    jobDescription = await scrapeJobDescription(jobUrl);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to fetch job description.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  // Call Claude (non-streaming — we need the full text before generating the PDF)
  let markdown: string;
  try {
    const message = await anthropic.messages.create({
      model: "claude-opus-4-6",
      max_tokens: 4096,
      system: buildSystemPrompt(resumeLength),
      messages: [{
        role: "user",
        content: buildUserMessage(
          profile.resume_text,
          buildExperienceDb(experiences),
          buildProjectsDb(projects),
          jobDescription
        ),
      }],
    });

    const block = message.content.find((b) => b.type === "text");
    markdown = block?.type === "text" ? block.text : "";
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Claude request failed.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  // Generate PDF
  let pdfPath: string;
  try {
    pdfPath = await generateResumePdf(markdown, profile.full_name, PDF_OUTPUT_DIR);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "PDF generation failed.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  // Save to history
  try {
    db.prepare(`
      INSERT INTO history (id, resume_name, job_url, tailored_resume, created_at)
      VALUES (?, ?, ?, ?, unixepoch())
    `).run(Math.random().toString(36).slice(2), profile.full_name || "Resume", jobUrl, markdown);
  } catch { /* non-fatal */ }

  return NextResponse.json({ pdfPath, markdown });
}
