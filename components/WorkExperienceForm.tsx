"use client";

import { WorkExperience } from "@/lib/types";
import { ChangeEvent, useState } from "react";

interface Props {
  experiences: WorkExperience[];
  onChange: (experiences: WorkExperience[]) => void;
  onBack: () => void;
  onNext: () => void;
}

type FieldKey = keyof Omit<WorkExperience, "id">;
const REQUIRED_FIELDS: FieldKey[] = [
  "company",
  "role",
  "startDate",
  "endDate",
  "description",
  "outcomes",
];

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 1969 }, (_, i) => CURRENT_YEAR - i);

/** Parses "Jan 2022" → { month: "Jan", year: "2022" } */
function parseDate(value: string): { month: string; year: string } {
  if (value === "Present") return { month: "", year: "" };
  const [month = "", year = ""] = value.split(" ");
  return { month, year };
}

/** "Jan" + "2022" → "Jan 2022", partial → "Jan" or "2022" or "" */
function formatDate(month: string, year: string): string {
  if (month && year) return `${month} ${year}`;
  return month || year;
}

function isValidDate(value: string): boolean {
  if (value === "Present") return true;
  const { month, year } = parseDate(value);
  return MONTHS.includes(month) && /^\d{4}$/.test(year);
}

function validate(experiences: WorkExperience[]): Record<string, FieldKey[]> {
  const errors: Record<string, FieldKey[]> = {};
  for (const exp of experiences) {
    const missing: FieldKey[] = [];
    for (const f of REQUIRED_FIELDS) {
      const val = exp[f].trim();
      if (!val) { missing.push(f); continue; }
      if ((f === "startDate" || f === "endDate") && !isValidDate(val)) {
        missing.push(f);
      }
    }
    if (missing.length) errors[exp.id] = missing;
  }
  return errors;
}

function emptyExperience(): WorkExperience {
  return {
    id: Math.random().toString(36).slice(2),
    company: "",
    role: "",
    startDate: "",
    endDate: "",
    description: "",
    outcomes: "",
  };
}

