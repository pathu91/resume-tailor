"use client";

import { ChangeEvent, useState } from "react";

export type ResumeLength = "auto" | "1" | "2";

interface Props {
  jobUrl: string;
  jobDescription: string;
  resumeLength: ResumeLength;
  onUrlChange: (url: string) => void;
  onDescriptionChange: (desc: string) => void;
  onLengthChange: (length: ResumeLength) => void;
  onBack: () => void;
  onSubmit: () => void;
  loading: boolean;
}

export default function JobDescriptionInput({
  jobUrl,
  jobDescription,
  resumeLength,
  onUrlChange,
  onDescriptionChange,
  onLengthChange,
  onBack,
  onSubmit,
  loading,
}: Props) {
  const [mode, setMode] = useState<"url" | "paste">("url");

  const canSubmit = mode === "url" ? jobUrl.trim().length > 0 : jobDescription.trim().length > 50;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Target Job Description</h2>
        <p className="text-gray-500 mt-1">
          Provide the job you&apos;re applying for. We&apos;ll analyze it to tailor your resume.
        </p>
      </div>

      {/* Mode toggle */}
      <div className="flex rounded-lg border border-gray-200 overflow-hidden w-fit">
        <button
          onClick={() => setMode("url")}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            mode === "url"
              ? "bg-blue-600 text-white"
              : "bg-white text-gray-600 hover:bg-gray-50"
          }`}
        >
          Paste URL
        </button>
        <button
          onClick={() => setMode("paste")}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            mode === "paste"
              ? "bg-blue-600 text-white"
              : "bg-white text-gray-600 hover:bg-gray-50"
          }`}
        >
          Paste Text
        </button>
      </div>

      {mode === "url" ? (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Job Posting URL
          </label>
          <input
            type="url"
            value={jobUrl}
            placeholder="https://jobs.company.com/posting/12345"
            onChange={(e: ChangeEvent<HTMLInputElement>) => onUrlChange(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <p className="text-xs text-gray-400 mt-2">
            We&apos;ll fetch and parse the job description automatically. If the URL fails, switch to &quot;Paste Text&quot; mode.
          </p>
        </div>
      ) : (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Job Description
          </label>
          <textarea
            value={jobDescription}
            placeholder="Paste the full job description here..."
            rows={10}
            onChange={(e: ChangeEvent<HTMLTextAreaElement>) => onDescriptionChange(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
          <p className="text-xs text-gray-400 mt-1">
            {jobDescription.length} characters
          </p>
        </div>
      )}

      {/* Resume length */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Resume Length</label>
        <div className="flex gap-3">
          {(["auto", "1", "2"] as ResumeLength[]).map((opt) => (
            <button
              key={opt}
              onClick={() => onLengthChange(opt)}
              className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${
                resumeLength === opt
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-gray-600 border-gray-300 hover:border-blue-400 hover:text-blue-600"
              }`}
            >
              {opt === "auto" ? "Auto (AI decides)" : opt === "1" ? "1 Page" : "2 Pages"}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-2">
          {resumeLength === "auto"
            ? "The AI will choose based on your experience level."
            : resumeLength === "1"
            ? "Best for students and early-career candidates (0–5 years)."
            : "Best for mid to senior candidates with substantial experience (5+ years)."}
        </p>
      </div>

      <div className="flex justify-between">
        <button
          onClick={onBack}
          disabled={loading}
          className="px-6 py-2.5 border border-gray-300 text-gray-600 rounded-lg font-medium hover:bg-gray-50 transition-colors disabled:opacity-40"
        >
          ← Back
        </button>
        <button
          onClick={onSubmit}
          disabled={!canSubmit || loading}
          className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
        >
          {loading ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Generating...
            </>
          ) : (
            "Generate Tailored Resume ✨"
          )}
        </button>
      </div>
    </div>
  );
}
