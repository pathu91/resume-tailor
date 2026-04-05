"use client";

import ReactMarkdown from "react-markdown";
import { useState } from "react";
import { marked } from "marked";

interface Props {
  content: string;
  streaming: boolean;
  fullName: string;
  onReset: () => void;
}

const RESUME_PRINT_CSS = `
  *, *::before, *::after { box-sizing: border-box; }

  @page {
    size: letter;
    margin: 0.45in 0.5in;
  }

  /* Hide browser-injected header/footer (URL, title, timestamp) */
  @page { margin-top: 0.45in; }
  html { -webkit-print-color-adjust: exact; }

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

  p {
    margin: 0 0 3pt 0;
  }

  ul {
    margin: 2pt 0 3pt 0;
    padding-left: 14pt;
  }

  li {
    margin-bottom: 1.5pt;
  }

  strong { font-weight: bold; }
  em { font-style: italic; color: #444; }

  a { color: #111; text-decoration: none; }

  /* Keep job entries together across pages */
  h3 + p, h3 + ul { page-break-before: avoid; }

  /* Never break a section header from its content */
  h2, h3 { page-break-after: avoid; }
`;

export default function ResultsDisplay({ content, streaming, fullName, onReset }: Props) {
  const [copied, setCopied] = useState(false);
  const [view, setView] = useState<"formatted" | "raw">("formatted");

  const { analysis, resume } = splitContent(content);

  async function copyToClipboard() {
    await navigator.clipboard.writeText(resume || content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function downloadMarkdown() {
    const blob = new Blob([resume || content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tailored-resume.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadPDF() {
    const htmlBody = marked(resume || content) as string;
    const pdfTitle = fullName.trim() ? `${fullName.trim()} Resume` : "Resume";

    const printWindow = window.open("", "_blank", "width=900,height=700");
    if (!printWindow) {
      alert("Pop-up blocked. Please allow pop-ups for this site and try again.");
      return;
    }

    printWindow.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${pdfTitle}</title>
  <style>${RESUME_PRINT_CSS}</style>
</head>
<body>
  ${htmlBody}
  <script>
    window.onload = function () {
      window.focus();
      window.print();
    };
  <\/script>
</body>
</html>`);
    printWindow.document.close();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Tailored Resume</h2>
          {streaming && (
            <p className="text-sm text-blue-600 flex items-center gap-1 mt-0.5">
              <span className="inline-block w-2 h-2 bg-blue-600 rounded-full animate-pulse" />
              Generating...
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex rounded-lg border border-gray-200 overflow-hidden">
            <button
              onClick={() => setView("formatted")}
              className={`px-3 py-1.5 text-sm font-medium ${
                view === "formatted" ? "bg-gray-100 text-gray-900" : "bg-white text-gray-500 hover:bg-gray-50"
              }`}
            >
              Formatted
            </button>
            <button
              onClick={() => setView("raw")}
              className={`px-3 py-1.5 text-sm font-medium ${
                view === "raw" ? "bg-gray-100 text-gray-900" : "bg-white text-gray-500 hover:bg-gray-50"
              }`}
            >
              Markdown
            </button>
          </div>

          <button
            onClick={copyToClipboard}
            disabled={!content}
            className="px-4 py-1.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-40 flex items-center gap-1.5"
          >
            {copied ? (
              <>
                <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Copied!
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                </svg>
                Copy
              </>
            )}
          </button>

          <button
            onClick={downloadMarkdown}
            disabled={!content || streaming}
            className="px-4 py-1.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-40 flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            .md
          </button>

          <button
            onClick={downloadPDF}
            disabled={!content || streaming}
            className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-40 flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download PDF
          </button>

          <button
            onClick={onReset}
            disabled={streaming}
            className="px-4 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors disabled:opacity-40"
          >
            Start Over
          </button>
        </div>
      </div>

      {/* Match Analysis — separate card, never included in PDF */}
      {analysis && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-amber-800 uppercase tracking-wide mb-3">Match Analysis</h3>
          <div className="prose prose-sm max-w-none prose-headings:text-amber-900 prose-p:text-amber-900 prose-li:text-amber-900 prose-strong:text-amber-900">
            <ReactMarkdown>{analysis}</ReactMarkdown>
          </div>
        </div>
      )}

      {/* Resume content */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-auto max-h-[70vh]">
        {view === "formatted" ? (
          <div className="p-8 resume-output prose prose-sm max-w-none">
            {content ? (
              <ReactMarkdown>{resume || content}</ReactMarkdown>
            ) : (
              <div className="text-gray-400 text-center py-12">
                <svg className="w-8 h-8 animate-spin mx-auto mb-2" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Waiting for response...
              </div>
            )}
          </div>
        ) : (
          <pre className="p-6 text-sm text-gray-700 whitespace-pre-wrap font-mono leading-relaxed">
            {resume || content || "Waiting for response..."}
          </pre>
        )}
      </div>
    </div>
  );
}

/**
 * Splits the Claude response into { analysis, resume }.
 * The resume starts at the first `# ` heading that is NOT "# Match Analysis".
 * Everything before that heading is the match analysis.
 */
function splitContent(markdown: string): { analysis: string; resume: string } {
  const lines = markdown.split("\n");
  const resumeStart = lines.findIndex(
    (l) => /^# /.test(l) && !/^# match analysis/i.test(l)
  );
  if (resumeStart <= 0) return { analysis: "", resume: markdown };
  return {
    analysis: lines.slice(0, resumeStart).join("\n").trim(),
    resume: lines.slice(resumeStart).join("\n"),
  };
}
