import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Maximize2,
  Minimize2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  ExamItem,
  ExamSubmission,
  SecurityEvent,
  StudentQuestionAnswer,
  UserProfile,
} from "../../types";
import { BrandMark, getQuestionTypeLabel } from "../BrandMark";

interface StudentExamRoomProps {
  exam: ExamItem;
  student: UserProfile;
  isTeacherPreview?: boolean;
  onSubmitExam: (submission: ExamSubmission) => void;
  onExitAfterSubmit: () => void;
}

export function StudentExamRoom({
  exam,
  student,
  isTeacherPreview = false,
  onSubmitExam,
  onExitAfterSubmit,
}: StudentExamRoomProps) {
  const questions = exam.questions;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(exam.durationMinutes * 60);

  // Answers state
  const [textAnswers, setTextAnswers] = useState<Record<string, string>>({});
  const [matchingAnswers, setMatchingAnswers] = useState<
    Record<string, Record<string, string>>
  >({});
  const [calcUnits, setCalcUnits] = useState<Record<string, string>>({});
  const [calcWork, setCalcWork] = useState<Record<string, string>>({});
  const [markedForReview, setMarkedForReview] = useState<Set<string>>(
    new Set()
  );

  // Security & UI state
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([]);
  const [activeWarning, setActiveWarning] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submittedState, setSubmittedState] = useState<{
    autoSubmitted: boolean;
    submission: ExamSubmission;
  } | null>(null);

  const hasSubmittedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const logSecurityEvent = useCallback(
    (type: SecurityEvent["type"], message: string) => {
      if (hasSubmittedRef.current || isTeacherPreview) return;
      const now = new Date().toLocaleTimeString("az-Latn-AZ", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      setSecurityEvents((prev) => [
        ...prev,
        {
          id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type,
          message,
          timestamp: now,
        },
      ]);
      setActiveWarning(message);
    },
    [isTeacherPreview]
  );

  const isQuestionAnswered = (qId: string): boolean => {
    const q = questions.find((item) => item.id === qId);
    if (!q) return false;
    if (q.type === "matching") {
      const pairs = matchingAnswers[qId] || {};
      return Object.values(pairs).some((v) => v && v.trim().length > 0);
    }
    return Boolean(textAnswers[qId] && textAnswers[qId].trim().length > 0);
  };

  const buildAndSubmit = useCallback(
    (autoSubmitted: boolean) => {
      if (hasSubmittedRef.current) return;
      hasSubmittedRef.current = true;

      const evaluatedAnswers: StudentQuestionAnswer[] = questions.map((q) => {
        const qMax = q.maxPoints || q.points || exam.pointsPerQuestion || 10;

        if (q.type === "multiple_choice" || q.type === "true_false") {
          const ans = textAnswers[q.id] || "";
          const isCorrect =
            ans.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
          return {
            questionId: q.id,
            answer: ans,
            isCorrect,
            earnedPoints: isCorrect ? qMax : 0,
            maxPoints: qMax,
          };
        }

        if (q.type === "matching") {
          const userMap = matchingAnswers[q.id] || {};
          const pairs = q.matchingPairs || [];
          let matchedCount = 0;
          const formatted = pairs
            .map((p) => {
              const chosen = userMap[p.left] || "—";
              if (chosen.trim() === p.right.trim()) {
                matchedCount += 1;
              }
              return `${p.left} → ${chosen}`;
            })
            .join("; ");
          const ratio = pairs.length > 0 ? matchedCount / pairs.length : 0;
          const earned = Math.round(qMax * ratio);
          return {
            questionId: q.id,
            answer: formatted,
            matchingAnswers: userMap,
            isCorrect: pairs.length > 0 && matchedCount === pairs.length,
            earnedPoints: earned,
            maxPoints: qMax,
          };
        }

        if (q.type === "calculation") {
          const val = (textAnswers[q.id] || "").trim();
          const unit = (calcUnits[q.id] || "").trim();
          const combined = unit ? `${val} ${unit}` : val;
          const expectedVal = (q.finalAnswer || q.correctAnswer || "").trim();
          const isCorrect =
            val.length > 0 &&
            (val.toLowerCase() === expectedVal.toLowerCase() ||
              combined.toLowerCase() === q.correctAnswer.trim().toLowerCase());
          return {
            questionId: q.id,
            answer: combined,
            calculationWork: calcWork[q.id] || "",
            isCorrect,
            earnedPoints: isCorrect ? qMax : 0,
            maxPoints: qMax,
          };
        }

        // Open question
        const openText = (textAnswers[q.id] || "").trim();
        return {
          questionId: q.id,
          answer: openText,
          isCorrect: openText.length > 15,
          earnedPoints: openText.length > 15 ? Math.round(qMax * 0.8) : 0,
          maxPoints: qMax,
          needsManualGrading: true,
        };
      });

      const totalScore = evaluatedAnswers.reduce(
        (sum, a) => sum + a.earnedPoints,
        0
      );
      const maxScore = evaluatedAnswers.reduce(
        (sum, a) => sum + a.maxPoints,
        0
      );
      const percentage =
        maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
      const usedMinutes = Math.max(
        1,
        Math.round((exam.durationMinutes * 60 - secondsLeft) / 60)
      );

      const submission: ExamSubmission = {
        id: `sub-${Date.now()}`,
        examId: exam.id,
        examTitle: exam.title,
        subject: exam.subject,
        studentId: student.id,
        studentName: student.fullName,
        studentGrade: student.departmentOrGrade,
        submittedAt: new Date().toLocaleString("az-Latn-AZ", {
          day: "numeric",
          month: "long",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        durationUsedMinutes: usedMinutes,
        totalScore,
        maxScore,
        percentage,
        status: autoSubmitted ? "Avtomatik təhvil" : "Təhvil verilib",
        answers: evaluatedAnswers,
        securityEvents,
      };

      setShowConfirmModal(false);
      setSubmittedState({ autoSubmitted, submission });
      if (!isTeacherPreview) {
        onSubmitExam(submission);
      }
    },
    [
      calcUnits,
      calcWork,
      exam,
      isTeacherPreview,
      matchingAnswers,
      onSubmitExam,
      questions,
      secondsLeft,
      securityEvents,
      student,
      textAnswers,
    ]
  );

  // Countdown Timer
  useEffect(() => {
    if (submittedState) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          buildAndSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [buildAndSubmit, submittedState]);

  // Browser-level tab switch / blur / fullscreen exit detection
  useEffect(() => {
    if (isTeacherPreview || submittedState) return;

    const handleVisibility = () => {
      if (document.hidden && exam.securitySettings.detectTabSwitch) {
        logSecurityEvent(
          "tab_switch",
          "Diqqət! İmtahan səhifəsindən çıxış qeydə alındı."
        );
      }
    };

    const handleFullscreenChange = () => {
      const fsActive = Boolean(document.fullscreenElement);
      setIsFullscreen(fsActive);
      if (!fsActive && exam.securitySettings.requireFullscreen) {
        logSecurityEvent(
          "fullscreen_exit",
          "Tam ekran rejimindən çıxdınız. Zəhmət olmasa, imtahana qayıdın."
        );
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [
    exam.securitySettings.detectTabSwitch,
    exam.securitySettings.requireFullscreen,
    isTeacherPreview,
    logSecurityEvent,
    submittedState,
  ]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await (containerRef.current || document.documentElement).requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Browser may block fullscreen if not triggered directly or inside restricted iframe
    }
  };

  const formatTime = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  };

  // Success screen after submission
  if (submittedState) {
    return (
      <div className="min-h-screen bg-[#F4EFE8] flex items-center justify-center p-6">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] max-w-lg w-full p-8 shadow-[0_8px_24px_-4px_rgba(85,44,58,0.08)] text-center flex flex-col items-center gap-5">
          <div className="w-14 h-14 rounded-full bg-[#EBF3EE] text-[#47765D] flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-[#343033]">
              İmtahanınız uğurla təhvil verildi.
            </h1>
            <p className="text-sm text-[#81777A] mt-2">
              {submittedState.autoSubmitted
                ? "İmtahan müddəti bitdiyi üçün cavablarınız avtomatik olaraq göndərildi."
                : "Bütün cavablarınız sistemdə qeydə alındı."}
            </p>
          </div>

          <div className="w-full p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E1DB] grid grid-cols-3 gap-3 text-sm">
            <div>
              <span className="text-xs text-[#81777A] block">Müvəffəqiyyət</span>
              <span className="font-semibold text-[#552C3A] tabular-nums">
                {submittedState.submission.percentage}%
              </span>
            </div>
            <div>
              <span className="text-xs text-[#81777A] block">Bal</span>
              <span className="font-semibold text-[#343033] tabular-nums">
                {submittedState.submission.totalScore} /{" "}
                {submittedState.submission.maxScore}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#81777A] block">Vaxt</span>
              <span className="font-semibold text-[#343033] tabular-nums">
                {submittedState.submission.durationUsedMinutes} dəq
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitAfterSubmit}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium transition-colors"
          >
            {isTeacherPreview ? "Müəllim panelinə qayıt" : "Nəticələrimə keç"}
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) =>
    isQuestionAnswered(q.id)
  ).length;
  const unansweredCount = questions.length - answeredCount;
  const isLowTime = secondsLeft <= 300;

  return (
    <div
      ref={containerRef}
      onCopy={(e) => {
        if (exam.securitySettings.restrictCopy && !isTeacherPreview) {
          e.preventDefault();
          logSecurityEvent(
            "copy_attempt",
            "İmtahan mətninin kopyalanması məhdudlaşdırılıb."
          );
        }
      }}
      onContextMenu={(e) => {
        if (exam.securitySettings.restrictCopy && !isTeacherPreview) {
          e.preventDefault();
        }
      }}
      className={`min-h-screen bg-[#F4EFE8] text-[#343033] flex flex-col ${
        exam.securitySettings.restrictCopy && !isTeacherPreview
          ? "exam-protected"
          : ""
      }`}
    >
      {/* Teacher Preview Banner */}
      {isTeacherPreview && (
        <div className="bg-[#552C3A] text-[#FFFFFF] px-4 py-2 text-xs flex items-center justify-between">
          <span>
            Müəllim önizləmə rejimi: Şagirdin gördüyü imtahan interfeysi
          </span>
          <button
            type="button"
            onClick={onExitAfterSubmit}
            className="underline font-medium"
          >
            Önizləmədən çıx
          </button>
        </div>
      )}

      {/* Distraction-Free Header */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#E8E1DB] px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <BrandMark />
          <div className="hidden md:block h-7 w-px bg-[#E8E1DB]" />
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-[#343033] truncate max-w-[320px]">
              {exam.title}
            </h1>
            <p className="text-xs text-[#81777A] truncate">
              Şagird: {student.fullName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Security Indicator */}
          <div
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium ${
              securityEvents.length > 0
                ? "border-[#B34D52]/30 bg-[#F8EDEE] text-[#B34D52]"
                : "border-[#E8E1DB] bg-[#FAF8F5] text-[#47765D]"
            }`}
            title="Brauzer səviyyəli fokus və tam ekran izləməsi aktivdir"
          >
            {securityEvents.length > 0 ? (
              <ShieldAlert className="w-3.5 h-3.5" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5" />
            )}
            <span className="tabular-nums">
              {securityEvents.length === 0
                ? "Təhlükəsiz rejim"
                : `${securityEvents.length} xəbərdarlıq`}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Tam ekran rejimi"
            className="p-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] hover:bg-[#FAF8F5] text-[#343033]"
            title="Tam ekran rejimi"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          {/* Countdown Timer */}
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg font-mono text-sm font-semibold tabular-nums ${
              isLowTime
                ? "bg-[#B34D52] text-[#FFFFFF]"
                : "bg-[#343033] text-[#FFFFFF]"
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatTime(secondsLeft)}</span>
          </div>
        </div>
      </header>

      {/* Active Security Warning */}
      {activeWarning && (
        <div className="bg-[#F8EDEE] border-b border-[#B34D52]/30 px-4 sm:px-8 py-2.5 text-sm text-[#B34D52] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{activeWarning}</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveWarning(null)}
            className="text-xs font-medium underline shrink-0"
          >
            Anladım
          </button>
        </div>
      )}

      {/* Main Examination Content */}
      <div className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Question Area (8 cols) */}
        <section className="lg:col-span-8 bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 sm:p-8 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-6">
          {currentQuestion ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8E1DB]">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-semibold text-[#552C3A] tabular-nums">
                    Sual {currentIndex + 1} / {questions.length}
                  </span>
                  <span className="text-[#81777A]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#81777A]">
                    {getQuestionTypeLabel(currentQuestion.type)}
                  </span>
                  <span className="text-[#81777A]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#81777A] tabular-nums">
                    {currentQuestion.maxPoints || currentQuestion.points} bal
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setMarkedForReview((prev) => {
                      const next = new Set(prev);
                      if (next.has(currentQuestion.id)) {
                        next.delete(currentQuestion.id);
                      } else {
                        next.add(currentQuestion.id);
                      }
                      return next;
                    })
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    markedForReview.has(currentQuestion.id)
                      ? "border-[#B47B35] bg-[#F9F3EA] text-[#B47B35]"
                      : "border-[#E8E1DB] bg-[#FFFFFF] text-[#81777A] hover:text-[#343033]"
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>
                    {markedForReview.has(currentQuestion.id)
                      ? "İşarələnib"
                      : "Nəzərdən keçirmək üçün işarələ"}
                  </span>
                </button>
              </div>

              {/* Question Stem */}
              <p className="text-base sm:text-lg font-medium text-[#343033] leading-relaxed">
                {currentQuestion.text}
              </p>

              {/* 1 & 2: Multiple Choice / True-False */}
              {(currentQuestion.type === "multiple_choice" ||
                currentQuestion.type === "true_false") && (
                <div className="flex flex-col gap-3">
                  {currentQuestion.options.map((opt, idx) => {
                    const selected = textAnswers[currentQuestion.id] === opt;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setTextAnswers((prev) => ({
                            ...prev,
                            [currentQuestion.id]: opt,
                          }))
                        }
                        className={`w-full text-left p-4 rounded-xl border transition-colors flex items-center gap-3.5 ${
                          selected
                            ? "border-[#552C3A] bg-[#F2E7E8] text-[#343033]"
                            : "border-[#E8E1DB] bg-[#FFFFFF] hover:bg-[#FAF8F5] text-[#343033]"
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                            selected
                              ? "border-[#552C3A] bg-[#552C3A]"
                              : "border-[#E8E1DB]"
                          }`}
                        >
                          {selected && (
                            <span className="w-2 h-2 rounded-full bg-[#FFFFFF]" />
                          )}
                        </span>
                        <span className="text-sm sm:text-base">
                          {currentQuestion.type === "multiple_choice"
                            ? `${String.fromCharCode(65 + idx)}) `
                            : ""}
                          {opt}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* 3: Open Question */}
              {currentQuestion.type === "open" && (
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-medium text-[#81777A]">
                    Cavabınızı ətraflı yazın
                  </label>
                  <textarea
                    rows={6}
                    value={textAnswers[currentQuestion.id] || ""}
                    onChange={(e) =>
                      setTextAnswers((prev) => ({
                        ...prev,
                        [currentQuestion.id]: e.target.value,
                      }))
                    }
                    placeholder="Cavabınızı buraya yazın..."
                    className="w-full p-4 rounded-xl border border-[#E8E1DB] bg-[#FAF8F5] focus:bg-[#FFFFFF] focus:border-[#552C3A] focus:outline-none text-sm text-[#343033]"
                  />
                </div>
              )}

              {/* 4: Matching */}
              {currentQuestion.type === "matching" &&
                currentQuestion.matchingPairs && (
                  <div className="flex flex-col gap-3">
                    <p className="text-xs text-[#81777A]">
                      Hər bir sol bənd üçün uyğun sağ cavabı seçin:
                    </p>
                    {currentQuestion.matchingPairs.map((pair, idx) => {
                      const rightChoices =
                        currentQuestion.matchingPairs?.map((p) => p.right) ||
                        [];
                      const currentChoice =
                        matchingAnswers[currentQuestion.id]?.[pair.left] || "";
                      return (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl border border-[#E8E1DB] bg-[#FAF8F5] grid grid-cols-1 sm:grid-cols-2 gap-3 items-center"
                        >
                          <span className="text-sm font-medium text-[#343033]">
                            {idx + 1}. {pair.left}
                          </span>
                          <select
                            value={currentChoice}
                            onChange={(e) =>
                              setMatchingAnswers((prev) => ({
                                ...prev,
                                [currentQuestion.id]: {
                                  ...(prev[currentQuestion.id] || {}),
                                  [pair.left]: e.target.value,
                                },
                              }))
                            }
                            className="px-3 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm text-[#343033]"
                          >
                            <option value="">Uyğun variantı seçin...</option>
                            {rightChoices.map((rc, rIdx) => (
                              <option key={rIdx} value={rc}>
                                {rc}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                )}

              {/* 5: Calculation */}
              {currentQuestion.type === "calculation" && (
                <div className="flex flex-col gap-4 p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E1DB]">
                  {currentQuestion.givenValues && (
                    <p className="text-xs text-[#504447]">
                      <strong className="text-[#343033]">Verilənlər:</strong>{" "}
                      <span className="font-mono">
                        {currentQuestion.givenValues}
                      </span>
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-[#343033]">
                        Hesablanmış ədədi cavab
                      </label>
                      <input
                        type="text"
                        value={textAnswers[currentQuestion.id] || ""}
                        onChange={(e) =>
                          setTextAnswers((prev) => ({
                            ...prev,
                            [currentQuestion.id]: e.target.value,
                          }))
                        }
                        placeholder="Məsələn: 3"
                        className="px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm font-mono"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-[#343033]">
                        Ölçü vahidi
                      </label>
                      <input
                        type="text"
                        value={calcUnits[currentQuestion.id] || ""}
                        onChange={(e) =>
                          setCalcUnits((prev) => ({
                            ...prev,
                            [currentQuestion.id]: e.target.value,
                          }))
                        }
                        placeholder={
                          currentQuestion.unit
                            ? `Məsələn: ${currentQuestion.unit}`
                            : "Məsələn: m/san²"
                        }
                        className="px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm font-mono"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-[#343033]">
                      Həll gedişatı (istəyə bağlı)
                    </label>
                    <textarea
                      rows={3}
                      value={calcWork[currentQuestion.id] || ""}
                      onChange={(e) =>
                        setCalcWork((prev) => ({
                          ...prev,
                          [currentQuestion.id]: e.target.value,
                        }))
                      }
                      placeholder="İstifadə etdiyiniz düsturu və hesablamaları qeyd edə bilərsiniz..."
                      className="w-full p-3 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm"
                    />
                  </div>
                </div>
              )}

              {/* Previous / Next Navigation */}
              <div className="pt-4 border-t border-[#E8E1DB] flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] hover:bg-[#FAF8F5] disabled:opacity-40 text-sm font-medium text-[#343033]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Əvvəlki sual</span>
                </button>

                {currentIndex < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIndex((i) =>
                        Math.min(questions.length - 1, i + 1)
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium"
                  >
                    <span>Növbəti sual</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowConfirmModal(true)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium"
                  >
                    <span>İmtahanı təhvil ver</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-[#81777A]">Bu imtahanda sual yoxdur.</p>
          )}
        </section>

        {/* Right Question Navigation Panel (4 cols) */}
        <aside className="lg:col-span-4 bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-5">
          <div>
            <h2 className="text-base font-semibold text-[#343033]">
              Sual naviqasiyası
            </h2>
            <p className="text-xs text-[#81777A] mt-0.5 tabular-nums">
              Cavablandırılıb: {answeredCount} / {questions.length}
            </p>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = isQuestionAnswered(q.id);
              const isMarked = markedForReview.has(q.id);

              let btnClass =
                "bg-[#E8E1DB] text-[#343033] border border-transparent";
              if (isAnswered) {
                btnClass = "bg-[#552C3A] text-[#FFFFFF] border border-[#552C3A]";
              }
              if (isMarked) {
                btnClass =
                  "bg-[#F9F3EA] text-[#B47B35] border-2 border-[#B47B35]";
              }
              if (isCurrent) {
                btnClass =
                  "bg-[#FFFFFF] text-[#552C3A] border-2 border-[#552C3A] ring-2 ring-[#B58A91]/40";
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-10 rounded-lg text-sm font-semibold tabular-nums transition-colors ${btnClass}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-col gap-2 text-xs text-[#504447] pt-3 border-t border-[#E8E1DB]">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded bg-[#552C3A] shrink-0" />
              <span>Cavablandırılıb</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded bg-[#E8E1DB] shrink-0" />
              <span>Cavablandırılmayıb</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded bg-[#FFFFFF] border-2 border-[#552C3A] shrink-0" />
              <span>Hazırda açıqdır</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded bg-[#F9F3EA] border-2 border-[#B47B35] shrink-0" />
              <span>Nəzərdən keçirmək üçün işarələnib</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowConfirmModal(true)}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium transition-colors"
          >
            İmtahanı təhvil ver
          </button>

          <p className="text-[11px] text-[#81777A] leading-relaxed">
            Qeyd: Brauzer əsaslı nəzarət səhifədən çıxışı və kopyalama cəhdlərini qeydə alır; əməliyyat sistemi səviyyəsində ekran görüntüsü və ya kənar cihaz istifadəsi texniki olaraq tam bloklana bilməz.
          </p>
        </aside>
      </div>

      {/* Submission Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-[#343033]/55 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] max-w-md w-full p-6 shadow-2xl flex flex-col gap-5">
            <h2 className="text-lg font-semibold text-[#343033]">
              İmtahanı təhvil vermək istədiyinizə əminsiniz?
            </h2>

            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E1DB] grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-xs text-[#81777A] block">
                  Cavablandırılmış sual
                </span>
                <span className="text-lg font-semibold text-[#47765D] tabular-nums">
                  {answeredCount}
                </span>
              </div>
              <div>
                <span className="text-xs text-[#81777A] block">
                  Cavablandırılmamış sual
                </span>
                <span className="text-lg font-semibold text-[#B34D52] tabular-nums">
                  {unansweredCount}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 rounded-lg border border-[#E8E1DB] text-sm font-medium text-[#343033]"
              >
                İmtahana qayıt
              </button>
              <button
                type="button"
                onClick={() => buildAndSubmit(false)}
                className="px-5 py-2 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium"
              >
                Bəli, təhvil ver
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