export default function WorkExperienceForm({ experiences, onChange, onBack, onNext }: Props) {
  const [errors, setErrors] = useState<Record<string, FieldKey[]>>({});

  function addEntry() {
    onChange([...experiences, emptyExperience()]);
  }

  function removeEntry(id: string) {
    onChange(experiences.filter((e) => e.id !== id));
    setErrors((prev) => { const next = { ...prev }; delete next[id]; return next; });
  }

  function updateField(id: string, field: keyof WorkExperience, value: string) {
    onChange(experiences.map((e) => (e.id === id ? { ...e, [field]: value } : e)));
    if (errors[id]?.includes(field as FieldKey)) {
      setErrors((prev) => ({ ...prev, [id]: prev[id].filter((f) => f !== field) }));
    }
  }

  function handleNext() {
    const errs = validate(experiences);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      const firstId = Object.keys(errs)[0];
      document.getElementById(`exp-${firstId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    onNext();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Work Experience Database</h2>
        <p className="text-gray-500 mt-1">
          Add detailed entries for each role. The richer the detail, the better the tailoring. This is your &quot;master list&quot; — not everything will appear in the final resume.
        </p>
      </div>

      <div className="space-y-4">
        {experiences.map((exp, idx) => {
          const expErrors = errors[exp.id] ?? [];
          return (
            <div
              id={`exp-${exp.id}`}
              key={exp.id}
              className={`border rounded-xl p-5 bg-white shadow-sm space-y-4 transition-colors ${
                expErrors.length > 0 ? "border-red-300" : "border-gray-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-700">Experience #{idx + 1}</h3>
                <button onClick={() => removeEntry(exp.id)} className="text-gray-400 hover:text-red-500 transition-colors" title="Remove">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {expErrors.length > 0 && (
                <p className="text-xs text-red-500">
                  Please fill in all required fields: {expErrors.join(", ")}
                </p>
              )}

              <div className="grid grid-cols-2 gap-4">
                <Field label="Company" value={exp.company} placeholder="Acme Corp"
                  invalid={expErrors.includes("company")}
                  onChange={(v) => updateField(exp.id, "company", v)} />
                <Field label="Role / Title" value={exp.role} placeholder="Senior Software Engineer"
                  invalid={expErrors.includes("role")}
                  onChange={(v) => updateField(exp.id, "role", v)} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <DateSelect label="Start Date" value={exp.startDate}
                  invalid={expErrors.includes("startDate")}
                  onChange={(v) => updateField(exp.id, "startDate", v)} />
                <DateSelect label="End Date" value={exp.endDate} allowPresent
                  invalid={expErrors.includes("endDate")}
                  onChange={(v) => updateField(exp.id, "endDate", v)} />
              </div>

              <Textarea label="What you did (responsibilities, projects, technologies)"
                value={exp.description}
                placeholder="Led development of a microservices architecture using Node.js and Kubernetes. Managed a team of 4 engineers..."
                invalid={expErrors.includes("description")}
                onChange={(v) => updateField(exp.id, "description", v)} rows={3} />

              <Textarea label="Key Outcomes & Achievements (quantify where possible)"
                value={exp.outcomes}
                placeholder="Reduced API latency by 40%, increased deployment frequency from monthly to daily, saved $50K/year in infrastructure costs..."
                invalid={expErrors.includes("outcomes")}
                onChange={(v) => updateField(exp.id, "outcomes", v)} rows={3} />
            </div>
          );
        })}
      </div>

      {experiences.length === 0 && (
        <div className="text-center py-8 border border-dashed border-gray-200 rounded-xl text-gray-400">
          <p>No experience entries yet.</p>
          <p className="text-sm mt-1">Add entries to enrich your tailored resume, or skip if your uploaded resume is sufficient.</p>
        </div>
      )}

      <button onClick={addEntry}
        className="w-full py-2.5 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 hover:border-blue-400 hover:text-blue-500 transition-colors font-medium">
        + Add Work Experience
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
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} <span className="text-red-400">*</span>
      </label>
      <input type="text" value={value} placeholder={placeholder}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:border-transparent transition-colors ${
          invalid ? "border-red-400 focus:ring-red-400 bg-red-50" : "border-gray-300 focus:ring-blue-500"
        }`} />
    </div>
  );
}

function DateSelect({ label, value, invalid, allowPresent = false, onChange }: {
  label: string; value: string; invalid?: boolean; allowPresent?: boolean; onChange: (v: string) => void;
}) {
  const isPresent = value === "Present";
  const { month, year } = parseDate(value);

  const selectClass = (hasError: boolean) =>
    `flex-1 border rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:border-transparent transition-colors bg-white ${
      hasError ? "border-red-400 focus:ring-red-400 bg-red-50" : "border-gray-300 focus:ring-blue-500"
    }`;

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} <span className="text-red-400">*</span>
      </label>

      {isPresent ? (
        <div className="flex items-center gap-2">
          <span className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-500 bg-gray-50">
            Present
          </span>
          <button type="button" onClick={() => onChange("")}
            className="text-xs text-blue-500 hover:underline whitespace-nowrap">
            Set date
          </button>
        </div>
      ) : (
        <div className="flex gap-2 items-center">
          <select value={month} onChange={(e) => onChange(formatDate(e.target.value, year))}
            className={selectClass(!!invalid && !month)}>
            <option value="">Month</option>
            {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select value={year} onChange={(e) => onChange(formatDate(month, e.target.value))}
            className={selectClass(!!invalid && !year)}>
            <option value="">Year</option>
            {YEARS.map((y) => <option key={y} value={String(y)}>{y}</option>)}
          </select>
          {allowPresent && (
            <button type="button" onClick={() => onChange("Present")}
              className="text-xs text-blue-500 hover:underline whitespace-nowrap">
              Present
            </button>
          )}
        </div>
      )}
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
