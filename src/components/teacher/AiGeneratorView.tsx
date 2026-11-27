import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import {
  DifficultyLevel,
  MaterialItem,
  QuestionItem,
  QuestionType,
} from "../../types";
import {
  computeDifficultyBreakdown,
  getQuestionTypeLabel,
} from "../BrandMark";

interface AiGeneratorViewProps {
  materials: MaterialItem[];
  preselectedMaterialIds: string[];
  defaultQuestionCount?: number;
  defaultDifficulty?: { easy: number; medium: number; hard: number };
  onQuestionsGenerated: (
    questions: QuestionItem[],
    warningMessage?: string | null
  ) => void;
  onGoToMaterials: () => void;
}

const PROCESSING_STAGES = [
  "Material oxunur",
  "Əsas mövzular müəyyən edilir",
  "Suallar hazırlanır",
  "Düzgün cavablar yoxlanılır",
  "Suallar tamamlanır",
];

const QUESTION_TYPE_OPTIONS: Array<{
  id: QuestionType;
  label: string;
  desc: string;
}> = [
  {
    id: "multiple_choice",
    label: "4 variantlı test",
    desc: "A, B, C, D variantlı qapalı sual",
  },
  {
    id: "true_false",
    label: "Doğru / Yanlış",
    desc: "Konseptual təsdiq sualı",
  },
  {
    id: "open",
    label: "Açıq sual",
    desc: "Qiymətləndirmə meyarlı yazı sualı",
  },
  {
    id: "matching",
    label: "Uyğunlaşdırma",
    desc: "Sol və sağ sütun cütləri",
  },
  {
    id: "calculation",
    label: "Hesablama məsələləri",
    desc: "Düstur, həll addımları və ölçü vahidi",
  },
];

