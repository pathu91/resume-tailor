import { load } from "cheerio";

/**
 * Fetch and extract meaningful text from a job posting URL.
 * Handles JS-rendered job boards (Ashby, Greenhouse, Lever) via their APIs,
 * then falls back to HTML scraping for everything else.
 */
export async function scrapeJobDescription(url: string): Promise<string> {
  const parsed = new URL(url);
  const host = parsed.hostname;

  if (host === "jobs.ashbyhq.com") return scrapeAshby(parsed);
  if (host.includes("greenhouse.io")) return scrapeGreenhouse(parsed);
  if (host === "jobs.lever.co") return scrapeLever(parsed);

  return scrapeHtml(url);
}

// ── Ashby ─────────────────────────────────────────────────────────────────────
// URL: https://jobs.ashbyhq.com/<org>/<uuid>[/application]
async function scrapeAshby(url: URL): Promise<string> {
  const parts = url.pathname.replace(/^\//, "").split("/");
  const org = parts[0];
  const jobPostingId = parts[1];
  if (!org || !jobPostingId) throw new Error("Could not parse Ashby job ID from URL.");

  const res = await fetch(
    "https://jobs.ashbyhq.com/api/non-user-graphql?op=ApiJobPosting",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        operationName: "ApiJobPosting",
        variables: { organizationHostedJobsPageName: org, jobPostingId },
        query: `query ApiJobPosting($organizationHostedJobsPageName: String!, $jobPostingId: String!) {
          jobPosting(organizationHostedJobsPageName: $organizationHostedJobsPageName, jobPostingId: $jobPostingId) {
            id title descriptionHtml locationName
          }
        }`,
      }),
      signal: AbortSignal.timeout(15000),
    }
  );

  if (!res.ok) {
    throw new Error(
      `Ashby returned ${res.status}. Try pasting the job description directly.`
    );
  }

  const data = await res.json();
  const job = data?.data?.jobPosting;

  if (!job) {
    throw new Error(
      "Ashby returned an empty job posting. Try pasting the description directly."
    );
  }

  const descText = htmlToText(job.descriptionHtml ?? "");
  return clean(
    `${job.title ? `Role: ${job.title}\n` : ""}` +
    `${job.locationName ? `Location: ${job.locationName}\n` : ""}` +
    `\n${descText}`
  );
}

// ── Greenhouse ────────────────────────────────────────────────────────────────
// URL: https://boards.greenhouse.io/<board>/jobs/<id>
//   or https://job-boards.greenhouse.io/<board>/jobs/<id>
async function scrapeGreenhouse(url: URL): Promise<string> {
  const parts = url.pathname.replace(/^\//, "").split("/");
  // pathname: /<board>/jobs/<id>
  const board = parts[0];
  const jobId = parts[2];
  if (!board || !jobId) throw new Error("Could not parse Greenhouse job ID from URL.");

  const res = await fetch(
    `https://boards-api.greenhouse.io/v1/boards/${board}/jobs/${jobId}`,
    { signal: AbortSignal.timeout(15000) }
  );

  if (!res.ok) {
    throw new Error(
      `Greenhouse API returned ${res.status}. Try pasting the job description directly.`
    );
  }

  const job = await res.json();
  const title = job?.title ?? "";
  const location = job?.location?.name ?? "";
  const descHtml = job?.content ?? "";
  const descText = htmlToText(descHtml);

  return clean(`${title ? `Role: ${title}\n` : ""}${location ? `Location: ${location}\n` : ""}\n${descText}`);
}

// ── Lever ─────────────────────────────────────────────────────────────────────
// URL: https://jobs.lever.co/<org>/<uuid>
async function scrapeLever(url: URL): Promise<string> {
  const parts = url.pathname.replace(/^\//, "").split("/");
  const org = parts[0];
  const jobId = parts[1];
  if (!org || !jobId) throw new Error("Could not parse Lever job ID from URL.");

  const res = await fetch(
    `https://api.lever.co/v0/postings/${org}/${jobId}`,
    { signal: AbortSignal.timeout(15000) }
  );

  if (!res.ok) {
    throw new Error(
      `Lever API returned ${res.status}. Try pasting the job description directly.`
    );
  }

  const job = await res.json();
  const title = job?.text ?? "";
  const team = job?.categories?.team ?? "";
  const location = job?.categories?.location ?? "";
  const descText = [
    job?.descriptionPlain,
    job?.lists?.map((l: { text: string; content: string }) => `${l.text}\n${l.content}`).join("\n\n"),
    job?.additionalPlain,
  ]
    .filter(Boolean)
    .join("\n\n");

  return clean(`${title ? `Role: ${title}\n` : ""}${team ? `Team: ${team}\n` : ""}${location ? `Location: ${location}\n` : ""}\n${descText}`);
}

// ── Generic HTML scrape ───────────────────────────────────────────────────────
async function scrapeHtml(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(
      `Failed to fetch job posting (HTTP ${response.status}). Try pasting the description directly.`
    );
  }

  const html = await response.text();
  const $ = load(html);

  $("script, style, nav, header, footer, iframe, noscript, .cookie-banner, #cookie-banner").remove();

  const jobSelectors = [
    '[data-testid="job-description"]',
    '[class*="job-description"]',
    '[class*="jobDescription"]',
    '[id*="job-description"]',
    '[class*="job-details"]',
    '[class*="jobDetails"]',
    '[class*="description"]',
    "article",
    "main",
    ".content",
    "#content",
  ];

  let jobText = "";
  for (const selector of jobSelectors) {
    const el = $(selector).first();
    if (el.length && el.text().trim().length > 200) {
      jobText = el.text().trim();
      break;
    }
  }

  if (!jobText) jobText = $("body").text().trim();

  jobText = clean(jobText);

  if (jobText.length < 100) {
    throw new Error(
      "Could not extract job description from this URL — the page may require JavaScript to render. Please paste the job description text directly."
    );
  }

  return jobText;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function htmlToText(html: string): string {
  if (!html) return "";
  const $ = load(html);
  $("script, style").remove();
  return $("body").text().trim();
}

function clean(text: string): string {
  const result = text
    .replace(/\t/g, " ")
    .replace(/[ ]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return result.length > 8000 ? result.slice(0, 8000) + "\n[truncated]" : result;
}
