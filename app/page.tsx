"use client";

import { useState, useEffect } from "react";
import StepIndicator from "@/components/StepIndicator";
import ResumeUpload from "@/components/ResumeUpload";
import WorkExperienceForm from "@/components/WorkExperienceForm";
import ProjectsForm from "@/components/ProjectsForm";
import JobDescriptionInput, { ResumeLength } from "@/components/JobDescriptionInput";
import ResultsDisplay from "@/components/ResultsDisplay";
import HistoryPanel from "@/components/HistoryPanel";
import type { WorkExperience, Project, Step } from "@/lib/types";

export default function Home() {
  const [step, setStep] = useState<Step>("upload");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [fullName, setFullName] = useState("");
  const [experiences, setExperiences] = useState<WorkExperience[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [jobUrl, setJobUrl] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [resumeLength, setResumeLength] = useState<ResumeLength>("auto");
  const [result, setResult] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");

  // Load saved experiences and projects from DB on mount
  useEffect(() => {
    fetch("/api/experiences")
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data) && data.length > 0) setExperiences(data); })
      .catch(() => {});

    fetch("/api/projects")
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data) && data.length > 0) setProjects(data); })
      .catch(() => {});
  }, []);

  async function saveExperiences(exps: WorkExperience[]) {
    await fetch("/api/experiences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(exps),
    }).catch(() => {});
  }

  async function saveProjects(projs: Project[]) {
    await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(projs),
    }).catch(() => {});
  }

  async function handleSubmit() {
    setError("");
    setResult("");
    setStep("generating");
    setStreaming(true);

    await Promise.all([saveExperiences(experiences), saveProjects(projects)]);

    const formData = new FormData();
    if (resumeFile) formData.append("resume", resumeFile);
    formData.append("experiences", JSON.stringify(experiences));
    formData.append("projects", JSON.stringify(projects));
    if (jobUrl.trim()) formData.append("jobUrl", jobUrl.trim());
    if (jobDescription.trim()) formData.append("jobDescription", jobDescription.trim());
    formData.append("resumeLength", resumeLength);
    formData.append("fullName", fullName);

    try {
      const res = await fetch("/api/analyze", { method: "POST", body: formData });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || `Server error (${res.status})`);
      }

      if (!res.body) throw new Error("No response body");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        setResult(accumulated);
      }

      setStep("results");

      await fetch("/api/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeName: resumeFile?.name ?? "Unnamed",
          jobUrl: jobUrl.trim(),
          tailoredResume: accumulated,
        }),
      }).catch(() => {});
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong.";
      setError(msg);
      setStep("job");
    } finally {
      setStreaming(false);
    }
  }

  function reset() {
    setStep("upload");
    setResumeFile(null);
    setJobUrl("");
    setJobDescription("");
    setResult("");
    setError("");
    setStreaming(false);
    // Keep experiences and projects — they persist across sessions
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="border-b border-gray-100 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <span className="font-bold text-gray-900 text-lg">ResumeTailor AI</span>
          </div>
          <div className="flex items-center gap-3">
            <HistoryPanel onLoad={(content) => { setResult(content); setStep("results"); }} />
            <span className="text-xs text-gray-400 hidden sm:block">Powered by Claude Opus</span>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10">
        {step === "upload" && (
          <div className="text-center mb-10">
            <h1 className="text-4xl font-bold text-gray-900 mb-3">Tailor your resume with AI</h1>
            <p className="text-gray-500 text-lg max-w-xl mx-auto">
              Upload your resume, add your experience and projects, point us to a job — and get a perfectly tailored resume in seconds.
            </p>
          </div>
        )}

        <StepIndicator current={step} />

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-start gap-2">
            <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          {step === "upload" && (
            <ResumeUpload
              file={resumeFile}
              fullName={fullName}
              onFile={setResumeFile}
              onNameChange={setFullName}
              onNext={() => setStep("experience")}
            />
          )}

          {step === "experience" && (
            <WorkExperienceForm
              experiences={experiences}
              onChange={setExperiences}
              onBack={() => setStep("upload")}
              onNext={async () => {
                await saveExperiences(experiences);
                setStep("projects");
              }}
            />
          )}

          {step === "projects" && (
            <ProjectsForm
              projects={projects}
              onChange={setProjects}
              onBack={() => setStep("experience")}
              onNext={async () => {
                await saveProjects(projects);
                setStep("job");
              }}
            />
          )}

          {(step === "job" || step === "generating") && (
            <JobDescriptionInput
              jobUrl={jobUrl}
              jobDescription={jobDescription}
              resumeLength={resumeLength}
              onUrlChange={setJobUrl}
              onDescriptionChange={setJobDescription}
              onLengthChange={setResumeLength}
              onBack={() => setStep("projects")}
              onSubmit={handleSubmit}
              loading={step === "generating"}
            />
          )}

          {step === "results" && (
            <ResultsDisplay content={result} streaming={streaming} fullName={fullName} onReset={reset} />
          )}
        </div>

        <p className="text-center text-xs text-gray-400 mt-8">
          Resume data is stored locally in SQLite on your machine.
        </p>
      </main>
    </div>
  );
}