export function AiGeneratorView({
  materials,
  preselectedMaterialIds,
  defaultQuestionCount = 10,
  defaultDifficulty = { easy: 30, medium: 40, hard: 30 },
  onQuestionsGenerated,
  onGoToMaterials,
}: AiGeneratorViewProps) {
  const readyMaterials = materials.filter((m) => m.status === "ready");

  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    if (preselectedMaterialIds.length > 0) return preselectedMaterialIds;
    return readyMaterials[0] ? [readyMaterials[0].id] : [];
  });

  useEffect(() => {
    if (preselectedMaterialIds.length > 0) {
      setSelectedIds(preselectedMaterialIds);
    }
  }, [preselectedMaterialIds]);

  const [questionCountInput, setQuestionCountInput] = useState<string>(
    String(defaultQuestionCount)
  );
  const [easyPct, setEasyPct] = useState<number>(defaultDifficulty.easy);
  const [mediumPct, setMediumPct] = useState<number>(defaultDifficulty.medium);
  const [hardPct, setHardPct] = useState<number>(defaultDifficulty.hard);
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>([
    "multiple_choice",
    "true_false",
    "open",
    "matching",
    "calculation",
  ]);

  const [previewMat, setPreviewMat] = useState<MaterialItem | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [insufficientWarning, setInsufficientWarning] = useState<{
    message: string;
    questions: QuestionItem[];
  } | null>(null);

  const parsedCount = Math.max(0, parseInt(questionCountInput || "0", 10) || 0);
  const totalPct = easyPct + mediumPct + hardPct;
  const isPctValid = totalPct === 100;
  const breakdown = computeDifficultyBreakdown(parsedCount, {
    easy: easyPct,
    medium: mediumPct,
    hard: hardPct,
  });

  const canGenerate =
    selectedIds.length > 0 &&
    parsedCount >= 1 &&
    isPctValid &&
    selectedTypes.length > 0 &&
    !isGenerating;

  const toggleMaterial = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleType = (type: QuestionType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const handlePctInput = (
    setter: React.Dispatch<React.SetStateAction<number>>,
    val: string
  ) => {
    const num = Math.max(0, Math.min(100, parseInt(val || "0", 10) || 0));
    setter(num);
  };

  const handleGenerate = async () => {
    if (!canGenerate) return;
    setErrorMsg(null);
    setInsufficientWarning(null);
    setIsGenerating(true);
    setStageIndex(0);

    const timer = window.setInterval(() => {
      setStageIndex((prev) =>
        prev < PROCESSING_STAGES.length - 1 ? prev + 1 : prev
      );
    }, 1600);

    try {
      const selectedMaterials = readyMaterials.filter((m) =>
        selectedIds.includes(m.id)
      );

      const response = await fetch("/api/ai/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          materials: selectedMaterials.map((m) => ({
            id: m.id,
            name: m.name,
            subject: m.subject,
            content: m.content,
          })),
          questionCount: parsedCount,
          distribution: {
            easy: easyPct,
            medium: mediumPct,
            hard: hardPct,
          },
          questionTypes: selectedTypes,
        }),
      });

      window.clearInterval(timer);

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(
          errData.error || "Suallar yaradılarkən xəta baş verdi."
        );
      }

      const data = await response.json();
      setStageIndex(PROCESSING_STAGES.length - 1);

      const rawQuestions = Array.isArray(data.questions) ? data.questions : [];
      const mapped: QuestionItem[] = rawQuestions.map(
        (q: Partial<QuestionItem>, idx: number) => ({
          id: `q-ai-${Date.now()}-${idx + 1}`,
          number: idx + 1,
          type: (q.type as QuestionType) || "multiple_choice",
          difficulty: (q.difficulty as DifficultyLevel) || "Orta",
          text: q.text || "",
          options: Array.isArray(q.options) ? q.options : [],
          correctAnswer: q.correctAnswer || "",
          explanation: q.explanation || "",
          sourceMaterialName:
            q.sourceMaterialName || selectedMaterials[0]?.name || "",
          sourceReference: q.sourceReference || "Ümumi mətn",
          points: q.maxPoints || 10,
          expectedAnswer: q.expectedAnswer,
          gradingCriteria: q.gradingCriteria,
          maxPoints: q.maxPoints,
          matchingPairs: q.matchingPairs,
          givenValues: q.givenValues,
          formula: q.formula,
          solutionSteps: q.solutionSteps,
          finalAnswer: q.finalAnswer,
          unit: q.unit,
        })
      );

      await new Promise((r) => setTimeout(r, 450));
      setIsGenerating(false);

      if (data.sufficientMaterial === false) {
        setInsufficientWarning({
          message:
            data.warningMessage ||
            "Seçilmiş materialda tələb olunan sayda təkrarsız sual üçün kifayət qədər məlumat yoxdur.",
          questions: mapped,
        });
        return;
      }

      onQuestionsGenerated(mapped, null);
    } catch (err) {
      window.clearInterval(timer);
      setIsGenerating(false);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Süni intellekt xidməti ilə əlaqə zamanı xəta baş verdi."
      );
    }
  };

  if (isGenerating) {
    const selectedMaterials = readyMaterials.filter((m) =>
      selectedIds.includes(m.id)
    );
    return (
      <div className="max-w-3xl mx-auto py-8">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-8 sm:p-10 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-8">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-[#552C3A]">
              Süni intellektlə sual tərtibi
            </span>
            <h1 className="text-2xl font-semibold text-[#343033]">
              Suallar hazırlanır...
            </h1>
            <p className="text-sm text-[#81777A]">
              Suallar yalnız seçdiyiniz tədris materiallarına əsasən formalaşdırılır və yoxlanılır.
            </p>
          </div>

          {/* Progress Bar */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-[#81777A] tabular-nums">
              <span>{PROCESSING_STAGES[stageIndex]}</span>
              <span>
                {Math.round(
                  ((stageIndex + 1) / PROCESSING_STAGES.length) * 100
                )}
                %
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#E8E1DB] overflow-hidden">
              <div
                className="h-full bg-[#552C3A] transition-all duration-500"
                style={{
                  width: `${
                    ((stageIndex + 1) / PROCESSING_STAGES.length) * 100
                  }%`,
                }}
              />
            </div>
          </div>

          {/* 5 Stages */}
          <div className="flex flex-col gap-3">
            {PROCESSING_STAGES.map((label, idx) => {
              const done = idx < stageIndex;
              const current = idx === stageIndex;
              return (
                <div
                  key={label}
                  className={`flex items-center gap-3 p-3.5 rounded-xl border transition-colors ${
                    current
                      ? "border-[#552C3A] bg-[#F2E7E8]/60"
                      : done
                      ? "border-[#E8E1DB] bg-[#FAF8F5]"
                      : "border-[#E8E1DB]/60 opacity-50"
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                      done
                        ? "bg-[#47765D] text-[#FFFFFF]"
                        : current
                        ? "bg-[#552C3A] text-[#FFFFFF]"
                        : "bg-[#E8E1DB] text-[#81777A]"
                    }`}
                  >
                    {done ? (
                      <Check className="w-4 h-4" />
                    ) : current ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      idx + 1
                    )}
                  </div>
                  <span className="text-sm font-medium text-[#343033]">
                    {label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Context Summary */}
          <div className="pt-4 border-t border-[#E8E1DB] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <span className="text-[#81777A] block">Seçilmiş materiallar</span>
              <span className="font-medium text-[#343033] mt-0.5 block truncate">
                {selectedMaterials.map((m) => m.name).join(", ")}
              </span>
            </div>
            <div>
              <span className="text-[#81777A] block">Tələb olunan sual sayı</span>
              <span className="font-medium text-[#343033] tabular-nums mt-0.5 block">
                {parsedCount} sual
              </span>
            </div>
            <div>
              <span className="text-[#81777A] block">Çətinlik paylanması</span>
              <span className="font-medium text-[#343033] tabular-nums mt-0.5 block">
                Asan {easyPct}% · Orta {mediumPct}% · Çətin {hardPct}%
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#343033] tracking-tight">
          Süni intellektlə sual yarat
        </h1>
        <p className="text-sm text-[#81777A] mt-1 max-w-2xl">
          Tədris materiallarını seçin, sual sayını və çətinlik faizlərini təyin edin. Yaradılan bütün suallar dərc edilməzdən əvvəl sizin yoxlamanızdan keçir.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-[#F8EDEE] border border-[#B34D52]/30 text-sm text-[#B34D52] flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Sual yaradılarkən xəta baş verdi</p>
            <p className="mt-0.5">{errorMsg}</p>
          </div>
        </div>
      )}

      {insufficientWarning && (
        <div className="p-5 rounded-2xl bg-[#F9F3EA] border border-[#B47B35]/40 text-sm text-[#343033] flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#B47B35] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#343033]">
                Materialda məlumat məhdudiyyəti aşkarlandı
              </p>
              <p className="text-[#504447] mt-1">
                {insufficientWarning.message}
              </p>
              <p className="text-xs text-[#81777A] mt-1 tabular-nums">
                Mənbəyə əsaslanaraq {insufficientWarning.questions.length} etibarlı sual hazırlandı.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onQuestionsGenerated(
                  insufficientWarning.questions,
                  insufficientWarning.message
                )
              }
              disabled={insufficientWarning.questions.length === 0}
              className="px-4 py-2 rounded-lg bg-[#552C3A] hover:bg-[#43222D] disabled:opacity-40 text-[#FFFFFF] text-xs font-medium"
            >
              Mövcud {insufficientWarning.questions.length} sualı yoxlamağa keç
            </button>
            <button
              type="button"
              onClick={() => setInsufficientWarning(null)}
              className="px-4 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-xs font-medium text-[#343033]"
            >
              Parametrləri dəyiş
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Workflow Column (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* STEP 1 — MATERIAL SELECTION */}
          <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#343033]">
                  1. Material seçimi
                </h2>
                <p className="text-xs text-[#81777A] mt-0.5">
                  Bir və ya bir neçə hazır material seçə bilərsiniz
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToMaterials}
                className="text-xs font-medium text-[#552C3A] hover:underline whitespace-nowrap"
              >
                Yeni material yüklə
              </button>
            </div>

            {readyMaterials.length === 0 ? (
              <div className="py-8 text-center flex flex-col items-center gap-3">
                <p className="text-sm text-[#81777A]">
                  Hazır vəziyyətdə tədris materialı yoxdur.
                </p>
                <button
                  type="button"
                  onClick={onGoToMaterials}
                  className="px-4 py-2 rounded-lg bg-[#552C3A] text-[#FFFFFF] text-sm font-medium"
                >
                  Materiallarım bölməsinə keç
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {readyMaterials.map((mat) => {
                  const checked = selectedIds.includes(mat.id);
                  return (
                    <div
                      key={mat.id}
                      onClick={() => toggleMaterial(mat.id)}
                      className={`p-4 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-4 ${
                        checked
                          ? "border-[#552C3A] bg-[#F2E7E8]/60"
                          : "border-[#E8E1DB] bg-[#FFFFFF] hover:bg-[#FAF8F5]"
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {}}
                          aria-label={mat.name}
                          className="w-4 h-4 accent-[#552C3A] rounded shrink-0"
                        />
                        <FileText className="w-5 h-5 text-[#552C3A] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#343033] truncate">
                            {mat.name}
                          </p>
                          <p className="text-xs text-[#81777A] mt-0.5">
                            {mat.subject} · {mat.format} · {mat.uploadedAt}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewMat(mat);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] hover:bg-[#F4EFE8] text-xs font-medium text-[#343033] shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Önizləmə</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* STEP 2 — QUESTION CONFIGURATION */}
          <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-6">
            <div>
              <h2 className="text-lg font-semibold text-[#343033]">
                2. Sual konfiqurasiyası
              </h2>
              <p className="text-xs text-[#81777A] mt-0.5">
                İstənilən sual sayını, çətinlik faiz bölgüsünü və sual növlərini daxil edin
              </p>
            </div>

            {/* Question Count Numeric Input */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E8E1DB]">
              <div>
                <label
                  htmlFor="ai-question-count"
                  className="text-sm font-medium text-[#343033]"
                >
                  Ümumi sual sayı
                </label>
                <p className="text-xs text-[#81777A] mt-0.5">
                  İstənilən sayda sual daxil edə bilərsiniz (məsələn: 25)
                </p>
              </div>
              <input
                id="ai-question-count"
                type="number"
                min={1}
                value={questionCountInput}
                onChange={(e) => setQuestionCountInput(e.target.value)}
                className="w-32 px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-base font-semibold text-[#552C3A] text-center tabular-nums focus:outline-none focus:border-[#552C3A]"
              />
            </div>

            {/* Difficulty Percentage Distribution */}
            <div className="flex flex-col gap-4 pb-5 border-b border-[#E8E1DB]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#343033]">
                  Çətinlik səviyyələri üzrə faiz bölgüsü
                </span>
                <span
                  className={`text-xs font-medium tabular-nums ${
                    isPctValid ? "text-[#47765D]" : "text-[#B34D52]"
                  }`}
                >
                  {isPctValid
                    ? "Cəm: 100% — Dəqiqdir"
                    : `Cəm: ${totalPct}% — Faizlərin cəmi 100% olmalıdır`}
                </span>
              </div>

              {/* Live Visual Distribution Bar */}
              <div className="w-full h-3 rounded-full bg-[#E8E1DB] overflow-hidden flex">
                <div
                  className="h-full bg-[#47765D] transition-all duration-200"
                  style={{
                    width: `${totalPct > 0 ? (easyPct / Math.max(100, totalPct)) * 100 : 0}%`,
                  }}
                />
                <div
                  className="h-full bg-[#B47B35] transition-all duration-200"
                  style={{
                    width: `${totalPct > 0 ? (mediumPct / Math.max(100, totalPct)) * 100 : 0}%`,
                  }}
                />
                <div
                  className="h-full bg-[#552C3A] transition-all duration-200"
                  style={{
                    width: `${totalPct > 0 ? (hardPct / Math.max(100, totalPct)) * 100 : 0}%`,
                  }}
                />
              </div>

              {!isPctValid && (
                <div className="p-3 rounded-lg bg-[#F8EDEE] text-xs text-[#B34D52]">
                  Sualları yaratmaq üçün Asan, Orta və Çətin səviyyələrin faiz cəmi tam 100% olmalıdır (hazırda {totalPct}%).
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-[#E8E1DB] bg-[#FAF8F5] flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="pct-easy"
                      className="text-sm font-medium text-[#47765D]"
                    >
                      Asan (%)
                    </label>
                    <span className="text-xs text-[#81777A] tabular-nums">
                      {breakdown.easy} sual
                    </span>
                  </div>
                  <input
                    id="pct-easy"
                    type="number"
                    min={0}
                    max={100}
                    value={easyPct}
                    onChange={(e) => handlePctInput(setEasyPct, e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm font-semibold text-[#343033] tabular-nums focus:outline-none focus:border-[#552C3A]"
                  />
                </div>

                <div className="p-4 rounded-xl border border-[#E8E1DB] bg-[#FAF8F5] flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="pct-medium"
                      className="text-sm font-medium text-[#B47B35]"
                    >
                      Orta (%)
                    </label>
                    <span className="text-xs text-[#81777A] tabular-nums">
                      {breakdown.medium} sual
                    </span>
                  </div>
                  <input
                    id="pct-medium"
                    type="number"
                    min={0}
                    max={100}
                    value={mediumPct}
                    onChange={(e) =>
                      handlePctInput(setMediumPct, e.target.value)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm font-semibold text-[#343033] tabular-nums focus:outline-none focus:border-[#552C3A]"
                  />
                </div>

                <div className="p-4 rounded-xl border border-[#E8E1DB] bg-[#FAF8F5] flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="pct-hard"
                      className="text-sm font-medium text-[#552C3A]"
                    >
                      Çətin (%)
                    </label>
                    <span className="text-xs text-[#81777A] tabular-nums">
                      {breakdown.hard} sual
                    </span>
                  </div>
                  <input
                    id="pct-hard"
                    type="number"
                    min={0}
                    max={100}
                    value={hardPct}
                    onChange={(e) => handlePctInput(setHardPct, e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm font-semibold text-[#343033] tabular-nums focus:outline-none focus:border-[#552C3A]"
                  />
                </div>
              </div>
            </div>

            {/* Question Types Multi-Select */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#343033]">
                  Sual növləri
                </span>
                <span className="text-xs text-[#81777A]">
                  Ən azı 1 sual növü seçilməlidir
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {QUESTION_TYPE_OPTIONS.map((opt) => {
                  const active = selectedTypes.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleType(opt.id)}
                      className={`p-3.5 rounded-xl border text-left transition-colors flex items-start gap-3 ${
                        active
                          ? "border-[#552C3A] bg-[#F2E7E8]/60"
                          : "border-[#E8E1DB] bg-[#FFFFFF] hover:bg-[#FAF8F5]"
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center shrink-0 ${
                          active
                            ? "bg-[#552C3A] text-[#FFFFFF]"
                            : "border border-[#81777A]"
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[#343033]">
                          {opt.label}
                        </p>
                        <p className="text-xs text-[#81777A] mt-0.5">
                          {opt.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* Right Sticky Summary Column (4 cols) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-5">
          <div>
            <h2 className="text-lg font-semibold text-[#343033]">
              Tərtib xülasəsi
            </h2>
            <p className="text-xs text-[#81777A] mt-0.5">
              Generasiyadan əvvəl parametrləri yoxlayın
            </p>
          </div>

          <div className="flex flex-col divide-y divide-[#E8E1DB] text-sm">
            <div className="py-3 flex items-center justify-between">
              <span className="text-[#81777A]">Seçilmiş material</span>
              <span className="font-medium text-[#343033] tabular-nums">
                {selectedIds.length} ədəd
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-[#81777A]">Ümumi sual sayı</span>
              <span className="font-semibold text-[#552C3A] tabular-nums">
                {parsedCount} sual
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-[#81777A]">Asan / Orta / Çətin</span>
              <span className="font-medium text-[#343033] tabular-nums">
                {breakdown.easy} / {breakdown.medium} / {breakdown.hard}
              </span>
            </div>
            <div className="py-3 flex flex-col gap-1">
              <span className="text-[#81777A]">Seçilmiş növlər</span>
              <span className="text-xs text-[#343033] leading-relaxed">
                {selectedTypes.length > 0
                  ? selectedTypes.map(getQuestionTypeLabel).join(" · ")
                  : "Seçilməyib"}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={!canGenerate}
            onClick={handleGenerate}
            className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-[#552C3A] hover:bg-[#43222D] disabled:opacity-45 disabled:cursor-not-allowed text-[#FFFFFF] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>Sualları yarat</span>
          </button>

          <p className="text-xs text-[#81777A] leading-relaxed">
            Suallar yaradıldıqdan sonra birbaşa dərc olunmur — əvvəlcə hər bir sualı fərdi olaraq yoxlaya və redaktə edə biləcəksiniz.
          </p>
        </aside>
      </div>

      {/* Material Preview Modal */}
      {previewMat && (
        <div className="fixed inset-0 z-50 bg-[#343033]/50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] max-w-2xl w-full p-6 shadow-2xl max-h-[80vh] flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#81777A]">
                  {previewMat.subject} · {previewMat.format} ·{" "}
                  {previewMat.uploadedAt}
                </p>
                <h3 className="text-lg font-semibold text-[#343033] mt-1">
                  {previewMat.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewMat(null)}
                className="p-1.5 rounded-lg text-[#81777A] hover:text-[#343033]"
                aria-label="Bağla"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 rounded-xl border border-[#E8E1DB] bg-[#FAF8F5] text-sm text-[#343033] whitespace-pre-wrap leading-relaxed">
              {previewMat.content}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewMat(null)}
                className="px-4 py-2 rounded-lg bg-[#552C3A] text-[#FFFFFF] text-sm font-medium"
              >
                Bağla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
