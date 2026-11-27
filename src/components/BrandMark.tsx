import React from "react";
import { DifficultyLevel, QuestionType } from "../types";

export function BrandMark({
  subtitle,
  light = false,
}: {
  subtitle?: string;
  light?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold text-lg tracking-tight ${
          light
            ? "bg-[#FFFFFF] text-[#552C3A]"
            : "bg-[#552C3A] text-[#FFFFFF]"
        }`}
        aria-hidden="true"
      >
        <svg
          className="w-5 h-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          <path d="M8 7h8" />
          <path d="M8 11h6" />
        </svg>
      </div>
      <div className="flex flex-col min-w-0">
        <span
          className={`font-semibold text-lg tracking-tight leading-tight whitespace-nowrap ${
            light ? "text-[#FFFFFF]" : "text-[#552C3A]"
          }`}
        >
          Eduvia
        </span>
        {subtitle && (
          <span
            className={`text-xs leading-tight truncate ${
              light ? "text-[#F2E7E8]" : "text-[#81777A]"
            }`}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}

export function getQuestionTypeLabel(type: QuestionType): string {
  switch (type) {
    case "multiple_choice":
      return "4 variantlı test";
    case "true_false":
      return "Doğru / Yanlış";
    case "open":
      return "Açıq sual";
    case "matching":
      return "Uyğunlaşdırma";
    case "calculation":
      return "Hesablama məsələsi";
  }
}

export function getDifficultyTone(difficulty: DifficultyLevel): string {
  switch (difficulty) {
    case "Asan":
      return "text-[#47765D]";
    case "Orta":
      return "text-[#B47B35]";
    case "Çətin":
      return "text-[#B34D52]";
  }
}

export function computeDifficultyBreakdown(
  total: number,
  dist: { easy: number; medium: number; hard: number }
) {
  const safeTotal = Math.max(0, Math.floor(total));
  const raw = [
    { key: "easy" as const, exact: (safeTotal * dist.easy) / 100 },
    { key: "medium" as const, exact: (safeTotal * dist.medium) / 100 },
    { key: "hard" as const, exact: (safeTotal * dist.hard) / 100 },
  ];
  const floored = raw.map((r) => ({
    key: r.key,
    count: Math.floor(r.exact),
    remainder: r.exact - Math.floor(r.exact),
  }));
  const remaining = safeTotal - floored.reduce((acc, r) => acc + r.count, 0);
  floored.sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; i < remaining; i++) {
    floored[i % floored.length].count += 1;
  }
  return {
    easy: floored.find((f) => f.key === "easy")?.count ?? 0,
    medium: floored.find((f) => f.key === "medium")?.count ?? 0,
    hard: floored.find((f) => f.key === "hard")?.count ?? 0,
  };
}
