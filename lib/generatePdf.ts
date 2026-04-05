import { marked } from "marked";
import path from "path";
import fs from "fs";

const RESUME_PRINT_CSS = `
  *, *::before, *::after { box-sizing: border-box; }

  body {
    font-family: 'Georgia', 'Times New Roman', serif;
    font-size: 10pt;
    line-height: 1.4;
    color: #111;
    margin: 0;
    padding: 0;
  }

  h1 {
    font-size: 18pt;
    font-weight: bold;
    text-align: center;
    margin: 0 0 3pt 0;
    letter-spacing: 0.3pt;
  }

  h2 {
    font-size: 9.5pt;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 1pt;
    border-bottom: 0.75pt solid #111;
    margin: 10pt 0 3pt 0;
    padding-bottom: 2pt;
  }

  h3 {
    font-size: 10pt;
    font-weight: bold;
    margin: 6pt 0 1pt 0;
  }

  p { margin: 0 0 3pt 0; }

  ul {
    margin: 2pt 0 3pt 0;
    padding-left: 14pt;
  }

  li { margin-bottom: 1.5pt; }

  strong { font-weight: bold; }
  em { font-style: italic; color: #444; }
  a { color: #111; text-decoration: none; }

  h3 + p, h3 + ul { page-break-before: avoid; }
  h2, h3 { page-break-after: avoid; }
`;

/** Strip match analysis — keep everything from the first # heading onwards */
function extractResume(markdown: string): string {
  const lines = markdown.split("\n");
  const start = lines.findIndex(
    (l) => /^# /.test(l) && !/^# match analysis/i.test(l)
  );
  return start > 0 ? lines.slice(start).join("\n") : markdown;
}

export async function generateResumePdf(
  markdown: string,
  fullName: string,
  outputDir: string
): Promise<string> {
  const { chromium } = await import("playwright");

  const resumeMarkdown = extractResume(markdown);
  const body = marked(resumeMarkdown) as string;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>${RESUME_PRINT_CSS}</style>
</head>
<body>${body}</body>
</html>`;

  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

  const safeName = (fullName.trim() || "Resume").replace(/[^a-zA-Z0-9 _-]/g, "");
  const filename = `${safeName} Resume.pdf`;
  const pdfPath = path.join(outputDir, filename);

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    await page.pdf({
      path: pdfPath,
      format: "Letter",
      margin: { top: "0.45in", bottom: "0.45in", left: "0.5in", right: "0.5in" },
      printBackground: false,
    });
  } finally {
    await browser.close();
  }

  return pdfPath;
}
