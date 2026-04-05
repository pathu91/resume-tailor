"use client";

import { Project } from "@/lib/types";
import { ChangeEvent, useState } from "react";

interface Props {
  projects: Project[];
  onChange: (projects: Project[]) => void;
  onBack: () => void;
  onNext: () => void;
}

type FieldKey = keyof Omit<Project, "id" | "url">; // url is optional
const REQUIRED_FIELDS: FieldKey[] = ["name", "technologies", "description", "outcomes"];

function validate(projects: Project[]): Record<string, FieldKey[]> {
  const errors: Record<string, FieldKey[]> = {};
  for (const p of projects) {
    const missing = REQUIRED_FIELDS.filter((f) => !p[f].trim());
    if (missing.length) errors[p.id] = missing;
  }
  return errors;
}

function emptyProject(): Project {
  return {
    id: Math.random().toString(36).slice(2),
    name: "",
    technologies: "",
    description: "",
    outcomes: "",
    url: "",
  };
}

export default function ProjectsForm({ projects, onChange, onBack, onNext }: Props) {
  const [errors, setErrors] = useState<Record<string, FieldKey[]>>({});

  function addEntry() { onChange([...projects, emptyProject()]); }

  function removeEntry(id: string) {
    onChange(projects.filter((p) => p.id !== id));
    setErrors((prev) => { const next = { ...prev }; delete next[id]; return next; });
  }

  function updateField(id: string, field: keyof Project, value: string) {
    onChange(projects.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
    if (errors[id]?.includes(field as FieldKey)) {
      setErrors((prev) => ({ ...prev, [id]: prev[id].filter((f) => f !== field) }));
    }
  }

  function handleNext() {
    const errs = validate(projects);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      const firstId = Object.keys(errs)[0];
      document.getElementById(`proj-${firstId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    onNext();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Projects</h2>
        <p className="text-gray-500 mt-1">
          Add personal, open-source, or side projects. The AI will include relevant ones based on the job description.
        </p>
      </div>

      <div className="space-y-4">
        {projects.map((proj, idx) => {
          const projErrors = errors[proj.id] ?? [];
          return (
            <div
              id={`proj-${proj.id}`}
              key={proj.id}
              className={`border rounded-xl p-5 bg-white shadow-sm space-y-4 transition-colors ${
                projErrors.length > 0 ? "border-red-300" : "border-gray-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-700">Project #{idx + 1}</h3>
                <button onClick={() => removeEntry(proj.id)} className="text-gray-400 hover:text-red-500 transition-colors" title="Remove">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {projErrors.length > 0 && (
                <p className="text-xs text-red-500">Please fill in all required fields: {projErrors.join(", ")}</p>
              )}

              <div className="grid grid-cols-2 gap-4">
                <Field label="Project Name" value={proj.name} placeholder="ResumeAI, Portfolio Site"
                  invalid={projErrors.includes("name")}
                  onChange={(v) => updateField(proj.id, "name", v)} />
                <Field label="Technologies Used" value={proj.technologies} placeholder="React, TypeScript, PostgreSQL"
                  invalid={projErrors.includes("technologies")}
                  onChange={(v) => updateField(proj.id, "technologies", v)} />
              </div>

              <Textarea label="What you built / what it does"
                value={proj.description}
                placeholder="Built a full-stack web app that parses resumes and uses Claude to tailor them for specific job postings..."
                invalid={projErrors.includes("description")}
                onChange={(v) => updateField(proj.id, "description", v)} rows={3} />

              <Textarea label="Impact / outcomes"
                value={proj.outcomes}
                placeholder="Used by 200+ job seekers, reduced resume tailoring time from 2 hours to 5 minutes, open-sourced with 300 GitHub stars..."
                invalid={projErrors.includes("outcomes")}
                onChange={(v) => updateField(proj.id, "outcomes", v)} rows={2} />

              <Field label="URL (optional)" value={proj.url} placeholder="https://github.com/you/project"
                onChange={(v) => updateField(proj.id, "url", v)} />
            </div>
          );
        })}
      </div>

      {projects.length === 0 && (
        <div className="text-center py-8 border border-dashed border-gray-200 rounded-xl text-gray-400">
          <p>No projects yet.</p>
          <p className="text-sm mt-1">Add projects to strengthen your resume, or skip if not applicable.</p>
        </div>
      )}

      <button onClick={addEntry}
        className="w-full py-2.5 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 hover:border-blue-400 hover:text-blue-500 transition-colors font-medium">
        + Add Project
      </button>

      <div className="flex justify-between">
        <button onClick={onBack}
          className="px-6 py-2.5 border border-gray-300 text-gray-600 rounded-lg font-medium hover:bg-gray-50 transition-colors">
          ← Back
        </button>
        <button onClick={handleNext}
          className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors">
          Next: Job Description →
        </button>
      </div>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function Field({ label, value, placeholder, invalid, onChange }: {
  label: string; value: string; placeholder?: string; invalid?: boolean; onChange: (v: string) => void;
}) {
  const required = !label.includes("optional");
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      <input type="text" value={value} placeholder={placeholder}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:border-transparent transition-colors ${
          invalid ? "border-red-400 focus:ring-red-400 bg-red-50" : "border-gray-300 focus:ring-blue-500"
        }`} />
    </div>
  );
}

function Textarea({ label, value, placeholder, invalid, onChange, rows }: {
  label: string; value: string; placeholder?: string; invalid?: boolean; onChange: (v: string) => void; rows?: number;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} <span className="text-red-400">*</span>
      </label>
      <textarea value={value} placeholder={placeholder} rows={rows ?? 3}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value)}
        className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:border-transparent resize-none transition-colors ${
          invalid ? "border-red-400 focus:ring-red-400 bg-red-50" : "border-gray-300 focus:ring-blue-500"
        }`} />
    </div>
  );
}
