"use client";

import { useEffect, useState } from "react";
import type { HistoryItem } from "@/app/api/history/route";

interface Props {
  onLoad: (content: string) => void;
}

export default function HistoryPanel({ onLoad }: Props) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  async function fetchHistory() {
    setLoading(true);
    try {
      const res = await fetch("/api/history");
      setItems(await res.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open) fetchHistory();
  }, [open]);

  async function loadEntry(id: string) {
    const res = await fetch(`/api/history/${id}`);
    const data = await res.json();
    onLoad(data.tailored_resume);
    setOpen(false);
  }

  async function deleteEntry(id: string) {
    await fetch(`/api/history/${id}`, { method: "DELETE" });
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  function formatDate(unixSec: number) {
    return new Date(unixSec * 1000).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        History
      </button>

      {open && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-20"
            onClick={() => setOpen(false)}
          />
          {/* Dropdown */}
          <div className="absolute right-0 top-full mt-2 w-96 bg-white rounded-xl shadow-xl border border-gray-200 z-30 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-semibold text-gray-800 text-sm">Past Resumes</h3>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto">
              {loading && (
                <div className="p-6 text-center text-gray-400 text-sm">Loading...</div>
              )}
              {!loading && items.length === 0 && (
                <div className="p-6 text-center text-gray-400 text-sm">
                  No history yet. Generated resumes will appear here.
                </div>
              )}
              {items.map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-3 border-b border-gray-50 hover:bg-gray-50 flex items-start justify-between gap-2 group"
                >
                  <button
                    onClick={() => loadEntry(item.id)}
                    className="flex-1 text-left min-w-0"
                  >
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {item.resume_name || "Unnamed Resume"}
                    </p>
                    <p className="text-xs text-gray-400 truncate mt-0.5">
                      {item.job_url ? item.job_url : "Pasted job description"}
                    </p>
                    <p className="text-xs text-gray-300 mt-0.5">
                      {formatDate(item.created_at)}
                    </p>
                  </button>
                  <button
                    onClick={() => deleteEntry(item.id)}
                    className="text-gray-300 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0 mt-0.5"
                    title="Delete"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
