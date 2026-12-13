import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  DifficultyLevel,
  MatchingPair,
  MaterialItem,
  QuestionItem,
  QuestionType,
} from "../../types";
import { getDifficultyTone, getQuestionTypeLabel } from "../BrandMark";
import { formatOptionLabel, stripOptionPrefix } from "../../utils/examGrading";

interface QuestionReviewViewProps {
  questions: QuestionItem[];
  materials: MaterialItem[];
  warningBanner?: string | null;
  onChangeQuestions: (questions: QuestionItem[]) => void;
  onSaveDraftExam: () => void;
  onProceedToSettings: () => void;
}

export function QuestionReviewView({
  questions,
  materials,
  warningBanner,
  onChangeQuestions,
  onSaveDraftExam,
  onProceedToSettings,
}: QuestionReviewViewProps) {
  const [editingQuestion, setEditingQuestion] = useState<QuestionItem | null>(
    null
  );
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [validationResult, setValidationResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const renumber = (list: QuestionItem[]) =>
    list.map((q, idx) => ({ ...q, number: idx + 1 }));

  const handleDelete = (id: string) => {
    onChangeQuestions(renumber(questions.filter((q) => q.id !== id)));
  };

  const handleDuplicate = (q: QuestionItem) => {
    const copy: QuestionItem = {
      ...q,
      id: `q-dup-${Date.now()}`,
      options: [...q.options],
      matchingPairs: q.matchingPairs?.map((p) => ({ ...p })),
      solutionSteps: q.solutionSteps ? [...q.solutionSteps] : undefined,
    };
    const idx = questions.findIndex((item) => item.id === q.id);
    const next = [...questions];
    next.splice(idx + 1, 0, copy);
    onChangeQuestions(renumber(next));
  };

  const handleRegenerate = async (q: QuestionItem) => {
    setRegeneratingId(q.id);
    try {
      const readyMats = materials.filter((m) => m.status === "ready");
      const response = await fetch("/api/ai/regenerate-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          materials: readyMats.map((m) => ({
            name: m.name,
            subject: m.subject,
            content: m.content,
          })),
          difficulty: q.difficulty,
          type: q.type,
          existingQuestions: questions.map((item) => item.text),
        }),
      });
      if (!response.ok) {
        throw new Error("Yenidən yaratma uğursuz oldu.");
      }
      const data = await response.json();
      const updated: QuestionItem = {
        ...q,
        text: data.text || q.text,
        options: Array.isArray(data.options) ? data.options : q.options,
        correctAnswer: data.correctAnswer || q.correctAnswer,
        explanation: data.explanation || q.explanation,
        sourceMaterialName: data.sourceMaterialName || q.sourceMaterialName,
        sourceReference: data.sourceReference || q.sourceReference,
        expectedAnswer: data.expectedAnswer,
        gradingCriteria: data.gradingCriteria,
        maxPoints: data.maxPoints,
        matchingPairs: data.matchingPairs,
        givenValues: data.givenValues,
        formula: data.formula,
        solutionSteps: data.solutionSteps,
        finalAnswer: data.finalAnswer,
        unit: data.unit,
      };
      onChangeQuestions(
        questions.map((item) => (item.id === q.id ? updated : item))
      );
    } catch (err) {
      setValidationResult({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : "Sual yenidən yaradılarkən xəta baş verdi.",
      });
    } finally {
      setRegeneratingId(null);
    }
  };

  const openNewQuestionModal = () => {
    setIsAddingNew(true);
    setEditingQuestion({
      id: `q-manual-${Date.now()}`,
      number: questions.length + 1,
      type: "multiple_choice",
      difficulty: "Orta",
      text: "",
      options: ["Variant A", "Variant B", "Variant C", "Variant D"],
      correctAnswer: "Variant A",
      explanation: "",
      sourceMaterialName:
        materials[0]?.name || "Müəllim tərəfindən əlavə edilib",
      sourceReference: "Fərdi əlavə",
      points: 10,
      expectedAnswer: "",
      gradingCriteria: "",
      maxPoints: 10,
      matchingPairs: [
        { left: "", right: "" },
        { left: "", right: "" },
      ],
      givenValues: "",
      formula: "",
      solutionSteps: [""],
      finalAnswer: "",
      unit: "",
    });
  };

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion || !editingQuestion.text.trim()) return;

    const normalized: QuestionItem = {
      ...editingQuestion,
      points:
        editingQuestion.type === "open"
          ? editingQuestion.maxPoints || editingQuestion.points || 10
          : editingQuestion.points || 10,
      correctAnswer:
        editingQuestion.type === "calculation"
          ? `${editingQuestion.finalAnswer || ""} ${
              editingQuestion.unit || ""
            }`.trim() || editingQuestion.correctAnswer
          : editingQuestion.type === "open"
          ? editingQuestion.expectedAnswer || editingQuestion.correctAnswer
          : editingQuestion.type === "matching"
          ? (editingQuestion.matchingPairs || [])
              .map((p) => `${p.left} → ${p.right}`)
              .join("; ")
          : editingQuestion.correctAnswer,
    };

    if (isAddingNew) {
      onChangeQuestions(renumber([...questions, normalized]));
    } else {
      onChangeQuestions(
        renumber(
          questions.map((q) => (q.id === normalized.id ? normalized : q))
        )
      );
    }
    setEditingQuestion(null);
    setIsAddingNew(false);
  };

  const handleValidateAll = () => {
    if (questions.length === 0) {
      setValidationResult({
        ok: false,
        message: "Testdə ən azı 1 sual olmalıdır.",
      });
      return;
    }
    const invalid = questions.filter((q) => {
      if (!q.text.trim()) return true;
      if (q.type === "multiple_choice" && q.options.length < 2) return true;
      if (
        q.type === "matching" &&
        (!q.matchingPairs || q.matchingPairs.length < 2)
      )
        return true;
      if (q.type === "calculation" && !q.finalAnswer && !q.correctAnswer)
        return true;
      if (!q.correctAnswer.trim() && !q.expectedAnswer?.trim()) return true;
      return false;
    });

    if (invalid.length > 0) {
      setValidationResult({
        ok: false,
        message: `${invalid
          .map((i) => `#${i.number}`)
          .join(", ")} nömrəli suallarda natamam sahələr mövcuddur.`,
      });
    } else {
      setValidationResult({
        ok: true,
        message: `Bütün ${questions.length} sual tam yoxlanıldı — imtahan parametrlərinə keçid üçün hazırdır.`,
      });
    }
  };

  const handleSaveTest = () => {
    onSaveDraftExam();
    setSavedNotice("Test qaralama olaraq yadda saxlanıldı.");
    setTimeout(() => setSavedNotice(null), 3500);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#343033] tracking-tight">
            Sualları yoxla və redaktə et
          </h1>
          <p className="text-sm text-[#81777A] mt-1">
            Hər bir sualı ayrı-ayrılıqda nəzərdən keçirin, düzəliş edin və ya yenisini əlavə edin. Dərc etməzdən əvvəl təsdiqiniz vacibdir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openNewQuestionModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] hover:bg-[#F2E7E8] text-sm font-medium text-[#343033] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#552C3A]" />
            <span>Yeni sual əlavə et</span>
          </button>
          <button
            type="button"
            onClick={handleValidateAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] hover:bg-[#FAF8F5] text-sm font-medium text-[#343033] transition-colors whitespace-nowrap"
          >
            <CheckCircle2 className="w-4 h-4 text-[#47765D]" />
            <span>Sualları yoxla</span>
          </button>
          <button
            type="button"
            onClick={handleSaveTest}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] hover:bg-[#FAF8F5] text-sm font-medium text-[#343033] transition-colors whitespace-nowrap"
          >
            <Save className="w-4 h-4 text-[#552C3A]" />
            <span>Testi yadda saxla</span>
          </button>
          <button
            type="button"
            onClick={onProceedToSettings}
            disabled={questions.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#552C3A] hover:bg-[#43222D] disabled:opacity-40 text-sm font-medium text-[#FFFFFF] transition-colors whitespace-nowrap"
          >
            <span>İmtahan parametrlərinə keç</span>
          </button>
        </div>
      </div>

      {/* Notices */}
      {warningBanner && (
        <div className="p-4 rounded-xl bg-[#F9F3EA] border border-[#B47B35]/35 text-sm text-[#343033] flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[#B47B35] shrink-0 mt-0.5" />
          <span>{warningBanner}</span>
        </div>
      )}

      {validationResult && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-center gap-2.5 ${
            validationResult.ok
              ? "bg-[#EBF3EE] border-[#47765D]/30 text-[#47765D]"
              : "bg-[#F8EDEE] border-[#B34D52]/30 text-[#B34D52]"
          }`}
        >
          {validationResult.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{validationResult.message}</span>
        </div>
      )}

      {savedNotice && (
        <div className="p-4 rounded-xl bg-[#EBF3EE] border border-[#47765D]/30 text-sm text-[#47765D] flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Question Cards */}
      {questions.length === 0 ? (
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-12 text-center flex flex-col items-center gap-3">
          <p className="text-base font-medium text-[#343033]">
            Hazırda siyahıda sual yoxdur
          </p>
          <p className="text-sm text-[#81777A]">
            Süni intellektlə sual yaradın və ya əl ilə yeni sual əlavə edin.
          </p>
          <button
            type="button"
            onClick={openNewQuestionModal}
            className="mt-2 px-4 py-2 rounded-lg bg-[#552C3A] text-[#FFFFFF] text-sm font-medium"
          >
            Yeni sual əlavə et
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {questions.map((q) => (
            <article
              key={q.id}
              className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-4"
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8E1DB]">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-semibold text-[#552C3A] tabular-nums">
                    Sual #{q.number}
                  </span>
                  <span className="text-[#81777A]" aria-hidden="true">
                    ·
                  </span>
                  <span className={`font-medium ${getDifficultyTone(q.difficulty)}`}>
                    {q.difficulty}
                  </span>
                  <span className="text-[#81777A]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#81777A]">
                    {getQuestionTypeLabel(q.type)}
                  </span>
                  <span className="text-[#81777A]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#81777A] tabular-nums">
                    {q.maxPoints || q.points} bal
                  </span>
                </div>

                {/* Individual Actions */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingNew(false);
                      setEditingQuestion({
                        ...q,
                        options: [...q.options],
                        matchingPairs: q.matchingPairs?.map((p) => ({ ...p })),
                        solutionSteps: q.solutionSteps
                          ? [...q.solutionSteps]
                          : undefined,
                      });
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E8E1DB] hover:bg-[#F2E7E8] text-xs font-medium text-[#343033] transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#552C3A]" />
                    <span>Redaktə et</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRegenerate(q)}
                    disabled={regeneratingId === q.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E8E1DB] hover:bg-[#F2E7E8] disabled:opacity-50 text-xs font-medium text-[#343033] transition-colors"
                  >
                    {regeneratingId === q.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#552C3A]" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5 text-[#552C3A]" />
                    )}
                    <span>Yenidən yarat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(q)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E8E1DB] hover:bg-[#FAF8F5] text-xs font-medium text-[#343033] transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#81777A]" />
                    <span>Dublikat yarat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(q.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E8E1DB] hover:bg-[#F8EDEE] hover:border-[#B34D52]/30 text-xs font-medium text-[#B34D52] transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Sil</span>
                  </button>
                </div>
              </div>

              {/* Question Stem */}
              <p className="text-base font-medium text-[#343033] leading-relaxed">
                {q.text}
              </p>

              {/* Type-Specific Preview */}
              {(q.type === "multiple_choice" || q.type === "true_false") &&
                q.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, idx) => {
                      const normOpt = opt.trim().toLowerCase();
                      const normCorrect = q.correctAnswer.trim().toLowerCase();
                      const letter = String.fromCharCode(65 + idx).toLowerCase();
                      const isCorrect =
                        normCorrect.length > 0 &&
                        (normOpt === normCorrect ||
                          stripOptionPrefix(normOpt) ===
                            stripOptionPrefix(normCorrect) ||
                          (q.type === "multiple_choice" &&
                            /^[a-d][).]?$/.test(normCorrect) &&
                            normCorrect[0] === letter));
                      return (
                        <div
                          key={idx}
                          className={`px-3.5 py-2.5 rounded-xl border text-sm flex items-center justify-between gap-2 ${
                            isCorrect
                              ? "border-[#47765D] bg-[#EBF3EE] text-[#343033] font-medium"
                              : "border-[#E8E1DB] bg-[#FAF8F5] text-[#504447]"
                          }`}
                        >
                          <span>{formatOptionLabel(opt, idx, q.type)}</span>
                          {isCorrect && (
                            <CheckCircle2 className="w-4 h-4 text-[#47765D] shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

              {q.type === "matching" && q.matchingPairs && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.matchingPairs.map((pair, idx) => (
                    <div
                      key={idx}
                      className="px-3.5 py-2.5 rounded-xl border border-[#E8E1DB] bg-[#FAF8F5] text-sm flex items-center justify-between gap-2"
                    >
                      <span className="font-medium text-[#343033]">
                        {pair.left}
                      </span>
                      <span className="text-[#81777A]">→</span>
                      <span className="text-[#552C3A] font-medium">
                        {pair.right}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {q.type === "calculation" && (
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E1DB] text-sm flex flex-col gap-2">
                  {q.givenValues && (
                    <p>
                      <span className="font-medium text-[#343033]">
                        Verilənlər:{" "}
                      </span>
                      <span className="font-mono text-xs text-[#504447]">
                        {q.givenValues}
                      </span>
                    </p>
                  )}
                  {q.formula && (
                    <p>
                      <span className="font-medium text-[#343033]">
                        Düstur:{" "}
                      </span>
                      <span className="font-mono text-xs text-[#552C3A]">
                        {q.formula}
                      </span>
                    </p>
                  )}
                  {q.solutionSteps && q.solutionSteps.length > 0 && (
                    <div>
                      <span className="font-medium text-[#343033]">
                        Həll addımları:
                      </span>
                      <ol className="list-decimal list-inside mt-1 text-xs text-[#504447] space-y-1">
                        {q.solutionSteps.map((st, i) => (
                          <li key={i}>{st}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                  <p className="font-medium text-[#47765D]">
                    Yekun cavab: {q.finalAnswer} {q.unit}
                  </p>
                </div>
              )}

              {q.type === "open" && (
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E1DB] text-sm flex flex-col gap-1.5">
                  <p>
                    <span className="font-medium text-[#343033]">
                      Gözlənilən cavab:{" "}
                    </span>
                    <span className="text-[#504447]">
                      {q.expectedAnswer || q.correctAnswer}
                    </span>
                  </p>
                  {q.gradingCriteria && (
                    <p className="text-xs text-[#81777A]">
                      Qiymətləndirmə meyarı: {q.gradingCriteria}
                    </p>
                  )}
                </div>
              )}

              {/* Answer, Explanation & Source Reference */}
              <div className="pt-3 border-t border-[#E8E1DB] flex flex-col gap-1.5 text-xs text-[#504447]">
                <p>
                  <span className="font-semibold text-[#47765D]">
                    Düzgün cavab:{" "}
                  </span>
                  {q.correctAnswer}
                </p>
                <p>
                  <span className="font-semibold text-[#343033]">İzah: </span>
                  {q.explanation}
                </p>
                <p className="text-[#81777A]">
                  Mənbə: {q.sourceMaterialName} · {q.sourceReference}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Individual Question Editor Modal */}
      {editingQuestion && (
        <div className="fixed inset-0 z-50 bg-[#343033]/55 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] max-w-2xl w-full p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#E8E1DB] mb-5">
              <h2 className="text-xl font-semibold text-[#343033]">
                {isAddingNew
                  ? "Yeni sual əlavə et"
                  : `Sual #${editingQuestion.number} — Fərdi redaktə`}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingQuestion(null);
                  setIsAddingNew(false);
                }}
                className="p-1.5 rounded-lg text-[#81777A] hover:text-[#343033]"
                aria-label="Bağla"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditor} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-[#343033]">
                    Sualın növü
                  </label>
                  <select
                    value={editingQuestion.type}
                    onChange={(e) => {
                      const nextType = e.target.value as QuestionType;
                      setEditingQuestion((prev) =>
                        prev
                          ? {
                              ...prev,
                              type: nextType,
                              options:
                                nextType === "true_false"
                                  ? ["Doğru", "Yanlış"]
                                  : nextType === "multiple_choice"
                                  ? prev.options.length === 4
                                    ? prev.options
                                    : [
                                        "Variant A",
                                        "Variant B",
                                        "Variant C",
                                        "Variant D",
                                      ]
                                  : [],
                              correctAnswer:
                                nextType === "true_false"
                                  ? "Doğru"
                                  : prev.correctAnswer,
                              matchingPairs:
                                nextType === "matching" &&
                                (!prev.matchingPairs ||
                                  prev.matchingPairs.length === 0)
                                  ? [
                                      { left: "", right: "" },
                                      { left: "", right: "" },
                                    ]
                                  : prev.matchingPairs,
                            }
                          : null
                      );
                    }}
                    className="px-3.5 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm text-[#343033]"
                  >
                    <option value="multiple_choice">4 variantlı test</option>
                    <option value="true_false">Doğru / Yanlış</option>
                    <option value="open">Açıq sual</option>
                    <option value="matching">Uyğunlaşdırma</option>
                    <option value="calculation">Hesablama məsələləri</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-[#343033]">
                    Çətinlik səviyyəsi
                  </label>
                  <select
                    value={editingQuestion.difficulty}
                    onChange={(e) =>
                      setEditingQuestion((prev) =>
                        prev
                          ? {
                              ...prev,
                              difficulty: e.target.value as DifficultyLevel,
                            }
                          : null
                      )
                    }
                    className="px-3.5 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm text-[#343033]"
                  >
                    <option value="Asan">Asan</option>
                    <option value="Orta">Orta</option>
                    <option value="Çətin">Çətin</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#343033]">
                  Sualın mətni
                </label>
                <textarea
                  rows={3}
                  required
                  value={editingQuestion.text}
                  onChange={(e) =>
                    setEditingQuestion((prev) =>
                      prev ? { ...prev, text: e.target.value } : null
                    )
                  }
                  className="w-full p-3 rounded-lg border border-[#E8E1DB] text-sm text-[#343033]"
                />
              </div>

              {/* Multiple choice options */}
              {editingQuestion.type === "multiple_choice" && (
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-[#343033]">
                    Cavab variantları və düzgün cavab
                  </label>
                  {editingQuestion.options.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="mc-correct"
                        checked={editingQuestion.correctAnswer === opt}
                        onChange={() =>
                          setEditingQuestion((prev) =>
                            prev ? { ...prev, correctAnswer: opt } : null
                          )
                        }
                        className="accent-[#552C3A]"
                      />
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditingQuestion((prev) => {
                            if (!prev) return null;
                            const wasCorrect = prev.correctAnswer === opt;
                            const nextOpts = prev.options.map((o, i) =>
                              i === idx ? val : o
                            );
                            return {
                              ...prev,
                              options: nextOpts,
                              correctAnswer: wasCorrect
                                ? val
                                : prev.correctAnswer,
                            };
                          });
                        }}
                        className="flex-1 px-3 py-2 rounded-lg border border-[#E8E1DB] text-sm text-[#343033]"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* True / False */}
              {editingQuestion.type === "true_false" && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-[#343033]">
                    Düzgün cavab
                  </label>
                  <div className="flex gap-3">
                    {["Doğru", "Yanlış"].map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() =>
                          setEditingQuestion((prev) =>
                            prev ? { ...prev, correctAnswer: choice } : null
                          )
                        }
                        className={`px-4 py-2 rounded-lg border text-sm font-medium ${
                          editingQuestion.correctAnswer === choice
                            ? "border-[#552C3A] bg-[#F2E7E8] text-[#552C3A]"
                            : "border-[#E8E1DB] text-[#343033]"
                        }`}
                      >
                        {choice}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Open question fields */}
              {editingQuestion.type === "open" && (
                <div className="flex flex-col gap-3 p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E1DB]">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-[#343033]">
                      Gözlənilən cavab
                    </label>
                    <textarea
                      rows={2}
                      value={editingQuestion.expectedAnswer || ""}
                      onChange={(e) =>
                        setEditingQuestion((prev) =>
                          prev
                            ? { ...prev, expectedAnswer: e.target.value }
                            : null
                        )
                      }
                      className="w-full p-2.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-[#343033]">
                      Qiymətləndirmə meyarı
                    </label>
                    <input
                      type="text"
                      value={editingQuestion.gradingCriteria || ""}
                      onChange={(e) =>
                        setEditingQuestion((prev) =>
                          prev
                            ? { ...prev, gradingCriteria: e.target.value }
                            : null
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-[#343033]">
                      Maksimum bal
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={editingQuestion.maxPoints || 10}
                      onChange={(e) =>
                        setEditingQuestion((prev) =>
                          prev
                            ? {
                                ...prev,
                                maxPoints: parseInt(e.target.value || "10", 10),
                              }
                            : null
                        )
                      }
                      className="w-32 px-3 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm tabular-nums"
                    />
                  </div>
                </div>
              )}

              {/* Matching pairs */}
              {editingQuestion.type === "matching" && (
                <div className="flex flex-col gap-2.5 p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E1DB]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#343033]">
                      Sol sütun — Sağ sütun (Düzgün cütlər)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingQuestion((prev) =>
                          prev
                            ? {
                                ...prev,
                                matchingPairs: [
                                  ...(prev.matchingPairs || []),
                                  { left: "", right: "" },
                                ],
                              }
                            : null
                        )
                      }
                      className="text-xs font-medium text-[#552C3A] hover:underline"
                    >
                      + Cüt əlavə et
                    </button>
                  </div>
                  {(editingQuestion.matchingPairs || []).map((pair, idx) => (
                    <div key={idx} className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Sol sütun"
                        value={pair.left}
                        onChange={(e) => {
                          const v = e.target.value;
                          setEditingQuestion((prev) => {
                            if (!prev) return null;
                            const nextPairs: MatchingPair[] = (
                              prev.matchingPairs || []
                            ).map((p, i) =>
                              i === idx ? { ...p, left: v } : p
                            );
                            return { ...prev, matchingPairs: nextPairs };
                          });
                        }}
                        className="px-3 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Sağ sütun"
                        value={pair.right}
                        onChange={(e) => {
                          const v = e.target.value;
                          setEditingQuestion((prev) => {
                            if (!prev) return null;
                            const nextPairs: MatchingPair[] = (
                              prev.matchingPairs || []
                            ).map((p, i) =>
                              i === idx ? { ...p, right: v } : p
                            );
                            return { ...prev, matchingPairs: nextPairs };
                          });
                        }}
                        className="px-3 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Calculation fields */}
              {editingQuestion.type === "calculation" && (
                <div className="flex flex-col gap-3 p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E1DB]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-[#343033]">
                        Verilənlər
                      </label>
                      <input
                        type="text"
                        value={editingQuestion.givenValues || ""}
                        onChange={(e) =>
                          setEditingQuestion((prev) =>
                            prev
                              ? { ...prev, givenValues: e.target.value }
                              : null
                          )
                        }
                        className="px-3 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-[#343033]">
                        Düstur
                      </label>
                      <input
                        type="text"
                        value={editingQuestion.formula || ""}
                        onChange={(e) =>
                          setEditingQuestion((prev) =>
                            prev ? { ...prev, formula: e.target.value } : null
                          )
                        }
                        className="px-3 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm font-mono"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-[#343033]">
                      Həll addımları (hər sətirdə bir addım)
                    </label>
                    <textarea
                      rows={3}
                      value={(editingQuestion.solutionSteps || []).join("\n")}
                      onChange={(e) =>
                        setEditingQuestion((prev) =>
                          prev
                            ? {
                                ...prev,
                                solutionSteps: e.target.value.split("\n"),
                              }
                            : null
                        )
                      }
                      className="p-2.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-[#343033]">
                        Yekun cavab
                      </label>
                      <input
                        type="text"
                        value={editingQuestion.finalAnswer || ""}
                        onChange={(e) =>
                          setEditingQuestion((prev) =>
                            prev
                              ? { ...prev, finalAnswer: e.target.value }
                              : null
                          )
                        }
                        className="px-3 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-[#343033]">
                        Ölçü vahidi
                      </label>
                      <input
                        type="text"
                        value={editingQuestion.unit || ""}
                        onChange={(e) =>
                          setEditingQuestion((prev) =>
                            prev ? { ...prev, unit: e.target.value } : null
                          )
                        }
                        className="px-3 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#343033]">
                  İzah
                </label>
                <textarea
                  rows={2}
                  value={editingQuestion.explanation}
                  onChange={(e) =>
                    setEditingQuestion((prev) =>
                      prev ? { ...prev, explanation: e.target.value } : null
                    )
                  }
                  className="w-full p-3 rounded-lg border border-[#E8E1DB] text-sm text-[#343033]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E8E1DB]">
                <button
                  type="button"
                  onClick={() => {
                    setEditingQuestion(null);
                    setIsAddingNew(false);
                  }}
                  className="px-4 py-2 rounded-lg border border-[#E8E1DB] text-sm font-medium text-[#343033]"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium"
                >
                  Yadda saxla
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
