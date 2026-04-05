import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getDb } from "@/lib/db";
import { buildExperienceDb, buildProjectsDb } from "@/lib/resumePrompt";
import type { WorkExperience, Project } from "@/lib/types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  const body = await req.json();
  const questions: string[] = body.questions ?? [];
  const jobTitle: string = body.jobTitle ?? "";
  const company: string = body.company ?? "";

  if (!questions.length) {
    return NextResponse.json({ answers: [] });
  }

  const db = getDb();

  const profile = db
    .prepare("SELECT full_name, resume_text FROM candidate_profile WHERE id = 1")
    .get() as { full_name: string; resume_text: string } | undefined;

  const experiences = db
    .prepare("SELECT id, company, role, start_date as startDate, end_date as endDate, description, outcomes FROM work_experiences ORDER BY created_at ASC")
    .all() as WorkExperience[];

  const projects = db
    .prepare("SELECT id, name, technologies, description, outcomes, url FROM projects ORDER BY created_at ASC")
    .all() as Project[];

  const experienceDb = buildExperienceDb(experiences);
  const projectsDb = buildProjectsDb(projects);

  const systemPrompt = `You are helping ${profile?.full_name || "a candidate"} fill out a job application for ${jobTitle ? `${jobTitle}${company ? ` at ${company}` : ""}` : "a position"}.

Answer each question concisely and professionally, drawing only from the candidate's actual background below. Never fabricate details.

## CANDIDATE RESUME
${profile?.resume_text || "Not available."}

## WORK EXPERIENCE
${experienceDb}

## PROJECTS
${projectsDb}`;

  const userMessage = `Answer each of the following application questions. Return ONLY a JSON array of strings in the same order as the questions. No explanation, no markdown — just the raw JSON array.

Questions:
${questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}`;

  try {
    const message = await anthropic.messages.create({
      model: "claude-opus-4-6",
      max_tokens: 2048,
      system: systemPrompt,
      messages: [{ role: "user", content: userMessage }],
    });

    const block = message.content.find((b) => b.type === "text");
    const raw = block?.type === "text" ? block.text.trim() : "[]";

    // Extract JSON array from response (Claude may wrap it in markdown fences)
    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    const answers: string[] = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

    return NextResponse.json({ answers });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Claude request failed.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
