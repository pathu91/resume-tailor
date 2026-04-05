import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { parseResume } from "@/lib/parseResume";
import { scrapeJobDescription } from "@/lib/scrapeJob";
import { getDb } from "@/lib/db";
import { buildExperienceDb, buildProjectsDb, buildSystemPrompt, buildUserMessage } from "@/lib/resumePrompt";
import type { WorkExperience, Project } from "@/lib/types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  const formData = await req.formData();

  const resumeFile = formData.get("resume") as File | null;
  const experiencesJson = formData.get("experiences") as string;
  const projectsJson = formData.get("projects") as string;
  const jobUrl = formData.get("jobUrl") as string | null;
  const jobDescriptionDirect = formData.get("jobDescription") as string | null;
  const resumeLength = (formData.get("resumeLength") as string) || "auto";
  const fullName = (formData.get("fullName") as string) || "";

  if (!resumeFile && !formData.get("resumeText")) {
    return new Response(JSON.stringify({ error: "Resume is required." }), { status: 400 });
  }
  if (!jobUrl && !jobDescriptionDirect) {
    return new Response(JSON.stringify({ error: "Job URL or job description is required." }), { status: 400 });
  }

  // Parse resume
  let resumeText: string;
  try {
    if (resumeFile && resumeFile.size > 0) {
      resumeText = await parseResume(resumeFile);
    } else {
      resumeText = (formData.get("resumeText") as string) || "";
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to parse resume.";
    return new Response(JSON.stringify({ error: msg }), { status: 400 });
  }

  // Persist candidate profile so /api/tailor can access it later
  try {
    const db = getDb();
    db.prepare(`
      INSERT INTO candidate_profile (id, full_name, resume_text, updated_at)
      VALUES (1, ?, ?, unixepoch())
      ON CONFLICT(id) DO UPDATE SET
        full_name   = excluded.full_name,
        resume_text = excluded.resume_text,
        updated_at  = excluded.updated_at
    `).run(fullName, resumeText);
  } catch { /* non-fatal */ }

  // Get job description
  let jobDescription: string;
  try {
    if (jobDescriptionDirect && jobDescriptionDirect.trim().length > 50) {
      jobDescription = jobDescriptionDirect;
    } else if (jobUrl) {
      jobDescription = await scrapeJobDescription(jobUrl);
    } else {
      return new Response(JSON.stringify({ error: "Could not retrieve job description." }), { status: 400 });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to fetch job description.";
    return new Response(JSON.stringify({ error: msg }), { status: 400 });
  }

  let experiences: WorkExperience[] = [];
  try { if (experiencesJson) experiences = JSON.parse(experiencesJson); } catch { /* ignore */ }

  let projects: Project[] = [];
  try { if (projectsJson) projects = JSON.parse(projectsJson); } catch { /* ignore */ }

  const stream = await anthropic.messages.stream({
    model: "claude-opus-4-6",
    max_tokens: 4096,
    system: buildSystemPrompt(resumeLength),
    messages: [{ role: "user", content: buildUserMessage(resumeText, buildExperienceDb(experiences), buildProjectsDb(projects), jobDescription) }],
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      for await (const event of stream) {
        if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
          controller.enqueue(encoder.encode(event.delta.text));
        }
      }
      controller.close();
    },
    cancel() { stream.controller.abort(); },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Transfer-Encoding": "chunked",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
