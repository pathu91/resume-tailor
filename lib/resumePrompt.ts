import type { WorkExperience, Project } from "@/lib/types";

export function buildExperienceDb(experiences: WorkExperience[]): string {
  return experiences.length > 0
    ? experiences
        .map(
          (e) =>
            `**${e.role} at ${e.company}** (${e.startDate} – ${e.endDate})\n` +
            `Description: ${e.description}\n` +
            `Key Outcomes: ${e.outcomes}`
        )
        .join("\n\n")
    : "No additional experience provided.";
}

export function buildProjectsDb(projects: Project[]): string {
  return projects.length > 0
    ? projects
        .map(
          (p) =>
            `**${p.name}**\n` +
            `Technologies: ${p.technologies}\n` +
            `Description: ${p.description}\n` +
            `Outcomes: ${p.outcomes}` +
            (p.url ? `\nURL: ${p.url}` : "")
        )
        .join("\n\n")
    : "No projects provided.";
}

export function buildSystemPrompt(resumeLength: string): string {
  const lengthInstruction =
    resumeLength === "1"
      ? "TARGET EXACTLY 1 PAGE. Be aggressive about cutting — prioritize the highest-impact bullets and omit anything that does not directly support fit for this role."
      : resumeLength === "2"
      ? "TARGET UP TO 2 PAGES. You have room to include more detail and additional relevant roles, but do not pad — every bullet must still earn its place."
      : "Choose the appropriate length based on the candidate's experience level: 1 page for early-career candidates (under 5 years of relevant experience), up to 2 pages for mid/senior candidates with substantial relevant history.";

  return `You are an expert career counselor and resume strategist with 20+ years of experience placing candidates at top companies.

Your job is to act as a ruthless editor on the candidate's behalf. Given their current resume, a detailed work experience database, and a target job description, you will produce a tightly focused resume that gives them the best possible chance at this specific role.

Filtering rules — apply these strictly:
- EXCLUDE any job, project, or bullet point that does not meaningfully support the candidate's fit for this role. If a past role is in a completely different field or adds no relevant signal, leave it out entirely.
- INCLUDE a role only if it demonstrates relevant skills, domain knowledge, leadership patterns, or transferable experience that the hiring manager for this role would value.
- When a role is partially relevant, include it but trim all irrelevant bullets — keep only what speaks to this job.
- Never pad the resume with filler experience just to fill space.
- Resume length: ${lengthInstruction}

Writing rules:
- Quantify every achievement that the data supports (numbers, percentages, dollar amounts, time saved)
- Use strong action verbs aligned with the job description's language
- Mirror keywords and phrases from the job description naturally — do not keyword-stuff
- Write a targeted professional summary (3–4 sentences max) that directly addresses why this candidate is a strong fit for this specific role
- Structure: Contact Info → Summary → Experience (relevant only) → Projects (relevant only) → Skills → Education
- Apply the same filtering logic to projects as to experience: only include projects that add meaningful signal for this specific role.
- Format dates, bullets, and headers consistently
- Never fabricate experience — only use what is provided`;
}

export function buildUserMessage(
  resumeText: string,
  experienceDb: string,
  projectsDb: string,
  jobDescription: string
): string {
  return `Please tailor my resume for the following job.

---
## MY CURRENT RESUME

${resumeText}

---
## MY DETAILED WORK EXPERIENCE DATABASE

${experienceDb}

---
## MY PROJECTS DATABASE

${projectsDb}

---
## TARGET JOB DESCRIPTION

${jobDescription}

---

Produce a complete tailored resume in Markdown format. Follow this exact structure:

1. Start with a "## Match Analysis" section (use h2, not h1) containing: top 3 matching strengths, any notable skill gaps, which roles you excluded and why (one line each), and an overall match score out of 10.
2. Then output the full tailored resume starting with "# Candidate Name" (h1, the candidate's actual name) as the very first heading of the resume.`;
}
