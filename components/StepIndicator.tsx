"use client";

type StepInfo = { key: string; label: string };

const STEPS: StepInfo[] = [
  { key: "upload", label: "Resume" },
  { key: "experience", label: "Experience" },
  { key: "projects", label: "Projects" },
  { key: "job", label: "Job" },
  { key: "results", label: "Results" },
];

export default function StepIndicator({ current }: { current: string }) {
  const currentIdx = STEPS.findIndex((s) => s.key === current);
  // Treat "generating" as the "results" step visually
  const displayIdx =
    current === "generating"
      ? STEPS.findIndex((s) => s.key === "results")
      : currentIdx;

  return (
    <div className="flex items-center justify-center gap-0 mb-8">
      {STEPS.map((step, idx) => (
        <div key={step.key} className="flex items-center">
          <div className="flex flex-col items-center">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-colors ${
                idx < displayIdx
                  ? "bg-blue-600 border-blue-600 text-white"
                  : idx === displayIdx
                  ? "bg-white border-blue-600 text-blue-600"
                  : "bg-white border-gray-300 text-gray-400"
              }`}
            >
              {idx < displayIdx ? (
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              ) : (
                idx + 1
              )}
            </div>
            <span
              className={`text-xs mt-1 font-medium ${
                idx === displayIdx ? "text-blue-600" : "text-gray-400"
              }`}
            >
              {step.label}
            </span>
          </div>
          {idx < STEPS.length - 1 && (
            <div
              className={`w-16 h-0.5 mx-1 mb-4 ${
                idx < displayIdx ? "bg-blue-600" : "bg-gray-200"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}
