import React, { useState } from "react";
import {
  Check,
  Copy,
  Edit3,
  Eye,
  Plus,
  Settings,
  Trash2,
} from "lucide-react";
import { ExamItem } from "../../types";

interface TeacherExamsViewProps {
  exams: ExamItem[];
  onCreateNew: () => void;
  onEditQuestions: (examId: string) => void;
  onOpenSettings: (examId: string) => void;
  onPreviewExam: (exam: ExamItem) => void;
  onDeleteExam: (examId: string) => void;
}

export function TeacherExamsView({
  exams,
  onCreateNew,
  onEditQuestions,
  onOpenSettings,
  onPreviewExam,
  onDeleteExam,
}: TeacherExamsViewProps) {
  const [filter, setFilter] = useState<"all" | ExamItem["status"]>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = exams.filter((e) =>
    filter === "all" ? true : e.status === filter
  );

  const copyCode = (id: string, code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getStatusLabel = (status: ExamItem["status"]) => {
    switch (status) {
      case "active":
        return { text: "Aktiv", cls: "text-[#47765D]" };
      case "scheduled":
        return { text: "Planlaşdırılıb", cls: "text-[#B47B35]" };
      case "completed":
        return { text: "Tamamlanıb", cls: "text-[#81777A]" };
      case "draft":
        return { text: "Qaralama", cls: "text-[#81777A]" };
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#343033] tracking-tight">
            Testlərim
          </h1>
          <p className="text-sm text-[#81777A] mt-1">
            Bütün qaralama, planlaşdırılmış, aktiv və tamamlanmış imtahanlarınızı buradan idarə edin.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium transition-colors whitespace-nowrap self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Yeni test yarat</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#FFFFFF] border border-[#E8E1DB] rounded-xl self-start">
        {(
          [
            { id: "all", label: "Hamısı" },
            { id: "active", label: "Aktiv" },
            { id: "scheduled", label: "Planlaşdırılıb" },
            { id: "draft", label: "Qaralama" },
            { id: "completed", label: "Tamamlanıb" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              filter === tab.id
                ? "bg-[#552C3A] text-[#FFFFFF]"
                : "text-[#81777A] hover:text-[#343033]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Exam Cards */}
      {filtered.length === 0 ? (
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-12 text-center text-sm text-[#81777A]">
          Bu kateqoriyada imtahan tapılmadı.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((exam) => {
            const st = getStatusLabel(exam.status);
            return (
              <article
                key={exam.id}
                className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col justify-between gap-5"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#81777A]">
                      {exam.subject} · {exam.grade}
                    </span>
                    <span className={`font-semibold ${st.cls}`}>{st.text}</span>
                  </div>
                  <h2 className="text-lg font-semibold text-[#343033]">
                    {exam.title}
                  </h2>
                  <p className="text-sm text-[#81777A] line-clamp-2">
                    {exam.description}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3 py-3 border-y border-[#E8E1DB] text-xs">
                  <div>
                    <span className="text-[#81777A] block">Sual / Bal</span>
                    <span className="font-medium text-[#343033] tabular-nums">
                      {exam.questions.length} sual · {exam.totalPoints} bal
                    </span>
                  </div>
                  <div>
                    <span className="text-[#81777A] block">Müddət</span>
                    <span className="font-medium text-[#343033] tabular-nums">
                      {exam.durationMinutes} dəqiqə
                    </span>
                  </div>
                  <div>
                    <span className="text-[#81777A] block">İmtahan kodu</span>
                    <button
                      type="button"
                      onClick={() => copyCode(exam.id, exam.code)}
                      className="inline-flex items-center gap-1 font-mono font-semibold text-[#552C3A] hover:underline"
                    >
                      <span>{exam.code}</span>
                      {copiedId === exam.id ? (
                        <Check className="w-3 h-3 text-[#47765D]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEditQuestions(exam.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E8E1DB] hover:bg-[#FAF8F5] text-xs font-medium text-[#343033]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Suallar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSettings(exam.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-xs font-medium text-[#FFFFFF]"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>Parametrlər</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onPreviewExam(exam)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E8E1DB] hover:bg-[#F2E7E8] text-xs font-medium text-[#343033]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Önizləmə</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteExam(exam.id)}
                    aria-label="Testi sil"
                    className="p-1.5 rounded-lg text-[#81777A] hover:text-[#B34D52] hover:bg-[#F8EDEE]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
